/**
 * Importación y exportación CSV de cofradías.
 *
 * El CSV es una **actualización parcial por `slug`**: solo cambia las columnas
 * presentes (no vacías) y conserva el resto de la ficha, incluidos recorrido,
 * controles, pasos e historia. Es la vía práctica para que el Consejo corrija
 * censos, nombres o el tiempo de paso desde una hoja de cálculo sin tocar la
 * app ni reemplazar la ficha completa.
 *
 * Las horas de salida o de carrera no se importan por CSV: cambiarlas exige
 * ajustar los controles oficiales, y eso se hace en el editor de la ficha.
 */

import type { Cofradia } from "@/lib/types";
import { minutesOfDay } from "@/lib/demo-clock";
import { cofradiaSchema, formatearErroresZod } from "./schema";

export const COLUMNAS_CSV = [
  "slug",
  "nombre",
  "nombreCorto",
  "hermanos",
  "nazarenos",
  "tiempoPasoMin",
  "salidaUltimoPaso",
  "emblema",
] as const;

export type ColumnaCsv = (typeof COLUMNAS_CSV)[number];
export type FilaCsv = Partial<Record<ColumnaCsv, string>>;

export interface ResultadoCsv {
  cofradias: Cofradia[];
  errores: string[];
  actualizadas: number;
}

const ALIAS: Record<string, ColumnaCsv> = {
  slug: "slug",
  id: "slug",
  nombre: "nombre",
  nombrecorto: "nombreCorto",
  hermanos: "hermanos",
  nazarenos: "nazarenos",
  tiempopasomin: "tiempoPasoMin",
  tiempopaso: "tiempoPasoMin",
  tiempodepasomin: "tiempoPasoMin",
  salidaultimopaso: "salidaUltimoPaso",
  ultimopaso: "salidaUltimoPaso",
  emblema: "emblema",
};

