import { NextResponse } from "next/server";
import { getCortesActivos } from "@/lib/cortes";
import { getCofradiasRuntime } from "@/lib/data/runtime";
import { cortesConTrazado } from "@/lib/data/streets";
import { getAjustes } from "@/lib/db/ajustes";
import { dayIdOfDate } from "@/lib/demo-clock";
import { resolverMomento } from "@/lib/api/momento";
import { getPasosPorPunto } from "@/lib/live/tiempo-paso";
import { planificarRuta } from "@/lib/routing";
import { getCachedRoute, routeCacheKey, setCachedRoute } from "@/lib/routing/cache";
import {
  distanciaAPoligono,
  poligonosDeCortes,
  puntoEnPoligonos,
  type MultiPolygonCoordinates,
} from "@/lib/routing/closures";
import { planificarRutaORS } from "@/lib/routing/ors";
import { planificarRutaValhalla } from "@/lib/routing/valhalla";
import { permitirPeticion, permitirPeticionGlobal } from "@/lib/routing/rate-limit";
import { ipDe } from "@/lib/rate-limit";
import type { Cofradia, LatLng, ModoRuta, PasoCercaDestino, RutaPlan } from "@/lib/types";

export const runtime = "nodejs";

interface RutaRequestBody {
  from?: LatLng;
  to?: LatLng;
  when?: string;
  /** En simulación, día y hora de pared en Jerez. */
  day?: string;
  time?: string;
  mode?: "real" | "simulado";
  modo?: ModoRuta;
}

function esCoordenada(value: unknown): value is LatLng {
  if (!value || typeof value !== "object") return false;
  const punto = value as LatLng;
  return (
    Number.isFinite(punto.lat) &&
    Number.isFinite(punto.lon) &&
    Math.abs(punto.lat) <= 90 &&
    Math.abs(punto.lon) <= 180
  );
}

/**
 * Cofradías que pasan a menos de 55 m del destino. Se calcula en servidor
 * para no enviar al navegador la geometría de los 46 recorridos.
 */
function pasosCercaDelDestino(
  to: LatLng,
  fecha: Date,
  cofradias: readonly Cofradia[],
): PasoCercaDestino[] {
  const dia = dayIdOfDate(fecha);
  return getPasosPorPunto(cofradias.filter((c) => c.dia === dia), to, fecha)
    .filter((paso) => !paso.yaPasado)
    .slice(0, 3)
    .map((paso) => ({
      cofradia: {
        id: paso.cofradia.id,
        slug: paso.cofradia.slug,
        nombreCorto: paso.cofradia.nombreCorto,
        emblema: paso.cofradia.emblema,
        tunica: paso.cofradia.colores.tunica,
        acento: paso.cofradia.colores.acento,
      },
      distanciaM: Math.round(paso.distanciaM),
      lugar: paso.lugar,
      cabeza: paso.cabeza.toISOString(),
      cola: paso.cola.toISOString(),
      minutosParaCabeza: paso.minutosParaCabeza,
      minutosParaCola: paso.minutosParaCola,
      pasandoAhora: paso.pasandoAhora,
      yaPasado: paso.yaPasado,
      duracionCortejoMin: paso.duracionCortejoMin,
    }));
}

