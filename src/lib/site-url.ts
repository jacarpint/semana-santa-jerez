/**
 * URL canónica del sitio.
 *
 * `NEXT_PUBLIC_SITE_URL` puede venir vacía (Docker, CI) o sin esquema. En esos
 * casos se usa el dominio de producción por defecto en lugar de romper el
 * build con `new URL("")`.
 */
const FALLBACK = "https://carrera-oficial-jerez.es";

export function getSiteUrl(raw: string | undefined = process.env.NEXT_PUBLIC_SITE_URL): string {
  const value = raw?.trim();
  if (!value) return FALLBACK;
  try {
    return new URL(value).origin;
  } catch {
    return FALLBACK;
  }
}

export const SITE_URL = getSiteUrl();
