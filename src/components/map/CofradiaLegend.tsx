"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, ChevronDown, Eye, EyeOff, ListFilter, X } from "lucide-react";
import type { Cofradia } from "@/lib/types";
import { colorRutaMapa } from "@/lib/map/palette";
import { cn } from "@/lib/cn";

/**
 * Lista de cofradías con su color y su interruptor de visibilidad. Se usa
 * dentro del panel de capas para que todos los elementos del mapa vivan en el
 * mismo sitio.
 */
export function ContenidoCofradias({
  cofradias,
  ocultas,
  onToggle,
  id,
}: {
  cofradias: Cofradia[];
  ocultas: string[];
  onToggle: (id: string) => void;
  id?: string;
}) {
  return (
    <div id={id}>
      <div className="mb-2 flex items-center justify-between gap-2">
        <p className="eyebrow">Cofradías del día</p>
        <span className="text-[0.6875rem] text-cream/70">{cofradias.length}</span>
      </div>
      <ul className="space-y-0.5">
        {cofradias.map((cofradia) => {
          const visible = !ocultas.includes(cofradia.id);
          return (
            <li key={cofradia.id} className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => onToggle(cofradia.id)}
                aria-pressed={visible}
                className={cn(
                  "focus-ring flex min-h-11 min-w-0 flex-1 items-center gap-3 rounded-xl px-2 text-left transition hover:bg-white/[0.06]",
                  visible ? "text-cream" : "text-cream/70",
                )}
              >
                <span
                  className={cn(
                    "h-3 w-3 shrink-0 rounded-full ring-2 ring-white/10",
                    !visible && "opacity-30",
                  )}
                  style={{ backgroundColor: colorRutaMapa(cofradia) }}
                  aria-hidden
                />
                <span className="min-w-0 flex-1 truncate text-sm">{cofradia.nombreCorto}</span>
                {visible ? (
                  <Eye className="h-3.5 w-3.5 shrink-0 text-gold-300/95" aria-hidden />
                ) : (
                  <EyeOff className="h-3.5 w-3.5 shrink-0" aria-hidden />
                )}
                <span className="sr-only">
                  {visible ? "Ocultar" : "Mostrar"} {cofradia.nombreCorto} en el mapa
                </span>
              </button>
              <Link
                href={`/cofradias/${cofradia.slug}`}
                aria-label={`Ver ficha de ${cofradia.nombreCorto}`}
                className="focus-ring grid h-11 w-9 shrink-0 place-items-center rounded-xl text-gold-200 transition hover:bg-gold-400/10"
              >
                <ArrowUpRight className="h-4 w-4" aria-hidden />
              </Link>
            </li>
          );
        })}
      </ul>
      <p className="mt-2 px-2 text-[0.6875rem] leading-relaxed text-cream/60">
        El color del mapa se asigna por día a partir del atuendo y se separa del resto de
        cofradías que salen juntas.
      </p>
    </div>
  );
}

/**
 * Leyenda compacta de colores. Permite mostrar u ocultar cada cofradía sobre
 * el mapa sin perder el resto de información (sus horarios siguen en el panel).
 */
export function CofradiaLegend({
  cofradias,
  ocultas,
  onToggle,
  className,
}: {
  cofradias: Cofradia[];
  ocultas: string[];
  onToggle: (id: string) => void;
  className?: string;
}) {
  const [abierta, setAbierta] = useState(false);
  const contenedor = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!abierta) return;
    const fuera = (evento: PointerEvent) => {
      if (!contenedor.current?.contains(evento.target as Node)) setAbierta(false);
    };
    const escape = (evento: KeyboardEvent) => {
      if (evento.key === "Escape") setAbierta(false);
    };
    document.addEventListener("pointerdown", fuera);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", fuera);
      document.removeEventListener("keydown", escape);
    };
  }, [abierta]);

  if (cofradias.length === 0) return null;

  return (
    <div ref={contenedor} className={cn("pointer-events-auto", className)}>
      <button
        type="button"
        onClick={() => setAbierta((valor) => !valor)}
        aria-expanded={abierta}
        aria-controls="leyenda-cofradias"
        className={cn(
          "focus-ring inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-medium shadow-lg shadow-black/40 backdrop-blur transition",
          abierta
            ? "border-gold-400/50 bg-night-900/95 text-gold-200"
            : "border-white/15 bg-night-900/95 text-cream/90 hover:text-cream",
        )}
      >
        <ListFilter className="h-4 w-4 text-gold-300" aria-hidden />
        Leyenda
        <span className="tabular-nums text-cream/85">{cofradias.length}</span>
        <ChevronDown className={cn("h-3 w-3 transition", abierta && "rotate-180")} aria-hidden />
      </button>

      {abierta && (
        <div className="surface-strong mt-2 max-h-[min(46dvh,300px)] w-60 overflow-y-auto rounded-2xl p-2.5 shadow-2xl shadow-black/60">
          <div className="mb-1 flex items-center justify-end px-1">
            <button
              type="button"
              onClick={() => setAbierta(false)}
              className="focus-ring grid h-11 w-11 place-items-center rounded-full text-cream/90 transition hover:bg-white/5 hover:text-cream"
              aria-label="Cerrar la leyenda"
            >
              <X className="h-4 w-4" aria-hidden />
            </button>
          </div>
          <ContenidoCofradias
            id="leyenda-cofradias"
            cofradias={cofradias}
            ocultas={ocultas}
            onToggle={onToggle}
          />
        </div>
      )}
    </div>
  );
}
