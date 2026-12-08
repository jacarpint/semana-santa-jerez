import { registrar } from "./log";

/**
 * Envío opcional de errores a un colector externo (Sentry-compatible, webhook
 * propio, n8n…). Sin `ERROR_WEBHOOK_URL` no hace nada: el log local sigue
 * siendo la fuente de verdad.
 *
 * Nunca se envía el mensaje del error ni cabeceras: solo evento, ruta, método
 * y digest, que permiten cruzar con el log sin filtrar datos personales.
 */
export async function reportarError(
  evento: string,
  contexto: Record<string, string | number | boolean | null>,
): Promise<void> {
  const url = process.env.ERROR_WEBHOOK_URL?.trim();
  if (!url) return;

  try {
    await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        evento,
        build: process.env.NEXT_PUBLIC_BUILD_ID ?? null,
        ts: new Date().toISOString(),
        ...contexto,
      }),
      signal: AbortSignal.timeout(3000),
    });
  } catch {
    // El fallo del colector no debe tumbar la petición que ya falló.
    registrar("observabilidad.webhook_fallido", "warn", { evento });
  }
}
