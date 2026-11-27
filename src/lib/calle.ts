/**
 * «¿Qué pasa en mi calle?».
 *
 * Cruza los nombres de los hitos del itinerario con la ventana temporal de
 * cada cofradía para saber cuándo pasa la cabeza y cuándo termina de pasar la
 * cola. Todo es lógica pura (sin React ni `window`) para poder probarla con
 * vitest y reutilizarla desde servidor o cliente.
 */

import type { Cofradia } from "./types";
import { duracionCortejoMin, getVentana } from "./horario";

/**
 * Tipos de vía que no aportan nada al comparar nombres: el programa oficial
 * alterna «Plaza Aladro», «Pl. Aladro» y «Aladro» para el mismo sitio.
 */
const PREFIJOS = new Set([
  "calle",
  "plaza",
  "pza",
  "pz",
  "pl",
  "plza",
  "avenida",
  "av",
  "avda",
  "carretera",
  "ctra",
  "puerta",
  "pta",
  "rotonda",
  "rtda",
  "alameda",
  "al",
  "camino",
]);

/**
 * Abreviaturas habituales del callejero («S. Juan», «Sta. Cecilia»,
 * «Av. de Europa»). Se expanden antes de quitar el prefijo para que las dos
 * grafías acaben en la misma clave.
 */
const ABREVIATURAS: Record<string, string> = {
  c: "calle",
  cl: "calle",
  av: "avenida",
  avd: "avenida",
  avda: "avenida",
  ctra: "carretera",
  pl: "plaza",
  plza: "plaza",
  pza: "plaza",
  pz: "plaza",
  pta: "puerta",
  rtda: "rotonda",
  al: "alameda",
  s: "san",
  sn: "san",
  sto: "santo",
  sta: "santa",
  stmo: "santisimo",
  stma: "santisima",
  dr: "doctor",
  dra: "doctora",
  ntra: "nuestra",
  ntro: "nuestro",
  sra: "senora",
  sr: "senor",
};

/**
 * Partículas que encabezan muchas calles («de la Rosa», «del Arroyo»).
 * Se quitan solo al principio: así «Pl. de la Asunción» y «Plaza de la
 * Asunción» comparten clave sin tocar nombres compuestos como «Puerta de
 * Sevilla» (que ya ha perdido el tipo de vía).
 */
const PARTICULAS = new Set(["de", "del", "la", "las", "los", "el"]);

