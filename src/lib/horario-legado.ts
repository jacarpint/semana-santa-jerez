/**
 * Compatibilidad con datos guardados antes del cambio de vocabulario.
 *
 * Hasta la temporada 2027 el campo `encierro` y el tipo de control `encierro`
 * designaban la recogida del último paso. Los snapshots publicados siguen siendo
 * válidos, así que se normalizan al leer en vez de reescribir el archivo.
 */

/** `encierro` → `recogida` en un horario, sin tocar `recogidaCruz`. */
export function normalizarHorarioLegado(valor: unknown): unknown {
  if (!valor || typeof valor !== "object" || Array.isArray(valor)) return valor;
  const entrada = valor as Record<string, unknown>;
  if (entrada.recogida !== undefined || typeof entrada.encierro !== "string") return valor;
  const { encierro, ...resto } = entrada;
  return { ...resto, recogida: encierro };
}

/** Tipo de control/hito/notificación antiguo → nombre cofrade actual. */
export function normalizarTipoLegado(valor: unknown): unknown {
  return valor === "encierro" ? "recogida" : valor;
}

/** Normaliza una lista de controles con tipos antiguos. */
export function normalizarControlesLegado(valor: unknown): unknown {
  if (!Array.isArray(valor)) return valor;
  return valor.map((control) => {
    if (!control || typeof control !== "object") return control;
    const entrada = control as Record<string, unknown>;
    if (entrada.tipo !== "encierro") return control;
    return { ...entrada, tipo: "recogida" };
  });
}
