/**
 * Utilidades del generador de QR para carteles, palcos y programas.
 *
 * Solo se permiten rutas internas (`/mapa`, `/cofradias/...`) para que el
 * endpoint no se convierta en un generador de QR arbitrarios.
 */

export function normalizarDestinoQr(valor: string | null | undefined): string | null {
  if (!valor) return null;
  const texto = valor.trim();
  if (!texto || texto.length > 500) return null;
  if (!texto.startsWith("/") || texto.startsWith("//")) return null;
  if (/[\r\n\t]/.test(texto)) return null;
  if (texto.startsWith("/api/")) return null;
  return texto;
}

export type TemaQr = "oscuro" | "claro";

export function coloresQr(tema: TemaQr): { dark: string; light: string } {
  return tema === "claro"
    ? { dark: "#06040c", light: "#ffffff" }
    : { dark: "#f4ead5", light: "#06040c" };
}
