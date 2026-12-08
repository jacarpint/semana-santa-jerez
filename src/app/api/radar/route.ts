import { NextResponse } from "next/server";
import type { RadarData, RadarFrame } from "@/lib/weather-layers";

export const dynamic = "force-dynamic";

/**
 * Metadatos del radar público de RainViewer (sin clave).
 *
 * La app no incrusta Windy ni redirige a un sitio externo: este endpoint
 * devuelve los frames y el cliente los pinta como teselas raster en MapLibre.
 * Cache corta: el radar cambia cada pocos minutos.
 */
export async function GET(): Promise<NextResponse> {
  const headers = {
    "Cache-Control": "public, max-age=60, stale-while-revalidate=120",
  } as const;

  try {
    const respuesta = await fetch("https://api.rainviewer.com/public/weather-maps.json", {
      next: { revalidate: 60 },
      signal: AbortSignal.timeout(4000),
    });
    if (!respuesta.ok) throw new Error(`radar ${respuesta.status}`);
    const datos = (await respuesta.json()) as {
      host?: unknown;
      generated?: unknown;
      radar?: {
        past?: { time?: unknown; path?: unknown }[];
        nowcast?: { time?: unknown; path?: unknown }[];
      };
    };

    const aFrame = (item: { time?: unknown; path?: unknown }, tipo: RadarFrame["tipo"]): RadarFrame | null => {
      if (typeof item.time !== "number" || typeof item.path !== "string") return null;
      return { time: item.time, path: item.path, tipo };
    };

    const pasados = (datos.radar?.past ?? [])
      .slice(-6)
      .map((item) => aFrame(item, "pasado"))
      .filter((item): item is RadarFrame => item !== null);
    const nowcast = (datos.radar?.nowcast ?? [])
      .map((item) => aFrame(item, "nowcast"))
      .filter((item): item is RadarFrame => item !== null);

    const cuerpo: RadarData = {
      host: typeof datos.host === "string" ? datos.host : null,
      generated: typeof datos.generated === "number" ? datos.generated : null,
      frames: [...pasados, ...nowcast],
    };
    return NextResponse.json(cuerpo, { headers });
  } catch {
    const vacio: RadarData = { host: null, generated: null, frames: [] };
    return NextResponse.json(vacio, { headers: { "Cache-Control": "no-store" } });
  }
}
