import type { LatLng, ModoRuta, PasoRuta, RutaPlan } from "@/lib/types";
import { distanceToSegmentM, pathLengthM } from "@/lib/geo";
import type { MultiPolygonCoordinates } from "./closures";
import { registrar } from "@/lib/log";

interface ValhallaManeuver {
  instruction?: string;
  length?: number; // km
  time?: number; // segundos
  street_names?: string[];
}

interface ValhallaLeg {
  shape?: string;
  maneuvers?: ValhallaManeuver[];
  summary?: { length?: number; time?: number };
}

interface ValhallaResponse {
  trip?: {
    summary?: { length?: number; time?: number };
    legs?: ValhallaLeg[];
    status?: number;
    status_message?: string;
  };
}

export interface ValhallaOptions {
  from: LatLng;
  to: LatLng;
  modo: ModoRuta;
  polygons: MultiPolygonCoordinates;
  cortesEvitados: number;
}

/**
 * Cortacircuitos sencillo: tras un fallo de red o timeout, se deja de llamar
 * al Valhalla público durante un minuto y se usa el grafo local. Evita que un
 * upstream caído retenga cada petición durante el timeout.
 */
let valhallaCaidoHasta = 0;

/**
 * Valhalla limita `exclude_polygons` a 100 vértices. Se envían los anillos
 * reales de los buffers (no su caja envolvente, que en calles diagonales
 * bloquearía media ciudad), simplificados y ordenados por cercanía a la línea
 * origen-destino. ORS sigue recibiendo los polígonos precisos.
 */
function anillosParaValhalla(
  polygons: MultiPolygonCoordinates,
  from: LatLng,
  to: LatLng,
): [number, number][][] {
  const MAX_VERTICES = 96;

  const candidatos = polygons
    .map((polygon) => polygon[0])
    .filter((ring): ring is [number, number][] => Boolean(ring && ring.length >= 3))
    .map((ring) => {
      const abierto =
        ring.length > 3 &&
        ring[0][0] === ring[ring.length - 1][0] &&
        ring[0][1] === ring[ring.length - 1][1]
          ? ring.slice(0, -1)
          : ring;
      const centro = abierto.reduce(
        (acc, [lon, lat]) => ({ lat: acc.lat + lat / abierto.length, lon: acc.lon + lon / abierto.length }),
        { lat: 0, lon: 0 },
      );
      return { ring: abierto, distancia: distanceToSegmentM(centro, from, to) };
    })
    .sort((a, b) => a.distancia - b.distancia);

  const anillos: [number, number][][] = [];
  let vertices = 0;
  for (const { ring } of candidatos) {
    const paso = Math.max(1, Math.ceil(ring.length / 8));
    const simplificado = ring.filter((_, indice) => indice % paso === 0);
    // Valhalla cierra los anillos abiertos: se cuenta un vértice extra.
    if (vertices + simplificado.length + 1 > MAX_VERTICES) continue;
    vertices += simplificado.length + 1;
    anillos.push(simplificado);
  }
  return anillos;
}

/** Decodifica una polyline de Valhalla (precision 6 por defecto). */
function decodePolyline(encoded: string, precision = 6): LatLng[] {
  const factor = 10 ** precision;
  let index = 0;
  let lat = 0;
  let lon = 0;
  const coords: LatLng[] = [];
  while (index < encoded.length) {
    let result = 1;
    let shift = 0;
    let b = 0;
    do {
      b = encoded.charCodeAt(index++) - 63 - 1;
      result += b << shift;
      shift += 5;
    } while (b >= 0x1f);
    lat += result & 1 ? ~(result >> 1) : result >> 1;
    result = 1;
    shift = 0;
    do {
      b = encoded.charCodeAt(index++) - 63 - 1;
      result += b << shift;
      shift += 5;
    } while (b >= 0x1f);
    lon += result & 1 ? ~(result >> 1) : result >> 1;
    coords.push({ lat: lat / factor, lon: lon / factor });
  }
  return coords;
}

