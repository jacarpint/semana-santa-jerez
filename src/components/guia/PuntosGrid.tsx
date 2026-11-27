"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Church,
  Compass,
  Eye,
  Footprints,
  Landmark,
  Lightbulb,
  MapPinned,
  MapPin,
  Sparkles,
  UtensilsCrossed,
  type LucideIcon,
} from "lucide-react";
import { Badge, type BadgeTone } from "@/components/ui";
import { cn } from "@/lib/cn";
import type { Aforo, Punto, PuntoRecomendado, TipoPunto } from "@/lib/types";

export interface PuntoGuia {
  recomendado: PuntoRecomendado;
  punto: Punto;
  /** Cofradías que pasan por este punto (para enlazar sus fichas). */
  cofradias: { slug: string; nombreCorto: string }[];
}

type FiltroAforo = "todos" | Aforo;

const AFORO_INFO: Record<Aforo, { label: string; description: string; tone: BadgeTone }> = {
  alto: {
    label: "Aforo alto",
    description: "Muy concurrido: se llena pronto, llega con tiempo.",
    tone: "wine",
  },
  medio: {
    label: "Aforo medio",
    description: "Ambiente animado: se puede ver bien con margen.",
    tone: "gold",
  },
  bajo: {
    label: "Aforo bajo",
    description: "Tranquilo: poco público y buenos huecos.",
    tone: "green",
  },
};

const TIPO_ICONO: Record<TipoPunto, LucideIcon> = {
  plaza: Landmark,
  templo: Church,
  mirador: Eye,
  servicio: Compass,
  barrio: MapPinned,
  gastronomia: UtensilsCrossed,
};

const TIPO_LABEL: Record<TipoPunto, string> = {
  plaza: "Plaza o calle",
  templo: "Templo",
  mirador: "Mirador",
  servicio: "Servicio",
  barrio: "Barrio",
  gastronomia: "Gastronomía",
};

const FILTROS: { id: FiltroAforo; label: string }[] = [
  { id: "todos", label: "Todos los puntos" },
  { id: "bajo", label: "Aforo bajo" },
  { id: "medio", label: "Aforo medio" },
  { id: "alto", label: "Aforo alto" },
];

/** Grid filtrable de puntos recomendados para ver el paso de las cofradías. */
export function PuntosGrid({ puntos }: { puntos: PuntoGuia[] }) {
  const [aforo, setAforo] = useState<FiltroAforo>("todos");

  const filtrados = useMemo(
    () => (aforo === "todos" ? puntos : puntos.filter((item) => item.recomendado.aforo === aforo)),
    [aforo, puntos],
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="scroll-x" role="group" aria-label="Filtrar puntos por aforo">
          {FILTROS.map((filtro) => (
            <button
              key={filtro.id}
              type="button"
              onClick={() => setAforo(filtro.id)}
              aria-pressed={aforo === filtro.id}
              className={cn(
                "shrink-0 rounded-full border px-3 py-1.5 text-xs transition",
                aforo === filtro.id
                  ? "border-gold-400/50 bg-gold-400/15 text-gold-200"
                  : "border-white/10 bg-white/[0.03] text-cream/60 hover:text-cream",
              )}
            >
              {filtro.label}
            </button>
          ))}
        </div>
        <p className="text-[0.6875rem] text-cream/45" aria-live="polite">
          {filtrados.length} {filtrados.length === 1 ? "punto" : "puntos"} para ver el paso
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {filtrados.map(({ recomendado, punto, cofradias }) => {
          const aforoInfo = AFORO_INFO[recomendado.aforo];
          const Icono = TIPO_ICONO[punto.tipo];
          return (
            <article
              key={recomendado.id}
              className="card flex flex-col gap-3 p-5"
            >
              <div className="flex items-start gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/[0.05] text-gold-300 ring-1 ring-white/10">
                  <Icono className="h-5 w-5" aria-hidden />
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="font-display text-xl leading-tight text-cream">
                    {punto.nombre}
                  </h3>
                  <p className="mt-0.5 text-[0.6875rem] uppercase tracking-[0.14em] text-cream/35">
                    {TIPO_LABEL[punto.tipo]}
                  </p>
                </div>
                <Badge tone={aforoInfo.tone} className="shrink-0">
                  {aforoInfo.label}
                </Badge>
              </div>

              <p className="text-sm leading-relaxed text-cream/55">{punto.descripcion}</p>

              <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-3">
                <p className="flex items-center gap-1.5 text-[0.625rem] font-semibold uppercase tracking-[0.16em] text-gold-300/80">
                  <Sparkles className="h-3 w-3" aria-hidden />
                  Por qué merece la pena
                </p>
                <p className="mt-1 text-xs leading-relaxed text-cream/60">{recomendado.porque}</p>
              </div>

              <div className="rounded-xl border border-gold-400/15 bg-gold-400/[0.05] p-3">
                <p className="flex items-center gap-1.5 text-[0.625rem] font-semibold uppercase tracking-[0.16em] text-gold-200/90">
                  <Lightbulb className="h-3 w-3" aria-hidden />
                  Consejo de calle
                </p>
                <p className="mt-1 text-xs leading-relaxed text-cream/60">{recomendado.consejo}</p>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1 text-[0.6875rem] text-cream/35">
                  <Footprints className="h-3 w-3" aria-hidden />
                  Pasan:
                </span>
                {cofradias.map((cofradia) => (
                  <Link
                    key={cofradia.slug}
                    href={`/cofradias/${cofradia.slug}`}
                    className="rounded-full border border-white/10 bg-white/[0.03] px-2 py-0.5 text-[0.6875rem] text-cream/60 transition hover:border-gold-400/30 hover:text-gold-200"
                  >
                    {cofradia.nombreCorto}
                  </Link>
                ))}
                {cofradias.length === 0 && (
                  <span className="text-[0.6875rem] text-cream/35">varias hermandades</span>
                )}
              </div>

              <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-3">
                <p className="flex items-center gap-1 text-[0.6875rem] text-cream/40">
                  <MapPin className="h-3 w-3" aria-hidden />
                  {aforoInfo.description}
                </p>
                <Link
                  href={`/mapa?point=${punto.id}`}
                  className="inline-flex items-center gap-1 text-xs font-medium text-gold-300/85 transition hover:text-gold-200"
                >
                  <MapPinned className="h-3.5 w-3.5" aria-hidden />
                  Ver en el mapa
                  <ArrowRight className="h-3 w-3" aria-hidden />
                </Link>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
