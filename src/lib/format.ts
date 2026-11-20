/** Formateadores de texto en castellano. */

/** "45 min", "1 h 05 min". */
export function fmtMinutos(total: number): string {
  const mins = Math.max(0, Math.round(total));
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m === 0 ? `${h} h` : `${h} h ${String(m).padStart(2, "0")} min`;
}

/** "1,2 km" o "850 m". */
export function fmtDistancia(metros: number): string {
  if (metros < 1000) return `${Math.round(metros)} m`;
  return `${(metros / 1000).toFixed(1).replace(".", ",")} km`;
}

/** "21:05" a partir de Date o minutos. */
export function fmtHora(value: Date | number): string {
  if (typeof value === "number") {
    const h = Math.floor(value / 60) % 24;
    const m = value % 60;
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
  }
  return `${String(value.getHours()).padStart(2, "0")}:${String(value.getMinutes()).padStart(2, "0")}`;
}

/** "hace 12 min", "en 5 min". */
export function fmtRelativo(minutos: number): string {
  const m = Math.round(minutos);
  if (m === 0) return "ahora";
  if (m > 0) return `en ${fmtMinutos(m)}`;
  return `hace ${fmtMinutos(-m)}`;
}

/** Número con separador de miles español: 1.250. */
export function fmtNumero(n: number): string {
  return new Intl.NumberFormat("es-ES").format(n);
}

/** Porcentaje 0..1 → "42 %". */
export function fmtPorcentaje(fraction: number): string {
  return `${Math.round(fraction * 100)} %`;
}

/** Plural sencillo. */
export function plural(n: number, singular: string, pluralForm: string): string {
  return n === 1 ? singular : pluralForm;
}
