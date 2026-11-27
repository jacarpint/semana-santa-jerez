import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { publicarTemporada } from "@/lib/db/publish";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Publica la temporada desde un script, un cron o el propio panel.
 *
 * - Sesión de administrador (cookie), o
 * - cabecera `x-carrera-secret` igual a `ADMIN_PUBLISH_SECRET`.
 *
 * Ejemplo:
 *   curl -X POST http://localhost:3000/api/admin/publicar \
 *     -H "x-carrera-secret: $ADMIN_PUBLISH_SECRET" \
 *     -H "content-type: application/json" \
 *     -d '{"nota":"horarios revisados"}'
 *
 * Los cambios se sirven en la siguiente petición, sin reconstruir la app.
 */
export async function POST(request: Request): Promise<NextResponse> {
  const secret = process.env.ADMIN_PUBLISH_SECRET;
  const provided = request.headers.get("x-carrera-secret");
  const session = secret && provided === secret ? { email: "publicador-automatico" } : await getSession();

  if (!session) {
    return NextResponse.json({ error: "no_autorizado" }, { status: 401 });
  }

  let nota: string | undefined;
  try {
    const body = (await request.json()) as { nota?: unknown } | null;
    if (body && typeof body.nota === "string") nota = body.nota.trim() || undefined;
  } catch {
    // Sin cuerpo o cuerpo no JSON: publicar sin nota.
  }

  try {
    const resultado = await publicarTemporada(session.email, nota);
    return NextResponse.json({ ok: true, ...resultado });
  } catch (error) {
    const mensaje = error instanceof Error ? error.message : "Error desconocido";
    return NextResponse.json({ ok: false, error: mensaje }, { status: 500 });
  }
}
