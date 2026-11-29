"use client";

import { useState } from "react";
import { Box, Layers, X } from "lucide-react";
import { cn } from "@/lib/cn";
import {
  COLOR_CARRERA,
  COLOR_CORTE_DINAMICO,
  COLOR_CORTE_FIJO,
  COLORES_RUTA,
} from "@/lib/map/palette";
import { ESTILOS_MAPA } from "./estilos";
import type { CapasVisibles } from "@/lib/map-view/capas";

// Compatibilidad: los consumidores históricos importaban estos tipos de aquí.
export type { CapasVisibles } from "@/lib/map-view/capas";
export { CAPAS_POR_DEFECTO } from "@/lib/map-view/capas";

const FILAS: {
  clave: keyof CapasVisibles;
  etiqueta: string;
  muestra: "linea" | "punto" | "corte" | "templo" | "servicio";
}[] = [
  { clave: "cortejo", etiqueta: "Cortejos en la calle", muestra: "punto" },
  { clave: "recorridos", etiqueta: "Recorridos de hermandades", muestra: "linea" },
  { clave: "cortes", etiqueta: "Cortes de calle", muestra: "corte" },
  { clave: "puntos", etiqueta: "Puntos recomendados", muestra: "punto" },
  { clave: "templos", etiqueta: "Templos", muestra: "templo" },
  { clave: "servicios", etiqueta: "Servicios y desfibriladores", muestra: "servicio" },
];

function Muestra({ tipo }: { tipo: "linea" | "punto" | "corte" | "templo" | "carrera" | "servicio" }) {
  if (tipo === "linea")
    return (
      <span
        className="h-0.5 w-5 rounded-full"
        style={{
          background: `linear-gradient(90deg, ${COLORES_RUTA[0]}, ${COLORES_RUTA[1]}, ${COLORES_RUTA[2]})`,
        }}
        aria-hidden
      />
    );
  if (tipo === "corte")
    return (
      <span className="flex items-center gap-0.5" aria-hidden>
        <span
          className="h-0.5 w-2.5 rounded-full"
          style={{ backgroundColor: COLOR_CORTE_FIJO }}
        />
        <span
          className="h-0.5 w-2.5 border-t-2 border-dashed"
          style={{ borderColor: COLOR_CORTE_DINAMICO }}
        />
      </span>
    );
  if (tipo === "carrera")
    return <span className="h-1 w-5 rounded-full bg-gradient-to-r from-gold-400 to-wine" aria-hidden />;
  if (tipo === "templo")
    return <span className="h-2.5 w-2.5 rounded-full border border-plum-300 bg-plum-500" aria-hidden />;
  if (tipo === "servicio")
    return <span className="h-2.5 w-2.5 rounded-full border border-sky-300 bg-sky-500" aria-hidden />;
  return (
    <span
      className="h-2 w-2 rounded-full"
      style={{ backgroundColor: COLOR_CARRERA, boxShadow: `0 0 6px 1px ${COLOR_CARRERA}80` }}
      aria-hidden
    />
  );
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
              "focus-ring inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-medium shadow-lg shadow-black/40 backdrop-blur transition",
              vista3d
                ? "border-gold-400/50 bg-gold-400/20 text-gold-100"
                : "border-white/15 bg-night-900/95 text-cream/90 hover:border-gold-400/40 hover:text-cream",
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
            "focus-ring inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-medium shadow-lg shadow-black/40 backdrop-blur transition",
            abierta
              ? "border-gold-400/45 bg-gold-400/15 text-gold-200"
              : "border-white/15 bg-night-900/95 text-cream/90 hover:border-gold-400/40 hover:text-cream",
          )}
        >
          <Layers className="h-4 w-4" aria-hidden />
          Capas
        </button>
      </div>

      {abierta && (
        <div
          id="mapa-capas-panel"
          className="surface-strong w-[272px] rounded-2xl p-4 text-sm shadow-2xl shadow-black/60"
        >
          <div className="flex items-center justify-between gap-3">
            <p className="eyebrow">Capas</p>
            <button
              type="button"
              onClick={() => setAbierta(false)}
              className="focus-ring grid h-11 w-11 place-items-center rounded-full text-cream/90 transition hover:bg-white/5 hover:text-cream"
              aria-label="Cerrar el panel de capas"
            >
              <X className="h-4 w-4" aria-hidden />
            </button>
          </div>

          <p className="text-small surface mt-3 px-3 py-3">
            <span className="font-semibold text-cream">Cómo leerlo. </span>
            Cada línea de color es una cofradía; la más brillante es la seleccionada. El punto dorado marca la cruz de guía y los círculos de color, los pasos. Activa «Cortes de calle» para ver en rojo macizo la carrera oficial y en naranja discontinuo el paso temporal de un cortejo. Incluso sin dibujarlos, se tienen en cuenta al planificar una ruta a pie o en silla de ruedas. Las posiciones son estimaciones calculadas, no GPS.
          </p>

          <ul className="mt-3 space-y-1">
            {FILAS.map((fila) => {
              const activa = capas[fila.clave];
              return (
                <li key={fila.clave}>
                  <button
                    type="button"
                    onClick={() => onToggle(fila.clave)}
                    aria-pressed={activa}
                    className="focus-ring flex min-h-11 w-full items-center gap-3 rounded-xl px-2 text-left transition hover:bg-white/[0.06]"
                  >
                    <span
                      className={cn(
                        "grid h-5 w-5 shrink-0 place-items-center rounded border text-xs",
                        activa
                          ? "border-gold-400/60 bg-gold-400/20 text-gold-200"
                          : "border-white/20 bg-transparent text-transparent",
                      )}
                      aria-hidden
                    >
                      ✓
                    </span>
                    <Muestra tipo={fila.muestra} />
                    <span className={cn("flex-1 text-sm", activa ? "text-cream/90" : "text-cream/70 line-through")}>
                      {fila.etiqueta}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>

          <div className="divider my-4" />

          <p className="eyebrow">Mapa base</p>
          <div className="mt-3 grid grid-cols-2 gap-2" role="group" aria-label="Estilo del mapa base">
            {ESTILOS_MAPA.map((estilo, indice) => (
              <button
                key={estilo.id}
                type="button"
                onClick={() => onEstilo(indice)}
                aria-pressed={indice === estiloIndex}
                className={cn(
                  "focus-ring min-h-11 rounded-xl border px-2 text-sm font-medium transition",
                  indice === estiloIndex
                    ? "border-gold-400/50 bg-gold-400/15 text-gold-200"
                    : "border-white/15 bg-white/[0.04] text-cream/90 hover:text-cream",
                )}
              >
                {estilo.label}
              </button>
            ))}
          </div>
          <p className="text-small mt-3">
            Mapa base: {estiloActivo.label}. Si un estilo público no carga, la app cambia sola al
            siguiente.
          </p>

          <div className="divider my-4" />
          <p className="eyebrow">
            Vista 3D
          </p>
          <p className="text-small mt-2">
            {vista3d
              ? "Los edificios son las huellas reales de OpenStreetMap, extruidas a su altura. Inclina y gira el mapa para recorrer las calles."
              : "Pulsa «3D» para levantar el caserío real de Jerez sobre el mapa. Sin claves ni geometría inventada."}
          </p>
        </div>
      )}
    </div>
  );
}
