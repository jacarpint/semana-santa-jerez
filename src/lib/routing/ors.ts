import type { LatLng, ModoRuta, PasoRuta, RutaPlan } from "@/lib/types";
import { pathLengthM } from "@/lib/geo";
import type { MultiPolygonCoordinates } from "./closures";

interface OrsStep {
  instruction?: string;
  name?: string;
  distance?: number;
  duration?: number;
}

interface OrsResponse {
  features?: {
    geometry?: { coordinates?: [number, number][] };
    properties?: {
      summary?: { distance?: number; duration?: number };
      segments?: { steps?: OrsStep[] }[];
    };
  }[];
  error?: { message?: string };
}

export interface OrsOptions {
  from: LatLng;
  to: LatLng;
  modo: ModoRuta;
  polygons: MultiPolygonCoordinates;
  cortesEvitados: number;
}

/**
 * Calcula una ruta peatonal real con OpenRouteService.
 *
 * - `foot-walking` para el modo normal.
 * - `wheelchair` para silla de ruedas, con restricciones de pendiente,
 *   bordillo y firme.
 * - `avoid_polygons` para la carrera oficial y los corredores de cortejo.
 *
 * Devuelve null si no hay clave, si ORS no responde o si no encuentra ruta;
 * el llamador decide si reintenta con menos cortes o usa el grafo local.
 */
export async function planificarRutaORS({
  from,
  to,
  modo,
  polygons,
  cortesEvitados,
}: OrsOptions): Promise<RutaPlan | null> {
  const apiKey = process.env.ORS_API_KEY;
  const baseUrl = (process.env.ORS_BASE_URL ?? "https://api.openrouteservice.org").replace(
    /\/$/,
    "",
  );
  // ORS hosted exige clave; una instancia propia puede funcionar sin ella.
  if (!apiKey && baseUrl === "https://api.openrouteservice.org") return null;

  const profile = modo === "silla-ruedas" ? "wheelchair" : "foot-walking";
  const url = `${baseUrl}/v2/directions/${profile}/geojson`;

  const options: Record<string, unknown> = {
    avoid_features: modo === "silla-ruedas" ? ["steps", "ferries"] : ["ferries"],
    ...(polygons.length > 0
      ? { avoid_polygons: { type: "MultiPolygon", coordinates: polygons } }
      : {}),
    ...(modo === "silla-ruedas"
      ? {
          profile_params: {
            restrictions: {
              surface_type: "cobblestone:flattened",
              track_type: "grade1",
              smoothness_type: "good",
              maximum_sloped_kerb: 0.06,
              maximum_incline: 6,
            },
          },
        }
      : {}),
  };

  const body: Record<string, unknown> = {
    coordinates: [
      [from.lon, from.lat],
      [to.lon, to.lat],
    ],
    instructions: true,
    language: "es",
    elevation: true,
    options,
  };

  const enviar = (payload: Record<string, unknown>) =>
    fetch(url, {
      method: "POST",
      headers: {
        ...(apiKey ? { Authorization: apiKey } : {}),
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(10_000),
    });

  try {
    let response = await enviar(body);
    if (!response.ok && response.status === 400) {
      // Algunas instancias antiguas no aceptan `language`; se reintenta sin él.
      const { language: _language, ...sinIdioma } = body;
      response = await enviar(sinIdioma);
    }
    if (!response.ok) return null;

    const json = (await response.json()) as OrsResponse;
    const feature = json.features?.[0];
    const coordinates = feature?.geometry?.coordinates;
    if (!coordinates || coordinates.length < 2) return null;

    const puntos: LatLng[] = coordinates.map(([lon, lat]) => ({ lat, lon }));
    const summary = feature?.properties?.summary;
    const steps = feature?.properties?.segments?.[0]?.steps ?? [];
    const pasos: PasoRuta[] = steps.map((step) => ({
      instruccion: step.instruction ?? "Continúa",
      distanciaM: Math.round(step.distance ?? 0),
      minutos: Math.max(1, Math.round((step.duration ?? 0) / 60)),
      calle: step.name || undefined,
    }));

    const calles = Array.from(
      new Set(steps.map((step) => step.name?.trim()).filter((name): name is string => Boolean(name))),
    );

    return {
      from,
      to,
      puntos,
      distanciaM: Math.round(summary?.distance ?? pathLengthM(puntos)),
      minutos: Math.max(1, Math.ceil((summary?.duration ?? 0) / 60)),
      calles,
      cortesEvitados,
      cruzaCortes: false,
      avisos: [
        modo === "silla-ruedas"
          ? "Ruta accesible calculada con ORS (perfil silla de ruedas)."
          : "Ruta calculada con ORS sobre el callejero de OpenStreetMap.",
      ],
      proveedor: "ors",
      pasos,
    };
  } catch {
    return null;
  }
}
