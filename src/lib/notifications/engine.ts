import { getCofradia } from "@/lib/data/cofradias";
import { getVentana } from "@/lib/horario";
import { getRiesgoCofradia } from "@/lib/weather-risk";
import type { Cofradia, WeatherNow } from "@/lib/types";

export type TipoNotificacion =
  | "salida"
  | "carrera"
  | "estacion"
  | "recogida"
  | "lluvia"
  | "corte"
  | "retraso";

export interface Notificacion {
  id: string;
  tipo: TipoNotificacion;
  titulo: string;
  cuerpo: string;
  prioridad: "alta" | "media" | "baja";
  fecha: string;
  cofradiaSlug?: string;
  href?: string;
}

interface Options {
  now: Date;
  favoritos: readonly string[];
  weather: WeatherNow | null;
  /** Minutos de antelación para los avisos de hitos. Por defecto, 60. */
  leadMinutes?: number;
  /** Dataset publicado; si falta, se usa el generado. */
  cofradias?: readonly Cofradia[];
}

/**
 * Motor de avisos in-app. No envía nada: calcula los avisos próximos a partir
 * del reloj efectivo de la app y de las cofradías guardadas en "Mi plan".
 *
 * El mismo contrato servirá para Web Push cuando haya backend: solo habrá que
 * persistir las suscripciones y enviar estos objetos.
 */
export function getNotificaciones({
  now,
  favoritos,
  weather,
  leadMinutes = 60,
  cofradias,
}: Options): Notificacion[] {
  const out: Notificacion[] = [];
  const vistos = new Set<string>();

  for (const slug of favoritos) {
    const cofradia = cofradias?.find((c) => c.slug === slug || c.id === slug) ?? getCofradia(slug);
    if (!cofradia) continue;
    const ventana = getVentana(cofradia);

    const eventos: { tipo: TipoNotificacion; titulo: string; cuerpo: string; fecha: Date }[] = [
      {
        tipo: "salida",
        titulo: `${cofradia.nombreCorto} sale a la calle`,
        cuerpo: `Cruz de guía desde ${cofradia.templo}. El último paso sale a las ${cofradia.horario.salidaUltimoPaso}.`,
        fecha: ventana.salida,
      },
      {
        tipo: "carrera",
        titulo: `${cofradia.nombreCorto} entra en carrera oficial`,
        cuerpo: "Plaza Aladro. A partir de aquí empieza el recorrido oficial.",
        fecha: ventana.carreraInicio,
      },
      {
        tipo: "estacion",
        titulo: `${cofradia.nombreCorto} en estación de penitencia`,
        cuerpo: "La cruz de guía llega a la Catedral.",
        fecha: ventana.estacion,
      },
      {
        tipo: "recogida",
        titulo: `Recogida de ${cofradia.nombreCorto}`,
        cuerpo: `El último paso entra en ${cofradia.templo}.`,
        fecha: ventana.recogida,
      },
    ];

    for (const evento of eventos) {
      const minutos = Math.round((evento.fecha.getTime() - now.getTime()) / 60_000);
      if (minutos < 0 || minutos > leadMinutes) continue;
      const id = `${slug}-${evento.tipo}-${evento.fecha.getTime()}`;
      if (vistos.has(id)) continue;
      vistos.add(id);
      out.push({
        id,
        tipo: evento.tipo,
        titulo: evento.titulo,
        cuerpo: `${evento.cuerpo} ${minutos <= 1 ? "Ahora." : `En ${minutos} min.`}`,
        prioridad: minutos <= 30 ? "alta" : "media",
        fecha: evento.fecha.toISOString(),
        cofradiaSlug: slug,
        href: `/cofradias/${slug}`,
      });
    }

    if (weather) {
      const riesgo = getRiesgoCofradia(cofradia, weather);
      if (riesgo && (riesgo.nivel === "alto" || riesgo.nivel === "extremo")) {
        const minutos = Math.round((ventana.salida.getTime() - now.getTime()) / 60_000);
        if (minutos >= 0 && minutos <= 24 * 60) {
          const id = `${slug}-lluvia-${ventana.salida.toISOString().slice(0, 10)}`;
          if (!vistos.has(id)) {
            vistos.add(id);
            out.push({
              id,
              tipo: "lluvia",
              titulo: `Lluvia en la ventana de ${cofradia.nombreCorto}`,
              cuerpo: `${riesgo.resumen} ${riesgo.detalle}`,
              prioridad: "alta",
              fecha: ventana.salida.toISOString(),
              cofradiaSlug: slug,
              href: `/cofradias/${slug}`,
            });
          }
        }
      }
    }
  }

  return out
    .sort((a, b) => {
      const prioridad = (a.prioridad === "alta" ? 0 : 1) - (b.prioridad === "alta" ? 0 : 1);
      if (prioridad !== 0) return prioridad;
      return new Date(a.fecha).getTime() - new Date(b.fecha).getTime();
    })
    .slice(0, 12);
}
