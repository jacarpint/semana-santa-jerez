import type { Metadata } from "next";
import { VisitorGuidePage } from "@/components/i18n/VisitorGuidePage";

export const metadata: Metadata = {
  title: "Holy Week in Jerez: visitor guide",
  description:
    "A short English guide to Holy Week in Jerez de la Frontera: the official route, saetas, the madrugada, etiquette, getting around and accessibility.",
  alternates: {
    canonical: "/en",
    languages: { es: "/", en: "/en", fr: "/fr" },
  },
};

export default function EnglishGuidePage() {
  return <VisitorGuidePage locale="en" />;
}
