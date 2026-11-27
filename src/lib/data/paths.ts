import path from "node:path";

/**
 * Rutas del snapshot de temporada publicado desde el panel.
 *
 * En producción conviene apuntar `CARRERA_DATA_DIR` a un volumen persistente
 * (por ejemplo `/var/lib/carrera-oficial`) y no a `public/`, que puede ser de
 * solo lectura en algunos despliegues. Si el directorio está dentro de
 * `public/`, Next también sirve los JSON como estáticos, pero la app siempre
 * los lee por `fs` para no depender del CDN.
 */
export function dataDir(): string {
  return (
    process.env.CARRERA_DATA_DIR ??
    path.join(process.cwd(), "public", "data", "temporada", "2027")
  );
}

export function latestFile(): string {
  return process.env.CARRERA_DATA_FILE ?? path.join(dataDir(), "latest.json");
}

export function versionFile(version: number): string {
  return path.join(dataDir(), `v${version}.json`);
}
