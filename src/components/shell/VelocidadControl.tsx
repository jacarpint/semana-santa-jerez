"use client";

import { Pause, Play } from "lucide-react";
import {
  useSimClockActions,
  useSimClockMinute,
  useSimClockSpeed,
  VELOCIDADES_SIM,
} from "@/lib/sim-clock";
import { cn } from "@/lib/cn";

const AVANCES = VELOCIDADES_SIM.filter((v) => v > 0);

/**
 * Reproducción continua del modo simulado.
 *
 * - `normal`: play/pausa + velocidad que cicla (poco descubrible).
 * - `compacto`: solo icono y xN, para la barra de tiempo del mapa.
 * - `chips`: una opción visible por velocidad; se usa en el panel del reloj
 *   para que no haya que adivinar qué hace el botón.
 */
export function VelocidadControl({
  className,
  variante = "normal",
}: {
  className?: string;
  variante?: "normal" | "compacto" | "chips";
}) {
  const { velocidad } = useSimClockSpeed();
  const { setVelocidad, setSimulated } = useSimClockActions();
  const { mode } = useSimClockMinute();
  const reproduciendo = velocidad > 0 && mode === "simulado";
  const indice = Math.max(0, AVANCES.indexOf(velocidad === 0 ? 1 : velocidad));

  // Si el reloj está en hora real, pulsar reproducir entra en simulación desde
  // el momento actual: no tiene sentido acelerar el reloj del dispositivo.
  const activarSimulacion = () => {
    if (mode !== "simulado") setSimulated({});
  };

  if (variante === "chips") {
    return (
      <div
        className={cn("flex flex-wrap items-center gap-1.5", className)}
        role="group"
        aria-label="Velocidad de la vista previa"
      >
        <button
          type="button"
          onClick={() => {
            activarSimulacion();
            setVelocidad(0);
          }}
          aria-pressed={velocidad === 0}
          className={cn(
            "focus-ring inline-flex min-h-11 items-center gap-1.5 rounded-xl border px-3 text-[0.8125rem] font-semibold transition",
            velocidad === 0
              ? "border-gold-400/50 bg-gold-400/15 text-gold-200"
              : "border-white/15 bg-white/[0.04] text-cream/85 hover:border-gold-400/35",
          )}
        >
          <Pause className="h-3.5 w-3.5" aria-hidden />
          Pausa
        </button>
        {AVANCES.map((valor) => (
          <button
            key={valor}
            type="button"
            onClick={() => {
              activarSimulacion();
              setVelocidad(valor);
            }}
            aria-pressed={velocidad === valor}
            className={cn(
              "focus-ring min-h-11 min-w-11 rounded-xl border px-2.5 text-[0.8125rem] font-semibold tabular-nums transition",
              velocidad === valor
                ? "border-gold-400/50 bg-gold-400/15 text-gold-200"
                : "border-white/15 bg-white/[0.04] text-cream/85 hover:border-gold-400/35",
            )}
          >
            x{valor}
          </button>
        ))}
      </div>
    );
  }

  const alternar = () => {
    activarSimulacion();
    setVelocidad(reproduciendo ? 0 : 1);
  };
  const cambiar = () => {
    activarSimulacion();
    setVelocidad(AVANCES[(indice + 1) % AVANCES.length]!);
  };

  const compacto = variante === "compacto";
  const base = cn(
    "focus-ring inline-flex items-center justify-center gap-1.5 rounded-full border transition",
    compacto
      ? "min-h-11 border border-white/10 bg-white/[0.03] px-2.5 text-[0.8125rem]"
      : "btn-outline min-h-11 text-[0.8125rem]",
  );

  return (
    <div className={cn("inline-flex items-center gap-1.5", className)} role="group" aria-label="Velocidad de la vista previa">
      <button
        type="button"
        onClick={alternar}
        aria-label={reproduciendo ? "Pausar la vista previa" : "Reproducir la vista previa"}
        title={reproduciendo ? "Pausar" : "Ver avanzar el cortejo en tiempo real"}
        className={cn(
          base,
          reproduciendo
            ? "border-gold-400/45 bg-gold-400/15 text-gold-200"
            : "text-cream/85 hover:text-cream",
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
        aria-label={`Velocidad de la vista previa x${velocidad === 0 ? 1 : velocidad}. Pulsar para cambiar.`}
        title={`Velocidad: ${AVANCES.map((v) => `x${v}`).join(" → ")}`}
        className={cn(
          base,
          "font-semibold tabular-nums",
          reproduciendo
            ? "border-gold-400/45 bg-gold-400/15 text-gold-200"
            : "text-cream/80 hover:text-cream",
        )}
      >
        x{velocidad === 0 ? 1 : velocidad}
      </button>
    </div>
  );
}
