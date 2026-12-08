import { NextResponse } from "next/server";
import { sendNotification } from "web-push";
import { configurarVapid } from "@/lib/push/vapid";
import { obtenerSuscripcionPorEndpoint } from "@/lib/push/store";
import { endpointPushValido } from "@/lib/push/endpoint";
import { authCoincide } from "@/lib/push/ownership";
import { ipDe } from "@/lib/rate-limit";
import { permitirPeticion } from "@/lib/routing/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Envía una notificación de prueba a una suscripción ya guardada.
 *
 * Exige el `auth` de la suscripción: sin él, cualquiera que conociera (o
 * adivinara) un endpoint podría spamear a otra persona. Las respuestas son
 * genéricas para no servir de oráculo de suscripciones.
 */
export async function POST(request: Request): Promise<NextResponse> {
  const ip = ipDe(request);
  if (!permitirPeticion(`push-prueba:${ip}`)) {
    return NextResponse.json({ error: "Demasiadas peticiones." }, { status: 429 });
  }

  const body = (await request.json().catch(() => null)) as
    | { endpoint?: unknown; auth?: unknown }
    | null;
  if (!endpointPushValido(body?.endpoint)) {
    return NextResponse.json({ error: "Falta el endpoint o no es válido." }, { status: 400 });
  }

  if (!configurarVapid()) {
    return NextResponse.json(
      { error: "Web Push no está configurado en este despliegue." },
      { status: 503 },
    );
  }

  const suscripcion = await obtenerSuscripcionPorEndpoint(body.endpoint);
  if (!suscripcion || !authCoincide(suscripcion.auth, body?.auth)) {
    return NextResponse.json({ error: "Suscripción no registrada." }, { status: 404 });
  }

  try {
    await sendNotification(
      {
        endpoint: suscripcion.endpoint,
        keys: { p256dh: suscripcion.p256dh, auth: suscripcion.auth },
      },
      JSON.stringify({
        title: "Prueba de aviso · Carrera Oficial",
        body: "Los avisos push funcionan. Así te llegará la salida de tus cofradías.",
        url: "/plan",
      }),
      { TTL: 120 },
    );
    return NextResponse.json({ ok: true });
  } catch (error) {
    const status = (error as { statusCode?: number }).statusCode;
    return NextResponse.json(
      {
        error:
          status === 404 || status === 410
            ? "La suscripción ha caducado. Desactiva y vuelve a activar los avisos."
            : "El servicio de push ha rechazado la prueba.",
      },
      { status: 502 },
    );
  }
}
