import type { Metadata } from "next";
import { VisitorGuidePage } from "@/components/i18n/VisitorGuidePage";
import { getCofradiasRuntime } from "@/lib/data/runtime";

// El programa debe reflejar lo que publica el panel, no el dataset del build.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Semaine Sainte à Jerez : guide du visiteur",
  description:
    "Petit guide en français de la Semaine Sainte à Jerez de la Frontera : parcours officiel, saetas, madrugada, savoir-vivre, déplacements et accessibilité.",
  alternates: {
    canonical: "/fr",
    languages: { es: "/", en: "/en", fr: "/fr" },
  },
};

export default async function FrenchGuidePage() {
  return <VisitorGuidePage locale="fr" cofradias={await getCofradiasRuntime()} />;
}
