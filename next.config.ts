import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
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
    ];
  },
};

export default nextConfig;
