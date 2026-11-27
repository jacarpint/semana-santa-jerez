/**
 * Exportación a iCalendar (`.ics`) de los horarios de la Semana Santa.
 *
 * Los eventos usan la hora de pared de Jerez con `TZID=Europe/Madrid` y un
 * VTIMEZONE embebido, de modo que el calendario del usuario los coloca en la
 * hora correcta aunque el servidor esté en otra zona horaria.
 *
 * Los horarios son los del programa oficial 2026 aplicados al calendario de
 * demostración de 2027: el evento lo advierte en la descripción.
 */

import type { Cofradia } from "@/lib/types";
import { getDay } from "@/lib/demo-clock";

export interface EventoICS {
  uid: string;
  /** Fecha local YYYY-MM-DD del inicio. */
  fecha: string;
  /** Hora local HH:MM del inicio. */
  horaInicio: string;
  /** Fecha local YYYY-MM-DD del fin. */
  fechaFin: string;
  /** Hora local HH:MM del fin. */
  horaFin: string;
  titulo: string;
  descripcion: string;
  ubicacion: string;
  url?: string;
  /** Minutos antes del inicio para el aviso del calendario. */
  alarmaMinutos?: number;
}

const CRLF = "\r\n";

/** Escapa un valor de texto según RFC 5545. */
export function escaparICS(valor: string): string {
  return valor
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");
}

/**
 * Pliega una línea a 75 octetos como máximo. Las líneas de continuación
 * empiezan por un espacio. Se cuenta en UTF-8 para no partir acentos.
 */
export function plegarLinea(linea: string): string {
  const encoder = new TextEncoder();
  if (encoder.encode(linea).length <= 75) return linea;

  const partes: string[] = [];
  let actual = "";
  let bytes = 0;

  for (const caracter of linea) {
    const tamano = encoder.encode(caracter).length;
    const limite = partes.length === 0 ? 75 : 74;
    if (bytes + tamano > limite) {
      partes.push(actual);
      actual = caracter;
      bytes = tamano;
    } else {
      actual += caracter;
      bytes += tamano;
    }
  }
  partes.push(actual);
  return partes.join(`${CRLF} `);
}

function dosDigitos(n: number): string {
  return String(n).padStart(2, "0");
}

/** `YYYYMMDDTHHMMSSZ` en UTC, para DTSTAMP. */
function selloUTC(fecha: Date): string {
  return (
    `${fecha.getUTCFullYear()}${dosDigitos(fecha.getUTCMonth() + 1)}${dosDigitos(
      fecha.getUTCDate(),
    )}` +
    `T${dosDigitos(fecha.getUTCHours())}${dosDigitos(fecha.getUTCMinutes())}${dosDigitos(
      fecha.getUTCSeconds(),
    )}Z`
  );
}

/** `YYYYMMDDTHHMMSS` a partir de una fecha y hora locales. */
function selloLocal(fecha: string, hora: string): string {
  return `${fecha.replace(/-/g, "")}T${hora.replace(":", "")}00`;
}

/** Suma un día a una fecha YYYY-MM-DD sin depender de la zona horaria. */
export function sumarDia(fecha: string): string {
  const [anio, mes, dia] = fecha.split("-").map(Number);
  const siguiente = new Date(Date.UTC(anio, mes - 1, dia + 1));
  return `${siguiente.getUTCFullYear()}-${dosDigitos(siguiente.getUTCMonth() + 1)}-${dosDigitos(
    siguiente.getUTCDate(),
  )}`;
}

function minutosDe(hora: string): number {
  const [h, m] = hora.split(":").map(Number);
  return h * 60 + m;
}

