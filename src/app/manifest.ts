import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Carrera Oficial · Semana Santa de Jerez",
    short_name: "Carrera Oficial",
    description:
      "Guía de la Semana Santa de Jerez: cofradías, horarios, seguimiento estimado, rutas sin cortes y vista 3D.",
    start_url: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#06040c",
    theme_color: "#06040c",
    lang: "es-ES",
    categories: ["travel", "navigation", "lifestyle"],
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
