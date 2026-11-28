/**
 * Registro estructurado mínimo (JSON por línea), sin dependencias.
 *
 * Sirve para que los logs de Vercel se puedan filtrar por evento y build. Nunca
 * incluyas tokens, correos ni datos de usuarios en `contexto`: solo códigos,
 * contadores y motivos cortos.
 */
export type NivelLog = "info" | "warn" | "error";

export function registrar(
  evento: string,
  nivel: NivelLog = "info",
  contexto: Record<string, string | number | boolean | null> = {},
): void {
  const linea = JSON.stringify({
    ts: new Date().toISOString(),
    nivel,
    evento,
    build: process.env.NEXT_PUBLIC_BUILD_ID ?? null,
    ...contexto,
  });
  if (nivel === "error") console.error(linea);
  else if (nivel === "warn") console.warn(linea);
  else console.log(linea);
}

/** Convierte un error en motivo corto y seguro para registrar. */
export function motivo(error: unknown): string {
  if (error instanceof Error) return error.message.slice(0, 200);
  return String(error).slice(0, 200);
}