/** Quita tildes y diéresis sin depender de la configuración regional. */
function sinTildes(texto: string): string {
  return texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

/**
 * Clave canónica de una calle para comparar nombres del itinerario.
 *
 * No es un nombre para mostrar: es la forma estable que comparten «C/ Eguiluz»,
 * «Calle Eguiluz» y «EGUILUZ». Devuelve cadena vacía si el texto no contiene
 * ningún nombre de vía.
 */
export function normalizarCalle(texto: string): string {
  if (!texto) return "";

  const limpio = sinTildes(texto)
    .toLowerCase()
    // «c/» es la abreviatura de calle; se resuelve antes de quitar signos para
    // no confundirla con una palabra de una letra.
    .replace(/^\s*c\s*\/\s*/, " ")
    // «Mª» no se descompone con NFD; se expande a mano.
    .replace(/mª/g, " maria ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((token) => ABREVIATURAS[token] ?? token);

  // Se alternan prefijos y partículas: «la calle de la Rosa» y «Calle de la
  // Rosa» deben acabar en la misma clave.
  let inicio = 0;
  let quitando = true;
  while (quitando && inicio < limpio.length) {
    const token = limpio[inicio]!;
    quitando = PREFIJOS.has(token) || PARTICULAS.has(token);
    if (quitando) inicio += 1;
  }

  return limpio.slice(inicio).join(" ");
}

/** Identificador estable para usar como `key` o en un enlace. */
export function slugDeCalle(nombre: string): string {
  return normalizarCalle(nombre).replace(/\s+/g, "-") || "calle";
}

/**
 * Algunos hitos del itinerario no son calles, sino controles del cortejo
 * («Recogida de la cruz», «Salida de la Catedral») o templos. En una página que
 * pregunta «¿qué pasa en mi calle?» no deben aparecer como si fueran vías.
 */
const CONTROLES = /^(recogida|salida|ultimo paso|encierro|templo|catedral|capilla|iglesia|parroquia|real capilla|control|carrera oficial)\b/;

export function esNombreDeCalle(nombre: string): boolean {
  const clave = sinTildes(nombre).trim().toLowerCase();
  return clave.length > 2 && !CONTROLES.test(clave);
}

export interface CalleDisponible {
  nombre: string;
  slug: string;
}

/**
 * Calles únicas del itinerario, ordenadas alfabéticamente. Para cada nombre
 * normalizado se conserva la grafía original más repetida, que suele ser la
 * del programa oficial y evita mostrar diez variantes del mismo cruce.
 */
export function callesDisponibles(cofradias: readonly Cofradia[]): CalleDisponible[] {
  const variantes = new Map<string, Map<string, number>>();

  for (const cofradia of cofradias) {
    for (const hito of cofradia.recorrido.hitos) {
      if (!esNombreDeCalle(hito.nombre)) continue;
      const clave = normalizarCalle(hito.nombre);
      if (!clave) continue;
      let nombres = variantes.get(clave);
      if (!nombres) {
        nombres = new Map();
        variantes.set(clave, nombres);
      }
      nombres.set(hito.nombre, (nombres.get(hito.nombre) ?? 0) + 1);
    }
  }

  const calles: CalleDisponible[] = [];
  for (const [clave, nombres] of variantes) {
    let mejorNombre = "";
    let mejorCuenta = -1;
    for (const [nombre, cuenta] of nombres) {
      // En caso de empate se elige la grafía alfabéticamente menor para que el
      // resultado no dependa del orden del dataset.
      if (
        cuenta > mejorCuenta ||
        (cuenta === mejorCuenta && nombre.localeCompare(mejorNombre, "es") < 0)
      ) {
        mejorNombre = nombre;
        mejorCuenta = cuenta;
      }
    }
    calles.push({ nombre: mejorNombre, slug: slugDeCalle(clave) });
  }

  return calles.sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
}

export type EstadoPasoCalle = "pasando" | "proxima" | "pasada";

export interface PasoPorCalle {
  cofradia: Cofradia;
  /** Hito del recorrido que da nombre a la calle y minuto desde la salida. */
  hito: { nombre: string; minuto: number };
  /** Hora de paso de la cruz de guía (cabeza del cortejo). */
  cabeza: Date;
  /** Hora a la que termina de pasar el último paso (cola del cortejo). */
  cola: Date;
  estado: EstadoPasoCalle;
  /** Minutos desde `when` hasta la cabeza (negativo si ya pasó). */
  minutosParaCabeza: number;
  /** Minutos desde `when` hasta la cola (negativo si ya terminó de pasar). */
  minutosParaCola: number;
}

export interface OpcionesPasosPorCalle {
  /**
   * Ventana para considerar una cofradía «próxima». Las que llegan más tarde
   * se omiten, pero las que están pasando o ya han pasado se conservan para
   * que la lista explique el estado completo de la calle.
   */
  ventanaMin?: number;
}

const ORDEN_ESTADO: Record<EstadoPasoCalle, number> = {
  pasando: 0,
  proxima: 1,
  pasada: 2,
};

/**
 * Cofradías que pasan por una calle, con su ventana de paso.
 *
 * Si una cofradía recorre la misma calle dos veces (ida y vuelta), se toma la
 * primera llegada: es la hora útil para quien espera en la calle.
 */
export function pasosPorCalle(
  cofradias: readonly Cofradia[],
  when: Date,
  calle: string,
  { ventanaMin = 240 }: OpcionesPasosPorCalle = {},
): PasoPorCalle[] {
  const clave = normalizarCalle(calle);
  if (!clave) return [];

  const pasos: PasoPorCalle[] = [];

  for (const cofradia of cofradias) {
    let hito: { nombre: string; minuto: number } | null = null;
    for (const punto of cofradia.recorrido.hitos) {
      if (!esNombreDeCalle(punto.nombre)) continue;
      if (normalizarCalle(punto.nombre) !== clave) continue;
      if (!hito || punto.minuto < hito.minuto) {
        hito = { nombre: punto.nombre, minuto: punto.minuto };
      }
    }
    if (!hito) continue;

    const ventana = getVentana(cofradia);
    const duracion = duracionCortejoMin(cofradia);
    const cabeza = new Date(ventana.salida.getTime() + hito.minuto * 60_000);
    const cola = new Date(cabeza.getTime() + duracion * 60_000);

    const estado: EstadoPasoCalle =
      when >= cabeza && when <= cola ? "pasando" : when < cabeza ? "proxima" : "pasada";

    // Las próximas solo interesan si llegan dentro de la ventana consultada.
    // Una cofradía con la cabeza a más de `ventanaMin` no se muestra todavía.
    if (estado === "proxima" && cabeza.getTime() - when.getTime() > ventanaMin * 60_000) {
      continue;
    }

    pasos.push({
      cofradia,
      hito,
      cabeza,
      cola,
      estado,
      minutosParaCabeza: Math.round((cabeza.getTime() - when.getTime()) / 60_000),
      minutosParaCola: Math.round((cola.getTime() - when.getTime()) / 60_000),
    });
  }

  return pasos.sort((a, b) => {
    if (a.estado !== b.estado) return ORDEN_ESTADO[a.estado] - ORDEN_ESTADO[b.estado];
    // Las pasadas, de la más reciente a la más antigua; el resto, por hora de
    // llegada de la cabeza.
    if (a.estado === "pasada") return b.cabeza.getTime() - a.cabeza.getTime();
    return a.cabeza.getTime() - b.cabeza.getTime();
  });
}
