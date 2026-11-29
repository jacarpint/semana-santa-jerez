/**
 * Utilidades de fecha/hora y Semana Santa.
 *
 * La app trabaja siempre sobre la Semana Santa de demostración (`DEMO_YEAR`),
 * de modo que el simulador y la UI son deterministas en cualquier fecha real.
 * Durante la Semana Santa real se usa la fecha del dispositivo, que ese año
 * coincidirá con el calendario litúrgico calculado con `easterDate`.
 */

import type { DayId, DayInfo } from "./types";

export const DEMO_YEAR = 2027;

export type DemoDay = DayInfo & {
  /** Hora sugerida al activar el modo simulado en ese día. */
  horaSugerida: string;
};

/** Algoritmo de Meeus/Jones/Butcher para el Domingo de Resurrección. */
export function easterDate(year: number): Date {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month - 1, day);
}

/** Domingo de Ramos del año indicado (7 días antes de Pascua). */
export function palmSunday(year: number): Date {
  const easter = easterDate(year);
  const palm = new Date(easter);
  palm.setDate(easter.getDate() - 7);
  return palm;
}

function atMidnight(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

const PALM_2027 = palmSunday(DEMO_YEAR);

/** Fechas de la Semana Santa de demostración (2027). */
export const DEMO_DAYS: DemoDay[] = [
  {
    id: "sabado-pasion",
    nombre: "Sábado de Pasión",
    nombreCorto: "S. Pasión",
    fecha: isoDate(addDays(PALM_2027, -1)),
    descripcion:
      "El sábado anterior a la Semana Santa procesiona la hermandad de Guadalcacín hasta el centro de Jerez.",
    color: "#8c7a5b",
    horaSugerida: "12:00",
  },
  {
    id: "domingo-ramos",
    nombre: "Domingo de Ramos",
    nombreCorto: "D. Ramos",
    fecha: isoDate(addDays(PALM_2027, 0)),
    descripcion:
      "La entrada triunfal en Jerusalén abre la semana. Las cofradías de la borriquita llenan de niños y palmas el centro.",
    color: "#8fbf6a",
    horaSugerida: "17:00",
  },
  {
    id: "lunes-santo",
    nombre: "Lunes Santo",
    nombreCorto: "Lunes",
    fecha: isoDate(addDays(PALM_2027, 1)),
    descripcion:
      "Primer día grande de la carrera oficial, con cofradías de barrio que bajan al centro.",
    color: "#c9a227",
    horaSugerida: "20:30",
  },
  {
    id: "martes-santo",
    nombre: "Martes Santo",
    nombreCorto: "Martes",
    fecha: isoDate(addDays(PALM_2027, 2)),
    descripcion:
      "Noche de contrastes entre el silencio de los barrios altos y el bullicio de la Alameda.",
    color: "#d08b4a",
    horaSugerida: "20:30",
  },
  {
    id: "miercoles-santo",
    nombre: "Miércoles Santo",
    nombreCorto: "Miércoles",
    fecha: isoDate(addDays(PALM_2027, 3)),
    descripcion:
      "El centro se llena de palmas y cirios; es el día de las hermandades de la zona norte.",
    color: "#b6783f",
    horaSugerida: "20:00",
  },
  {
    id: "jueves-santo",
    nombre: "Jueves Santo",
    nombreCorto: "Jueves",
    fecha: isoDate(addDays(PALM_2027, 4)),
    descripcion:
      "La noche de la Esperanza y el Nazareno. Carrera oficial hasta la madrugada.",
    color: "#8a4bb8",
    horaSugerida: "21:00",
  },
  {
    id: "madrugada",
    nombre: "Madrugada",
    nombreCorto: "Madrugada",
    fecha: isoDate(addDays(PALM_2027, 5)),
    descripcion:
      "Las cofradías que salen tras el Jueves Santo. Silencio, saetas y un centro que no duerme.",
    color: "#4a3f8f",
    horaSugerida: "02:00",
  },
  {
    id: "viernes-santo",
    nombre: "Viernes Santo",
    nombreCorto: "Viernes",
    fecha: isoDate(addDays(PALM_2027, 5)),
    descripcion:
      "El día de la solemnidad: Soledad, Despojado y el traslado del Santo Entierro.",
    color: "#7a2a2a",
    horaSugerida: "19:30",
  },
  {
    id: "sabado-santo",
    nombre: "Sábado Santo",
    nombreCorto: "Sábado",
    fecha: isoDate(addDays(PALM_2027, 6)),
    descripcion:
      "La noche grande de Jerez: la carrera oficial más larga y las calles a rebosar.",
    color: "#c9a227",
    horaSugerida: "21:10",
  },
  {
    id: "domingo-resurreccion",
    nombre: "Domingo de Resurrección",
    nombreCorto: "Resurrección",
    fecha: isoDate(addDays(PALM_2027, 7)),
    descripcion:
      "La alegría cierra la semana con el Resucitado y la Virgen de la Alegría.",
    color: "#e0c060",
    horaSugerida: "10:30",
  },
];

/**
 * Límites de cada jornada, derivados de la primera salida y de la última
 * recogida del dataset publicado (`scripts/datos/generate.mjs`). Se guardan
 * aquí como metadato puro para que el reloj no necesite cargar las 46 fichas.
 *
 * - `CORTE`: hora a partir de la cual un HH:MM pertenece al día de salida.
 *   Una hora anterior (p. ej. 00:20 del Sábado Santo) pertenece al día
 *   siguiente, aunque el usuario siga viendo la misma jornada en el reloj.
 * - `FIN`: minutos transcurridos desde la medianoche del día de salida hasta
 *   la última recogida. Puede superar 1440 (cortejos que recogen de madrugada).
 */
export const JORNADA_CORTE: Readonly<Record<DayId, string>> = {
  "sabado-pasion": "06:00",
  "domingo-ramos": "06:00",
  "lunes-santo": "06:00",
  "martes-santo": "06:00",
  "miercoles-santo": "06:00",
  "jueves-santo": "06:00",
  madrugada: "01:40",
  "viernes-santo": "06:00",
  "sabado-santo": "06:00",
  "domingo-resurreccion": "00:00",
};

export const JORNADA_FIN_MIN: Readonly<Record<DayId, number>> = {
  "sabado-pasion": 1665, // domingo 03:45
  "domingo-ramos": 1570, // lunes 02:10
  "lunes-santo": 1530, // martes 01:30
  "martes-santo": 1550, // miércoles 01:50
  "miercoles-santo": 1630, // jueves 03:10
  "jueves-santo": 1535, // viernes 01:35
  madrugada: 690, // viernes 11:30
  "viernes-santo": 1610, // sábado 02:50
  "sabado-santo": 1460, // domingo 00:20
  "domingo-resurreccion": 870, // domingo 14:30
};

/**
 * Instante absoluto para `minutos` desde la medianoche civil de `day`.
 *
 * Se construye con componentes de calendario en lugar de sumar milisegundos:
 * así el cambio de hora (p. ej. el 28-mar-2027, Domingo de Resurrección) no
 * desplaza una hora la hora de pared. `minutos` puede superar 1440 para
 * representar la madrugada del día siguiente.
 */
export function instanteDeJornada(day: DayId, minutos: number, seconds = 0): Date {
  const base = dayDate(day);
  const diaExtra = Math.floor(minutos / 1440);
  const resto = ((minutos % 1440) + 1440) % 1440;
  return new Date(
    base.getFullYear(),
    base.getMonth(),
    base.getDate() + diaExtra,
    Math.floor(resto / 60),
    resto % 60,
    seconds,
    0,
  );
}

/**
 * Momento absoluto de un HH:MM dentro de una jornada. Las horas anteriores
 * al corte se interpretan como la madrugada del día siguiente.
 */
export function momentoDeJornada(day: DayId, time: string, seconds = 0): Date {
  const minutos = minutesOfDay(time);
  const desplazamiento =
    minutos < minutesOfDay(JORNADA_CORTE[day]) ? minutos + 1440 : minutos;
  return instanteDeJornada(day, desplazamiento, seconds);
}

/** Zona horaria de referencia de la Semana Santa de Jerez. */
export const ZONA_JEREZ = "Europe/Madrid";

/** Desfase de una zona respecto a UTC en un instante concreto, en ms. */
function desfaseZona(instante: Date, timeZone: string): number {
  const partes = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(instante);
  const mapa: Record<string, string> = {};
  for (const parte of partes) mapa[parte.type] = parte.value;
  const comoUtc = Date.UTC(
    Number(mapa.year),
    Number(mapa.month) - 1,
    Number(mapa.day),
    Number(mapa.hour),
    Number(mapa.minute),
    Number(mapa.second),
  );
  return comoUtc - instante.getTime();
}

/**
 * Instante absoluto de un minuto de calendario en una zona concreta, sin
 * depender de la zona del dispositivo ni del servidor. Se resuelve con dos
 * pasadas para acertar también en el cambio de hora.
 */
export function instanteEnZona(
  day: DayId,
  minutos: number,
  seconds = 0,
  timeZone = ZONA_JEREZ,
): Date {
  const base = dayDate(day);
  const diaExtra = Math.floor(minutos / 1440);
  const resto = ((minutos % 1440) + 1440) % 1440;
  const objetivo = Date.UTC(
    base.getFullYear(),
    base.getMonth(),
    base.getDate() + diaExtra,
    Math.floor(resto / 60),
    resto % 60,
    seconds,
  );
  let utc = objetivo;
  for (let i = 0; i < 2; i++) {
    utc = objetivo - desfaseZona(new Date(utc), timeZone);
  }
  return new Date(utc);
}

/**
 * Como `momentoDeJornada`, pero interpretando la hora de pared en la zona de
 * Jerez. Es la versión que deben usar las APIs para que un cliente en otra
 * zona horaria no desplace los cortes ni los avisos.
 */
export function momentoDeJornadaEnZona(
  day: DayId,
  time: string,
  seconds = 0,
  timeZone = ZONA_JEREZ,
): Date {
  const minutos = minutesOfDay(time);
  const desplazamiento =
    minutos < minutesOfDay(JORNADA_CORTE[day]) ? minutos + 1440 : minutos;
  return instanteEnZona(day, desplazamiento, seconds, timeZone);
}

/**
 * Minutos de calendario entre dos instantes, contando cada día como 1440
 * minutos aunque el día real tenga 23 o 25 horas por el cambio de hora.
 */
function minutosCalendarioDesde(desde: Date, hasta: Date): number {
  const inicio = new Date(desde.getFullYear(), desde.getMonth(), desde.getDate());
  const fin = new Date(hasta.getFullYear(), hasta.getMonth(), hasta.getDate());
  const dias = Math.round((fin.getTime() - inicio.getTime()) / 86_400_000);
  return dias * 1440 + minutesOfDay(hasta);
}

/** ¿El instante cae dentro de la ventana [corte, fin] de esa jornada? */
export function enVentanaDeJornada(date: Date, day: DayId): boolean {
  const delta = minutosCalendarioDesde(dayDate(day), date);
  return (
    delta >= minutesOfDay(JORNADA_CORTE[day]) && delta <= JORNADA_FIN_MIN[day]
  );
}

/**
 * Jornada a la que pertenece un instante.
 *
 * `diaPrevio` mantiene la jornada seleccionada mientras el reloj esté dentro
 * de su ventana [corte, fin], aunque la fecha civil ya sea el día siguiente.
 * Sin ese contexto se elige la jornada activa (incluida la que empezó el día
 * civil anterior), no la fecha civil a secas: así una cofradía que recoge de
 * madrugada no desaparece del mapa al cruzar la medianoche.
 */
export function jornadaDeMomento(date: Date, diaPrevio?: DayId): DayId {
  if (diaPrevio && enVentanaDeJornada(date, diaPrevio)) return diaPrevio;
  return dayIdOfDate(date);
}

export const DAY_ORDER: DayId[] = DEMO_DAYS.map((d) => d.id);

const DAY_BY_ID = new Map<DayId, DemoDay>(DEMO_DAYS.map((d) => [d.id, d]));

export function getDay(day: DayId): DemoDay {
  const found = DAY_BY_ID.get(day);
  if (!found) throw new Error(`Día desconocido: ${day}`);
  return found;
}

/** Fecha (a medianoche local) del día indicado en la semana demo. */
export function dayDate(day: DayId): Date {
  return parseISODate(getDay(day).fecha);
}

/** Primer instante de la temporada de demostración (Sábado de Pasión). */
export const DEMO_INICIO = dayDate("sabado-pasion");

/** Último instante de la temporada (el Domingo de Resurrección completo). */
// `addDays` usa setDate: sumar 24 h daría las 01:00 del lunes por el cambio
// a horario de verano, dejando una hora de más al final de la temporada.
export const DEMO_FIN = addDays(dayDate("domingo-resurreccion"), 1);

/** ¿La fecha pertenece a la temporada de demostración? */
export function enSemanaDemo(date: Date): boolean {
  return date >= DEMO_INICIO && date < DEMO_FIN;
}

/** Día (DayId) al que pertenece una fecha/hora de la semana demo. */
export function dayIdOfDate(date: Date): DayId {
  const iso = isoDate(date);
  const candidatos = DEMO_DAYS.filter((d) => d.fecha === iso);

  // 1. Jornada activa en la fecha civil (Madrugada y Viernes comparten fecha).
  const activas = candidatos.filter((d) => enVentanaDeJornada(date, d.id));
  if (activas.length > 0) {
    // Si dos ventanas se solapan (Madrugada hasta las 11:30 y Viernes desde
    // las 06:00), gana la que termina antes: es la que aún puede tener
    // cortejos en la calle.
    return activas.reduce((a, b) =>
      JORNADA_FIN_MIN[a.id] <= JORNADA_FIN_MIN[b.id] ? a : b,
    ).id;
  }

  // 2. Jornada del día civil anterior que todavía no ha cerrado (recogidas
  // pasada la medianoche, p. ej. Viernes Santo a las 02:00 del sábado).
  const anterior = isoDate(addDays(date, -1));
  const previas = DEMO_DAYS.filter((d) => d.fecha === anterior).filter((d) =>
    enVentanaDeJornada(date, d.id),
  );
  if (previas.length > 0) {
    return previas.reduce((a, b) =>
      JORNADA_FIN_MIN[a.id] <= JORNADA_FIN_MIN[b.id] ? a : b,
    ).id;
  }

  // 3. Fuera de toda ventana: fecha civil (comportamiento histórico).
  return candidatos[0]?.id ?? "sabado-santo";
}

/** Fecha ISO local (YYYY-MM-DD), sin conversión a UTC. */
export function isoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function parseISODate(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}

/** Hora local HH:MM. */
export function toHHMM(date: Date): string {
  return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}

/** Minutos desde medianoche. */
export function minutesOfDay(date: Date | string): number {
  if (typeof date === "string") {
    const [h, m] = date.split(":").map(Number);
    return h * 60 + m;
  }
  return date.getHours() * 60 + date.getMinutes();
}

/** Construye una hora a partir de minutos desde medianoche (admite >1440). */
export function timeFromMinutes(total: number): string {
  const wrapped = ((total % 1440) + 1440) % 1440;
  const h = Math.floor(wrapped / 60);
  const m = wrapped % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function addMinutes(date: Date, minutes: number): Date {
  return new Date(date.getTime() + minutes * 60_000);
}

const DIAS_CORTOS = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];
const MESES_CORTOS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

/** "sáb 27 mar · 21:14" */
export function clockLabel(date: Date): string {
  const dia = DIAS_CORTOS[date.getDay()];
  const mes = MESES_CORTOS[date.getMonth()];
  return `${dia} ${date.getDate()} ${mes} · ${toHHMM(date)}`;
}

/** "sábado 27 de marzo" */
export function longDateLabel(date: Date): string {
  const MESES = [
    "enero",
    "febrero",
    "marzo",
    "abril",
    "mayo",
    "junio",
    "julio",
    "agosto",
    "septiembre",
    "octubre",
    "noviembre",
    "diciembre",
  ];
  const DIAS = [
    "domingo",
    "lunes",
    "martes",
    "miércoles",
    "jueves",
    "viernes",
    "sábado",
  ];
  return `${DIAS[date.getDay()]} ${date.getDate()} de ${MESES[date.getMonth()]}`;
}

/** Próximo Domingo de Ramos a partir de `from`. */
export function nextSemanaSanta(from: Date): { palmSunday: Date; palmSundayYear: number } {
  let year = from.getFullYear();
  let palm = palmSunday(year);
  // La semana termina el Domingo de Resurrección; se incluye el día completo.
  const end = addDays(palm, 8);
  if (from >= end) {
    year += 1;
    palm = palmSunday(year);
  }
  return { palmSunday: atMidnight(palm), palmSundayYear: year };
}

/** Días que faltan para el próximo Domingo de Ramos (0 si ya estamos en la semana). */
export function daysUntilNextSemanaSanta(from: Date): number {
  const { palmSunday: palm } = nextSemanaSanta(from);
  const ms = atMidnight(palm).getTime() - atMidnight(from).getTime();
  return Math.max(0, Math.ceil(ms / 86_400_000));
}

/** ¿La fecha cae dentro de la Semana Santa jerezana (Domingo de Ramos a Resurrección)? */
export function isSemanaSantaWeek(date: Date): boolean {
  const { palmSunday: palm } = nextSemanaSanta(date);
  const end = addDays(palm, 8);
  return date >= palm && date < end;
}

/** Hash FNV-1a de 32 bits: semillas deterministas para datos "orgánicos". */
export function hashString(str: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/** PRNG rápido y determinista (mulberry32). */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

/** Número pseudoaleatorio determinista a partir de una etiqueta. */
export function seededRandom(label: string): () => number {
  return mulberry32(hashString(label));
}

export const SEMANA_SANTA_2027 = {
  year: DEMO_YEAR,
  domingoRamos: dayDate("domingo-ramos"),
  domingoResurreccion: dayDate("domingo-resurreccion"),
};
