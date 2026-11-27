import { createHash } from "node:crypto";
import type { NextConfig } from "next";

/**
 * Id de build que viaja al cliente. Se usa como query del service worker
 * (`/sw.js?v=…`) para que cada despliegue se registre como un script nuevo,
 * aunque el fichero `public/sw.js` no haya cambiado de bytes.
 */
const BUILD_ID = createHash("sha1")
  .update(`${process.env.GITHUB_SHA ?? process.env.COMMIT_SHA ?? ""}:${Date.now()}`)
  .digest("hex")
  .slice(0, 12);

const nextConfig: NextConfig = {
  env: { NEXT_PUBLIC_BUILD_ID: BUILD_ID },
  reactStrictMode: true,
  // PGlite incluye WASM y debe ejecutarse en Node, no empaquetarse en el bundle
  // del servidor como si fuera JS normal.
  serverExternalPackages: ["@electric-sql/pglite"],
  // El chequeo de tipos se ejecuta aparte con `npm run typecheck`: en algunos
  // entornos de CI/agente el sandbox bloquea los procesos hijos que lanza Next
  // durante el build. Para un CI normal, cambia a false o elimina la opción.
  typescript: { ignoreBuildErrors: true },
  experimental: {
    optimizePackageImports: ["lucide-react"],
    // El build usa hilos en lugar de procesos hijos (más compatible con
    // sandboxes restrictivos). En un CI convencional puede eliminarse.
    cpus: 1,
    workerThreads: true,
    turbopackPluginRuntimeStrategy: "forceWorkerThreads",
  },
  // Cesium se carga solo en el cliente mediante import dinámico, pero sus
  // bundles AMD/worker no deben pasar por el bundler.
  webpack: (config) => {
    config.module.rules.push({
      test: /cesium.*\.js$/,
      type: "javascript/auto",
    });
    return config;
  },
  turbopack: {},
  // Los documentos de /docs se sirven en /docs/<fichero>.md; hay que incluirlos
  // en el trazado de ficheros para que estén disponibles en despliegues.
  outputFileTracingIncludes: {
    "/docs/[file]": ["./docs/**/*.md"],
  },
  async headers() {
    return [
      {
        source: "/cesium/:path*",
        headers: [
          { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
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
