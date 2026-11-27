import { NextResponse } from "next/server";
import { comprobarSalud } from "@/lib/salud";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /api/salud — sonda de salud para Docker, cron y monitorización.
 *
 * Responde 200 si la base, el esquema, el snapshot y la configuración de push
 * están en orden, y 503 con la lista de problemas si algo impide servir la app.
 * Es pública a propósito (un `HEALTHCHECK` no puede autenticarse) y no expone
 * rutas, secretos ni datos de usuarios.
 */
export async function GET(): Promise<NextResponse> {
  const estado = await comprobarSalud();
  return NextResponse.json(estado, {
    status: estado.ok ? 200 : 503,
    headers: {
      "Cache-Control": "no-store",
      "Access-Control-Allow-Origin": "*",
    },
  });
}
