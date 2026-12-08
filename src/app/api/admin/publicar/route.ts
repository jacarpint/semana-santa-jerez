import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { publicarTemporada } from "@/lib/db/publish";
import { ipDe, permitir } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Compara el secreto en tiempo constante y sin filtrar su longitud. */
function secretoCoincide(esperado: string, recibido: string): boolean {
  const a = Buffer.from(esperado);
  const b = Buffer.from(recibido);
  return a.length === b.length && timingSafeEqual(a, b);
}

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
  const ip = ipDe(request);
  if (!permitir(`publicar:${ip}`, 10, 60_000)) {
    return NextResponse.json({ error: "Demasiadas peticiones." }, { status: 429 });
  }

  const secret = process.env.ADMIN_PUBLISH_SECRET;
  const provided = request.headers.get("x-carrera-secret")?.trim();
  const porSecreto = Boolean(secret && provided && secretoCoincide(secret, provided));

  let session = porSecreto ? { email: "publicador-automatico" } : await getSession();

  // Si la autenticación viene de la cookie, exigir mismo origen: la cookie es
  // SameSite=Lax, pero no queremos depender solo de eso en un endpoint que
  // escribe datos. El secreto de cron no necesita esta comprobación.
  if (session && !porSecreto) {
    const origen = request.headers.get("origin");
    const host = request.headers.get("host");
    if (origen && host) {
      try {
        if (new URL(origen).host !== host) session = null;
      } catch {
        session = null;
      }
    }
  }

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
