import type { TipoPaso } from "@/lib/types";

const MESES_CORTOS = [
  "ene",
  "feb",
  "mar",
  "abr",
  "may",
  "jun",
  "jul",
  "ago",
  "sep",
  "oct",
  "nov",
  "dic",
] as const;

/** "2027-03-21" → "21 mar 2027". */
export function fechaCorta(iso: string): string {
  const [year, month, day] = iso.split("-").map(Number);
  return `${day} ${MESES_CORTOS[month - 1] ?? ""} ${year}`;
}

/** Normaliza texto para búsquedas: minúsculas y sin tildes. */
export function normalizar(texto: string): string {
  return texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

export const TIPO_PASO: Record<TipoPaso, { label: string; descripcion: string }> = {
  cristo: {
    label: "Cristo",
    descripcion: "Un crucificado o una imagen del Señor, normalmente sobre parihuela o paso de misterio.",
  },
  virgen: {
    label: "Virgen",
    descripcion: "Imagen de la Virgen, habitualmente bajo palio o en paso de besamanos.",
  },
  misterio: {
    label: "Misterio",
    descripcion: "Conjunto escultórico con varias figuras que narra un pasaje de la Pasión.",
  },
  palio: {
    label: "Palio",
    descripcion: "Paso de la Virgen cubierto por un palio bordado, con varales y candelería.",
  },
};