export async function POST(request: Request): Promise<NextResponse> {
  const ip = ipDe(request);
  if (!permitirPeticion(ip) || !permitirPeticionGlobal()) {
    return NextResponse.json(
      { error: "Demasiadas peticiones. Espera un minuto y vuelve a intentarlo." },
      { status: 429 },
    );
  }

  const body = (await request.json().catch(() => null)) as RutaRequestBody | null;
  if (!body || !esCoordenada(body.from) || !esCoordenada(body.to)) {
    return NextResponse.json({ error: "Origen o destino no válidos." }, { status: 400 });
  }

  const from = body.from;
  const to = body.to;
  const modo: ModoRuta = body.modo === "silla-ruedas" ? "silla-ruedas" : "peatonal";
  // En simulación se interpreta day+time en Europe/Madrid; en directo, `when`.
  const fecha = resolverMomento(body);
  // Una fecha disparatada (años de diferencia) genera cortes irreales y trabajo
  // inútil en los proveedores externos: se acota a ±1 año.
  const unAnio = 365 * 24 * 60 * 60 * 1000;
  if (Math.abs(fecha.getTime() - Date.now()) > unAnio) {
    return NextResponse.json({ error: "La fecha de la ruta no es válida." }, { status: 400 });
  }

  const { margenCorteMin } = await getAjustes();
  const cofradias = await getCofradiasRuntime();
  const cortes = getCortesActivos(fecha, cofradias, margenCorteMin);
  const cortesKey = cortes
    .map((corte) => `${corte.id}:${corte.edgeIds.length}`)
    .sort()
    .join("|");
  const cacheKey = routeCacheKey({ from, to, when: fecha, modo, cortesKey });
  const cached = getCachedRoute(cacheKey);
  if (cached) {
    return NextResponse.json(cached, { headers: { "Cache-Control": "no-store" } });
  }

  // ORS es preferente si hay clave (mejor perfil wheelchair); Valhalla es el
  // motor real sin clave. El grafo local queda como último recurso.
  const intentar = async (polygons: MultiPolygonCoordinates, cortesEvitados: number) => {
    const ors = await planificarRutaORS({ from, to, modo, polygons, cortesEvitados });
    if (ors) return ors;
    return planificarRutaValhalla({ from, to, modo, polygons, cortesEvitados });
  };

  const polygons = poligonosDeCortes(cortes);
  // Si el origen o el destino caen dentro de un corte (p. ej. la Catedral
  // durante la carrera), se permite el acceso final retirando esos polígonos.
  const cercaDelExtremo = (punto: typeof from, polygon: MultiPolygonCoordinates[number]) =>
    puntoEnPoligonos(punto, [polygon]) || distanciaAPoligono(punto, polygon) < 25;
  const filtrarAccesibles = (lista: MultiPolygonCoordinates) =>
    lista.filter(
      (polygon) => !cercaDelExtremo(from, polygon) && !cercaDelExtremo(to, polygon),
    );
  const polygonsAccesibles = filtrarAccesibles(polygons);
  const accesoCondicionado = polygonsAccesibles.length < polygons.length;
  let plan = await intentar(polygonsAccesibles, cortes.length);
  if (plan && accesoCondicionado) {
    plan.avisos = [
      "El origen o el destino está dentro de una zona cortada: se permite el último tramo de acceso.",
      ...plan.avisos,
    ];
  }

  if (!plan) {
    const fijos = cortes.filter((corte) => corte.fijo);
    const fixedPolygons = filtrarAccesibles(poligonosDeCortes(fijos));
    plan = await intentar(fixedPolygons, fijos.length);
    if (plan) {
      plan.avisos = [
        "No había ruta con todos los cortes; se han evitado los cortes fijos.",
        ...plan.avisos,
      ];
    }
  }

  if (!plan) {
    plan = await intentar([], 0);
    if (plan) {
      plan.cruzaCortes = cortes.length > 0;
      plan.avisos = [
        "Ruta calculada sin evitar cortes: la zona está muy condicionada.",
        ...plan.avisos,
      ];
    }
  }

  if (plan) {
    if (plan.cortesEvitados > 0) {
      plan.avisos = [
        `Se han evitado ${plan.cortesEvitados} zonas cortadas.`,
        ...plan.avisos,
      ];
    }
    plan = {
      ...plan,
      cortes: cortesConTrazado(cortes),
      cerca: pasosCercaDelDestino(to, fecha, cofradias),
      margenCorteMin,
    };
    setCachedRoute(cacheKey, plan);
    return NextResponse.json(plan, { headers: { "Cache-Control": "no-store" } });
  }

  // Fallback: grafo peatonal local, etiquetado como ruta simplificada.
  const local = planificarRuta({ from, to, when: fecha, modo, margenCorteMin, cofradias });
  if (!local) {
    return NextResponse.json(
      { error: "No se ha encontrado una ruta practicable entre esos puntos." },
      { status: 404 },
    );
  }

  const fallback: RutaPlan = {
    ...local,
    proveedor: "local",
    avisos: [
      "Ruta simplificada: no se ha podido contactar con el motor de rutas real (ORS/Valhalla).",
      ...local.avisos,
    ],
    cortes: cortesConTrazado(cortes),
    cerca: pasosCercaDelDestino(to, fecha, cofradias),
    margenCorteMin,
  };
  setCachedRoute(cacheKey, fallback);
  return NextResponse.json(fallback, { headers: { "Cache-Control": "no-store" } });
}
