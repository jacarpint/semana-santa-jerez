"use client";

import { useMemo } from "react";
import Link from "next/link";
import { ArrowRight, CalendarClock, FastForward, Radio, RotateCcw } from "lucide-react";
import { useSimClock } from "@/lib/sim-clock";
import { getEstadoResumen, getProximoHito } from "@/lib/simulator";
import { fmtMinutos, fmtRelativo } from "@/lib/format";
import type { CofradiaAgenda } from "@/lib/types";
import { Badge, Progress } from "@/components/ui";
import { cn } from "@/lib/cn";

/**
 * Panel "Ahora en la calle": el corazón de la portada. Usa el reloj de la app
 * para calcular qué cofradías están desfilando y cuál es el próximo hito.
 * Recibe un resumen sin geometría para no enviar los 46 recorridos al cliente.
 */
export function NowPanel({ cofradias }: { cofradias: CofradiaAgenda[] }) {
  const { now, day, label, isDemo, advanceMinutes, setSimulated } = useSimClock();

  const { activas, proximo, delDia } = useMemo(() => {
    const vivas = cofradias
      .map((cofradia) => ({ cofradia, ...getEstadoResumen(cofradia, now) }))
      .filter(
        (vivo) =>
          vivo.estado === "en-la-calle" ||
          vivo.estado === "en-carrera" ||
          vivo.estado === "volviendo",
      );
    const proximoHito = getProximoHito(cofradias, now);
    const dia = new Set(cofradias.filter((cofradia) => cofradia.dia === day).map((c) => c.id));
    return { activas: vivas, proximo: proximoHito, delDia: dia };
  }, [cofradias, now, day]);

  return (
    <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-night-850 via-night-900 to-night-850 p-5 sm:p-6">
      <div className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-plum-500/20 blur-3xl" aria-hidden />

      <div className="relative flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="eyebrow flex items-center gap-2">
            <Radio className="h-3.5 w-3.5" aria-hidden />
            Ahora en la calle
          </p>
          <p className="mt-1 font-display text-2xl text-cream">{label}</p>
        </div>
        <div className="flex items-center gap-2">
          <Badge tone={isDemo ? "gold" : "green"}>{isDemo ? "Modo demo" : "En directo"}</Badge>
          <button
            type="button"
            onClick={() => advanceMinutes(30)}
            className="focus-ring rounded-full border border-white/10 p-2 text-cream/50 transition hover:text-cream"
            aria-label="Avanzar 30 minutos en la simulación"
            title="Avanzar 30 minutos"
          >
            <FastForward className="h-4 w-4" aria-hidden />
          </button>
          <button
            type="button"
            onClick={() => setSimulated({})}
            className="focus-ring rounded-full border border-white/10 p-2 text-cream/50 transition hover:text-cream"
            aria-label="Volver al modo simulación"
            title="Volver a la simulación"
          >
            <RotateCcw className="h-4 w-4" aria-hidden />
          </button>
        </div>
      </div>

      {activas.length > 0 ? (
        <ul className="relative mt-5 space-y-3">
          {activas.slice(0, 3).map((vivo) => (
            <li key={vivo.cofradia.id} className="rounded-2xl border border-white/[0.07] bg-white/[0.03] p-4">
              <div className="flex items-center gap-3">
                <span
                  className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-base"
                  style={{ backgroundColor: `${vivo.cofradia.colores.tunica}22`, border: `1px solid ${vivo.cofradia.colores.acento}55` }}
                  aria-hidden
                >
                  {vivo.cofradia.emblema}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <Link href={`/cofradias/${vivo.cofradia.slug}`} className="truncate font-medium text-cream hover:text-gold-200">
                      {vivo.cofradia.nombreCorto}
                    </Link>
                    <Badge tone={vivo.estado === "en-carrera" ? "wine" : "gold"} className="shrink-0">
                      {vivo.estado === "en-carrera" ? "En carrera" : vivo.estado === "volviendo" ? "Volviendo" : "En la calle"}
                    </Badge>
                  </div>
                  <p className="mt-0.5 truncate text-xs text-cream/45">
                    {vivo.hitoSiguiente ? `Hacia ${vivo.hitoSiguiente}` : "Camino del templo"} ·{" "}
                    {vivo.estado === "volviendo"
                      ? `encierra en ${fmtMinutos(vivo.minutosParaEncierro)}`
                      : `${Math.round(vivo.progreso * 100)} % del recorrido`}
                  </p>
                </div>
              </div>
              <Progress
                value={vivo.progreso}
                label={`Progreso de ${vivo.cofradia.nombreCorto}`}
                className="mt-3"
              />
            </li>
          ))}
        </ul>
      ) : (
        <div className="relative mt-5 rounded-2xl border border-white/[0.07] bg-white/[0.03] p-5">
          {proximo ? (
            <>
              <p className="flex items-center gap-2 text-sm text-cream/70">
                <CalendarClock className="h-4 w-4 text-gold-300" aria-hidden />
                Próximo hito · {proximo.cofradia.nombreCorto}
              </p>
              <p className="mt-1 font-display text-3xl text-gold-200">{proximo.descripcion}</p>
              <p className="mt-1 text-sm text-cream/50">
                {fmtRelativo(proximo.minutos)} · {proximo.hora.getHours().toString().padStart(2, "0")}:
                {proximo.hora.getMinutes().toString().padStart(2, "0")}
              </p>
            </>
          ) : (
            <p className="text-sm text-cream/55">
              No hay cofradías en la calle en este momento. Mueve el reloj para recorrer la semana.
            </p>
          )}
        </div>
      )}

      <div className="relative mt-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-cream/40">
          {activas.length > 0
            ? `${activas.length} ${activas.length === 1 ? "cofradía" : "cofradías"} en la calle ahora mismo`
            : `${delDia.size} cofradías este día`}
        </p>
        <Link href="/mapa" className="inline-flex items-center gap-1 text-sm font-medium text-gold-300 transition hover:text-gold-200">
          Abrir el mapa en vivo <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
      </div>
    </section>
  );
}

export { cn };
