/**
 * Importación de cofradías desde JSON validado con zod.
 *
 * Acepta un array de fichas o `{ cofradias: [...] }`. Es todo o nada: si una
 * ficha es inválida no se importa ninguna, para no dejar el dataset a medias.
 */

import type { Cofradia } from "@/lib/types";
import { cofradiaSchema, formatearErroresZod } from "./schema";

export interface ResultadoImportacion {
  cofradias: Cofradia[];
  errores: string[];
}

export function parsearCofradiasJson(texto: string): ResultadoImportacion {
  let parsed: unknown;
  try {
    parsed = JSON.parse(texto);
  } catch {
    return { cofradias: [], errores: ["El texto no es un JSON válido."] };
  }

  const lista = Array.isArray(parsed)
    ? parsed
    : (parsed as { cofradias?: unknown } | null)?.cofradias;

  if (!Array.isArray(lista)) {
    return {
      cofradias: [],
      errores: ["Se espera un array de cofradías o un objeto { cofradias: [...] }."],
    };
  }
  if (lista.length === 0) {
    return { cofradias: [], errores: ["El archivo no contiene cofradías."] };
  }

  const cofradias: Cofradia[] = [];
  const errores: string[] = [];

  lista.forEach((item, indice) => {
    const resultado = cofradiaSchema.safeParse(item);
    if (resultado.success) {
      cofradias.push(resultado.data as Cofradia);
    } else {
      errores.push(`Ficha ${indice + 1}: ${formatearErroresZod(resultado.error)}`);
    }
  });

  if (errores.length > 0) return { cofradias: [], errores };
  return { cofradias, errores: [] };
}
