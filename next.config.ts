import { createHash } from "node:crypto";
import type { NextConfig } from "next";

/**
 * Id de build que viaja al cliente. Se usa como query del service worker
 * (`/sw.js?v=…`) para que cada despliegue se registre como un script nuevo,
 * aunque el fichero `public/sw.js` no haya cambiado de bytes.
 */
const BUILD_ID = createHash("sha1")
  .update(
    process.env.GITHUB_SHA ??
      process.env.COMMIT_SHA ??
      process.env.VERCEL_GIT_COMMIT_SHA ??
      process.env.npm_package_version ??
      "local",
  )
  .digest("hex")
  .slice(0, 12);

const esDesarrollo = process.env.NODE_ENV !== "production";

const nextConfig: NextConfig = {
  env: { NEXT_PUBLIC_BUILD_ID: BUILD_ID },
  reactStrictMode: true,
  // El túnel de desarrollo usa un subdominio aleatorio de OpenTunnel en cada
  // arranque. Solo se permite en desarrollo; en producción no se expone.
  allowedDevOrigins: esDesarrollo ? ["**.opentunnel.xyz"] : undefined,
  // PGlite incluye WASM y debe ejecutarse en Node, no empaquetarse en el bundle
  // del servidor como si fuera JS normal.
  serverExternalPackages: ["@electric-sql/pglite"],
  // Los tipos se comprueban también en el build: un despliegue no debe poder
  // publicarse con errores de TypeScript.
  typescript: { ignoreBuildErrors: false },
  experimental: {
    optimizePackageImports: ["lucide-react"],
    // Las Server Actions también comprueban el Origin; el túnel debe estar
    // permitido para que los formularios funcionen a través de la URL pública.
    serverActions: esDesarrollo
      ? { allowedOrigins: ["**.opentunnel.xyz"] }
      : undefined,
    // El build usa hilos en lugar de procesos hijos (más compatible con
    // sandboxes restrictivos). En un CI convencional puede eliminarse.
    cpus: 1,
    workerThreads: true,
    turbopackPluginRuntimeStrategy: "forceWorkerThreads",
  },
  turbopack: {},
  // Los documentos de /docs se sirven en /docs/<fichero>.md; hay que incluirlos
  // en el trazado de ficheros para que estén disponibles en despliegues.
  /**
   * Rutas retiradas en la simplificación de la app. Se mantienen como
   * redirecciones permanentes para no romper enlaces compartidos, QR impresos
   * ni marcadores antiguos.
   */
  async redirects() {
    return [
      { source: "/pasaporte", destination: "/plan", permanent: true },
      { source: "/qr", destination: "/programa", permanent: true },
      { source: "/kiosco", destination: "/mapa", permanent: true },
      // La query se preserva: /3d?cofradia=x → /mapa?vista=3d&cofradia=x
      { source: "/3d", destination: "/mapa?vista=3d", permanent: true },
      { source: "/3d/ar", destination: "/mapa", permanent: true },
      { source: "/calle", destination: "/buscar", permanent: true },
      { source: "/cerca", destination: "/mapa", permanent: true },
      { source: "/reportes", destination: "/mapa", permanent: true },
      { source: "/familia", destination: "/guia", permanent: true },
      { source: "/facil", destination: "/accesible", permanent: true },
      { source: "/llegar", destination: "/guia", permanent: true },
      { source: "/kml", destination: "/api", permanent: true },
      { source: "/docs", destination: "/api", permanent: true },
      { source: "/docs/:path*", destination: "/api", permanent: true },
    ];
  },
  async headers() {
    return [
      {
        // Endurecimiento mínimo sin romper teselas, fuentes ni el visor 3D.
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          // Impide que la app se incruste en un iframe de terceros.
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
        ],
      },
      {
        // El navegador debe revalidar el SW en cada visita para detectar builds
        // nuevos; si se cachea, la PWA puede quedarse en una versión antigua.
        source: "/sw.js",
        headers: [{ key: "Cache-Control", value: "no-cache, no-store, must-revalidate" }],
      },
      {
        // Lo sobrescribe el panel al publicar: nunca debe servir una copia vieja.
        source: "/data/temporada/:path*",
        headers: [{ key: "Cache-Control", value: "no-cache" }],
      },
    ];
  },
};

export default nextConfig;
