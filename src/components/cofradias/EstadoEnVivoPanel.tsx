"use client";

import { useSimClock } from "@/lib/sim-clock";
import { getCofradiaStatus, TONO_STYLES } from "@/lib/status";
import { getEstadoEnVivo } from "@/lib/simulator";
import { fmtMinutos } from "@/lib/format";
import { Progress } from "@/components/ui";
import { cn } from "@/lib/cn";
import type { Cofradia } from "@/lib/types";

/**
 * Panel de estado en vivo de una cofradía. Usa el reloj de la aplicación
 * (`useSimClock`) para no romper la hidratación y para responder al reloj
 * simulado de la Semana Santa de demostración.
 */
export function EstadoEnVivoPanel({
  cofradia,
  className,
}: {
  cofradia: Cofradia;
  className?: string;
}) {
  const { now, label, isDemo } = useSimClock();
  const status = getCofradiaStatus(cofradia, now);
  const vivo = getEstadoEnVivo(cofradia, now);
  const tono = TONO_STYLES[status.tono];
  const enMarcha =
    vivo.estado === "en-la-calle" || vivo.estado === "en-carrera" || vivo.estado === "volviendo";
  const enCarrera = vivo.estado === "en-carrera";

  return (
    <div
      className={cn(
        "rounded-2xl border border-white/10 bg-night-950/55 p-4 backdrop-blur-sm",
        className,
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className={cn("chip", tono.chip)}>
          <span
            className={cn(
              "h-1.5 w-1.5 rounded-full",
              tono.dot,
              enMarcha && "animate-pulse",
            )}
            aria-hidden
          />
          {status.label}
        </span>
        <span className="text-[0.6875rem] text-cream/40">
          {isDemo ? "Simulación" : "En directo"} · {label}
        </span>
      </div>

      <p className="mt-2 text-sm leading-relaxed text-cream/65">{status.descripcion}</p>

      {enMarcha && (
        <div className="mt-3">
          <div className="flex items-center justify-between gap-3 text-[0.6875rem] text-cream/45">
            <span className="truncate">
              {vivo.estado === "volviendo"
                ? "De vuelta al templo"
                : vivo.hitoSiguiente
                  ? `Próximo hito: ${vivo.hitoSiguiente}`
                  : "En el recorrido"}
            </span>
            <span className="shrink-0 tabular-nums">
              {Math.round(vivo.progreso * 100)} % del recorrido
            </span>
          </div>
          <Progress
            value={vivo.progreso}
            label={`Progreso de ${vivo.cofradia.nombreCorto}`}
            tone={enCarrera ? "plum" : "gold"}
            className="mt-2"
          />
        </div>
      )}

      {!enMarcha && vivo.estado === "antes" && vivo.minutosParaSalida > 0 && (
        <p className="mt-2 text-[0.6875rem] text-cream/40">
          Cuenta atrás para la salida:{" "}
          <span className="tabular-nums text-gold-200">
            {fmtMinutos(vivo.minutosParaSalida)}
          </span>
        </p>
      )}
    </div>
  );
}
