import type { MetadataRoute } from "next";
import { getCofradiasRuntime } from "@/lib/data/runtime";

import { SITE_URL as BASE } from "@/lib/site-url";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const estaticas = [
    "",
    "/mapa",
    "/horarios",
    "/meteo",
    "/cofradias",
    "/plan",
    "/guia",
    "/rutas",
    "/rutas/tematicas",
    "/programa",
    "/plano",
    "/accesible",
    "/buscar",
    "/api",
    "/api/terminos",
    "/creditos",
    "/en",
    "/fr",
  ].map((path) => ({
    url: `${BASE}${path}`,
    lastModified: now,
    changeFrequency: "weekly" as const,
    priority: path === "" ? 1 : 0.8,
  }));

  const cofradias = await getCofradiasRuntime();
  const fichas = cofradias.map((cofradia) => ({
    url: `${BASE}/cofradias/${cofradia.slug}`,
    lastModified: now,
    changeFrequency: "monthly" as const,
    priority: 0.6,
  }));

  return [...estaticas, ...fichas];
}
