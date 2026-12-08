"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarClock,
  Church,
  Compass,
  Eye,
  Landmark,
  MapPinned,
  Users,
  UtensilsCrossed,
  type LucideIcon,
} from "lucide-react";
import { Badge, type BadgeTone } from "@/components/ui";
import { PUNTOS_CONTROL } from "@/lib/control-points";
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
  { id: "todos", label: "Todos" },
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
        <div className="scroll-fade-x scroll-x gap-1.5" role="group" aria-label="Filtrar puntos por aforo">
          {FILTROS.map((filtro) => (
            <button
              key={filtro.id}
              type="button"
              onClick={() => setAforo(filtro.id)}
              aria-pressed={aforo === filtro.id}
              className={cn(
                "shrink-0 rounded-full border px-3 py-1.5 text-[0.8125rem] transition",
                aforo === filtro.id
                  ? "border-gold-400/50 bg-gold-400/15 text-gold-200"
                  : "border-white/10 bg-white/[0.03] text-cream/80 hover:text-cream",
              )}
            >
              {filtro.label}
            </button>
          ))}
        </div>
        <p className="text-[0.8125rem] text-cream/90" aria-live="polite">
          {filtrados.length} {filtrados.length === 1 ? "punto" : "puntos"}
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {filtrados.map(({ recomendado, punto, cofradias }) => {
          const aforoInfo = AFORO_INFO[recomendado.aforo];
          const Icono = TIPO_ICONO[punto.tipo];
          const control = PUNTOS_CONTROL.find((entrada) => entrada.pointId === punto.id);
          const nombres =
            cofradias.length > 2
              ? `${cofradias
                  .slice(0, 2)
                  .map((cofradia) => cofradia.nombreCorto)
                  .join(", ")} y ${cofradias.length - 2} hermandades más`
              : cofradias.map((cofradia) => cofradia.nombreCorto).join(" y ");
          return (
            <article key={recomendado.id} className="card flex flex-col p-4">
              <div className="flex items-start gap-2.5">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gold-400/10 text-gold-300 ring-1 ring-inset ring-gold-400/15">
                  <Icono className="h-4 w-4" aria-hidden />
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="font-display text-lg leading-tight text-cream">
                    {punto.nombre}
                  </h3>
                  <p className="mt-0.5 text-[0.6875rem] font-medium uppercase tracking-[0.12em] text-cream/85">
                    {TIPO_LABEL[punto.tipo]}
                  </p>
                </div>
                <Badge tone={aforoInfo.tone} className="shrink-0 px-2 py-0.5 text-[0.6875rem]">
                  {aforoInfo.label}
                </Badge>
              </div>

              <p className="mt-2.5 text-[0.8125rem] leading-relaxed text-cream/75">
                {recomendado.porque}
              </p>

              {cofradias.length > 0 && (
                <p className="mt-2 flex items-start gap-1.5 text-[0.75rem] leading-relaxed text-cream/75">
                  <Users className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold-300" aria-hidden />
                  <span>
                    Pasan <span className="font-medium text-cream">{nombres}</span>
                  </span>
                </p>
              )}

              <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-3">
                {control ? (
                  <Link
                    href={`/horarios?vista=punto&punto=${control.id}`}
                    className="inline-flex min-h-11 shrink-0 items-center gap-1 text-[0.8125rem] font-medium text-cream/85 transition hover:text-gold-200"
                  >
                    <CalendarClock className="h-3.5 w-3.5 text-gold-300" aria-hidden />
                    Horarios de paso
                  </Link>
                ) : (
                  <span aria-hidden />
                )}
                <Link
                  href={`/mapa?point=${punto.id}`}
                  className="inline-flex min-h-11 shrink-0 items-center gap-1 text-[0.8125rem] font-medium text-gold-300 transition hover:text-gold-200"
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