/** Construye el evento de una cofradía a partir de su horario oficial. */
export function eventoDeCofradia(cofradia: Cofradia, urlBase?: string): EventoICS {
  const dia = getDay(cofradia.dia);
  const salida = cofradia.horario.salida;
  const encierro = cofradia.horario.encierro;
  // Si el encierro es anterior a la salida, termina pasada la medianoche.
  const fechaFin =
    minutosDe(encierro) < minutosDe(salida) ? sumarDia(dia.fecha) : dia.fecha;

  const lineas = [
    `Salida de la cruz de guía: ${salida}`,
    `Salida del último paso: ${cofradia.horario.salidaUltimoPaso}`,
    `Entrada en carrera oficial (Plaza Aladro): ${cofradia.horario.carreraInicio}`,
    cofradia.horario.carreraAsuncion
      ? `Paso por la Plaza de la Asunción: ${cofradia.horario.carreraAsuncion}`
      : null,
    `Estación de penitencia: ${cofradia.horario.estacion}`,
    `Salida de la carrera oficial: ${cofradia.horario.carreraFin}`,
    `Recogida de la cruz de guía: ${cofradia.horario.recogidaCruz}`,
    `Encierro del último paso: ${encierro}`,
    "",
    `${cofradia.pasos.map((paso) => paso.nombre).join(" · ")}`,
    "",
    `Templo: ${cofradia.templo}`,
    "Horarios base del programa oficial 2026 aplicados al calendario de 2027.",
    "Estimación: el cortejo puede retrasarse. Consulta los avisos oficiales de la hermandad.",
  ].filter((linea): linea is string => linea !== null);

  const url = urlBase ? `${urlBase.replace(/\/$/, "")}/cofradias/${cofradia.slug}` : undefined;
  if (url) lineas.push("", url);

  return {
    uid: `${cofradia.slug}-${dia.fecha}@carrera-oficial-jerez`,
    fecha: dia.fecha,
    horaInicio: salida,
    fechaFin,
    horaFin: encierro,
    titulo: `${cofradia.nombreCorto} · ${dia.nombre}`,
    descripcion: lineas.join("\n"),
    ubicacion: cofradia.templo,
    url,
    alarmaMinutos: 45,
  };
}

export interface OpcionesICS {
  nombre?: string;
  descripcion?: string;
  /** Se usa para DTSTAMP; inyectable en tests. */
  ahora?: Date;
  urlBase?: string;
}

/** Genera un calendario completo con sus eventos. */
export function generarICS(eventos: EventoICS[], opciones: OpcionesICS = {}): string {
  const ahora = opciones.ahora ?? new Date();
  const nombre = opciones.nombre ?? "Semana Santa de Jerez";
  const descripcion =
    opciones.descripcion ??
    "Horarios de la Semana Santa de Jerez. Datos base del programa oficial 2026 aplicados a 2027.";

  const lineas: string[] = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Carrera Oficial Jerez//Semana Santa//ES",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${escaparICS(nombre)}`,
    `X-WR-CALDESC:${escaparICS(descripcion)}`,
    "X-WR-TIMEZONE:Europe/Madrid",
    "REFRESH-INTERVAL;VALUE=DURATION:PT6H",
    "X-PUBLISHED-TTL:PT6H",
    // VTIMEZONE de Europa/Madrid (CET/CEST).
    "BEGIN:VTIMEZONE",
    "TZID:Europe/Madrid",
    "X-LIC-LOCATION:Europe/Madrid",
    "BEGIN:DAYLIGHT",
    "TZOFFSETFROM:+0100",
    "TZOFFSETTO:+0200",
    "TZNAME:CEST",
    "DTSTART:19700329T020000",
    "RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU",
    "END:DAYLIGHT",
    "BEGIN:STANDARD",
    "TZOFFSETFROM:+0200",
    "TZOFFSETTO:+0100",
    "TZNAME:CET",
    "DTSTART:19701025T030000",
    "RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU",
    "END:STANDARD",
    "END:VTIMEZONE",
  ];

  const ordenados = [...eventos].sort((a, b) => {
    const claveA = `${a.fecha}T${a.horaInicio}`;
    const claveB = `${b.fecha}T${b.horaInicio}`;
    return claveA.localeCompare(claveB);
  });

  for (const evento of ordenados) {
    lineas.push(
      "BEGIN:VEVENT",
      `UID:${evento.uid}`,
      `DTSTAMP:${selloUTC(ahora)}`,
      `DTSTART;TZID=Europe/Madrid:${selloLocal(evento.fecha, evento.horaInicio)}`,
      `DTEND;TZID=Europe/Madrid:${selloLocal(evento.fechaFin, evento.horaFin)}`,
      `SUMMARY:${escaparICS(evento.titulo)}`,
      `DESCRIPTION:${escaparICS(evento.descripcion)}`,
      `LOCATION:${escaparICS(evento.ubicacion)}`,
      "STATUS:CONFIRMED",
      "TRANSP:OPAQUE",
    );
    if (evento.url) lineas.push(`URL:${evento.url}`);
    if (evento.alarmaMinutos && evento.alarmaMinutos > 0) {
      lineas.push(
        "BEGIN:VALARM",
        "ACTION:DISPLAY",
        `DESCRIPTION:${escaparICS(evento.titulo)}`,
        `TRIGGER:-PT${Math.round(evento.alarmaMinutos)}M`,
        "END:VALARM",
      );
    }
    lineas.push("END:VEVENT");
  }

  lineas.push("END:VCALENDAR");
  return `${lineas.map(plegarLinea).join(CRLF)}${CRLF}`;
}