/** Quita BOM, acentos y separadores para reconocer cabeceras. */
function normalizarClave(valor: string): string {
  return valor
    .replace(/^\uFEFF/, "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "")
    .trim();
}

/** Detecta `;` o `,` mirando la cabecera. Excel en español usa `;`. */
function detectarDelimitador(texto: string): string {
  const primera = texto.replace(/^\uFEFF/, "").split(/\r?\n/, 1)[0] ?? "";
  let puntoYComa = 0;
  let coma = 0;
  let entreComillas = false;
  for (const ch of primera) {
    if (ch === '"') entreComillas = !entreComillas;
    else if (!entreComillas && ch === ";") puntoYComa++;
    else if (!entreComillas && ch === ",") coma++;
  }
  return puntoYComa >= coma ? ";" : ",";
}

/** Divide un CSV respetando comillas, comillas escapadas y saltos internos. */
function dividirFilas(texto: string, delimitador: string): string[][] {
  const filas: string[][] = [];
  let fila: string[] = [];
  let campo = "";
  let entreComillas = false;
  let i = 0;

  const cerrarCampo = () => {
    fila.push(campo);
    campo = "";
  };
  const cerrarFila = () => {
    cerrarCampo();
    if (fila.some((valor) => valor.trim() !== "")) filas.push(fila);
    fila = [];
  };

  while (i < texto.length) {
    const ch = texto[i];
    if (entreComillas) {
      if (ch === '"') {
        if (texto[i + 1] === '"') {
          campo += '"';
          i += 2;
          continue;
        }
        entreComillas = false;
      } else {
        campo += ch;
      }
      i++;
      continue;
    }

    if (ch === '"') {
      entreComillas = true;
    } else if (ch === delimitador) {
      cerrarCampo();
    } else if (ch === "\n") {
      cerrarFila();
    } else if (ch === "\r") {
      // Se ignora: el salto real es el \n siguiente.
    } else {
      campo += ch;
    }
    i++;
  }

  if (entreComillas) throw new Error("Hay una comilla sin cerrar.");
  if (campo !== "" || fila.length > 0) cerrarFila();
  return filas;
}

/** Convierte el texto en filas tipadas. Lanza un error legible si no es CSV. */
export function parsearCsv(texto: string): FilaCsv[] {
  let limpio = texto.replace(/^\uFEFF/, "");
  // Algunas versiones de Excel anteponen `sep=;` para declarar el separador.
  limpio = limpio.replace(/^sep=(.)\r?\n/i, "");
  if (!limpio.trim()) return [];
  const delimitador = detectarDelimitador(limpio);
  const filas = dividirFilas(limpio, delimitador);
  if (filas.length < 2) throw new Error("El CSV no tiene filas de datos.");

  const cabecera = filas[0].map((valor) => ALIAS[normalizarClave(valor)]);
  if (!cabecera.includes("slug")) {
    throw new Error("El CSV debe incluir una columna «slug» (o «id»).");
  }

  return filas.slice(1).map((valores) => {
    const fila: FilaCsv = {};
    cabecera.forEach((columna, indice) => {
      if (!columna) return;
      const valor = desprotegerFormula((valores[indice] ?? "").trim());
      if (valor !== "") fila[columna] = valor;
    });
    return fila;
  });
}

/** Evita que una celda se interprete como fórmula al abrir el CSV en Excel. */
const FORMULA = /^[=+\-@\t\r]/;

function protegerFormula(valor: string): string {
  return FORMULA.test(valor) ? `'${valor}` : valor;
}

function desprotegerFormula(valor: string): string {
  return valor.startsWith("'") && FORMULA.test(valor.slice(1)) ? valor.slice(1) : valor;
}

function entero(valor: string, campo: string, fila: number, minimo: number): number {
  if (!/^\d+$/.test(valor)) {
    throw new Error(`Fila ${fila}: ${campo} debe ser un número entero (${valor}).`);
  }
  const numero = Number(valor);
  if (!Number.isSafeInteger(numero) || numero < minimo) {
    throw new Error(`Fila ${fila}: ${campo} debe ser ≥ ${minimo} (${valor}).`);
  }
  return numero;
}

/**
 * Aplica las filas sobre las cofradías existentes. Es todo o nada: si una fila
 * falla, no se devuelve ninguna ficha para no dejar la base a medias.
 */
export function aplicarCsv(
  filas: FilaCsv[],
  existentes: readonly Cofradia[],
): ResultadoCsv {
  const porSlug = new Map<string, Cofradia>();
  for (const cofradia of existentes) {
    porSlug.set(cofradia.slug, cofradia);
    porSlug.set(cofradia.id, cofradia);
  }

  const cofradias: Cofradia[] = [];
  const errores: string[] = [];

  filas.forEach((fila, indice) => {
    const numeroFila = indice + 2; // +1 por la cabecera y +1 por índice 0
    const clave = fila.slug?.trim();
    if (!clave) {
      errores.push(`Fila ${numeroFila}: falta el slug.`);
      return;
    }
    const existente = porSlug.get(clave);
    if (!existente) {
      errores.push(`Fila ${numeroFila}: no existe la cofradía «${clave}».`);
      return;
    }

    const actualizada = structuredClone(existente);
    const tocaHorario =
      fila.salidaUltimoPaso !== undefined || fila.tiempoPasoMin !== undefined;

    try {
      if (fila.nombre) actualizada.nombre = fila.nombre;
      if (fila.nombreCorto) actualizada.nombreCorto = fila.nombreCorto;
      if (fila.emblema) actualizada.emblema = fila.emblema;
      if (fila.hermanos !== undefined) {
        actualizada.hermanos = entero(fila.hermanos, "hermanos", numeroFila, 1);
      }
      if (fila.nazarenos !== undefined) {
        actualizada.nazarenos = entero(fila.nazarenos, "nazarenos", numeroFila, 0);
      }
      if (fila.tiempoPasoMin !== undefined) {
        actualizada.tiempoPasoMin = entero(fila.tiempoPasoMin, "tiempoPasoMin", numeroFila, 1);
      }
      if (fila.salidaUltimoPaso !== undefined) {
        if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(fila.salidaUltimoPaso)) {
          throw new Error(
            `Fila ${numeroFila}: salidaUltimoPaso debe ser HH:MM (${fila.salidaUltimoPaso}).`,
          );
        }
        actualizada.horario = {
          ...actualizada.horario,
          salidaUltimoPaso: fila.salidaUltimoPaso,
        };
      }

      // La salida del último paso debe ser salida + tiempo de paso.
      if (tocaHorario && actualizada.tiempoPasoMin) {
        const salida = minutesOfDay(actualizada.horario.salida);
        const ultimo = minutesOfDay(actualizada.horario.salidaUltimoPaso);
        const ultimoAbs = ultimo < salida ? ultimo + 1440 : ultimo;
        if (ultimoAbs !== salida + actualizada.tiempoPasoMin) {
          throw new Error(
            `Fila ${numeroFila}: salidaUltimoPaso (${actualizada.horario.salidaUltimoPaso}) no coincide con salida + tiempoPasoMin.`,
          );
        }
      }
    } catch (error) {
      errores.push(error instanceof Error ? error.message : String(error));
      return;
    }

    const validada = cofradiaSchema.safeParse(actualizada);
    if (!validada.success) {
      errores.push(`Fila ${numeroFila}: ${formatearErroresZod(validada.error)}`);
      return;
    }
    cofradias.push(validada.data as Cofradia);
  });

  if (errores.length > 0) {
    return { cofradias: [], errores: errores.slice(0, 6), actualizadas: 0 };
  }
  return { cofradias, errores: [], actualizadas: cofradias.length };
}

/** Punto de entrada del panel: parsea y aplica en una sola llamada. */
export function importarCofradiasCsv(
  texto: string,
  existentes: readonly Cofradia[],
): ResultadoCsv {
  let filas: FilaCsv[];
  try {
    filas = parsearCsv(texto);
  } catch (error) {
    return {
      cofradias: [],
      errores: [error instanceof Error ? error.message : String(error)],
      actualizadas: 0,
    };
  }
  if (filas.length === 0) {
    return { cofradias: [], errores: ["El CSV no contiene filas de datos."], actualizadas: 0 };
  }
  return aplicarCsv(filas, existentes);
}

function escapar(valor: string | number | undefined): string {
  if (valor === undefined) return "";
  const texto = protegerFormula(String(valor));
  return /[";\r\n]/.test(texto) ? `"${texto.replace(/"/g, '""')}"` : texto;
}

/** Exporta las fichas actuales en el mismo formato que acepta la importación. */
export function generarCsv(cofradias: readonly Cofradia[]): string {
  const lineas = [COLUMNAS_CSV.join(";")];
  for (const cofradia of cofradias) {
    lineas.push(
      [
        cofradia.slug,
        cofradia.nombre,
        cofradia.nombreCorto,
        cofradia.hermanos,
        cofradia.nazarenos,
        cofradia.tiempoPasoMin ?? "",
        cofradia.horario.salidaUltimoPaso,
        cofradia.emblema,
      ]
        .map(escapar)
        .join(";"),
    );
  }
  return `\uFEFF${lineas.join("\r\n")}\r\n`;
}
