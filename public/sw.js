/**
 * Service worker mínimo de la PWA.
 *
 * - Navegaciones: red primero; las páginas del plan se guardan al visitarlas
 *   con red y sirven de respaldo cuando falla la cobertura en plena calle.
 * - Estáticos, fotografía editorial y assets de Cesium/MapLibre: caché primero.
 *
 * Las APIs de posiciones/avisos no se cachean para no mostrar datos antiguos.
 * Sí se guardan la geometría del mapa, la configuración y la última meteo.
 */
/**
 * Versión de la caché: la misma que `PWA_CACHE` de `src/lib/pwa.ts`, derivada
 * del id de build que `PwaRegister` añade como query (`/sw.js?v=…`). Así cada
 * despliegue usa una caché nueva y `activate` borra la anterior, sin mezclar
 * HTML viejo con chunks nuevos (causa de «This page couldn't load»).
 */
const VERSION = new URL(self.location.href).searchParams.get("v") || "dev";
const CACHE = "carrera-oficial-" + VERSION;
/**
 * Páginas que se precargan al instalar la PWA. La agenda y el plan funcionan
 * sin red; el mapa y el 3D necesitan conexión para las teselas.
 */
const APP_SHELL = [
  "/",
  "/plan",
  "/cofradias",
  "/rutas",
  "/guia",
  "/accesible",
  "/creditos",
  "/fotos/cirios.webp",
  "/fotos/nazarenos.webp",
  "/fotos/paso-dorado.webp",
  "/manifest.webmanifest",
  "/icon.svg",
];

self.addEventListener("install", (event) => {
  // allSettled: si una URL del shell falla durante un despliegue, el worker se
  // instala igual y se reintentará en la siguiente navegación.
  event.waitUntil(
    caches.open(CACHE).then((cache) =>
      Promise.allSettled(APP_SHELL.map((url) => cache.add(url))),
    ),
  );
  // El worker nuevo espera a que el usuario acepte el aviso de actualización.
  // Los fragmentos JS se sirven con red primero (ver más abajo) para que un
  // módulo antiguo no pueda mezclarse con el HTML nuevo.
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

/**
 * El plan envía las URLs de sus cofradías para guardarlas antes de salir.
 * Se usa `allSettled`: una URL caída no invalida el resto.
 */
self.addEventListener("message", (event) => {
  if (event.data?.type === "SKIP_WAITING") {
    self.skipWaiting();
    return;
  }
  if (event.data?.type !== "CACHE_URLS") return;
  const urls = Array.isArray(event.data.urls) ? event.data.urls : [];
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => Promise.allSettled(urls.map((url) => cache.add(url)))),
  );
});

/**
 * Web Push preparado. La app actual usa avisos in-app; cuando se configure el
 * backend de suscripciones, este listener mostrará la notificación del sistema.
 */
self.addEventListener("push", (event) => {
  if (!event.data) return;
  let data = {};
  try {
    data = event.data.json();
  } catch {
    data = { title: "Carrera Oficial", body: event.data.text() };
  }
  event.waitUntil(
    self.registration.showNotification(data.title ?? "Carrera Oficial", {
      body: data.body ?? "Tienes un aviso de la Semana Santa.",
      icon: "/icon.svg",
      badge: "/icon.svg",
      data: { url: data.url ?? "/" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  // Solo rutas internas: un payload externo no puede secuestrar la navegación.
  const destino = event.notification.data?.url;
  const url = typeof destino === "string" && destino.startsWith("/") ? destino : "/";
  event.waitUntil(
    (async () => {
      const clients = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      for (const client of clients) {
        if ("focus" in client) {
          await client.focus();
          if ("navigate" in client) await client.navigate(url);
          return;
        }
      }
      if (self.clients.openWindow) await self.clients.openWindow(url);
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // El panel de administración nunca se sirve desde caché ni se guarda: tras
  // cerrar sesión no puede quedar accesible sin red.
  if (url.pathname === "/admin" || url.pathname.startsWith("/admin/")) return;

  // La geometría del mapa es grande y cambia poco: se guarda para que el mapa
  // siga teniendo datos sin cobertura (las teselas seguirán necesitando red).
  if (url.pathname === "/api/mapa") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => caches.match(request).then((cached) => cached || Response.error())),
    );
    return;
  }

  // Configuración y meteo: red primero, con la última copia como respaldo.
  if (url.pathname === "/api/configuracion" || url.pathname === "/api/weather") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => caches.match(request).then((cached) => cached || Response.error())),
    );
    return;
  }

  if (url.pathname.startsWith("/api/")) return;

  if (request.mode === "navigate") {
    const paginaDelPlan =
      url.pathname === "/plan" ||
      url.pathname === "/cofradias" ||
      url.pathname.startsWith("/cofradias/");
    event.respondWith(
      fetch(request)
        .then((response) => {
          // Solo guardamos las páginas que pueden consultarse sin conexión.
          // Con red siempre gana el servidor, así que una publicación nueva
          // refresca la copia en la siguiente visita. El nombre de la caché
          // incluye el build, por lo que no se mezclan chunks de otro despliegue.
          if (response.ok && paginaDelPlan) {
            const copy = response.clone();
            caches.open(CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() =>
          caches.match(request).then((cached) => cached || caches.match("/")),
        ),
    );
    return;
  }

  // Código JavaScript/CSS: red primero. Un módulo cacheado de otro build
  // provoca errores de "module factory is not available" aunque el HTML sea
  // nuevo. La caché solo se usa como respaldo sin conexión.
  const esCodigo =
    url.pathname.startsWith("/_next/static/") || /\.(js|mjs|css)$/.test(url.pathname);

  if (esCodigo) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => caches.match(request).then((cached) => cached || Response.error())),
    );
    return;
  }

  const isStatic =
    url.pathname.startsWith("/fotos/") ||
    // Next.js sirve las fotos optimizadas desde /_next/image?url=...
    url.pathname.startsWith("/_next/image") ||
    // Modelos 3D: se cachean para que la vista 3D no los redescargue.
    url.pathname.startsWith("/models/") ||
    /\.(svg|png|jpg|jpeg|webp|woff2?|glb|gltf)$/.test(url.pathname);

  if (!isStatic) return;

  event.respondWith(
    caches.match(request).then(
      (cached) =>
        cached ||
        fetch(request).then((response) => {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copy));
          return response;
        }),
    ),
  );
});
