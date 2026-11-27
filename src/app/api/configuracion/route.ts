import { NextResponse } from "next/server";
import { getAjustes } from "@/lib/db/ajustes";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Configuración pública que necesita el cliente (mapa y rutas).
 * Los valores se editan en `/admin/ajustes` y se guardan en PGlite.
 */
export async function GET(): Promise<NextResponse> {
  const ajustes = await getAjustes();
  return NextResponse.json(ajustes, { headers: { "Cache-Control": "no-store" } });
}
