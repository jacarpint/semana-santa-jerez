import { sendNotification } from "web-push";
import { getNotificaciones, type Notificacion } from "@/lib/notifications/engine";
import { getWeather } from "@/lib/weather";
import { getCofradiasRuntime } from "@/lib/data/runtime";
import type { WeatherNow } from "@/lib/types";
import { configurarVapid } from "./vapid";
import { endpointPushValido } from "./endpoint";
import {
  eliminarSuscripcion,
  enviosExistentes,
  limpiarEnviosAntiguos,
  listarSuscripciones,
  marcarEnviada,
  type SuscripcionGuardada,
} from "./store";

export interface PushResult {
  enabled: boolean;
  subscriptions: number;
  sent: number;
  skipped: number;
  errors: number;
}

/**
 * Evita que dos ejecuciones solapadas (scheduler interno y cron externo, o dos
 * peticiones seguidas) lean `yaEnviada` antes de marcar el envío y dupliquen
 * la notificación. Es un cerrojo por proceso: suficiente con una instancia.
 */
let enCurso = false;

/** Envíos simultáneos al servicio push; evita abrir cientos de sockets. */
const CONCURRENCIA = Math.max(1, Number(process.env.PUSH_CONCURRENCIA ?? 8) || 8);

/** Tope de avisos por pasada; el resto queda para el minuto siguiente. */
const MAX_POR_PASADA = Math.max(
  50,
  Number(process.env.PUSH_MAX_POR_PASADA ?? 1000) || 1000,
);

function enHorasSilencio(quietHours: string | null, now: Date): boolean {
  if (!quietHours) return false;
  const match = quietHours.match(/(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})/);
  if (!match) return false;
  const start = Number(match[1]) * 60 + Number(match[2]);
  const end = Number(match[3]) * 60 + Number(match[4]);
  const current = now.getHours() * 60 + now.getMinutes();
  if (start <= end) return current >= start && current < end;
  return current >= start || current < end;
}

/**
 * Envía los avisos push pendientes para todas las suscripciones.
 *
 * Se ejecuta desde `instrumentation.ts` cada minuto (si `PUSH_ENABLED=true`) o
 * desde `/api/push/enviar` con `PUSH_CRON_SECRET` para un cron externo.
 */
export async function enviarPendientes(): Promise<PushResult> {
  if (enCurso) {
    return { enabled: true, subscriptions: 0, sent: 0, skipped: 0, errors: 0 };
  }
  enCurso = true;
  try {
    return await enviarPendientesInterno();
  } finally {
    enCurso = false;
  }
}

async function enviarPendientesInterno(): Promise<PushResult> {
  if (!configurarVapid()) {
    return { enabled: false, subscriptions: 0, sent: 0, skipped: 0, errors: 0 };
  }

  const suscripciones = await listarSuscripciones();
  if (suscripciones.length === 0) {
    return { enabled: true, subscriptions: 0, sent: 0, skipped: 0, errors: 0 };
  }

  let weather: WeatherNow | null = null;
  try {
    weather = await getWeather();
  } catch {
    // Sin meteo se envían igualmente los avisos de hitos.
  }
  const cofradias = await getCofradiasRuntime();

  const now = new Date();
  let skipped = 0;
  let sent = 0;
  let errors = 0;

  // 1. Calcular todas las tareas sin tocar la base ni la red.
  const tareas: Array<{ suscripcion: SuscripcionGuardada; notificacion: Notificacion }> = [];
  for (const suscripcion of suscripciones) {
    if (!endpointPushValido(suscripcion.endpoint)) {
      // Suscripciones antiguas o manipuladas: no se envían y se retiran.
      await eliminarSuscripcion(suscripcion.endpoint).catch(() => {});
      skipped++;
      continue;
    }
    if (suscripcion.cofradias.length === 0) {
      skipped++;
      continue;
    }
    if (enHorasSilencio(suscripcion.quietHours, now)) {
      skipped++;
      continue;
    }

    const notificaciones = getNotificaciones({
      now,
      favoritos: suscripcion.cofradias,
      weather,
      leadMinutes: suscripcion.leadMinutes,
      cofradias,
    });
    for (const notificacion of notificaciones) {
      tareas.push({ suscripcion, notificacion });
    }
  }

  // 2. Una sola consulta en bloque (por lotes de 500) en vez de una por aviso.
  const limitadas = tareas.slice(0, MAX_POR_PASADA);
  const existentes = await enviosExistentes(
    limitadas.map(({ suscripcion, notificacion }) => `${suscripcion.id}:${notificacion.id}`),
  );

  // 3. Enviar con concurrencia acotada. El índice compartido reparte las tareas.
  const eliminadas = new Set<string>();
  let indice = 0;

  const enviarSiguiente = async () => {
    while (indice < limitadas.length) {
      const tarea = limitadas[indice];
      indice++;
      if (!tarea) continue;
      const { suscripcion, notificacion } = tarea;
      if (eliminadas.has(suscripcion.id) || existentes.has(`${suscripcion.id}:${notificacion.id}`)) {
        skipped++;
        continue;
      }
      try {
        await sendNotification(
          {
            endpoint: suscripcion.endpoint,
            keys: { p256dh: suscripcion.p256dh, auth: suscripcion.auth },
          },
          JSON.stringify({
            title: notificacion.titulo,
            body: notificacion.cuerpo,
            url: notificacion.href ?? "/",
          }),
          // Un aviso de "sale en 60 min" no debe llegar días después.
          { TTL: 600 },
        );
        await marcarEnviada(suscripcion.id, notificacion.id);
        sent++;
      } catch (error) {
        const status = (error as { statusCode?: number }).statusCode;
        if (status === 404 || status === 410) {
          eliminadas.add(suscripcion.id);
          await eliminarSuscripcion(suscripcion.endpoint).catch(() => {});
        }
        errors++;
      }
    }
  };

  await Promise.all(
    Array.from({ length: Math.min(CONCURRENCIA, limitadas.length) }, () => enviarSiguiente()),
  );

  await limpiarEnviosAntiguos();
  return {
    enabled: true,
    subscriptions: suscripciones.length,
    sent,
    skipped,
    errors,
  };
}
