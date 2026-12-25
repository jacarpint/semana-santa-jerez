"use client";

import { Timer } from "lucide-react";
import { useSimClockMinute } from "@/lib/sim-clock";
import { fmtMinutos } from "@/lib/format";
import { StatusPill } from "@/components/ui/StatusPill";
import { Progress } from "@/components/ui";
import { ControlStepper } from "@/components/live/ControlStepper";
import {
  etiquetaPasoActual,
  getLineaControl,
  posicionEnPalabras,
} from "@/lib/live/linea-control";
import { cn } from "@/lib/cn";
import type { Cofradia } from "@/lib/types";

/**
 * «Dónde está ahora» de la ficha: posición en palabras, próximo control con su
 * hora y la línea completa de controles. Sustituye al panel que solo decía el
 * estado: el dato que se viene a buscar es cuándo llega y por dónde va.
 */
export function EstadoEnVivoPanel({
  cofradia,
  className,
}: {
  cofradia: Cofradia;
  className?: string;
}) {
  const { now, label, mode } = useSimClockMinute();
  const linea = getLineaControl(cofradia, now);

  const proxima = linea.pasandoAhora ?? linea.siguiente;
  const salida = linea.paradas[0];
  const focoActual = linea.pasandoAhora;
  const focoEnTemplo = focoActual?.tipo === "recogida" || focoActual?.tipo === "salida";

  return (
    <div
      className={cn(
        "rounded-2xl border border-white/12 bg-night-950/60 p-4 backdrop-blur-sm",
        className,
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <StatusPill status={linea.estado} />
        <span className="text-[0.75rem] text-cream/80">
          {mode === "simulado" ? "Vista previa" : "Ahora"} · {label}
        </span>
      </div>

      {linea.estado !== "recogida" && (
        <p className="mt-2 text-base font-medium leading-snug text-cream">
          {posicionEnPalabras(linea)}
        </p>
      )}

      <div className="mt-3 flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.05] px-3 py-2.5">
        <span className="min-w-0 flex-1">
          <span className="block text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-gold-200/95">
            {focoActual
              ? etiquetaPasoActual(focoActual)
              : linea.estado === "antes"
                ? "Salida del templo"
                : linea.estado === "recogida"
                  ? "Recogida"
                  : "Próximo control"}
          </span>
          <span className="mt-0.5 block line-clamp-2 text-sm font-semibold text-cream">
            {focoActual
              ? focoEnTemplo
                ? cofradia.templo
                : focoActual.nombreCorto
              : linea.estado === "antes"
                ? cofradia.templo
                : (proxima?.nombreCorto ?? "Sin más controles")}
          </span>
        </span>
        <span className="shrink-0 text-right">
          <span className="block font-sans text-xl font-semibold tabular-nums leading-none text-gold-200">
            {focoActual
              ? focoActual.horaCola
              : linea.estado === "antes"
                ? cofradia.horario.salida
                : (proxima?.horaCabeza ?? "—")}
          </span>
          <span className="mt-1 block text-[0.6875rem] leading-none text-cream/80">
            {focoActual
              ? "último paso"
              : linea.estado === "antes"
                ? salida
                  ? `en ${fmtMinutos(Math.max(0, salida.minutosParaCabeza))}`
                  : ""
                : linea.estado === "recogida"
                  ? "completada"
                  : linea.minutosParaSiguiente !== null
                    ? `en ${fmtMinutos(Math.max(0, linea.minutosParaSiguiente))}`
                    : ""}
          </span>
        </span>
      </div>

      <ControlStepper linea={linea} variante="ficha" className="mt-4" />

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-[0.75rem] text-cream/80">
        <span className="inline-flex items-center gap-1.5">
          <Timer className="h-3.5 w-3.5 text-gold-300/90" aria-hidden />
          Paso de {fmtMinutos(linea.duracionPasoMin)}
        </span>
        <span className="tabular-nums">
          {linea.estado === "recogida"
            ? `Recogida a las ${cofradia.horario.recogida}`
            : `Se recoge a las ${cofradia.horario.recogida}`}
        </span>
      </div>

      {linea.enLaCalle && (
        <div className="mt-3">
          <div className="flex items-center justify-between gap-3 text-[0.75rem] text-cream/85">
            <span>Recorrido completado</span>
            <span className="tabular-nums">{Math.round(linea.progreso * 100)} %</span>
          </div>
          <Progress
            value={linea.progreso}
            label={`Progreso de ${cofradia.nombreCorto}`}
            tone={linea.estado === "en-carrera" ? "plum" : "gold"}
            className="mt-1.5"
          />
        </div>
      )}
    </div>
  );
}
