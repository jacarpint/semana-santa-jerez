/**
 * Nombre de la caché de la PWA. Debe coincidir con `CACHE` en `public/sw.js`.
 * Se usa desde el plan para guardar páginas y datos antes de salir a la calle.
 */
/**
 * Nombre de la caché compartida con el service worker (`public/sw.js`).
 * Si cambias uno, cambia el otro: un test lo verifica.
 */
/**
 * La caché se versiona con el id de build (inyectado por `next.config.ts`) para
 * que cada despliegue empiece limpio. Un HTML cacheado de otro build pide chunks
 * que ya no existen y Next muestra «This page couldn't load».
 */
const BUILD_ID = process.env.NEXT_PUBLIC_BUILD_ID ?? "dev";
export const PWA_CACHE = `carrera-oficial-${BUILD_ID}`;
