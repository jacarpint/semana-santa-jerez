"use client";

/**
 * Tarjeta "Llegar a tiempo" del planificador.
 *
 * El servidor calcula qué cofradías pasan cerca del destino y a qué hora;
 * aquí solo se cruza esa información con los minutos de la ruta a pie.
 * No sustituye a los avisos oficiales: es una estimación.
 */

import Link from "next/link";
import { CalendarClock, ChevronRight, Footprints } from "lucide-react";
import type { PasoCercaDestino } from "@/lib/types";
import { fmtHora, fmtMinutos, fmtRelativo } from "@/lib/format";
import { recomendarLlegada, type TonoLlegada } from "@/lib/live/tiempo-paso";
import { Badge, Card } from "@/components/ui";
import { cn } from "@/lib/cn";

const TONOS: Record<TonoLlegada, string> = {
  verde: "border-emerald-400/20 bg-emerald-400/[0.07] text-emerald-100",
  ambar: "border-orange-400/25 bg-orange-400/[0.07] text-orange-100",
  rojo: "border-red-400/25 bg-red-400/[0.07] text-red-100",
};

export function LlegarATiempo({
  pasos,
  minutosCaminando,
}: {
  /** Cofradías cercanas al destino, ya calculadas por `/api/rutas`. */
  pasos: PasoCercaDestino[];
  /** Duración de la ruta a pie; null mientras se calcula o si falla. */
  minutosCaminando: number | null;
}) {
  if (pasos.length === 0) return null;

  return (
    <section className="card p-5" aria-label="Llegar a tiempo">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="eyebrow flex items-center gap-1.5">
            <CalendarClock className="h-3.5 w-3.5 text-gold-300" aria-hidden />
            Llegar a tiempo
          </p>
          <h2 className="mt-1 font-display text-lg text-cream">
            Cofradías que pasan junto a tu destino
          </h2>
        </div>
        <Badge tone="outline">Estimación</Badge>
      </div>

      <ul className="mt-3 space-y-2.5">
        {pasos.map((paso) => {
          const cabeza = new Date(paso.cabeza);
          const cola = new Date(paso.cola);
          const recomendacion = recomendarLlegada(
            {
              yaPasado: paso.yaPasado,
              cabeza,
              cola,
              minutosParaCabeza: paso.minutosParaCabeza,
              minutosParaCola: paso.minutosParaCola,
              duracionCortejoMin: paso.duracionCortejoMin,
            },
            minutosCaminando,
          );
          return (
            <li
              key={paso.cofradia.id}
              className="overflow-hidden rounded-2xl border border-white/[0.07] bg-white/[0.03]"
            >
              <Link
                href={`/cofradias/${paso.cofradia.slug}`}
                className="focus-ring flex items-center gap-2.5 px-3 py-2.5 transition hover:bg-white/[0.04]"
              >
                <span
                  className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-base"
                  style={{
                    backgroundColor: `${paso.cofradia.tunica}33`,
                    boxShadow: `inset 0 0 0 1px ${paso.cofradia.acento}55`,
                  }}
                  aria-hidden
                >
                  {paso.cofradia.emblema}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-cream">
                    {paso.cofradia.nombreCorto}
                  </span>
                  <span className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-[0.6875rem] text-cream/45">
                    <span className="tabular-nums">
                      {fmtHora(cabeza)}–{fmtHora(cola)}
                    </span>
                    <span aria-hidden>·</span>
                    <span className="truncate">{paso.lugar}</span>
                  </span>
                </span>
                <span className="flex shrink-0 items-center gap-1.5">
                  {paso.pasandoAhora ? (
                    <Badge tone="gold">Pasando ahora</Badge>
                  ) : (
                    <Badge tone={paso.minutosParaCabeza <= 30 ? "green" : "neutral"}>
                      {fmtRelativo(paso.minutosParaCabeza)}
                    </Badge>
                  )}
                  <ChevronRight className="h-3.5 w-3.5 text-cream/25" aria-hidden />
                </span>
              </Link>

              <p
                className={cn(
                  "mx-3 mb-2.5 flex items-start gap-1.5 rounded-xl border px-2.5 py-1.5 text-[0.6875rem] leading-relaxed",
                  TONOS[recomendacion.tono],
                )}
              >
                <Footprints className="mt-0.5 h-3.5 w-3.5 shrink-0 opacity-80" aria-hidden />
                <span>
                  <span className="font-semibold">{recomendacion.titulo}.</span>{" "}
                  {recomendacion.detalle}
                </span>
              </p>
            </li>
          );
        })}
      </ul>

      <p className="mt-3 text-[0.625rem] leading-relaxed text-cream/60">
        {minutosCaminando !== null
          ? `Tu ruta a pie tarda ${fmtMinutos(minutosCaminando)}. `
          : "Calcula la ruta para afinar la hora de salida. "}
        Estimación con los horarios oficiales; el cortejo puede retrasarse. Consulta siempre los avisos
        de la hermandad y de la Policía Local.
      </p>
    </section>
  );
}
