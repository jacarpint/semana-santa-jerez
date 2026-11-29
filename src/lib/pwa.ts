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

/** Última versión de datos de la que se refrescaron las copias offline. */
export const PWA_VERSION_KEY = "carrera-oficial:datos-version:v1";

/** URLs del plan que pueden quedarse desactualizadas al publicar. */
function esUrlDelPlan(url: URL): boolean {
  return (
    url.pathname === "/plan" ||
    url.pathname === "/cofradias" ||
    url.pathname.startsWith("/cofradias/") ||
    url.pathname === "/api/configuracion" ||
    url.pathname === "/api/weather" ||
    url.pathname.startsWith("/api/mapa")
  );
}

/**
 * Cuando el panel publica una versión nueva sin desplegar, el HTML guardado
 * para uso sin conexión puede seguir enseñando horarios anteriores. Borramos
 * esas copias para que la siguiente visita con red vuelva a guardarlas al día.
 * Devuelve `true` solo cuando había una versión distinta y se han limpiado.
 */
export async function refrescarCacheSiCambioVersion(): Promise<boolean> {
  if (typeof window === "undefined" || typeof caches === "undefined") return false;
  try {
    const respuesta = await fetch("/api/estado", { cache: "no-store" });
    if (!respuesta.ok) return false;
    const datos = (await respuesta.json()) as { source?: string; version?: number | null };
    const version = `${datos.source ?? "demo"}:${datos.version ?? "demo"}`;
    if (window.localStorage.getItem(PWA_VERSION_KEY) === version) return false;

    const cache = await caches.open(PWA_CACHE);
    const claves = await cache.keys();
    await Promise.all(
      claves
        .filter((peticion) => {
          try {
            const url = new URL(peticion.url);
            return url.origin === window.location.origin && esUrlDelPlan(url);
          } catch {
            return false;
          }
        })
        .map((peticion) => cache.delete(peticion)),
    );
    window.localStorage.setItem(PWA_VERSION_KEY, version);
    return true;
  } catch {
    return false;
  }
}
