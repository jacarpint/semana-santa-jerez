/**
 * Pasaporte cofrade: sellos locales por hermandad.
 *
 * No hay cuentas ni servidor. El estado vive en `localStorage` y se sincroniza
 * entre pestañas con el evento `storage` y un evento propio para los
 * componentes montados en la misma página.
 */

import { distanceM } from "./geo";
import { getEstadoEnVivo } from "./simulator";
import type { Cofradia, CofradiaResumen, DayId, HitoRecorrido, LatLng } from "./types";

export const PASAPORTE_STORAGE_KEY = "carrera-oficial:pasaporte:v1";
export const PASAPORTE_EVENT = "carrera-oficial:pasaporte";

export interface EstadoPasaporte {
  version: 1;
  creado: string;
  /** slug → fecha ISO en la que se selló. */
  sellos: Record<string, string>;
}

export interface LogroPasaporte {
  id: string;
  nombre: string;
  descripcion: string;
  conseguido: boolean;
  progreso: string;
}

export interface ProgresoDia {
  dia: DayId;
  total: number;
  selladas: number;
}

export interface ResumenPasaporte {
  total: number;
  selladas: number;
  porcentaje: number;
  pasos: number;
  diasCompletos: number;
  porDia: ProgresoDia[];
  logros: LogroPasaporte[];
}

export interface EmblemaSellado {
  slug: string;
  nombreCorto: string;
  emblema: string;
  tunica: string;
  acento: string;
}

const ORDEN_DIAS: DayId[] = [
  "sabado-pasion",
  "domingo-ramos",
  "lunes-santo",
  "martes-santo",
  "miercoles-santo",
  "jueves-santo",
  "madrugada",
  "viernes-santo",
  "sabado-santo",
  "domingo-resurreccion",
];

export function pasaporteVacio(now: Date = new Date()): EstadoPasaporte {
  return { version: 1, creado: now.toISOString(), sellos: {} };
}

/** Añade o quita un sello. No muta el estado recibido. */
export function alternarSello(
  estado: EstadoPasaporte,
  slug: string,
  now: Date = new Date(),
): EstadoPasaporte {
  const sellos = { ...estado.sellos };
  if (sellos[slug]) delete sellos[slug];
  else sellos[slug] = now.toISOString();
  return { ...estado, sellos };
}

function esEstadoValido(valor: unknown): valor is EstadoPasaporte {
  if (!valor || typeof valor !== "object") return false;
  const estado = valor as Partial<EstadoPasaporte>;
  if (estado.version !== 1 || typeof estado.creado !== "string") return false;
  if (!estado.sellos || typeof estado.sellos !== "object") return false;
  return Object.values(estado.sellos).every((fecha) => typeof fecha === "string");
}

export function leerPasaporte(): EstadoPasaporte {
  if (typeof window === "undefined") return pasaporteVacio();
  try {
    const raw = localStorage.getItem(PASAPORTE_STORAGE_KEY);
    if (!raw) return pasaporteVacio();
    const parsed: unknown = JSON.parse(raw);
    return esEstadoValido(parsed) ? parsed : pasaporteVacio();
  } catch {
    return pasaporteVacio();
  }
}

export function guardarPasaporte(estado: EstadoPasaporte): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(PASAPORTE_STORAGE_KEY, JSON.stringify(estado));
    window.dispatchEvent(new CustomEvent(PASAPORTE_EVENT, { detail: estado }));
  } catch {
    // Sin almacenamiento (modo privado estricto), los sellos duran la sesión.
  }
}

export function sellada(
  estado: EstadoPasaporte,
  slug: string,
): boolean {
  return Boolean(estado.sellos[slug]);
}

/** Calcula progreso, pasos vistos y logros. Es puro para poder testearlo. */
export function resumirPasaporte(
  estado: EstadoPasaporte,
  cofradias: readonly CofradiaResumen[],
): ResumenPasaporte {
  const porSlug = new Map(cofradias.map((c) => [c.slug, c]));
  const selladas = Object.keys(estado.sellos).filter((slug) => porSlug.has(slug));

  let pasos = 0;
  for (const slug of selladas) pasos += porSlug.get(slug)?.numeroPasos ?? 0;

  const porDia = ORDEN_DIAS.map((dia) => {
    const delDia = cofradias.filter((c) => c.dia === dia);
    return {
      dia,
      total: delDia.length,
      selladas: delDia.filter((c) => sellada(estado, c.slug)).length,
    };
  }).filter((item) => item.total > 0);

  const diasCompletos = porDia.filter((item) => item.selladas === item.total).length;
  const total = cofradias.length;
  const count = selladas.length;

  const logros: LogroPasaporte[] = [
    {
      id: "primer-sello",
      nombre: "Primer sello",
      descripcion: "La primera hermandad de tu pasaporte.",
      conseguido: count >= 1,
      progreso: `${Math.min(count, 1)}/1`,
    },
    {
      id: "callejero",
      nombre: "Callejero",
      descripcion: "Cinco hermandades selladas.",
      conseguido: count >= 5,
      progreso: `${Math.min(count, 5)}/5`,
    },
    {
      id: "cofrade-de-pro",
      nombre: "Cofrade de pro",
      descripcion: "Quince hermandades selladas.",
      conseguido: count >= 15,
      progreso: `${Math.min(count, 15)}/15`,
    },
    {
      id: "veterano",
      nombre: "Veterano",
      descripcion: "Treinta hermandades selladas.",
      conseguido: count >= 30,
      progreso: `${Math.min(count, 30)}/30`,
    },
    {
      id: "semana-completa",
      nombre: "Semana completa",
      descripcion: "Las 46 hermandades del programa.",
      conseguido: total > 0 && count >= total,
      progreso: `${Math.min(count, total)}/${total}`,
    },
    {
      id: "noctambulo",
      nombre: "Noctámbulo",
      descripcion: "Una hermandad de la madrugada.",
      conseguido: cofradias.some((c) => c.dia === "madrugada" && sellada(estado, c.slug)),
      progreso: cofradias.some((c) => c.dia === "madrugada" && sellada(estado, c.slug))
        ? "1/1"
        : "0/1",
    },
    {
      id: "dia-redondo",
      nombre: "Día redondo",
      descripcion: "Todas las hermandades de un mismo día.",
      conseguido: diasCompletos > 0,
      progreso: `${Math.min(diasCompletos, 1)}/1`,
    },
  ];

  return {
    total,
    selladas: count,
    porcentaje: total > 0 ? count / total : 0,
    pasos,
    diasCompletos,
    porDia,
    logros,
  };
}

