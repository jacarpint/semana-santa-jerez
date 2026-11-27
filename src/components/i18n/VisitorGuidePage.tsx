import Link from "next/link";
import { ArrowRight, CalendarDays, Globe2, MapPinned } from "lucide-react";
import { Badge, Card } from "@/components/ui";
import { PageHeader } from "@/components/ui/PageHeader";
import {
  GUIAS_VISITANTE,
  type LocaleVisitante,
} from "@/lib/i18n/guia-visitante";

/** Guía breve para visitantes; el detalle operativo sigue en español. */
export function VisitorGuidePage({ locale }: { locale: LocaleVisitante }) {
  const guia = GUIAS_VISITANTE[locale];
  const otros =
    locale === "en"
      ? [
          { href: "/fr", label: "Français" },
          { href: "/", label: "Español" },
        ]
      : [
          { href: "/en", label: "English" },
          { href: "/", label: "Español" },
        ];

  return (
    // El documento declara lang="es": el bloque de la guía lleva su propio
    // idioma para que los lectores no pronuncien el inglés o el francés con
    // fonética española (WCAG 3.1.2).
    <div className="space-y-8" lang={guia.lang}>
      <PageHeader
        eyebrow={guia.eyebrow}
        title={guia.titulo}
        description={guia.intro}
        actions={
          <>
            <Badge tone="gold">{guia.lang.toUpperCase()}</Badge>
            {otros.map((otro) => (
              <Link key={otro.href} href={otro.href} className="btn-outline text-xs">
                <Globe2 className="h-3.5 w-3.5" aria-hidden />
                {otro.label}
              </Link>
            ))}
          </>
        }
      />

      <p className="flex items-start gap-2 rounded-2xl border border-gold-400/20 bg-gold-400/[0.05] px-4 py-3 text-sm text-gold-100">
        <CalendarDays className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
        {guia.fechas}
      </p>

      <section aria-labelledby="guia-visitante" className="space-y-4">
        <h2 id="guia-visitante" className="font-display text-2xl text-cream">
          {locale === "en" ? "What to know" : "À savoir"}
        </h2>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {guia.bloques.map((bloque) => (
            <li key={bloque.titulo} className="card p-4">
              <p className="font-display text-lg text-cream">{bloque.titulo}</p>
              <p className="mt-1 text-xs leading-relaxed text-cream/60">{bloque.texto}</p>
            </li>
          ))}
        </ul>
      </section>

      <Card className="p-5">
        <p className="eyebrow flex items-center gap-2">
          <MapPinned className="h-3.5 w-3.5" aria-hidden />
          {guia.etiqueta}
        </p>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {guia.enlaces.map((enlace) => (
            <li key={enlace.href}>
              <Link
                href={enlace.href}
                className="inline-flex items-center gap-1 text-sm text-gold-300 transition hover:text-gold-200"
              >
                {enlace.label}
                <ArrowRight className="h-3.5 w-3.5" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      </Card>

      <p className="text-xs leading-relaxed text-cream/45">{guia.aviso}</p>
    </div>
  );
}
