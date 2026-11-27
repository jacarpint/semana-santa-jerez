import type { Metadata } from "next";
import { VisitorGuidePage } from "@/components/i18n/VisitorGuidePage";

export const metadata: Metadata = {
  title: "Semaine Sainte à Jerez : guide du visiteur",
  description:
    "Petit guide en français de la Semaine Sainte à Jerez de la Frontera : parcours officiel, saetas, madrugada, savoir-vivre, déplacements et accessibilité.",
  alternates: {
    canonical: "/fr",
    languages: { es: "/", en: "/en", fr: "/fr" },
  },
};

export default function FrenchGuidePage() {
  return <VisitorGuidePage locale="fr" />;
}
