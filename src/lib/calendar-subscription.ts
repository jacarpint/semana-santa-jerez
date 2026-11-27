/**
 * URLs del calendario suscribible de "Mi plan".
 *
 * La misma URL `https://` se puede añadir a Google Calendar, Apple Calendar u
 * Outlook. En iOS/macOS el esquema `webcal://` abre directamente la app de
 * calendario; en el resto se copia la URL https.
 */

export function urlSuscripcionICS(origen: string, slugs: readonly string[]): string {
  const base = origen.replace(/\/$/, "");
  const lista = encodeURIComponent(slugs.join(","));
  return `${base}/api/calendario?cofradias=${lista}&suscribir=1`;
}

export function urlWebcal(httpsUrl: string): string {
  return httpsUrl.replace(/^https?:\/\//, "webcal://");
}
