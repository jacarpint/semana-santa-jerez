import { NextResponse } from "next/server";
import { NotificacionesSchema, validarRespuesta } from "@/lib/api/contracts";
import { getNotificaciones } from "@/lib/notifications/engine";
import { getWeather } from "@/lib/weather";
import { getCofradiasRuntime } from "@/lib/data/runtime";
import { resolverMomento } from "@/lib/api/momento";
import { ipDe, permitir } from "@/lib/rate-limit";
import { registrar } from "@/lib/log";

export const runtime = "nodejs";

interface Body {
  favoritos?: unknown;
  when?: unknown;
  /** En simulación, día y hora de pared en Jerez. */
  day?: unknown;
  time?: unknown;
  mode?: unknown;
}

/** Tope de cuerpo y de favoritas: el dataset tiene 46 hermandades. */
const MAX_BODY_BYTES = 8_000;
const MAX_FAVORITOS = 46;
const MAX_SLUG = 80;

/**
 * Avisos in-app calculados en servidor: el cliente solo envía sus favoritas y
 * el reloj efectivo. Así el bundle del navegador no incluye todo `cofradias.ts`
 * y el mismo motor servirá para Web Push.
 */
export async function POST(request: Request): Promise<NextResponse> {
  const ip = ipDe(request);
  if (!permitir(`notificaciones:${ip}`, 60, 60_000)) {
    return NextResponse.json({ error: "Demasiadas peticiones." }, { status: 429 });
  }

  const declarado = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(declarado) && declarado > MAX_BODY_BYTES) {
    return NextResponse.json({ error: "Cuerpo demasiado grande." }, { status: 413 });
  }

  const crudo = await request.text().catch(() => "");
  if (crudo.length > MAX_BODY_BYTES) {
    return NextResponse.json({ error: "Cuerpo demasiado grande." }, { status: 413 });
  }
  let body: Body | null = null;
  try {
    body = crudo ? (JSON.parse(crudo) as Body) : null;
  } catch {
    body = null;
  }

  const favoritos = Array.isArray(body?.favoritos)
    ? [
        ...new Set(
          body.favoritos
            .filter((item): item is string => typeof item === "string")
            .map((item) => item.trim())
            .filter((item) => item.length > 0 && item.length <= MAX_SLUG),
        ),
      ].slice(0, MAX_FAVORITOS)
    : [];
  if (favoritos.length === 0) return NextResponse.json([]);

  const now = resolverMomento(body);
  const weather = await getWeather();
  const cofradias = await getCofradiasRuntime();
  const notificaciones = getNotificaciones({ now, favoritos, weather, cofradias });

  const validado = validarRespuesta(NotificacionesSchema, notificaciones);
  if (!validado.ok) {
    // El motor es puro y el contrato está fijado: un fallo aquí es un bug, no
    // una petición mal formada. Se responde 500 y se deja rastro con la ruta.
    registrar("api.notificaciones.respuesta_invalida", "error", { detalle: validado.detalle });
    return NextResponse.json(
      { error: "respuesta_invalida" },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    );
  }

  return NextResponse.json(validado.datos, { headers: { "Cache-Control": "no-store" } });
}
