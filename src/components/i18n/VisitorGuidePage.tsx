import Link from "next/link";
import { ArrowRight, CalendarDays, Globe2, Info, MapPinned } from "lucide-react";
import { Badge, HeroFoto } from "@/components/ui";
import {
  GUIAS_VISITANTE,
  type LocaleVisitante,
} from "@/lib/i18n/guia-visitante";
import type { Cofradia } from "@/lib/types";
import { DEMO_DAYS } from "@/lib/demo-clock";

/** Guía breve para visitantes; el detalle operativo sigue en español. */
export function VisitorGuidePage({
  locale,
  cofradias,
}: {
  locale: LocaleVisitante;
  cofradias: readonly Cofradia[];
}) {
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
    <div className="space-y-10" lang={guia.lang}>
      <HeroFoto
        fotoId="cirios"
        eyebrow={guia.eyebrow}
        titulo={guia.titulo}
        descripcion={guia.intro}
        compacta
        acciones={
          <>
            <Badge tone="gold">{guia.lang.toUpperCase()}</Badge>
            {otros.map((otro) => (
              <Link key={otro.href} href={otro.href} className="btn-outline">
                <Globe2 className="h-3.5 w-3.5" aria-hidden />
                {otro.label}
              </Link>
            ))}
          </>
        }
      />

      <p className="surface flex items-start gap-2 border-gold-400/20 bg-gold-400/[0.05] p-4 text-body text-gold-100">
        <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
        <span>
          {locale === "en"
            ? "This is a visitor guide in English. The live map, the schedules and the cofradía pages are in Spanish."
            : "Ceci est un guide du visiteur en français. La carte, les horaires et les fiches des confréries sont en espagnol."}{" "}
          <Link
            href="/"
            className="font-medium text-gold-200 underline underline-offset-2"
          >
            {locale === "en" ? "Open the app in Spanish" : "Ouvrir l’application en espagnol"}
          </Link>
          .
        </span>
      </p>

      <p className="surface flex items-start gap-2 border-gold-400/20 bg-gold-400/[0.05] p-4 text-body text-gold-100">
        <CalendarDays className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
        {guia.fechas}
      </p>

      <section aria-labelledby="guia-visitante" className="space-y-5">
        <h2 id="guia-visitante" className="section-title">
          {locale === "en" ? "What to know" : "À savoir"}
        </h2>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {guia.bloques.map((bloque) => (
            <li key={bloque.titulo} className="card card-hover space-y-1.5 p-4">
              <p className="font-display text-lg text-cream">{bloque.titulo}</p>
              <p className="text-body">{bloque.texto}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="programa-visitante" className="space-y-4">
        <div>
          <h2 id="programa-visitante" className="section-title">
            {guia.programa.titulo}
          </h2>
          <p className="text-body mt-2">{guia.programa.intro}</p>
        </div>
        <div className="grid gap-2 sm:grid-cols-4">
          <span className="eyebrow">{guia.programa.hermandad}</span>
          <span className="eyebrow">{guia.programa.salida}</span>
          <span className="eyebrow">{guia.programa.carrera}</span>
          <span className="eyebrow">{guia.programa.recogida}</span>
        </div>
        <div className="space-y-2">
          {DEMO_DAYS.map((dia) => {
            const cofradiasDelDia = cofradias.filter((c) => c.dia === dia.id).sort((a, b) =>
              a.horario.salida.localeCompare(b.horario.salida),
            );
            if (cofradiasDelDia.length === 0) return null;
            return (
              <details key={dia.id} className="surface group px-4 py-3">
                <summary className="focus-ring flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-lg font-medium text-cream [&::-webkit-details-marker]:hidden">
                  <span>{guia.programa.dias[dia.id] ?? dia.nombre}</span>
                  <span className="text-sm tabular-nums text-gold-300">
                    {cofradiasDelDia.length}
                  </span>
                </summary>
                <ul className="mt-3 divide-y divide-white/[0.07] border-t border-white/[0.07]">
                  {cofradiasDelDia.map((cofradia) => (
                    <li
                      key={cofradia.id}
                      className="grid gap-1 py-2 text-sm sm:grid-cols-4 sm:items-center sm:gap-3"
                    >
                      <Link
                        className="min-w-0 truncate text-gold-300 underline-offset-2 hover:underline"
                        href={`/mapa?dia=${dia.id}&hora=${cofradia.horario.salida}&cofradia=${cofradia.slug}`}
                      >
                        {cofradia.nombreCorto}
                      </Link>
                      <span className="tabular-nums text-cream/90">{cofradia.horario.salida}</span>
                      <span className="tabular-nums text-cream/90">{cofradia.horario.carreraInicio}</span>
                      <span className="tabular-nums text-cream/90">{cofradia.horario.recogida}</span>
                    </li>
                  ))}
                </ul>
              </details>
            );
          })}
        </div>
        <p className="text-small">{guia.programa.nota}</p>
      </section>

      <section aria-label={guia.plano.titulo} className="surface-strong space-y-2 p-5">
        <p className="font-display text-xl text-cream">{guia.plano.titulo}</p>
        <p className="text-body">{guia.plano.texto}</p>
        <Link href="/plano" className="inline-flex items-center gap-1 text-sm text-gold-300 underline">
          {guia.plano.enlace}
          <ArrowRight className="h-3.5 w-3.5" aria-hidden />
        </Link>
      </section>

      <section aria-label={guia.etiqueta} className="surface-strong space-y-3 p-5">
        <p className="eyebrow flex items-center gap-2">
          <MapPinned className="h-3.5 w-3.5" aria-hidden />
          {guia.etiqueta}
        </p>
        <ul className="grid gap-2 sm:grid-cols-2">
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
      </section>

      <p className="text-small">{guia.aviso}</p>
    </div>
  );
}
