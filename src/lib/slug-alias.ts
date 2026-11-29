/** Mapa de slugs antiguos → slug actual. Se publica con la temporada. */
export type AliasMap = Readonly<Record<string, string>>;

/**
 * Resuelve cadenas de alias (slug viejo → slug nuevo) sin ciclos infinitos.
 * Módulo sin dependencias de servidor: también lo usa el mapa en el navegador.
 */
export function resolverAlias(aliases: AliasMap, valor: string): string {
  let actual = valor;
  const vistos = new Set<string>();
  for (let i = 0; i < 10; i++) {
    const siguiente = aliases[actual];
    if (!siguiente || vistos.has(siguiente)) break;
    vistos.add(siguiente);
    actual = siguiente;
  }
  return actual;
}
