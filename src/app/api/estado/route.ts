import { NextResponse } from "next/server";
import { getCofradiasRuntime, getRuntimeInfo } from "@/lib/data/runtime";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Estado de los datos que sirve la app.
 *
 * GET /api/estado → { source, version, publishedAt, cofradias, ultimaActualizacion }
 *
 * Útil para monitorización: comprueba si hay una temporada publicada, cuántas
 * fichas se están sirviendo y cuándo se publicó la última versión.
 */
export async function GET(): Promise<NextResponse> {
  const [info, cofradias] = await Promise.all([getRuntimeInfo(), getCofradiasRuntime()]);
  return NextResponse.json(
    {
      source: info.source,
      version: info.version,
      publishedAt: info.publishedAt,
      cofradias: cofradias.length,
      pasos: cofradias.reduce((total, cofradia) => total + cofradia.pasos.length, 0),
      aviso:
        info.source === "published"
          ? "Datos publicados desde el panel de administración."
          : "Datos de demostración: programa oficial 2026 aplicado a 2027.",
    },
    { headers: { "Cache-Control": "no-store", "Access-Control-Allow-Origin": "*" } },
  );
}
