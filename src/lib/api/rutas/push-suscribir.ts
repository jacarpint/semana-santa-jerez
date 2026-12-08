import { NextResponse } from "next/server";
import { ipDe } from "@/lib/rate-limit";
import { permitirPeticion } from "@/lib/routing/rate-limit";
import { eliminarSuscripcion, guardarSuscripcion, obtenerSuscripcionPorEndpoint } from "@/lib/push/store";
import { clavesPushValidas, endpointPushValido } from "@/lib/push/endpoint";
import { authCoincide } from "@/lib/push/ownership";

export const runtime = "nodejs";

const FRANJA_SILENCIO = /^([01]\d|2[0-3]):[0-5]\d-([01]\d|2[0-3]):[0-5]\d$/;

interface Body {
  subscription?: {
    endpoint?: unknown;
    keys?: { p256dh?: unknown; auth?: unknown };
  };
  favoritos?: unknown;
  leadMinutes?: unknown;
  quietHours?: unknown;
}

export async function POST(request: Request): Promise<NextResponse> {
  const ip = ipDe(request);
  if (!permitirPeticion(`push:${ip}`)) {
    return NextResponse.json({ error: "Demasiadas peticiones." }, { status: 429 });
  }

  const body = (await request.json().catch(() => null)) as Body | null;
  const subscription = body?.subscription;
  const p256dh = subscription?.keys?.p256dh;
  const auth = subscription?.keys?.auth;
  if (
    !subscription ||
    typeof p256dh !== "string" ||
    typeof auth !== "string" ||
    !endpointPushValido(subscription.endpoint) ||
    !clavesPushValidas(p256dh, auth)
  ) {
    return NextResponse.json(
      { error: "Suscripción no válida: endpoint o claves incorrectos." },
      { status: 400 },
    );
  }

  const favoritos = Array.isArray(body?.favoritos)
    ? body.favoritos.filter((item): item is string => typeof item === "string").slice(0, 46)
    : [];
  const leadMinutes =
    typeof body?.leadMinutes === "number"
      ? Math.min(240, Math.max(5, Math.round(body.leadMinutes)))
      : 60;
  const franja = typeof body?.quietHours === "string" ? body.quietHours.trim() : null;
  if (franja !== null && franja !== "" && !FRANJA_SILENCIO.test(franja)) {
    return NextResponse.json(
      { error: "La franja de no molestar debe tener el formato HH:MM-HH:MM." },
      { status: 400 },
    );
  }
  const quietHours = franja ? franja : null;

  await guardarSuscripcion({
    subscription: {
      endpoint: subscription.endpoint,
      keys: { p256dh, auth },
    },
    favoritos,
    leadMinutes,
    quietHours,
  });

  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request): Promise<NextResponse> {
  const ip = ipDe(request);
  if (!permitirPeticion(`push:${ip}`)) {
    return NextResponse.json({ error: "Demasiadas peticiones." }, { status: 429 });
  }

  const body = (await request.json().catch(() => null)) as
    | { endpoint?: unknown; auth?: unknown }
    | null;
  if (!endpointPushValido(body?.endpoint)) {
    return NextResponse.json({ error: "Endpoint no válido." }, { status: 400 });
  }

  const suscripcion = await obtenerSuscripcionPorEndpoint(body.endpoint);
  if (!suscripcion || !authCoincide(suscripcion.auth, body?.auth)) {
    // Misma respuesta que si no existiera: no confirma qué endpoints están
    // registrados ni permite dar de baja a terceros.
    return NextResponse.json({ error: "Suscripción no registrada." }, { status: 404 });
  }

  await eliminarSuscripcion(body.endpoint);
  return NextResponse.json({ ok: true });
}
