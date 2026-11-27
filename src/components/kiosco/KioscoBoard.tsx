"use client";

/**
 * Pantalla para bares y hoteles: sin navegación, letra grande y datos
 * actualizados con el reloj de la app. Se abre en `/kiosco` y se sale con el
 * botón de la esquina.
 */

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Clock3, CloudRain, MapPinned, Radio, ThermometerSun } from "lucide-react";
import { openClockPanel } from "@/components/shell/ClockBar";
import { useSimClock } from "@/lib/sim-clock";
import { getCofradiasEnLaCalle } from "@/lib/simulator";
import { getVentana } from "@/lib/horario";
import { getDay } from "@/lib/demo-clock";
import { useWeather } from "@/lib/use-weather";
import { fmtHora } from "@/lib/format";
import type { Cofradia, CofradiaAgenda, DayId } from "@/lib/types";

interface MapaDia {
  day: DayId;
  cofradias: Cofradia[];
  agenda: CofradiaAgenda[];
}

export function KioscoBoard() {
  const { now, day, label, isDemo } = useSimClock();
  const { weather } = useWeather();
  const [datos, setDatos] = useState<MapaDia | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    setDatos(null);
    setError(false);
    fetch(`/api/mapa?day=${day}`, { signal: controller.signal })
      .then((respuesta) => (respuesta.ok ? respuesta.json() : null))
      .then((datos: MapaDia | null) => {
        if (datos) setDatos(datos);
        else setError(true);
      })
      .catch((cause) => {
        if (cause instanceof DOMException && cause.name === "AbortError") return;
        setError(true);
      });
    return () => controller.abort();
  }, [day]);

  const cofradias = useMemo(() => datos?.cofradias ?? [], [datos]);
  const vivos = useMemo(() => getCofradiasEnLaCalle(cofradias, now), [cofradias, now]);

  const proximas = useMemo(() => {
    if (!datos) return [];
    return datos.agenda
      .map((cofradia) => ({ cofradia, ventana: getVentana(cofradia) }))
      .filter(({ ventana }) => ventana.salida.getTime() > now.getTime())
      .sort((a, b) => a.ventana.salida.getTime() - b.ventana.salida.getTime())
      .slice(0, 5);
  }, [datos, now]);

  return (
    <div className="fixed inset-0 z-[100] overflow-auto bg-night-950 bg-aurora">
      <div className="mx-auto flex min-h-full w-full max-w-[110rem] flex-col gap-6 p-5 sm:p-8 lg:p-10">
        <header className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-5">
          <div>
            <p className="eyebrow flex items-center gap-2 text-gold-300/80">
              <Radio className="h-4 w-4" aria-hidden />
              Carrera Oficial · Jerez
            </p>
            <h1 className="mt-1 font-display text-4xl text-cream sm:text-5xl">Semana Santa en vivo</h1>
            <p className="mt-1 text-sm text-cream/45">
              {label} · {isDemo ? "Datos de demostración 2027" : "En directo"}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-right">
              <p className="font-display text-5xl tabular-nums text-gold-200 sm:text-6xl">
                {fmtHora(now)}
              </p>
              <p className="text-[0.6875rem] uppercase tracking-[0.18em] text-cream/40">
                {getDay(day).nombre}
              </p>
            </div>
            <button
              type="button"
              onClick={openClockPanel}
              className="focus-ring inline-flex items-center gap-1.5 rounded-xl border border-gold-400/30 bg-gold-400/[0.08] px-3 py-2 text-xs text-gold-100 transition hover:border-gold-400/50 hover:bg-gold-400/[0.14]"
            >
              <Clock3 className="h-4 w-4" aria-hidden />
              Ajustar día y hora
            </button>
            <Link
              href="/"
              className="focus-ring inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-cream/60 transition hover:border-gold-400/40 hover:text-cream"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden />
              Salir
            </Link>
          </div>
        </header>

        {!datos ? (
          <div className="grid flex-1 place-items-center">
            <p className="rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 text-sm text-cream/50">
              {error ? "No se han podido cargar los datos." : "Cargando la Semana Santa…"}
            </p>
          </div>
        ) : (
          <div className="grid flex-1 gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(22rem,0.8fr)]">
            <section className="rounded-3xl border border-white/10 bg-white/[0.03] p-5 sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="eyebrow">Ahora en la calle</p>
                  <h2 className="mt-1 font-display text-3xl text-cream">
                    {vivos.length > 0
                      ? `${vivos.length} ${vivos.length === 1 ? "cofradía" : "cofradías"}`
                      : "Sin cortejos ahora mismo"}
                  </h2>
                </div>
                <Link
                  href="/mapa"
                  className="inline-flex items-center gap-1.5 rounded-full border border-gold-400/25 bg-gold-400/[0.08] px-3 py-1.5 text-xs text-gold-200"
                >
                  <MapPinned className="h-3.5 w-3.5" aria-hidden />
                  Abrir mapa
                </Link>
              </div>

              {vivos.length > 0 ? (
                <ul className="mt-5 grid gap-3 xl:grid-cols-2">
                  {vivos.slice(0, 6).map((vivo) => (
                    <li
                      key={vivo.cofradia.id}
                      className="rounded-2xl border border-white/[0.07] bg-night-900/60 p-4"
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className="grid h-11 w-11 shrink-0 place-items-center rounded-xl text-xl"
                          style={{
                            backgroundColor: `${vivo.cofradia.colores.tunica}33`,
                            border: `1px solid ${vivo.cofradia.colores.acento}55`,
                          }}
                          aria-hidden
                        >
                          {vivo.cofradia.emblema}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-display text-xl text-cream">
                            {vivo.cofradia.nombreCorto}
                          </p>
                          <p className="truncate text-xs text-cream/45">
                            {vivo.estado === "en-carrera"
                              ? "En carrera oficial"
                              : vivo.estado === "volviendo"
                                ? `Volviendo · encierra en ${vivo.minutosParaEncierro} min`
                                : `Hacia ${vivo.hitoSiguiente ?? "el templo"}`}
                          </p>
                        </div>
                      </div>
                      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10">
                        <div
                          className="h-full rounded-full bg-gold-400"
                          style={{ width: `${Math.round(vivo.progreso * 100)}%` }}
                        />
                      </div>
                      <p className="mt-1 text-right text-[0.625rem] tabular-nums text-cream/35">
                        {Math.round(vivo.progreso * 100)} % del recorrido
                      </p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-6 text-lg leading-relaxed text-cream/45">
                  Consulta las próximas salidas o pulsa «Ajustar día y hora» para ver otros momentos.
                </p>
              )}
            </section>

            <aside className="space-y-4">
              <section className="rounded-3xl border border-white/10 bg-white/[0.03] p-5">
                <p className="eyebrow">Próximas salidas</p>
                <ul className="mt-3 space-y-3">
                  {proximas.length > 0 ? (
                    proximas.map(({ cofradia, ventana }) => (
                      <li key={cofradia.id} className="flex items-center gap-3">
                        <span className="text-xl" aria-hidden>
                          {cofradia.emblema}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm text-cream">
                            {cofradia.nombreCorto}
                          </span>
                          <span className="block truncate text-[0.6875rem] text-cream/40">
                            {getDay(cofradia.dia).nombreCorto} · {cofradia.templo}
                          </span>
                        </span>
                        <span className="shrink-0 font-display text-lg tabular-nums text-gold-200">
                          {fmtHora(ventana.salida)}
                        </span>
                      </li>
                    ))
                  ) : (
                    <li className="text-sm text-cream/45">No quedan salidas esta semana.</li>
                  )}
                </ul>
              </section>

              <section className="rounded-3xl border border-white/10 bg-white/[0.03] p-5">
                <p className="eyebrow">El tiempo en Jerez</p>
                {weather ? (
                  <div className="mt-2">
                    <p className="flex items-center gap-2 font-display text-4xl text-cream">
                      <ThermometerSun className="h-6 w-6 text-gold-300" aria-hidden />
                      {Math.round(weather.temperatura)}°
                    </p>
                    <p className="mt-1 text-sm capitalize text-cream/60">
                      {weather.descripcion}
                    </p>
                    <p className="mt-2 flex items-center gap-1.5 text-xs text-cream/45">
                      <CloudRain className="h-3.5 w-3.5" aria-hidden />
                      Lluvia {weather.lluviaProb} % · viento {Math.round(weather.viento)} km/h
                    </p>
                  </div>
                ) : (
                  <p className="mt-2 text-sm text-cream/40">Consultando la previsión…</p>
                )}
              </section>
            </aside>
          </div>
        )}

        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4 text-[0.6875rem] text-cream/35">
          <span>Datos base del programa oficial 2026 aplicados a 2027 · Verifica el programa oficial.</span>
          <span>Pantalla para hostelería · Sin GPS: posiciones estimadas por horario</span>
        </footer>
      </div>
    </div>
  );
}
