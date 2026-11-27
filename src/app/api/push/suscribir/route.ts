import { NextResponse } from "next/server";
import { ipDe } from "@/lib/rate-limit";
import { permitirPeticion } from "@/lib/routing/rate-limit";
import { eliminarSuscripcion, guardarSuscripcion } from "@/lib/push/store";
import { clavesPushValidas, endpointPushValido } from "@/lib/push/endpoint";

export const runtime = "nodejs";

interface Body {
  subscription?: {
    endpoint?: unknown;
    keys?: { p256dh?: unknown; auth?: unknown };
  };
  favoritos?: unknown;
  leadMinutes?: unknown;
  quietHours?: unknown;
}

function esTexto(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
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
  const quietHours = esTexto(body?.quietHours) ? body.quietHours : null;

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

  const body = (await request.json().catch(() => null)) as { endpoint?: unknown } | null;
  if (!endpointPushValido(body?.endpoint)) {
    return NextResponse.json({ error: "Endpoint no válido." }, { status: 400 });
  }
  await eliminarSuscripcion(body.endpoint);
  return NextResponse.json({ ok: true });
}
