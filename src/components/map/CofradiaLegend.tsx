"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, Eye, EyeOff, ListFilter, X } from "lucide-react";
import type { Cofradia } from "@/lib/types";
import { colorRutaMapa } from "@/lib/map/palette";
import { cn } from "@/lib/cn";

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
          "focus-ring flex min-h-9 items-center gap-1.5 rounded-full border px-2.5 text-[0.6875rem] font-medium shadow-lg shadow-black/40 backdrop-blur transition",
          abierta
            ? "border-gold-400/50 bg-night-900/95 text-gold-200"
            : "border-white/10 bg-night-900/90 text-cream/75 hover:text-cream",
        )}
      >
        <ListFilter className="h-3.5 w-3.5 text-gold-300" aria-hidden />
        Leyenda
        <span className="tabular-nums text-cream/60">{cofradias.length}</span>
        <ChevronDown className={cn("h-3 w-3 transition", abierta && "rotate-180")} aria-hidden />
      </button>

      {abierta && (
        <div
          id="leyenda-cofradias"
          className="mt-2 max-h-[min(46dvh,280px)] w-52 overflow-y-auto rounded-2xl border border-white/10 bg-night-900/95 p-2 shadow-2xl shadow-black/60 backdrop-blur-xl"
        >
          <div className="mb-1 flex items-center justify-between px-1 py-0.5">
            <p className="eyebrow">Cofradías del día</p>
            <button
              type="button"
              onClick={() => setAbierta(false)}
              className="focus-ring rounded-full p-1 text-cream/50 transition hover:text-cream"
              aria-label="Cerrar la leyenda"
            >
              <X className="h-3.5 w-3.5" aria-hidden />
            </button>
          </div>
          <ul className="space-y-0.5">
            {cofradias.map((cofradia) => {
              const visible = !ocultas.includes(cofradia.id);
              return (
                <li key={cofradia.id}>
                  <button
                    type="button"
                    onClick={() => onToggle(cofradia.id)}
                    aria-pressed={visible}
                    className={cn(
                      "focus-ring flex min-h-9 w-full items-center gap-2 rounded-lg px-1.5 text-left transition hover:bg-white/5",
                      visible ? "text-cream" : "text-cream/40",
                    )}
                  >
                    <span
                      className={cn(
                        "h-2.5 w-2.5 shrink-0 rounded-full ring-2 ring-white/10",
                        !visible && "opacity-30",
                      )}
                      style={{ backgroundColor: colorRutaMapa(cofradia) }}
                      aria-hidden
                    />
                    <span className="min-w-0 flex-1 truncate text-xs">{cofradia.nombreCorto}</span>
                    {visible ? (
                      <Eye className="h-3.5 w-3.5 shrink-0 text-gold-300/80" aria-hidden />
                    ) : (
                      <EyeOff className="h-3.5 w-3.5 shrink-0" aria-hidden />
                    )}
                    <span className="sr-only">{visible ? "Ocultar" : "Mostrar"} {cofradia.nombreCorto}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
