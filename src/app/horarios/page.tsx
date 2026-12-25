"use client";

/**
 * Segundo destino de la app: cuándo pasa cada cofradía.
 *
 * Tres vistas del mismo modelo:
 *  - «Por punto»: la línea de tiempo del día en Aladro, la Asunción, la
 *    Catedral, el Arenal o Larga, con la ventana de paso de cada cortejo.
 *  - «Tablón»: la matriz cofradías × controles del programa, en vivo.
 *  - «Por día»: el programa completo de la jornada.
 *
 * Los datos se calculan en cliente con el mismo reloj que el mapa, así que
 * mover la hora actualiza al instante los minutos y los estados.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarClock,
  Check,
  Clock3,
  MapPin,
  Share2,
  Star,
  Users,
} from "lucide-react";
import { useSimClockActions, useSimClockMinute } from "@/lib/sim-clock";
import { DEMO_DAYS, getDay } from "@/lib/demo-clock";
import { fmtMinutos } from "@/lib/format";
import { cn } from "@/lib/cn";
import { Badge, DemoNotice } from "@/components/ui";
import { PageHeader } from "@/components/ui/PageHeader";
import {
  getHorariosDelPunto,
  getPuntoControl,
  resumirPunto,
  PUNTOS_CONTROL,
  type PasoPorPuntoHorario,
} from "@/lib/live/horarios-punto";
import type { Cofradia, CofradiaAgenda, DayId } from "@/lib/types";
import { guardarMiPunto, leerMiPunto } from "@/lib/mi-punto";
import { PuntoTimeline } from "@/components/horarios/PuntoTimeline";
import { Tablon } from "@/components/horarios/Tablon";
import {
  construirBusquedaHorarios,
  leerEstadoHorarios,
  type VistaHorarios,
} from "@/lib/horarios-url";

type Vista = VistaHorarios;

type Datos = {
  cofradias: Cofradia[];
  agenda: CofradiaAgenda[];
};

const VISTAS: { id: Vista; label: string }[] = [
  { id: "punto", label: "Por punto" },
  { id: "tablon", label: "Tablón" },
  { id: "dia", label: "Por día" },
];

export default function HorariosPage() {
  const { now, day, clock, label } = useSimClockMinute();
  const { setSimulated } = useSimClockActions();
  const [vista, setVista] = useState<Vista>("punto");
  const [puntoId, setPuntoId] = useState("catedral");
  const [miPunto, setMiPunto] = useState<string | null>(null);
  const [datos, setDatos] = useState<Datos | null>(null);
  const [copiado, setCopiado] = useState(false);
  const [urlLista, setUrlLista] = useState(false);
  const enlaceAplicado = useRef(false);
  const scrollerPuntoRef = useRef<HTMLDivElement | null>(null);
  const puntoActivoRef = useRef<HTMLButtonElement | null>(null);
  const puntoCentrado = useRef(false);

  // Enlaces compartidos: /horarios?dia=sabado-santo&hora=21:10&punto=catedral&vista=tablon
  useEffect(() => {
    if (enlaceAplicado.current) return;
    enlaceAplicado.current = true;
    const estadoUrl = leerEstadoHorarios(window.location.search);
    if (estadoUrl.dia || estadoUrl.hora) {
      setSimulated({
        ...(estadoUrl.dia ? { day: estadoUrl.dia as DayId } : {}),
        ...(estadoUrl.hora ? { time: estadoUrl.hora } : {}),
      });
    }
    if (estadoUrl.vista) setVista(estadoUrl.vista);

    const guardado = leerMiPunto(window.localStorage);
    setMiPunto(guardado);
    if (estadoUrl.puntoId) {
      setPuntoId(estadoUrl.puntoId);
    } else if (guardado && PUNTOS_CONTROL.some((entrada) => entrada.id === guardado)) {
      setPuntoId(guardado);
    }
    setUrlLista(true);
  }, [setSimulated]);

  // La URL es el estado compartible: cualquier cambio de vista, punto, día u
  // hora se refleja con replaceState; los clics en controles además crean una
  // entrada de historial para que «atrás» recupere la selección anterior.
  useEffect(() => {
    if (!urlLista) return;
    const busqueda = construirBusquedaHorarios({ vista, puntoId, dia: day, hora: clock });
    if (window.location.search === busqueda) return;
    window.history.replaceState(null, "", `${window.location.pathname}${busqueda}${window.location.hash}`);
  }, [urlLista, vista, puntoId, day, clock]);

  useEffect(() => {
    const alVolver = () => {
      const estadoUrl = leerEstadoHorarios(window.location.search);
      if (estadoUrl.vista) setVista(estadoUrl.vista);
      if (estadoUrl.puntoId) setPuntoId(estadoUrl.puntoId);
      if (estadoUrl.dia || estadoUrl.hora) {
        setSimulated({
          ...(estadoUrl.dia ? { day: estadoUrl.dia as DayId } : {}),
          ...(estadoUrl.hora ? { time: estadoUrl.hora } : {}),
        });
      }
    };
    window.addEventListener("popstate", alVolver);
    return () => window.removeEventListener("popstate", alVolver);
  }, [setSimulated]);

  const empujarUrl = useCallback(
    (cambios: { vista?: Vista; puntoId?: string; dia?: DayId }) => {
      const busqueda = construirBusquedaHorarios({
        vista: cambios.vista ?? vista,
        puntoId: cambios.puntoId ?? puntoId,
        dia: cambios.dia ?? day,
        hora: clock,
      });
      window.history.pushState(null, "", `${window.location.pathname}${busqueda}`);
    },
    [vista, puntoId, day, clock],
  );

  const cambiarVista = (siguiente: Vista) => {
    empujarUrl({ vista: siguiente });
    setVista(siguiente);
  };

  const cambiarPunto = (siguiente: string) => {
    empujarUrl({ puntoId: siguiente });
    setPuntoId(siguiente);
  };

  const cambiarDia = (siguiente: DayId) => {
    empujarUrl({ dia: siguiente });
    setSimulated({ day: siguiente });
  };

  // Mantener el punto activo completamente visible dentro de su carrusel.
  useEffect(() => {
    if (vista !== "punto") return;
    const boton = puntoActivoRef.current;
    const scroller = scrollerPuntoRef.current;
    if (!boton || !scroller) return;
    const destino =
      scroller.scrollLeft +
      boton.getBoundingClientRect().left -
      scroller.getBoundingClientRect().left -
      (scroller.clientWidth - boton.offsetWidth) / 2;
    const reducido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    scroller.scrollTo({
      left: Math.max(0, destino),
      // En la primera carga el chip activo debe estar visible ya, sin esperar
      // a que termine una animación de desplazamiento.
      behavior: !puntoCentrado.current || reducido ? "auto" : "smooth",
    });
    puntoCentrado.current = true;
  }, [puntoId, vista]);

  useEffect(() => {
    const control = new AbortController();
    setDatos(null);
    fetch(`/api/mapa?day=${day}`, { signal: control.signal })
      .then((respuesta) => (respuesta.ok ? respuesta.json() : null))
      .then((cuerpo: Datos | null) => {
        if (cuerpo) setDatos(cuerpo);
      })
      .catch(() => undefined);
    return () => control.abort();
  }, [day]);

  useEffect(() => {
    if (!copiado) return;
    const temporizador = window.setTimeout(() => setCopiado(false), 2400);
    return () => window.clearTimeout(temporizador);
  }, [copiado]);

  const punto = getPuntoControl(puntoId) ?? PUNTOS_CONTROL[2]!;
  const esMiPunto = miPunto === puntoId;
  const horarios = useMemo(
    () => (datos ? getHorariosDelPunto(datos.cofradias, punto, day as DayId, now) : null),
    [datos, punto, day, now],
  );
  const resumen = horarios ? resumirPunto(horarios) : null;

  const alternarMiPunto = () => {
    const siguiente = esMiPunto ? null : puntoId;
    guardarMiPunto(window.localStorage, siguiente);
    setMiPunto(siguiente);
  };

  const compartir = async () => {
    const url = new URL(window.location.href);
    url.searchParams.set("dia", day);
    url.searchParams.set("hora", clock);
    if (vista === "punto") url.searchParams.set("punto", puntoId);
    else url.searchParams.delete("punto");
    url.searchParams.set("vista", vista);
    try {
      if (navigator.share) {
        await navigator.share({ title: "Horarios de paso · Jerez", url: url.toString() });
      } else {
        await navigator.clipboard.writeText(url.toString());
      }
      setCopiado(true);
    } catch {
      // El usuario canceló la hoja de compartir: no hay nada que anunciar.
    }
  };

  const moverVista = (paso: number) => {
    const actual = VISTAS.findIndex((entrada) => entrada.id === vista);
    const siguiente = VISTAS[(actual + paso + VISTAS.length) % VISTAS.length];
    if (!siguiente) return;
    cambiarVista(siguiente.id);
    document.getElementById(`tab-horarios-${siguiente.id}`)?.focus();
  };

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Cuándo pasan"
        title="Horarios de paso"
        description="Quién pasa por Aladro, la Asunción y la Catedral, a qué hora y cuánto tarda en desfilar."
        className="mb-0"
      />

      <div
        className="segmented max-w-xl"
        role="tablist"
        aria-label="Vista de horarios"
        onKeyDown={(evento) => {
          if (evento.key === "ArrowRight" || evento.key === "ArrowDown") {
            evento.preventDefault();
            moverVista(1);
          } else if (evento.key === "ArrowLeft" || evento.key === "ArrowUp") {
            evento.preventDefault();
            moverVista(-1);
          }
        }}
      >
        {VISTAS.map((entrada) => (
          <button
            key={entrada.id}
            type="button"
            role="tab"
            id={`tab-horarios-${entrada.id}`}
            aria-controls="panel-horarios"
            aria-selected={vista === entrada.id}
            onClick={() => cambiarVista(entrada.id)}
          >
            {entrada.label}
          </button>
        ))}
      </div>

      {(vista === "punto" || vista === "tablon" || vista === "dia") && (
        <SelectorDia day={day} onCambiar={cambiarDia} />
      )}

      <div
        role="tabpanel"
        id="panel-horarios"
        aria-labelledby={`tab-horarios-${vista}`}
      >
      {vista === "punto" && (
        <div className="space-y-5">
          <div
            ref={scrollerPuntoRef}
            className="scroll-fade-x no-scrollbar -mx-4 flex snap-x scroll-px-4 gap-2 overflow-x-auto px-4 pb-1"
            role="group"
            aria-label="Punto de la carrera"
          >
            {PUNTOS_CONTROL.map((entrada) => {
              const activo = entrada.id === puntoId;
              return (
                <button
                  key={entrada.id}
                  ref={activo ? puntoActivoRef : undefined}
                  type="button"
                  onClick={() => cambiarPunto(entrada.id)}
                  aria-pressed={activo}
                  className={cn(
                    "focus-ring inline-flex min-h-11 shrink-0 snap-start items-center gap-2 rounded-full border px-4 text-sm font-semibold transition",
                    activo
                      ? "border-gold-400/55 bg-gold-400/15 text-gold-200"
                      : "border-white/15 bg-white/[0.05] text-cream/85 hover:border-gold-400/35",
                  )}
                >
                  <MapPin className="h-3.5 w-3.5" aria-hidden />
                  {entrada.nombreCorto}
                  <span
                    className={cn(
                      "h-1.5 w-1.5 rounded-full",
                      entrada.tipo === "oficial" ? "bg-emerald-400" : "bg-cream/40",
                    )}
                    title={entrada.tipo === "oficial" ? "Control oficial" : "Hora estimada"}
                    aria-hidden
                  />
                  <span className="sr-only">
                    {entrada.tipo === "oficial" ? "Control oficial" : "Hora estimada"}
                  </span>
                </button>
              );
            })}
          </div>

          <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[0.75rem] text-cream/75">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden />
              Control oficial
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-cream/40" aria-hidden />
              Hora estimada
            </span>
            {miPunto && (
              <span className="inline-flex items-center gap-1.5 text-gold-200">
                <Star className="h-3.5 w-3.5 fill-current" aria-hidden />
                Tu punto: {PUNTOS_CONTROL.find((p) => p.id === miPunto)?.nombreCorto}
              </span>
            )}
          </p>

          <section className="card overflow-hidden" aria-label={`Horarios en ${punto.nombre}`}>
            <div className="border-b border-white/10 px-5 py-5 sm:px-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="eyebrow">
                    {getDay(day).nombre} · {clock}
                  </p>
                  <h2 className="display mt-1 text-2xl text-cream sm:text-3xl">{punto.nombre}</h2>
                  <p className="text-small mt-1.5 max-w-xl">{punto.descripcion}</p>
                </div>
                <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:items-center">
                  <button
                    type="button"
                    onClick={alternarMiPunto}
                    aria-pressed={esMiPunto}
                    className={cn(
                      "btn-outline px-3 sm:px-4",
                      esMiPunto && "border-gold-400/55 bg-gold-400/15 text-gold-200",
                    )}
                  >
                    <Star
                      className={cn("h-4 w-4", esMiPunto && "fill-current text-gold-300")}
                      aria-hidden
                    />
                    {esMiPunto ? "Es mi punto" : "Guardar punto"}
                  </button>
                  <button type="button" onClick={compartir} className="btn-outline px-3 sm:px-4">
                    {copiado ? (
                      <Check className="h-4 w-4 text-emerald-300" aria-hidden />
                    ) : (
                      <Share2 className="h-4 w-4 text-gold-300" aria-hidden />
                    )}
                    {copiado ? "Copiado" : "Compartir"}
                  </button>
                </div>
              </div>

              {horarios && (
                <div
                  className={cn(
                    "mt-4 rounded-2xl border px-4 py-3",
                    resumen?.pasando
                      ? "border-gold-400/40 bg-gold-400/[0.1]"
                      : "border-white/[0.1] bg-white/[0.04]",
                  )}
                >
                  {resumen?.pasando ? (
                    <p className="text-sm text-cream/95">
                      <span className="font-semibold text-gold-200">
                        {resumen.pasando.nombreCorto}
                      </span>{" "}
                      está pasando ahora. La cruz llegó a las{" "}
                      <span className="font-semibold text-cream">
                        {resumen.pasando.horaCabeza}
                      </span>{" "}
                      y el último paso sale a las{" "}
                      <span className="font-semibold text-cream">
                        {resumen.pasando.horaCola}
                      </span>
                      .
                    </p>
                  ) : resumen?.siguiente ? (
                    <p className="text-sm text-cream/95">
                      Ahora no pasa nadie. La próxima es{" "}
                      <span className="font-semibold text-gold-200">
                        {resumen.siguiente.nombreCorto}
                      </span>{" "}
                      a las {resumen.siguiente.horaCabeza} · en{" "}
                      {fmtMinutos(Math.max(0, resumen.siguiente.minutosParaCabeza))}.
                    </p>
                  ) : (
                    <p className="text-sm text-cream/85">
                      No quedan cortejos hoy por este punto. Prueba otro día o consulta el tablón.
                    </p>
                  )}
                  {resumen && (
                    <p className="mt-1 text-[0.75rem] text-cream/75">
                      {resumen.quedan === 0
                        ? `Ya han pasado los ${horarios.total} cortejos de hoy.`
                        : `Quedan ${resumen.quedan} de ${horarios.total} cortejos por pasar.`}
                    </p>
                  )}
                </div>
              )}
            </div>

            {!horarios ? (
              <div className="flex items-center gap-3 px-6 py-10 text-sm text-cream/85">
                <span
                  className="h-4 w-4 animate-spin rounded-full border-2 border-gold-300/70 border-t-transparent"
                  aria-hidden
                />
                Cargando los horarios del día…
              </div>
            ) : horarios.pasos.length === 0 ? (
              <div className="px-6 py-10 text-center">
                <p className="font-medium text-cream">No hay cofradías que pasen por este punto.</p>
                <p className="text-small mt-2">Prueba con otro día o con la Catedral.</p>
              </div>
            ) : (
              <>
                <div className="px-5 pb-2 pt-5 sm:px-6">
                  <PuntoTimeline
                    pasos={horarios.pasos}
                    ahora={now}
                    puntoNombre={punto.nombreCorto}
                  />
                </div>
                <ol className="mt-2 divide-y divide-white/[0.08] border-t border-white/[0.08]">
                  {horarios.pasos.map((paso) => (
                    <FilaPaso key={paso.cofradiaId} paso={paso} punto={puntoId} />
                  ))}
                </ol>
              </>
            )}
          </section>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href={`/mapa?point=${punto.pointId ?? ""}&dia=${day}&hora=${clock}`}
              className="btn-primary"
            >
              <MapPin className="h-4 w-4" aria-hidden /> Verlo en el mapa
            </Link>
            <span className="text-small">{label}</span>
          </div>

          <DemoNotice />
          <p className="text-small">
            Las horas de los controles publicados son del programa de 2026 aplicado a 2027. Los
            tiempos intermedios se estiman a partir del recorrido y pueden variar. Consulta el
            programa oficial.
          </p>
        </div>
      )}

      {vista === "tablon" && (
        <section className="card p-5 sm:p-6" aria-label="Tablón de horarios del día">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="eyebrow">Tablón de la jornada</p>
              <h2 className="display mt-1 text-2xl text-cream sm:text-3xl">{getDay(day).nombre}</h2>
              <p className="text-small mt-1">
                Cruz de guía y último paso de cada cofradía por los controles, con la hora actual
                marcada.
              </p>
            </div>
          </div>

          <div className="mt-4">
            {!datos ? (
              <div className="flex items-center gap-3 py-10 text-sm text-cream/85">
                <span
                  className="h-4 w-4 animate-spin rounded-full border-2 border-gold-300/70 border-t-transparent"
                  aria-hidden
                />
                Cargando el tablón…
              </div>
            ) : (
              <>
                <p className="mb-2 text-[0.8125rem] text-cream/80 sm:hidden">
                  Desliza la tabla en horizontal para ver todos los controles.
                </p>
                <Tablon cofradias={datos.cofradias} ahora={now} />
              </>
            )}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Link href="/mapa" className="btn-primary">
              <MapPin className="h-4 w-4" aria-hidden /> Ver en el mapa
            </Link>
            <Link href={`/horarios?dia=${day}&hora=${clock}&vista=punto`} className="btn-outline">
              <ArrowRight className="h-4 w-4" aria-hidden /> Ver por punto
            </Link>
            <Link href="/programa" className="btn-ghost">
              <CalendarClock className="h-4 w-4 text-gold-300" aria-hidden />
              Programa imprimible
            </Link>
          </div>
          <DemoNotice className="mt-4" />
        </section>
      )}

      {vista === "dia" && (
        <VistaDia datos={datos} day={day} onCompartir={compartir} copiado={copiado} />
      )}

      {vista === "dia" && <DemoNotice />}
      </div>
    </div>
  );
}

function SelectorDia({ day, onCambiar }: { day: DayId; onCambiar: (id: DayId) => void }) {
  const activoRef = useRef<HTMLButtonElement | null>(null);
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const yaCentrado = useRef(false);

  useEffect(() => {
    // Centrar el día activo con coordenadas de viewport: offsetLeft depende
    // del ancestro posicionado y podía dejar el chip fuera en algunos anchos.
    const boton = activoRef.current;
    const scroller = scrollerRef.current;
    if (!boton || !scroller) return;
    const izquierda =
      scroller.scrollLeft +
      boton.getBoundingClientRect().left -
      scroller.getBoundingClientRect().left -
      (scroller.clientWidth - boton.offsetWidth) / 2;
    const reducido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    scroller.scrollTo({
      left: Math.max(0, izquierda),
      behavior: !yaCentrado.current || reducido ? "auto" : "smooth",
    });
    yaCentrado.current = true;
  }, [day]);

  return (
    <div
      ref={scrollerRef}
      className="scroll-fade-x no-scrollbar -mx-4 flex snap-x scroll-px-4 gap-2 overflow-x-auto px-4 pb-1"
      role="group"
      aria-label="Día de la Semana Santa"
    >
      {DEMO_DAYS.map((entrada) => {
        const activo = entrada.id === day;
        return (
          <button
            key={entrada.id}
            ref={activo ? activoRef : undefined}
            type="button"
            onClick={() => onCambiar(entrada.id)}
            aria-pressed={activo}
            className={cn(
              "focus-ring inline-flex min-h-11 shrink-0 snap-start flex-col items-start rounded-2xl border px-3.5 py-2 text-left transition",
              activo
                ? "border-gold-400/55 bg-gold-400/15 text-gold-200"
                : "border-white/15 bg-white/[0.05] text-cream/85 hover:border-gold-400/35",
            )}
          >
            <span className="text-xs font-medium opacity-80">
              {entrada.fecha.slice(5).replace("-", "/")}
            </span>
            <span className="text-sm font-semibold">{entrada.nombreCorto}</span>
          </button>
        );
      })}
    </div>
  );
}

function FilaPaso({ paso, punto }: { paso: PasoPorPuntoHorario; punto: string }) {
  const estado = paso.pasandoAhora
    ? { texto: "Pasando ahora", tono: "green" as const }
    : paso.yaPasado
      ? { texto: "Ya pasó", tono: "neutral" as const }
      : { texto: `En ${fmtMinutos(paso.minutosParaCabeza)}`, tono: "gold" as const };

  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-4 sm:px-6">
      <div
        className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-base font-semibold"
        style={{ backgroundColor: `${paso.tunica}30`, color: paso.acento }}
        aria-hidden
      >
        {paso.emblema || paso.nombreCorto.charAt(0)}
      </div>
      <div className="min-w-0 flex-1">
        <Link
          href={`/cofradias/${paso.slug}`}
          className="focus-ring block text-base font-semibold text-cream hover:text-gold-200"
        >
          {paso.nombreCorto}
        </Link>
        <p className="text-small">
          Último paso a las{" "}
          <span className="tabular-nums text-cream">{paso.horaCola}</span>
        </p>
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1">
        <span className="text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-cream/65">
          Cruz
        </span>
        <span className="kpi text-xl text-gold-200">{paso.horaCabeza}</span>
        <Badge tone={estado.tono}>{estado.texto}</Badge>
      </div>
      <div className="flex w-full items-center justify-between gap-2 pl-15 sm:w-auto">
        <span
          className={cn(
            "text-xs font-medium uppercase tracking-wide",
            paso.fuente === "oficial" ? "text-emerald-300/90" : "text-cream/70",
          )}
        >
          {paso.fuente === "oficial" ? "Control oficial" : "Estimado"}
        </span>
        <Link
          href={`/mapa?cofradia=${paso.slug}&point=${punto}&dia=${paso.dia}`}
          className="focus-ring inline-flex min-h-11 items-center gap-1 text-sm font-medium text-gold-300 hover:text-gold-200"
        >
          Ver en el mapa <ArrowRight className="h-3.5 w-3.5" aria-hidden />
        </Link>
      </div>
    </li>
  );
}

function VistaDia({
  datos,
  day,
  onCompartir,
  copiado,
}: {
  datos: Datos | null;
  day: DayId;
  onCompartir: () => void;
  copiado: boolean;
}) {
  const agenda = useMemo(
    () => (datos?.agenda ?? []).filter((entrada) => entrada.dia === day),
    [datos, day],
  );

  return (
    <section className="card overflow-hidden" aria-label="Programa del día">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 px-5 py-5 sm:px-6">
        <div>
          <p className="eyebrow">Programa del día</p>
          <h2 className="display mt-1 text-2xl text-cream sm:text-3xl">{getDay(day).nombre}</h2>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={onCompartir} className="btn-outline px-4">
            {copiado ? (
              <Check className="h-4 w-4 text-emerald-300" aria-hidden />
            ) : (
              <Share2 className="h-4 w-4 text-gold-300" aria-hidden />
            )}
            {copiado ? "Copiado" : "Compartir"}
          </button>
          <Link href="/programa" className="btn-outline px-4">
            <CalendarClock className="h-4 w-4 text-gold-300" aria-hidden /> Imprimir programa
          </Link>
        </div>
      </div>

      {!datos ? (
        <div className="flex items-center gap-3 px-6 py-10 text-sm text-cream/85">
          <span
            className="h-4 w-4 animate-spin rounded-full border-2 border-gold-300/70 border-t-transparent"
            aria-hidden
          />
          Cargando el programa…
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[34rem] text-left text-sm">
            <caption className="sr-only">
              Horarios de salida, carrera, estación y recogida de {getDay(day).nombre}
            </caption>
            <thead className="border-b border-white/10 text-xs uppercase tracking-wide text-gold-300/90">
              <tr>
                <th scope="col" className="px-5 py-3 font-semibold">Hermandad</th>
                <th scope="col" className="px-3 py-3 font-semibold">Salida</th>
                <th scope="col" className="px-3 py-3 font-semibold">Aladro</th>
                <th scope="col" className="px-3 py-3 font-semibold">Estación</th>
                <th scope="col" className="px-5 py-3 font-semibold">Recogida</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.07]">
              {agenda.map((entrada) => (
                <tr key={entrada.id} className="transition hover:bg-white/[0.035]">
                  <th scope="row" className="px-5 py-3 font-medium">
                    <Link
                      href={`/cofradias/${entrada.slug}`}
                      className="focus-ring inline-flex min-h-11 items-center gap-2 hover:text-gold-200"
                    >
                      <span
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{ backgroundColor: entrada.colores.acento }}
                        aria-hidden
                      />
                      {entrada.nombreCorto}
                    </Link>
                  </th>
                  <td className="px-3 py-3 tabular-nums text-cream/90">{entrada.horario.salida}</td>
                  <td className="px-3 py-3 tabular-nums text-cream/90">
                    {entrada.horario.carreraInicio}
                  </td>
                  <td className="px-3 py-3 tabular-nums text-cream/90">{entrada.horario.estacion}</td>
                  <td className="px-5 py-3 tabular-nums text-cream/90">
                    {entrada.horario.recogida}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {datos && agenda.length === 0 && (
        <p className="px-6 py-10 text-center text-sm text-cream/85">No hay hermandades este día.</p>
      )}
      <div className="hairline flex flex-wrap items-center gap-2 px-5 py-4 text-small sm:px-6">
        <Users className="h-4 w-4 text-gold-300" aria-hidden />
        {agenda.length} {agenda.length === 1 ? "hermandad" : "hermandades"} ·{" "}
        <Clock3 className="h-4 w-4 text-gold-300" aria-hidden /> horas del programa 2026 aplicadas a
        2027.
      </div>
    </section>
  );
}
