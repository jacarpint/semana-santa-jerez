"use client";

/**
 * Panel «Ahora»: la portada de la app.
 *
 * Responde, en este orden, a las preguntas de la calle:
 *  1. ¿Qué cortejos están en la calle y por dónde van?
 *  2. ¿Cuál es su próximo punto de control y a qué hora llega?
 *  3. ¿Qué sale después?
 *  4. ¿Qué está pasando en mi punto (Catedral, Aladro…)?
 *
 * Carga los recorridos del día desde `/api/mapa` (geometría solo del día) y
 * hasta que llegan usa la agenda ligera: la primera pintura ya es útil y no
 * se descargan los 583 KB de las 46 cofradías.
 */

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarClock,
  Crosshair,
  Radio,
  Timer,
} from "lucide-react";import { useSimClockMinute } from "@/lib/sim-clock";
import { estaEnLaCalle, getEstadoEnVivo } from "@/lib/simulator";
import { getDay } from "@/lib/demo-clock";
import {
  getLineaControl,
  type LineaControl,
} from "@/lib/live/linea-control";
import {
  getHorariosDelPunto,
  getPuntoControl,
  resumirPunto,
  PUNTOS_CONTROL,
} from "@/lib/live/horarios-punto";
import { distanciaCortejo } from "@/lib/proximity";
import { leerMiPunto } from "@/lib/mi-punto";
import { fmtMinutos } from "@/lib/format";
import { cn } from "@/lib/cn";
import type {
  Cofradia,
  CofradiaAgenda,
  CofradiaEnVivo,
  LatLng,
} from "@/lib/types";
import { LiveCofradiaCard } from "@/components/live/LiveCofradiaCard";

interface DatosDia {
  cofradias: Cofradia[];
  agenda: CofradiaAgenda[];
}

type CofradiaAgendaOLlena = Cofradia | CofradiaAgenda;

interface Fila {
  cofradia: CofradiaAgendaOLlena;
  linea: LineaControl;
  vivo: CofradiaEnVivo | null;
  distancia: number | null;
}

