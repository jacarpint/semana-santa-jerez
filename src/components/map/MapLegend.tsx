"use client";

import { useState } from "react";
import { Layers, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { ESTILOS_MAPA } from "./estilos";

export interface CapasVisibles {
  recorridos: boolean;
  cortejo: boolean;
  cortes: boolean;
  puntos: boolean;
  templos: boolean;
}

export const CAPAS_POR_DEFECTO: CapasVisibles = {
  recorridos: true,
  cortejo: true,
  cortes: true,
  puntos: true,
  templos: true,
};

const FILAS: { clave: keyof CapasVisibles; etiqueta: string; muestra: "linea" | "punto" | "corte" | "templo" }[] = [
  { clave: "recorridos", etiqueta: "Recorridos de hermandades", muestra: "linea" },
  { clave: "cortejo", etiqueta: "Cortejo en vivo", muestra: "punto" },
  { clave: "cortes", etiqueta: "Calles cortadas", muestra: "corte" },
  { clave: "puntos", etiqueta: "Puntos recomendados", muestra: "punto" },
  { clave: "templos", etiqueta: "Templos de salida", muestra: "templo" },
];

function Muestra({ tipo }: { tipo: "linea" | "punto" | "corte" | "templo" }) {
  if (tipo === "linea") return <span className="h-0.5 w-5 rounded-full bg-gradient-to-r from-cream/70 to-plum-300" aria-hidden />;
  if (tipo === "corte") return <span className="h-0.5 w-5 rounded-full border-t-2 border-dashed border-red-400" aria-hidden />;
  if (tipo === "templo")
    return <span className="h-2.5 w-2.5 rounded-full border border-plum-300 bg-plum-500" aria-hidden />;
  return <span className="h-2 w-2 rounded-full bg-gold-300 shadow-[0_0_6px_1px_rgba(240,210,122,0.5)]" aria-hidden />;
}

export function MapLegend({
  capas,
  onToggle,
  estiloIndex,
  onEstilo,
  className,
}: {
  capas: CapasVisibles;
  onToggle: (clave: keyof CapasVisibles) => void;
  estiloIndex: number;
  onEstilo: (indice: number) => void;
  className?: string;
}) {
  const [abierta, setAbierta] = useState(false);
  const estiloActivo = ESTILOS_MAPA[estiloIndex] ?? ESTILOS_MAPA[0];

  return (
    <div className={cn("flex flex-col items-end gap-2", className)}>
      <button
        type="button"
        onClick={() => setAbierta((valor) => !valor)}
        aria-expanded={abierta}
        aria-controls="mapa-capas-panel"
        className={cn(
          "focus-ring flex items-center gap-2 rounded-full border px-3 py-2 text-xs font-medium shadow-lg shadow-black/40 backdrop-blur transition",
          abierta
            ? "border-gold-400/40 bg-gold-400/15 text-gold-200"
            : "border-white/10 bg-night-900/90 text-cream/80 hover:border-gold-400/30 hover:text-cream",
        )}
      >
        <Layers className="h-4 w-4" aria-hidden />
        Capas
      </button>

      {abierta && (
        <div
          id="mapa-capas-panel"
          className="w-[248px] rounded-2xl border border-white/10 bg-night-900/95 p-3 text-xs shadow-2xl shadow-black/50 backdrop-blur-xl"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-cream/45">Capas</p>
            <button
              type="button"
              onClick={() => setAbierta(false)}
              className="focus-ring rounded-full p-1 text-cream/50 transition hover:bg-white/5 hover:text-cream"
              aria-label="Cerrar el panel de capas"
            >
              <X className="h-3.5 w-3.5" aria-hidden />
            </button>
          </div>

          <ul className="mt-2 space-y-1">
            {FILAS.map((fila) => {
              const activa = capas[fila.clave];
              return (
                <li key={fila.clave}>
                  <button
                    type="button"
                    onClick={() => onToggle(fila.clave)}
                    aria-pressed={activa}
                    className="focus-ring flex w-full items-center gap-2.5 rounded-lg px-1.5 py-1.5 text-left transition hover:bg-white/[0.05]"
                  >
                    <span
                      className={cn(
                        "grid h-4 w-4 shrink-0 place-items-center rounded border text-[9px]",
                        activa
                          ? "border-gold-400/60 bg-gold-400/20 text-gold-200"
                          : "border-white/20 bg-transparent text-transparent",
                      )}
                      aria-hidden
                    >
                      ✓
                    </span>
                    <Muestra tipo={fila.muestra} />
                    <span className={cn("flex-1", activa ? "text-cream/80" : "text-cream/35 line-through")}>
                      {fila.etiqueta}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>

          <div className="my-3 h-px w-full bg-white/10" />

          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-cream/45">Mapa base</p>
          <div className="mt-2 grid grid-cols-3 gap-1" role="group" aria-label="Estilo del mapa base">
            {ESTILOS_MAPA.map((estilo, indice) => (
              <button
                key={estilo.id}
                type="button"
                onClick={() => onEstilo(indice)}
                aria-pressed={indice === estiloIndex}
                className={cn(
                  "focus-ring rounded-lg border px-1.5 py-1.5 text-[10px] font-medium transition",
                  indice === estiloIndex
                    ? "border-gold-400/50 bg-gold-400/15 text-gold-200"
                    : "border-white/10 bg-white/[0.03] text-cream/55 hover:text-cream",
                )}
              >
                {estilo.label}
              </button>
            ))}
          </div>
          <p className="mt-2 text-[10px] leading-relaxed text-cream/35">
            Mapa base: {estiloActivo.label}. Si un estilo público no carga, la app cambia solo al siguiente.
          </p>
        </div>
      )}
    </div>
  );
}