/** Texto corto para Web Share o portapapeles. */
export function textoCompartirPasaporte(resumen: ResumenPasaporte): string {
  const logros = resumen.logros.filter((logro) => logro.conseguido).length;
  const pasos = resumen.pasos === 1 ? "paso" : "pasos";
  const logrosTexto = logros === 1 ? "logro" : "logros";
  return `Mi pasaporte cofrade de la Semana Santa de Jerez: ${resumen.selladas}/${resumen.total} hermandades, ${resumen.pasos} ${pasos} y ${logros} ${logrosTexto}.`;
}

/* -------------------------------------------------------------------------- */
/* Auto-sello por cercanía                                                    */
/* -------------------------------------------------------------------------- */

/** Radio por defecto para ofrecer un sello automático. */
export const RADIO_SELLO_CERCA_M = 120;

export interface SelloCerca {
  slug: string;
  nombreCorto: string;
  /** Distancia al punto más cercano del recorrido, redondeada al metro. */
  distanciaM: number;
  /** Texto para la tarjeta de confirmación. */
  motivo: string;
}

/**
 * Candidatos a sello por cercanía.
 *
 * Es una función pura para poder testearla: recibe la posición ya resuelta
 * (el componente es quien pide el permiso de geolocalización) y el momento del
 * reloj de la app. La ubicación nunca sale del navegador.
 *
 * Solo se tienen en cuenta las cofradías que están en la calle en `when`: ni las
 * que aún no han salido ni las que ya están encerradas. La distancia es la
 * mínima al templo (primer hito del recorrido) o a cualquier hito por el que
 * pasa el cortejo, de modo que sirve tanto para sellar al ver la salida como al
 * cruzarse con el paso en una plaza.
 */
export function deteccionSellosCerca({
  posicion,
  cofradias,
  when,
  radioM = RADIO_SELLO_CERCA_M,
}: {
  posicion: LatLng;
  cofradias: readonly Cofradia[];
  when: Date;
  radioM?: number;
}): SelloCerca[] {
  // Un radio no finito o negativo dejaría la lista vacía sin explicación.
  const radio = Number.isFinite(radioM) ? Math.max(0, radioM) : RADIO_SELLO_CERCA_M;
  const candidatos: SelloCerca[] = [];

  for (const cofradia of cofradias) {
    const { estado } = getEstadoEnVivo(cofradia, when);
    if (estado === "antes" || estado === "recogida") continue;

    // El primer hito es el templo; el resto son plazas y calles del recorrido.
    const hitos: readonly HitoRecorrido[] = cofradia.recorrido.hitos;
    let minimo: { distancia: number; hito: HitoRecorrido; indice: number } | null = null;
    for (let indice = 0; indice < hitos.length; indice++) {
      const distancia = distanceM(posicion, hitos[indice]);
      if (!minimo || distancia < minimo.distancia) {
        minimo = { distancia, hito: hitos[indice], indice };
      }
    }
    if (!minimo || minimo.distancia > radio) continue;

    const distanciaM = Math.round(minimo.distancia);
    const motivo =
      minimo.indice === 0
        ? `Estás a ${distanciaM} m del templo de ${cofradia.nombreCorto}`
        : `Estás a ${distanciaM} m del paso por ${minimo.hito.nombre}`;

    candidatos.push({ slug: cofradia.slug, nombreCorto: cofradia.nombreCorto, distanciaM, motivo });
  }

  // De la más cercana a la más lejana; el nombre solo desempata.
  return candidatos.sort(
    (a, b) => a.distanciaM - b.distanciaM || a.nombreCorto.localeCompare(b.nombreCorto, "es"),
  );
}

/** Emblemas de las hermandades selladas, en el orden del programa. */
export function emblemasSellados(
  estado: EstadoPasaporte,
  cofradias: readonly CofradiaResumen[],
  max = 18,
): EmblemaSellado[] {
  return cofradias
    .filter((cofradia) => sellada(estado, cofradia.slug))
    .slice(0, max)
    .map((cofradia) => ({
      slug: cofradia.slug,
      nombreCorto: cofradia.nombreCorto,
      emblema: cofradia.emblema,
      tunica: cofradia.colores.tunica,
      acento: cofradia.colores.acento,
    }));
}

