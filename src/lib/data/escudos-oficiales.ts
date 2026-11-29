/**
 * Slugs con escudo oficial en `public/escudos/<slug>.svg`.
 *
 * Por defecto se muestra el blasón vectorial generado a partir de los colores
 * y el motivo de cada corporación. Eso evita peticiones 404 (y el icono de
 * imagen rota) en las 46 fichas. Si una hermandad aporta su escudo, coloca el
 * SVG en `public/escudos/` y añade aquí su slug para que se muestre en lugar
 * del blasón generado.
 */
export const ESCUDOS_OFICIALES: ReadonlySet<string> = new Set<string>([
  // Ejemplo: "la-caridad",
]);
