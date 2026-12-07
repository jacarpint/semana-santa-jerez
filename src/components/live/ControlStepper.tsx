"use client";

import { cn } from "@/lib/cn";
import type { LineaControl, ParadaControl } from "@/lib/live/linea-control";

/**
 * Línea de control: los puntos oficiales del recorrido con el estado de cada
 * uno. Es el mismo componente en la portada, el mapa, la ficha y la hoja
 * inferior, para que la posición de una cofradía se lea siempre igual.
 *
 * El relleno llega hasta el último control cuya cabeza ya ha pasado; el punto
 * siguiente se resalta. La hora de cada parada es la de la cruz de guía; el
 * último paso se detalla en la ficha y en la lista de horarios.
 */
export function ControlStepper({
  linea,
  variante = "tarjeta",
  className,
}: {
  linea: LineaControl;
  variante?: "tarjeta" | "ficha";
  className?: string;
}) {
  const paradas = linea.paradas.filter(
    // La salida de la Catedral es una sub-parada de la estación: mantenerla en
    // la línea de 6 puntos obliga a etiquetas de dos líneas y confunde.
    (parada) => parada.id !== "fueraCatedral" && parada.id !== "fueraSanMarcos",
  );
  if (paradas.length === 0) return null;

  const indicePasado = Math.max(
    -1,
    ...paradas.map((parada, indice) =>
      parada.estado === "pasado" || parada.estado === "pasando" ? indice : -1,
    ),
  );
  const fraccion =
    paradas.length > 1 ? Math.max(0, indicePasado) / (paradas.length - 1) : 0;
  const inset = 100 / (paradas.length * 2);

  return (
    <div className={cn("w-full", className)}>
      <div className="relative pt-1">
        {/* Raíl completo y tramo recorrido, de centro a centro de los puntos. */}
        <span
          className="absolute top-[0.72rem] h-[2px] rounded-full bg-cream/20"
          style={{ left: `${inset}%`, right: `${inset}%` }}
          aria-hidden
        />
        <span
          className="absolute top-[0.72rem] h-[2px] rounded-full bg-gold-300 transition-[width] duration-500"
          style={{
            left: `${inset}%`,
            width: `calc((100% - ${inset * 2}%) * ${fraccion})`,
            maxWidth: `calc(100% - ${inset * 2}%)`,
          }}
          aria-hidden
        />

        <ol
          className="relative grid"
          style={{ gridTemplateColumns: `repeat(${paradas.length}, minmax(0, 1fr))` }}
          aria-label="Puntos de control de la cofradía"
        >
          {paradas.map((parada) => (
            <li
              key={parada.id}
              className="flex min-w-0 flex-col items-center gap-1.5 px-0.5 text-center"
            >
              <Punto parada={parada} />
              <span
                className={cn(
                  "stepper-label min-h-[2.1em] break-words font-medium",
                  parada.estado === "pasado"
                    ? "text-cream/70"
                    : parada.estado === "pasando" || parada.estado === "siguiente"
                      ? "text-gold-200"
                      : "text-cream/85",
                )}
                title={parada.nombre}
              >
                {parada.nombreCorto}
              </span>
              {variante === "ficha" && (
                <span className="font-sans text-[0.6875rem] font-semibold tabular-nums leading-none text-cream/85">
                  {parada.horaCabeza}
                </span>
              )}
              <span className="sr-only">
                {parada.nombre}: cruz de guía {parada.horaCabeza}, último paso {parada.horaCola}.{" "}
                {parada.estado === "pasado"
                  ? "Ya ha pasado."
                  : parada.estado === "pasando"
                    ? "Está pasando."
                    : parada.estado === "siguiente"
                      ? `Siguiente: en ${Math.max(0, parada.minutosParaCabeza)} minutos.`
                      : ""}
              </span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

function Punto({ parada }: { parada: ParadaControl }) {
  const pasado = parada.estado === "pasado";
  const pasando = parada.estado === "pasando";
  const siguiente = parada.estado === "siguiente";

  return (
    <span
      className={cn(
        "relative grid h-3.5 w-3.5 shrink-0 place-items-center rounded-full border-2 transition",
        pasado && "border-gold-300 bg-gold-400",
        pasando && "border-gold-200 bg-gold-400 shadow-[0_0_0_4px_rgba(231,194,116,0.22)]",
        siguiente && "border-gold-300 bg-night-950 shadow-[0_0_0_4px_rgba(231,194,116,0.14)]",
        parada.estado === "futuro" && "border-white/30 bg-night-950",
      )}
      aria-hidden
    >
      {pasando && (
        <span className="absolute inset-0 animate-ping rounded-full bg-gold-300/40 [animation-duration:2.2s]" />
      )}
    </span>
  );
}