export function AhoraPanel({ agenda }: { agenda: CofradiaAgenda[] }) {
  const { now, day, clock } = useSimClockMinute();
  const [datos, setDatos] = useState<DatosDia | null>(null);
  const [miUbicacion, setMiUbicacion] = useState<LatLng | null>(null);
  const [ubicacionEstado, setUbicacionEstado] = useState<
    "inactiva" | "pidiendo" | "lista" | "denegada" | "error"
  >("inactiva");
  const [miPunto, setMiPunto] = useState<string | null>(null);
  const [puntoId, setPuntoId] = useState("catedral");

  useEffect(() => {
    const control = new AbortController();
    setDatos(null);
    fetch(`/api/mapa?day=${day}`, { signal: control.signal })
      .then((respuesta) => (respuesta.ok ? respuesta.json() : null))
      .then((cuerpo: DatosDia | null) => {
        if (cuerpo) setDatos(cuerpo);
      })
      .catch(() => undefined);
    return () => control.abort();
  }, [day]);

  useEffect(() => {
    const guardado = leerMiPunto(window.localStorage);
    setMiPunto(guardado);
    if (guardado && PUNTOS_CONTROL.some((punto) => punto.id === guardado)) {
      setPuntoId(guardado);
    }
  }, []);

  const delDia = useMemo(() => datos?.cofradias ?? [], [datos]);
  const agendaSemana = useMemo(() => datos?.agenda ?? agenda, [datos, agenda]);
  const agendaDelDia = useMemo(
    () => agendaSemana.filter((entrada) => entrada.dia === day),
    [agendaSemana, day],
  );

  const filas = useMemo<Fila[]>(() => {
    const lista: Fila[] = [];
    if (delDia.length > 0) {
      for (const cofradia of delDia) {
        const vivo = getEstadoEnVivo(cofradia, now);
        if (!estaEnLaCalle(vivo.estado)) continue;
        lista.push({
          cofradia,
          linea: getLineaControl(cofradia, now),
          vivo,
          distancia: miUbicacion
            ? distanciaCortejo(vivo.posicion, vivo.cola, miUbicacion)
            : null,
        });
      }
    } else {
      for (const entrada of agendaDelDia) {
        const linea = getLineaControl(entrada, now);
        if (!linea.enLaCalle) continue;
        lista.push({ cofradia: entrada, linea, vivo: null, distancia: null });
      }
    }

    return lista.sort((a, b) => {
      if (a.distancia !== null && b.distancia !== null) return a.distancia - b.distancia;
      return b.linea.progreso - a.linea.progreso;
    });
  }, [delDia, agendaDelDia, now, miUbicacion]);

  const proximasSalidas = useMemo(() => {
    const fuente: CofradiaAgendaOLlena[] = delDia.length > 0 ? delDia : agendaDelDia;
    const candidatas = fuente
      .map((cofradia) => ({ cofradia, linea: getLineaControl(cofradia, now) }))
      .filter(({ linea }) => linea.estado === "antes")
      .sort(
        (a, b) =>
          (a.linea.paradas[0]?.minutosParaCabeza ?? Number.MAX_SAFE_INTEGER) -
          (b.linea.paradas[0]?.minutosParaCabeza ?? Number.MAX_SAFE_INTEGER),
      );

    const elegidas = candidatas.slice(0, 3);
    if (elegidas.length >= 3) return elegidas;

    // Al final del día no queda ninguna salida: la tarjeta pasa a anunciar las
    // salidas de los días siguientes, que es lo que se quiere saber de noche.
    const yaElegidas = new Set(elegidas.map(({ cofradia }) => cofradia.id));
    const resto = agendaSemana
      .filter((cofradia) => !yaElegidas.has(cofradia.id))
      .map((cofradia) => ({ cofradia, linea: getLineaControl(cofradia, now) }))
      .filter(({ linea }) => linea.estado === "antes" && linea.paradas.length > 0)
      .sort(
        (a, b) =>
          (a.linea.paradas[0]?.minutosParaCabeza ?? Number.MAX_SAFE_INTEGER) -
          (b.linea.paradas[0]?.minutosParaCabeza ?? Number.MAX_SAFE_INTEGER),
      )
      .slice(0, 3 - elegidas.length);

    return [...elegidas, ...resto];
  }, [delDia, agendaDelDia, agendaSemana, now]);

  const proximoControlGlobal = useMemo(() => {
    const fuente: CofradiaAgendaOLlena[] = delDia.length > 0 ? delDia : agendaDelDia;
    const candidatos = fuente
      .map((cofradia) => ({ cofradia, linea: getLineaControl(cofradia, now) }))
      .filter(({ linea }) => linea.siguiente && (linea.minutosParaSiguiente ?? 0) > 0)
      .sort(
        (a, b) =>
          (a.linea.minutosParaSiguiente ?? 0) - (b.linea.minutosParaSiguiente ?? 0),
      );
    return candidatos[0] ?? null;
  }, [delDia, agendaDelDia, now]);

  const punto = getPuntoControl(puntoId) ?? PUNTOS_CONTROL[2]!;
  // En una frase, «la Catedral»; en una etiqueta, «Catedral».
  const puntoEnFrase = punto.id === "catedral" ? "la Catedral" : punto.nombreCorto;
  const horarios = useMemo(
    () => (delDia.length > 0 ? getHorariosDelPunto(delDia, punto, day, now) : null),
    [delDia, punto, day, now],
  );
  const resumenPunto = horarios ? resumirPunto(horarios) : null;

  const pedirUbicacion = useCallback(() => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setUbicacionEstado("error");
      return;
    }
    setUbicacionEstado("pidiendo");
    navigator.geolocation.getCurrentPosition(
      (posicion) => {
        setMiUbicacion({ lat: posicion.coords.latitude, lon: posicion.coords.longitude });
        setUbicacionEstado("lista");
      },
      (error) => {
        setUbicacionEstado(error.code === error.PERMISSION_DENIED ? "denegada" : "error");
      },
      { enableHighAccuracy: true, timeout: 12_000, maximumAge: 30_000 },
    );
  }, []);

  return (
    <div className="space-y-8">
      <section aria-labelledby="titulo-calle">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="eyebrow flex items-center gap-2">
              <Radio className="h-3.5 w-3.5" aria-hidden />
              En la calle ahora
            </p>
            <h2 id="titulo-calle" className="display mt-1 text-3xl text-cream sm:text-4xl">
              {filas.length > 0
                ? `${filas.length} ${filas.length === 1 ? "cofradía" : "cofradías"} en la calle`
                : "La calle está en calma"}
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={pedirUbicacion}
              aria-pressed={miUbicacion !== null}
              className={cn(
                "focus-ring inline-flex min-h-11 items-center gap-1.5 rounded-full border px-3.5 text-[0.8125rem] font-medium transition",
                miUbicacion
                  ? "border-sky-400/50 bg-sky-400/10 text-sky-200"
                  : "border-white/15 bg-white/[0.04] text-cream/85 hover:border-gold-400/40",
              )}
            >
              <Crosshair className="h-4 w-4" aria-hidden />
              {ubicacionEstado === "pidiendo"
                ? "Localizando…"
                : miUbicacion
                  ? "Cerca de mí"
                  : "Ordenar por cercanía"}
            </button>
          </div>
        </div>

        {(ubicacionEstado === "denegada" || ubicacionEstado === "error") && (
          <p role="status" className="mt-2 text-[0.8125rem] text-cream/75">
            {ubicacionEstado === "denegada"
              ? "No has dado permiso de ubicación. Puedes seguir usando la lista."
              : "No se ha podido obtener la ubicación."}
          </p>
        )}

        {filas.length > 0 ? (
          <ul className="mt-5 grid gap-3 lg:grid-cols-2">
            {filas.map(({ cofradia, linea, distancia }) => (
              <li key={cofradia.slug}>
                <LiveCofradiaCard
                  cofradia={cofradia}
                  linea={linea}
                  distanciaM={distancia}
                  hrefMapa={`/mapa?cofradia=${cofradia.slug}&dia=${day}&hora=${clock}`}
                  className="h-full"
                />
              </li>
            ))}
          </ul>
        ) : (
          <div className="card mt-5 flex flex-col gap-3 p-5">
            <p className="text-body">
              No hay ninguna cofradía desfilando en este momento.
              {proximoControlGlobal
                ? ` La próxima en moverse es ${proximoControlGlobal.cofradia.nombreCorto}: ${proximoControlGlobal.linea.siguiente?.nombreCorto} a las ${proximoControlGlobal.linea.siguiente?.horaCabeza}.`
                : " La jornada ha terminado o aún no ha empezado: consulta el programa para ver la próxima cita."}
            </p>
            <div className="flex flex-wrap gap-2">
              <Link href={`/horarios?dia=${day}&hora=${clock}&vista=punto`} className="btn-primary px-4">
                Ver el programa del día
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
              <Link href={`/horarios?dia=${day}&hora=${clock}&vista=tablon`} className="btn-outline px-4">
                Tablón de horarios
              </Link>
            </div>
          </div>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section aria-labelledby="titulo-proximas" className="card p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 id="titulo-proximas" className="flex items-center gap-2 text-base font-semibold text-cream">
              <CalendarClock className="h-4 w-4 text-gold-300" aria-hidden />
              Próximas salidas
            </h2>
            <Link
              href={`/horarios?dia=${day}&hora=${clock}`}
              className="focus-ring inline-flex min-h-11 items-center gap-1 text-[0.8125rem] font-medium text-gold-300 hover:text-gold-200"
            >
              Programa del día <ArrowRight className="h-3.5 w-3.5" aria-hidden />
            </Link>
          </div>

          {proximasSalidas.length > 0 ? (
            <ul className="mt-3 divide-y divide-white/[0.08]">
              {proximasSalidas.map(({ cofradia, linea }) => {
                const salida = linea.paradas[0];
                return (
                  <li key={cofradia.slug} className="flex items-center gap-3 py-2.5">
                    <span
                      className="h-9 w-1 shrink-0 rounded-full"
                      style={{ backgroundColor: cofradia.colores.acento }}
                      aria-hidden
                    />
                    <span className="min-w-0 flex-1">
                      <Link
                        href={`/cofradias/${cofradia.slug}`}
                        className="focus-ring block truncate text-sm font-semibold text-cream hover:text-gold-200"
                      >
                        {cofradia.nombreCorto}
                      </Link>
                      <span className="block truncate text-[0.75rem] text-cream/75">
                        {cofradia.dia === day
                          ? cofradia.templo
                          : `${getDay(cofradia.dia).nombreCorto} · ${cofradia.templo}`}
                      </span>
                    </span>
                    <span className="shrink-0 text-right">
                      <span className="block font-sans text-lg font-semibold tabular-nums leading-none text-gold-200">
                        {salida?.horaCabeza ?? cofradia.horario.salida}
                      </span>
                      <span className="mt-1 block text-[0.6875rem] leading-none text-cream/75">
                        {salida ? `en ${fmtMinutos(Math.max(0, salida.minutosParaCabeza))}` : "hoy"}
                      </span>
                    </span>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-cream/80">
              Ya han salido todas las cofradías de hoy.
            </p>
          )}
        </section>

        <section aria-labelledby="titulo-punto" className="card p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="titulo-punto" className="flex items-center gap-2 text-base font-semibold text-cream">
              <Timer className="h-4 w-4 text-gold-300" aria-hidden />
              Qué pasa en…
            </h2>
            <div className="flex flex-wrap gap-1" role="group" aria-label="Punto de la carrera">
              {PUNTOS_CONTROL.map((entrada) => (
                <button
                  key={entrada.id}
                  type="button"
                  onClick={() => setPuntoId(entrada.id)}
                  aria-pressed={puntoId === entrada.id}
                  className={cn(
                    "focus-ring inline-flex min-h-11 items-center rounded-full border px-2.5 text-[0.75rem] font-semibold transition",
                    puntoId === entrada.id
                      ? "border-gold-400/55 bg-gold-400/15 text-gold-200"
                      : "border-white/15 text-cream/80 hover:border-gold-400/35",
                  )}
                >
                  {entrada.nombreCorto}
                  {entrada.id === miPunto && <span className="sr-only"> (mi punto)</span>}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-3">
            {!horarios ? (
              <p className="text-sm text-cream/75">
                Cargando los horarios del día…
              </p>
            ) : resumenPunto?.pasando ? (
              <p className="text-sm text-cream/90">
                <strong className="font-semibold text-gold-200">
                  {resumenPunto.pasando.nombreCorto}
                </strong>{" "}
                está pasando por {puntoEnFrase}: el último paso sale a las{" "}
                <strong className="font-semibold text-cream">{resumenPunto.pasando.horaCola}</strong>.
              </p>
            ) : resumenPunto?.siguiente ? (
              <p className="text-sm text-cream/90">
                Ahora no pasa nadie por {puntoEnFrase}. La próxima es{" "}
                <strong className="font-semibold text-gold-200">
                  {resumenPunto.siguiente.nombreCorto}
                </strong>{" "}
                a las {resumenPunto.siguiente.horaCabeza} · en{" "}
                {fmtMinutos(Math.max(0, resumenPunto.siguiente.minutosParaCabeza))}.
              </p>
            ) : (
              <p className="text-sm text-cream/80">
                No quedan cortejos hoy por {puntoEnFrase}.
              </p>
            )}

            {horarios && (
              <ul className="mt-3 space-y-1.5">
                {horarios.pasos
                  .filter((paso) => paso.minutosParaCola >= 0)
                  .slice(0, 4)
                  .map((paso) => (
                    <li
                      key={paso.cofradiaId}
                      className={cn(
                        "flex items-center gap-2.5 rounded-xl border px-2.5 py-1.5",
                        paso.pasandoAhora
                          ? "border-gold-400/40 bg-gold-400/10"
                          : "border-white/[0.08]",
                      )}
                    >
                      <span
                        className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-semibold"
                        style={{ backgroundColor: `${paso.tunica}30`, color: paso.acento }}
                        aria-hidden
                      >
                        {paso.emblema || paso.nombreCorto.charAt(0)}
                      </span>
                      <span className="min-w-0 flex-1 truncate text-[0.8125rem] font-medium text-cream">
                        {paso.nombreCorto}
                      </span>
                      <span className="shrink-0 text-right font-sans text-[0.8125rem] tabular-nums text-cream/90">
                        {paso.horaCabeza}
                        <span className="text-cream/60">–{paso.horaCola}</span>
                      </span>
                    </li>
                  ))}
              </ul>
            )}
          </div>

          <Link
            href={`/horarios?vista=punto&punto=${punto.id}&dia=${day}&hora=${clock}`}
            className="focus-ring mt-4 inline-flex min-h-11 items-center gap-1 text-sm font-medium text-gold-300 hover:text-gold-200"
          >
            Ver todos los horarios de {puntoEnFrase}
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </section>
      </div>

      {datos && (
        <p className="text-[0.75rem] text-cream/65">
          Posiciones calculadas con los horarios del programa y el tiempo de paso de cada cortejo.
          {miUbicacion ? " La ubicación no sale de tu dispositivo." : ""}
        </p>
      )}
    </div>
  );
}
