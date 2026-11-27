"use client";

import { useState } from "react";
import { Box, Layers, X } from "lucide-react";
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
  // Los cortes se usan al planificar rutas, pero no se dibujan en el mapa.
  cortes: false,
  puntos: true,
  templos: true,
};

const FILAS: {
  clave: keyof CapasVisibles;
  etiqueta: string;
  muestra: "linea" | "punto" | "corte";
}[] = [
  { clave: "cortejo", etiqueta: "Cortejos en la calle", muestra: "punto" },
  { clave: "recorridos", etiqueta: "Recorridos de hermandades", muestra: "linea" },
];

function Muestra({ tipo }: { tipo: "linea" | "punto" | "corte" | "templo" | "carrera" }) {
  if (tipo === "linea")
    return (
      <span
        className="h-0.5 w-5 rounded-full bg-gradient-to-r from-pink-400 via-sky-400 to-amber-300"
        aria-hidden
      />
    );
  if (tipo === "corte")
    return (
      <span className="flex items-center gap-0.5" aria-hidden>
        <span className="h-0.5 w-2.5 rounded-full bg-red-500" />
        <span className="h-0.5 w-2.5 border-t-2 border-dashed border-orange-400" />
      </span>
    );
  if (tipo === "carrera")
    return <span className="h-1 w-5 rounded-full bg-gradient-to-r from-gold-400 to-wine" aria-hidden />;
  if (tipo === "templo")
    return <span className="h-2.5 w-2.5 rounded-full border border-plum-300 bg-plum-500" aria-hidden />;
  return <span className="h-2 w-2 rounded-full bg-gold-300 shadow-[0_0_6px_1px_rgba(240,210,122,0.5)]" aria-hidden />;
}

export function MapLegend({
  capas,
  onToggle,
  estiloIndex,
  onEstilo,
  vista3d = false,
  onVista3d,
  className,
}: {
  capas: CapasVisibles;
  onToggle: (clave: keyof CapasVisibles) => void;
  estiloIndex: number;
  onEstilo: (indice: number) => void;
  /** Edificios extruidos sobre el mapa base (sin token: usa las teselas vectoriales del estilo). */
  vista3d?: boolean;
  onVista3d?: (activo: boolean) => void;
  className?: string;
}) {
  const [abierta, setAbierta] = useState(false);
  const estiloActivo = ESTILOS_MAPA[estiloIndex] ?? ESTILOS_MAPA[0];

  return (
    <div className={cn("flex flex-col items-end gap-2", className)}>
      <div className="flex items-center gap-2">
        {onVista3d && (
          <button
            type="button"
            onClick={() => onVista3d(!vista3d)}
            aria-label="Ciudad en 3D"
            aria-pressed={vista3d}
            title={vista3d ? "Volver al mapa en 2D" : "Ver los edificios de Jerez en 3D"}
            className={cn(
              "focus-ring flex items-center gap-1.5 rounded-full border px-3 py-2 text-xs font-medium shadow-lg shadow-black/40 backdrop-blur transition",
              vista3d
                ? "border-gold-400/50 bg-gold-400/20 text-gold-100"
                : "border-white/10 bg-night-900/90 text-cream/80 hover:border-gold-400/30 hover:text-cream",
            )}
          >
            <Box className="h-4 w-4" aria-hidden />
            3D
          </button>
        )}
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
      </div>

      {abierta && (
        <div
          id="mapa-capas-panel"
          className="w-[248px] rounded-2xl border border-white/10 bg-night-900/95 p-3 text-xs shadow-2xl shadow-black/50 backdrop-blur-xl"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-[0.625rem] font-semibold uppercase tracking-[0.18em] text-cream/45">Capas</p>
            <button
              type="button"
              onClick={() => setAbierta(false)}
              className="focus-ring rounded-full p-1 text-cream/50 transition hover:bg-white/5 hover:text-cream"
              aria-label="Cerrar el panel de capas"
            >
              <X className="h-3.5 w-3.5" aria-hidden />
            </button>
          </div>

          <p className="mt-2 rounded-lg bg-white/[0.03] px-2 py-2 text-[0.625rem] leading-relaxed text-cream/55">
            <span className="font-semibold text-cream/75">Cómo leerlo. </span>
            Cada línea de color es una cofradía; la más brillante es la seleccionada. Los cortes
            no se dibujan en el mapa, pero sí se tienen en cuenta al planificar una ruta a pie o en
            silla de ruedas.
          </p>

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
                        "grid h-4 w-4 shrink-0 place-items-center rounded border text-[0.5625rem]",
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

          <p className="text-[0.625rem] font-semibold uppercase tracking-[0.18em] text-cream/45">Mapa base</p>
          <div className="mt-2 grid grid-cols-2 gap-1" role="group" aria-label="Estilo del mapa base">
            {ESTILOS_MAPA.map((estilo, indice) => (
              <button
                key={estilo.id}
                type="button"
                onClick={() => onEstilo(indice)}
                aria-pressed={indice === estiloIndex}
                className={cn(
                  "focus-ring rounded-lg border px-1.5 py-1.5 text-[0.625rem] font-medium transition",
                  indice === estiloIndex
                    ? "border-gold-400/50 bg-gold-400/15 text-gold-200"
                    : "border-white/10 bg-white/[0.03] text-cream/55 hover:text-cream",
                )}
              >
                {estilo.label}
              </button>
            ))}
          </div>
          <p className="mt-2 text-[0.625rem] leading-relaxed text-cream/60">
            Mapa base: {estiloActivo.label}. Si un estilo público no carga, la app cambia sola al
            siguiente.
          </p>

          <div className="my-3 h-px w-full bg-white/10" />
          <p className="text-[0.625rem] font-semibold uppercase tracking-[0.18em] text-cream/45">
            Vista 3D
          </p>
          <p className="mt-1.5 text-[0.625rem] leading-relaxed text-cream/60">
            {vista3d
              ? "Los edificios son las huellas reales de OpenStreetMap, extruidas a su altura. Inclina y gira el mapa para recorrer las calles."
              : "Pulsa «3D» para levantar el caserío real de Jerez sobre el mapa. Sin claves ni geometría inventada."}
          </p>
        </div>
      )}
    </div>
  );
}
