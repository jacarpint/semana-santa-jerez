import { NextResponse } from "next/server";
import {
  RADAR_AEMET_BOUNDS,
  type RadarData,
  type RadarFrame,
} from "@/lib/weather-layers";

export const dynamic = "force-dynamic";

/**
 * Manifiesto del radar observado de AEMET (sin clave).
 *
 * AEMET publica la composición de la península cada 10 minutos (~24 h). Se
 * devuelven los últimos marcos, ordenados, y la URL del proxy propio: la web de
 * AEMET no manda CORS y el navegador no puede leer las imágenes directamente.
 *
 * Aviso: `Elementos` no viene ordenado por fecha en la respuesta de AEMET.
 */
const AEMET = "https://www.aemet.es/es/api-eltiempo/radar";
/** 12 marcos × 10 min = 2 horas de radar observado. */
const MAX_MARCOS = 12;
const FICHERO = /^radw\d{12}_3857\.png$/;

const HEADERS = {
  "Cache-Control": "public, max-age=300, stale-while-revalidate=600",
} as const;

interface AemetElemento {
  Fecha?: unknown;
  "Nombre fichero"?: unknown;
}

function aFrame(elemento: AemetElemento): RadarFrame | null {
  if (typeof elemento.Fecha !== "string" || typeof elemento["Nombre fichero"] !== "string") {
    return null;
  }
  const file = elemento["Nombre fichero"];
  if (!FICHERO.test(file)) return null;
  const time = Date.parse(elemento.Fecha);
  if (!Number.isFinite(time)) return null;
  return { time, file, url: `/api/radar/imagen/${file}` };
}

export async function GET(): Promise<NextResponse> {
  try {
    const respuesta = await fetch(`${AEMET}/timeline/compo/penbal`, {
      next: { revalidate: 300 },
      signal: AbortSignal.timeout(6000),
    });
    if (!respuesta.ok) throw new Error(`radar ${respuesta.status}`);
    const crudo = (await respuesta.json()) as
      | { Elementos?: AemetElemento[] }[]
      | { Elementos?: AemetElemento[] };

    const elementos = (Array.isArray(crudo) ? crudo[0]?.Elementos : crudo.Elementos) ?? [];
    const frames = elementos
      .map(aFrame)
      .filter((frame): frame is RadarFrame => frame !== null)
      .sort((a, b) => a.time - b.time)
      .slice(-MAX_MARCOS);

    if (frames.length === 0) throw new Error("radar sin marcos");

    const cuerpo: RadarData = {
      actualizado: frames[frames.length - 1]!.time,
      fuente: "AEMET",
      frames,
      bounds: RADAR_AEMET_BOUNDS,
    };
    return NextResponse.json(cuerpo, { headers: HEADERS });
  } catch {
    const vacio: RadarData = {
      actualizado: null,
      fuente: null,
      frames: [],
      bounds: RADAR_AEMET_BOUNDS,
    };
    return NextResponse.json(vacio, { headers: { "Cache-Control": "no-store" } });
  }
}
