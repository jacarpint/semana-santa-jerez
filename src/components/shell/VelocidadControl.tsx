"use client";

import { Pause, Play } from "lucide-react";
import { useSimClock, VELOCIDADES_SIM } from "@/lib/sim-clock";
import { cn } from "@/lib/cn";

const AVANCES = VELOCIDADES_SIM.filter((v) => v > 0);

/**
 * Reproducción continua del modo simulado. Dos controles: play/pausa y
 * velocidad (x1 o x2). Se usa en el reloj y en el mapa.
 */
export function VelocidadControl({
  className,
  compacto = false,
}: {
  className?: string;
  compacto?: boolean;
}) {
  const { velocidad, setVelocidad, setSimulated, mode } = useSimClock();
  const reproduciendo = velocidad > 0 && mode === "simulado";
  const indice = Math.max(0, AVANCES.indexOf(velocidad === 0 ? 1 : velocidad));

  // Si el reloj está en hora real, pulsar reproducir entra en simulación desde
  // el momento actual: no tiene sentido acelerar el reloj del dispositivo.
  const activarSimulacion = () => {
    if (mode !== "simulado") setSimulated({});
  };
  const alternar = () => {
    activarSimulacion();
    setVelocidad(reproduciendo ? 0 : 1);
  };
  const cambiar = () => {
    activarSimulacion();
    setVelocidad(AVANCES[(indice + 1) % AVANCES.length]!);
  };

  const base = cn(
    "focus-ring inline-flex items-center justify-center gap-1 rounded-full border transition",
    compacto
      ? "px-2 py-1 text-[0.6875rem]"
      : "btn-outline px-3 py-1.5 text-xs",
  );

  return (
    <div className={cn("inline-flex items-center gap-1.5", className)} role="group" aria-label="Velocidad de la simulación">
      <button
        type="button"
        onClick={alternar}
        aria-label={reproduciendo ? "Pausar la simulación" : "Reproducir la simulación"}
        title={reproduciendo ? "Pausar" : "Ver avanzar el cortejo en tiempo real"}
        className={cn(
          base,
          reproduciendo
            ? "border-gold-400/45 bg-gold-400/15 text-gold-200"
            : "border-white/10 bg-white/[0.03] text-cream/70 hover:text-cream",
        )}
      >
        {reproduciendo ? (
          <Pause className={cn("h-3.5 w-3.5", !compacto && "h-4 w-4")} aria-hidden />
        ) : (
          <Play className={cn("h-3.5 w-3.5", !compacto && "h-4 w-4")} aria-hidden />
        )}
        {!compacto && <span>{reproduciendo ? "Pausar" : "Reproducir"}</span>}
      </button>
      <button
        type="button"
        onClick={cambiar}
        aria-label={`Velocidad de simulación x${velocidad === 0 ? 1 : velocidad}. Pulsar para cambiar.`}
        title="Velocidad: x1 → x2"
        className={cn(
          base,
          "font-semibold tabular-nums",
          reproduciendo
            ? "border-gold-400/45 bg-gold-400/15 text-gold-200"
            : "border-white/10 bg-white/[0.03] text-cream/60 hover:text-cream",
        )}
      >
        x{velocidad === 0 ? 1 : velocidad}
      </button>
    </div>
  );
}
