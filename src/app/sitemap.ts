import type { MetadataRoute } from "next";
import { COFRADIAS } from "@/lib/data/cofradias";

const BASE = process.env.NEXT_PUBLIC_SITE_URL ?? "https://carrera-oficial-jerez.es";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const estaticas = ["", "/mapa", "/cofradias", "/rutas", "/3d", "/guia", "/plan"].map((path) => ({
    url: `${BASE}${path}`,
    lastModified: now,
    changeFrequency: "weekly" as const,
    priority: path === "" ? 1 : 0.8,
  }));

  const fichas = COFRADIAS.map((cofradia) => ({
    url: `${BASE}/cofradias/${cofradia.slug}`,
    lastModified: now,
    changeFrequency: "monthly" as const,
    priority: 0.6,
  }));

  return [...estaticas, ...fichas];
}
