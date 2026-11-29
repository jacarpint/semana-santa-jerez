"use client";

import { useMemo } from "react";
import Link from "next/link";
import { ArrowRight, CalendarClock, FastForward, Radio, RotateCcw } from "lucide-react";
import { useSimClockActions, useSimClockMinute } from "@/lib/sim-clock";
import { estaEnLaCalle, getEstadoResumen, getProximoHito } from "@/lib/simulator";
import { fmtMinutos, fmtRelativo } from "@/lib/format";
import type { CofradiaAgenda } from "@/lib/types";
import { Badge, Progress } from "@/components/ui";

/**
 * Panel "Ahora en la calle": el corazón de la portada. Usa el reloj de la app
 * para calcular qué cofradías están desfilando y cuál es el próximo hito.
 * Recibe un resumen sin geometría para no enviar los 46 recorridos al cliente.
 */
export function NowPanel({ cofradias }: { cofradias: CofradiaAgenda[] }) {
  const { now, day, label, isDemo } = useSimClockMinute();
  const { advanceMinutes, setSimulated } = useSimClockActions();

  const { activas, proximo, delDia } = useMemo(() => {
    const vivas = cofradias
      .map((cofradia) => ({ cofradia, ...getEstadoResumen(cofradia, now) }))
      .filter((vivo) => estaEnLaCalle(vivo.estado));
    const proximoHito = getProximoHito(cofradias, now);
    const dia = new Set(cofradias.filter((cofradia) => cofradia.dia === day).map((c) => c.id));
    return { activas: vivas, proximo: proximoHito, delDia: dia };
  }, [cofradias, now, day]);

  return (
    <section className="card relative overflow-hidden p-5 sm:p-6">
      <div
        className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-plum-500/20 blur-3xl"
        aria-hidden
      />

      <div className="relative flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="eyebrow flex items-center gap-2">
            <Radio className="h-3.5 w-3.5" aria-hidden />
            Ahora en la calle
          </p>
          <p className="mt-2 font-display text-2xl leading-tight text-cream sm:text-3xl">
            {label}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge tone={isDemo ? "gold" : "green"}>{isDemo ? "Modo demo" : "En directo"}</Badge>
          <button
            type="button"
            onClick={() => advanceMinutes(30)}
            className="focus-ring grid h-10 w-10 place-items-center rounded-full border border-white/10 bg-white/[0.04] text-cream/70 transition hover:border-gold-400/40 hover:text-cream"
            aria-label="Avanzar 30 minutos en la simulación"
            title="Avanzar 30 minutos"
          >
            <FastForward className="h-4 w-4" aria-hidden />
          </button>
          <button
            type="button"
            onClick={() => setSimulated({})}
            className="focus-ring grid h-10 w-10 place-items-center rounded-full border border-white/10 bg-white/[0.04] text-cream/70 transition hover:border-gold-400/40 hover:text-cream"
            aria-label="Volver al modo simulación"
            title="Volver a la simulación"
          >
            <RotateCcw className="h-4 w-4" aria-hidden />
          </button>
        </div>
      </div>

      {activas.length > 0 ? (
        <ul className="relative mt-5 space-y-2.5">
          {activas.slice(0, 3).map((vivo) => (
            <li
              key={vivo.cofradia.id}
              className="surface relative p-4 transition hover:border-gold-400/40"
            >
              <div className="flex items-center gap-3.5">
                <span
                  className="grid h-11 w-11 shrink-0 place-items-center rounded-xl text-lg"
                  style={{
                    backgroundColor: `${vivo.cofradia.colores.tunica}22`,
                    border: `1px solid ${vivo.cofradia.colores.acento}55`,
                  }}
                  aria-hidden
                >
                  {vivo.cofradia.emblema}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/cofradias/${vivo.cofradia.slug}`}
                      className="focus-ring after:absolute after:inset-0 after:rounded-2xl after:content-[''] rounded font-display text-lg leading-tight text-cream transition hover:text-gold-200 sm:text-xl"
                    >
                      {vivo.cofradia.nombreCorto}
                    </Link>
                    <Badge
                      tone={vivo.estado === "en-carrera" ? "wine" : "gold"}
                      className="shrink-0 px-2 py-0.5 text-[0.6875rem]"
                    >
                      {vivo.estado === "en-carrera"
                        ? "En carrera"
                        : vivo.estado === "volviendo"
                          ? "Volviendo"
                          : "En la calle"}
                    </Badge>
                  </div>
                  <p className="mt-1 text-[0.8125rem] leading-snug text-cream/70">
                    {vivo.hitoSiguiente ? `Hacia ${vivo.hitoSiguiente}` : "Camino del templo"} ·{" "}
                    {vivo.estado === "volviendo"
                      ? `se recoge en ${fmtMinutos(vivo.minutosParaRecogida)}`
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
        <div className="surface relative mt-5 p-5 text-center sm:p-6">
          {proximo ? (
            <>
              <p className="eyebrow flex items-center justify-center gap-2">
                <CalendarClock className="h-3.5 w-3.5" aria-hidden />
                Próximo hito · {proximo.cofradia.nombreCorto}
              </p>
              <p className="mt-2.5 font-display text-2xl leading-tight text-gold-200 sm:text-3xl">
                {proximo.descripcion}
              </p>
              <p className="mt-2 text-sm text-cream/70">
                {fmtRelativo(proximo.minutos)} ·{" "}
                {proximo.hora.getHours().toString().padStart(2, "0")}:
                {proximo.hora.getMinutes().toString().padStart(2, "0")}
              </p>
            </>
          ) : (
            <p className="text-body">
              No hay cofradías en la calle en este momento. Mueve el reloj para recorrer la semana.
            </p>
          )}
        </div>
      )}

      <div className="hairline relative mt-5 flex flex-wrap items-center justify-between gap-3 pt-4">
        <p className="text-[0.8125rem] text-cream/70">
          {activas.length > 0
            ? `${activas.length} ${activas.length === 1 ? "cofradía" : "cofradías"} en la calle ahora mismo`
            : `${delDia.size} cofradías este día`}
        </p>
        <Link href="/mapa" className="btn-primary">
          Abrir el mapa en vivo <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
      </div>
    </section>
  );
}