/**
 * Ruta peatonal real con Valhalla. Es el motor por defecto sin clave: el
 * servidor público de OSM o una instancia propia (`VALHALLA_URL`).
 *
 * `type: "wheelchair"` activa los ajustes de silla de ruedas de Valhalla
 * (distancia, velocidad y penalización de escalones).
 */
export async function planificarRutaValhalla({
  from,
  to,
  modo,
  polygons,
  cortesEvitados,
}: ValhallaOptions): Promise<RutaPlan | null> {
  if (Date.now() < valhallaCaidoHasta) return null;
  const url = process.env.VALHALLA_URL ?? "https://valhalla1.openstreetmap.de/route";

  const body: Record<string, unknown> = {
    locations: [
      { lat: from.lat, lon: from.lon },
      { lat: to.lat, lon: to.lon },
    ],
    costing: "pedestrian",
    costing_options: {
      pedestrian:
        modo === "silla-ruedas"
          ? {
              type: "wheelchair",
              step_penalty: 7200,
              use_hills: 0.8,
              use_ferry: 0,
              use_living_streets: 0.6,
            }
          : {
              type: "foot",
              step_penalty: 600,
              use_hills: 0.35,
              use_ferry: 0,
              use_living_streets: 0.6,
            },
    },
    shape_format: "polyline6",
    directions_options: { units: "kilometers", language: "es-ES" },
    // Valhalla espera una lista de anillos y limita el total a 100 vértices.
    ...(polygons.length > 0
      ? { exclude_polygons: anillosParaValhalla(polygons, from, to) }
      : {}),
  };

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) {
      if (process.env.NODE_ENV !== "production") {
        const detalle = await response.text().catch(() => "");
        registrar("routing.valhalla.http_error", "warn", { status: response.status, detalle: detalle.slice(0, 200) });
      }
      return null;
    }

    const json = (await response.json()) as ValhallaResponse;
    const trip = json.trip;
    if (!trip?.legs?.length) return null;

    const puntos: LatLng[] = [];
    for (const leg of trip.legs) {
      if (!leg.shape) continue;
      const decoded = decodePolyline(leg.shape);
      for (const punto of decoded) {
        const last = puntos[puntos.length - 1];
        if (last && Math.abs(last.lat - punto.lat) < 1e-7 && Math.abs(last.lon - punto.lon) < 1e-7) {
          continue;
        }
        puntos.push(punto);
      }
    }
    if (puntos.length < 2) return null;

    const maneuvers = trip.legs.flatMap((leg) => leg.maneuvers ?? []);
    const pasos: PasoRuta[] = maneuvers.map((maneuver) => ({
      instruccion: maneuver.instruction ?? "Continúa",
      distanciaM: Math.round((maneuver.length ?? 0) * 1000),
      minutos: Math.max(1, Math.round((maneuver.time ?? 0) / 60)),
      calle: maneuver.street_names?.[0],
    }));
    const calles = Array.from(
      new Set(
        maneuvers
          .flatMap((maneuver) => maneuver.street_names ?? [])
          .map((calle) => calle.trim())
          .filter(Boolean),
      ),
    );

    const distancia = trip.summary?.length
      ? Math.round(trip.summary.length * 1000)
      : Math.round(pathLengthM(puntos));
    const minutos = trip.summary?.time
      ? Math.max(1, Math.ceil(trip.summary.time / 60))
      : Math.max(1, Math.ceil(distancia / 75));

    return {
      from,
      to,
      puntos,
      distanciaM: distancia,
      minutos,
      calles,
      cortesEvitados,
      cruzaCortes: false,
      avisos: [
        modo === "silla-ruedas"
          ? "Ruta accesible calculada con Valhalla (perfil peatonal para silla de ruedas)."
          : "Ruta calculada con Valhalla sobre el callejero de OpenStreetMap.",
      ],
      proveedor: "valhalla",
      pasos,
    };
  } catch {
    valhallaCaidoHasta = Date.now() + 60_000;
    return null;
  }
}
