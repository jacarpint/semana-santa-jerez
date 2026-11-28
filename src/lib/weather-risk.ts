import type { Cofradia, WeatherHour, WeatherNow } from "./types";
import { getVentana } from "./horario";

export type NivelRiesgo = "bajo" | "medio" | "alto" | "extremo";

export interface RiesgoCofradia {
  nivel: NivelRiesgo;
  probMax: number;
  mmMax: number;
  rachasMax: number;
  ventanaSeca: { desde: string; hasta: string } | null;
  resumen: string;
  detalle: string;
}

export interface RiesgoDia {
  nivel: NivelRiesgo;
  probMax: number;
  mmMax: number;
  vientoMax: number;
}

export const NIVEL_INFO: Record<
  NivelRiesgo,
  { label: string; tone: "green" | "gold" | "wine" | "outline"; color: string }
> = {
  bajo: { label: "Bajo", tone: "green", color: "text-emerald-200" },
  medio: { label: "Medio", tone: "gold", color: "text-gold-200" },
  alto: { label: "Alto", tone: "wine", color: "text-orange-200" },
  extremo: { label: "Extremo", tone: "wine", color: "text-red-200" },
};

function nivelDe(probMax: number, mmMax: number, rachasMax: number, tormenta: boolean): NivelRiesgo {
  if (tormenta || probMax >= 80 || mmMax >= 3 || rachasMax >= 70) return "extremo";
  if (probMax >= 60 || mmMax >= 1 || rachasMax >= 50) return "alto";
  if (probMax >= 30 || mmMax >= 0.2 || rachasMax >= 35) return "medio";
  return "bajo";
}

function horaDate(hora: WeatherHour): Date {
  const [h, m] = hora.hora.split(":").map(Number);
  const date = new Date(`${hora.fecha}T00:00:00`);
  date.setHours(h, m, 0, 0);
  return date;
}

function horasDeVentana(
  cofradia: Pick<Cofradia, "dia" | "horario">,
  weather: WeatherNow,
): WeatherHour[] {
  const ventana = getVentana(cofradia);
  return weather.horas.filter((hora) => {
    const date = horaDate(hora);
    return date >= ventana.salida && date <= ventana.recogida;
  });
}

function ventanaSeca(horas: WeatherHour[]): { desde: string; hasta: string } | null {
  let best: WeatherHour[] = [];
  let run: WeatherHour[] = [];
  for (const hora of horas) {
    if (hora.lluviaProb < 30 && hora.lluviaMm < 0.1) {
      run.push(hora);
    } else {
      if (run.length > best.length) best = run;
      run = [];
    }
  }
  if (run.length > best.length) best = run;
  if (best.length < 2) return null;
  return { desde: best[0].hora, hasta: best[best.length - 1].hora };
}

/**
 * Riesgo de lluvia para la ventana real de una cofradía.
 *
 * Devuelve null si la fecha de la cofradía no entra en el horizonte del
 * pronóstico (por ejemplo, en modo demostración con datos de 2027 y una
 * previsión real de 2026). La UI debe decirlo así, sin inventar.
 */
export function getRiesgoCofradia(
  cofradia: Pick<Cofradia, "dia" | "horario">,
  weather: WeatherNow,
): RiesgoCofradia | null {
  const horas = horasDeVentana(cofradia, weather);
  if (horas.length === 0) return null;

  const probMax = Math.max(...horas.map((hora) => hora.lluviaProb));
  const mmMax = Math.max(...horas.map((hora) => hora.lluviaMm));
  const rachasMax = Math.max(...horas.map((hora) => hora.rachas));
  const tormenta = horas.some((hora) => hora.codigo >= 95);
  const nivel = nivelDe(probMax, mmMax, rachasMax, tormenta);
  const seca = ventanaSeca(horas);

  const resumen =
    nivel === "bajo"
      ? "Sin riesgo relevante de lluvia en la ventana de la cofradía."
      : nivel === "medio"
        ? "Puede llover durante la salida o la recogida; conviene llevar chubasquero."
        : nivel === "alto"
          ? "Lluvia probable: las hermandades pueden retrasar o suspender la estación de penitencia."
          : "Riesgo alto de suspensión por lluvia o tormenta.";

  const detalle = [
    `Probabilidad máxima ${probMax} %`,
    `hasta ${mmMax.toFixed(1)} mm/h`,
    `rachas de ${rachasMax} km/h`,
    seca ? `ventana más seca ${seca.desde}–${seca.hasta}` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return { nivel, probMax, mmMax, rachasMax, ventanaSeca: seca, resumen, detalle };
}

/** Riesgo agregado de un día completo (para el semáforo de la semana). */
export function getRiesgoDia(fecha: string, weather: WeatherNow): RiesgoDia | null {
  const horas = weather.horas.filter((hora) => hora.fecha === fecha);
  if (horas.length === 0) return null;
  const probMax = Math.max(...horas.map((hora) => hora.lluviaProb));
  const mmMax = Math.max(...horas.map((hora) => hora.lluviaMm));
  const vientoMax = Math.max(...horas.map((hora) => hora.rachas));
  const tormenta = horas.some((hora) => hora.codigo >= 95);
  return { nivel: nivelDe(probMax, mmMax, vientoMax, tormenta), probMax, mmMax, vientoMax };
}
