"use client";

import Link from "next/link";
import type { PasoPorPuntoHorario } from "@/lib/live/horarios-punto";
import { fmtHora, fmtMinutos } from "@/lib/format";
import { cn } from "@/lib/cn";

const MINUTO = 60_000;

/** Ticks de hora redonda que caben sin amontonarse. */
function ticksDe(inicio: number, fin: number) {
  const spanMin = (fin - inicio) / MINUTO;
  const paso = spanMin <= 210 ? 30 : spanMin <= 420 ? 60 : 120;
  const primero = Math.ceil(inicio / (paso * MINUTO)) * paso * MINUTO;
  const salida: { ms: number; etiqueta: string }[] = [];
  for (let ms = primero; ms <= fin && salida.length < 8; ms += paso * MINUTO) {
    const fecha = new Date(ms);
    salida.push({
      ms,
      etiqueta: `${String(fecha.getHours()).padStart(2, "0")}:${String(fecha.getMinutes()).padStart(2, "0")}`,
    });
  }
  return salida;
}

function estadoTexto(paso: PasoPorPuntoHorario): string {
  if (paso.pasandoAhora) return "Pasando ahora";
  if (paso.yaPasado) return "Ya pasó";
  return `En ${fmtMinutos(Math.max(0, paso.minutosParaCabeza))}`;
}

/**
 * Línea de tiempo del día en un punto de control.
 *
 * Cada fila es el cortejo completo (cruz de guía → último paso) sobre el
 * mismo eje horario. Así se ve de un vistazo quién está pasando, qué huecos
 * quedan y cuánto dura cada desfile. La línea vertical marca el ahora.
 *
 * La información accesible va en la columna de texto (nombre, ventana y
 * estado); el dibujo es decorativo.
 */
export function PuntoTimeline({
  pasos,
  ahora,
  puntoNombre,
  className,
}: {
  pasos: PasoPorPuntoHorario[];
  ahora: Date;
  puntoNombre: string;
  className?: string;
}) {
  if (pasos.length === 0) return null;

  const inicio = Math.min(...pasos.map((paso) => paso.cabezaMs)) - 15 * MINUTO;
  const fin = Math.max(...pasos.map((paso) => paso.colaMs)) + 15 * MINUTO;
  const span = Math.max(1, fin - inicio);
  const pct = (ms: number) => Math.min(100, Math.max(0, ((ms - inicio) / span) * 100));
  const ahoraPct = pct(ahora.getTime());
  const dentro = ahora.getTime() >= inicio && ahora.getTime() <= fin;
  const ticks = ticksDe(inicio, fin);

  return (
    <div className={cn("w-full", className)}>
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="text-xs text-cream/70">Hora del día</span>
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-gold-200">
          <span className="h-2 w-2 rounded-full bg-gold-400" aria-hidden />
          Ahora {fmtHora(ahora)}
        </span>
      </div>

      <div className="grid grid-cols-[7rem_1fr] gap-2 sm:grid-cols-[10rem_1fr]">
        <span aria-hidden />
        <div className="relative h-6" aria-hidden>
          {ticks.map((tick, indice) => (
            <span
              key={tick.ms}
              className={cn(
                "absolute top-0 -translate-x-1/2 font-sans text-xs tabular-nums text-cream/70",
                // En móvil caben tres marcas; las intermedias se ocultan para
                // que no se monten unas sobre otras en pantallas de 320 px.
                // En pantallas de 320 px solo caben la primera y la última
                // marca; a partir de 360 px se muestran todas.
                indice !== 0 &&
                  indice !== ticks.length - 1 &&
                  "max-[359px]:hidden",
              )}
              style={{ left: `${pct(tick.ms)}%` }}
            >
              {tick.etiqueta}
            </span>
          ))}
        </div>
      </div>

      <ol className="mt-1 space-y-1" aria-label={`Horarios en ${puntoNombre}`}>
        {pasos.map((paso) => {
          const desde = pct(paso.cabezaMs);
          const hasta = pct(paso.colaMs);
          return (
            <li
              key={paso.cofradiaId}
              className="grid grid-cols-[7rem_1fr] items-center gap-2 sm:grid-cols-[10rem_1fr]"
            >
              <div className="min-w-0">
                <Link
                  href={`/cofradias/${paso.slug}`}
                  className={cn(
                    "focus-ring block truncate text-sm font-semibold transition hover:text-gold-200",
                    paso.yaPasado ? "text-cream/60" : "text-cream",
                  )}
                >
                  {paso.nombreCorto}
                </Link>
                <span className="block font-sans text-xs tabular-nums text-cream/75">
                  {paso.horaCabeza}–{paso.horaCola}
                </span>
                <span
                  className={cn(
                    "block text-xs",
                    paso.pasandoAhora
                      ? "font-semibold text-gold-200"
                      : paso.yaPasado
                        ? "text-cream/60"
                        : "text-cream/80",
                  )}
                >
                  {estadoTexto(paso)}
                </span>
              </div>

              <div
                className={cn(
                  "relative h-8 overflow-hidden rounded-lg bg-white/[0.05]",
                  paso.pasandoAhora && "ring-1 ring-inset ring-gold-400/40",
                )}
                aria-hidden
              >
                {dentro && (
                  <span
                    className="absolute inset-y-0 z-10 w-[2px] bg-gold-200/90"
                    style={{ left: `${ahoraPct}%` }}
                  />
                )}
                <span
                  className={cn(
                    "absolute inset-y-1.5 rounded-full",
                    paso.pasandoAhora ? "opacity-100" : paso.yaPasado ? "opacity-45" : "opacity-85",
                  )}
                  style={{
                    left: `${desde}%`,
                    width: `${Math.max(1.5, hasta - desde)}%`,
                    background: `linear-gradient(90deg, ${paso.tunica} 0%, ${paso.acento} 100%)`,
                    boxShadow: paso.pasandoAhora
                      ? "0 0 0 2px rgba(245,221,161,0.65)"
                      : undefined,
                  }}
                />
                <span
                  className="absolute inset-y-0 rounded-full border border-white/15"
                  style={{ left: `${desde}%`, width: `${Math.max(1.5, hasta - desde)}%` }}
                />
              </div>
            </li>
          );
        })}
      </ol>

      <p className="mt-3 text-xs text-cream/70">
        Cada barra va de la llegada de la cruz de guía a la salida del último paso.
      </p>
    </div>
  );
}
