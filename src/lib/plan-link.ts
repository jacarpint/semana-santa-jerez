/**
 * Enlaces para compartir "Mi plan".
 *
 * El plan vive en `localStorage`, así que para enviarlo a otra persona se
 * codifican los `slug` en la URL (`/plan?cofradias=a,b,c`). Al abrir el enlace
 * la app no guarda nada automáticamente: muestra las hermandades y pide
 * confirmación para añadirlas. También se filtran los slugs desconocidos para
 * que un enlace manipulado no meta basura en el plan.
 */

export const PLAN_SLUGS_PARAM = "cofradias";
export const MAX_SLUGS_ENLACE = 46;

/** Lee una lista de slugs de la URL, deduplicada y limitada a las válidas. */
export function parsearSlugsPlan(
  valor: string | null | undefined,
  validas: readonly string[],
): string[] {
  if (!valor) return [];
  const permitidas = new Set(validas);
  const vistos = new Set<string>();
  const salida: string[] = [];

  for (const bruto of valor.split(",")) {
    const slug = bruto.trim();
    if (!slug || !permitidas.has(slug) || vistos.has(slug)) continue;
    vistos.add(slug);
    salida.push(slug);
    if (salida.length >= MAX_SLUGS_ENLACE) break;
  }

  return salida;
}

/** Construye la URL absoluta del plan con los slugs indicados. */
export function construirEnlacePlan(
  origen: string,
  slugs: readonly string[],
  maximo = MAX_SLUGS_ENLACE,
): string {
  const base = origen.replace(/\/+$/, "");
  const lista = Array.from(new Set(slugs.map((slug) => slug.trim()).filter(Boolean))).slice(
    0,
    Math.max(0, maximo),
  );
  const params = new URLSearchParams();
  if (lista.length > 0) params.set(PLAN_SLUGS_PARAM, lista.join(","));
  const query = params.toString();
  return `${base}/plan${query ? `?${query}` : ""}`;
}

/** Quita el parámetro del plan de una URL, conservando el resto. */
export function limpiarEnlacePlan(href: string): string {
  try {
    const url = new URL(href);
    url.searchParams.delete(PLAN_SLUGS_PARAM);
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return href;
  }
}
