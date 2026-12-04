"use client";

/**
 * Segundo destino de la app: cuándo pasa cada cofradía.
 * Dos vistas complementarias: por punto (rápida, en la calle) y por día
 * (programa completo). Los datos se calculan en cliente con el mismo reloj
 * que el mapa, así que mover la hora actualiza al instante los minutos.
 */

import { useEffect, useMemo, useRef, useState } from "react";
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
  PUNTOS_HORARIO,
  type PasoPorPuntoHorario,
} from "@/lib/live/horarios-punto";
import type { Cofradia, CofradiaAgenda, DayId } from "@/lib/types";
import { guardarMiPunto, leerMiPunto } from "@/lib/mi-punto";

type Datos = {
  cofradias: Cofradia[];
  agenda: CofradiaAgenda[];
};

export default function HorariosPage() {
  const { now, day, clock, isDemo, label } = useSimClockMinute();
  const { setSimulated } = useSimClockActions();
  const [vista, setVista] = useState<"punto" | "dia">("punto");
  const [puntoId, setPuntoId] = useState("catedral");
  const [miPunto, setMiPunto] = useState<string | null>(null);
  const [datos, setDatos] = useState<Datos | null>(null);
  const [copiado, setCopiado] = useState(false);
  const enlaceAplicado = useRef(false);

  // Enlaces compartidos: /horarios?dia=sabado-santo&hora=21:10&punto=catedral
  useEffect(() => {
    if (enlaceAplicado.current) return;
    enlaceAplicado.current = true;
    const params = new URLSearchParams(window.location.search);
    const diaParam = params.get("dia");
    const horaParam = params.get("hora");
    const puntoParam = params.get("punto");
    if (
      diaParam &&
      DEMO_DAYS.some((entrada) => entrada.id === diaParam) &&
      horaParam &&
      /^([01]\d|2[0-3]):[0-5]\d$/.test(horaParam)
    ) {
      setSimulated({ day: diaParam as DayId, time: horaParam });
    }
    const guardado = leerMiPunto(window.localStorage);
    setMiPunto(guardado);
    if (puntoParam && PUNTOS_HORARIO.some((entrada) => entrada.id === puntoParam)) {
      setPuntoId(puntoParam);
    } else if (guardado && PUNTOS_HORARIO.some((entrada) => entrada.id === guardado)) {
      // Sin enlace explícito, Horarios abre en el punto que el usuario eligió.
      setPuntoId(guardado);
    }
  }, [setSimulated]);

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

  const punto = PUNTOS_HORARIO.find((entrada) => entrada.id === puntoId) ?? PUNTOS_HORARIO[2];
  const esMiPunto = miPunto === puntoId;
  const horarios = useMemo(
    () =>
      datos ? getHorariosDelPunto(datos.cofradias, punto, day as DayId, now) : null,
    [datos, punto, day, now],
  );

  const alternarMiPunto = () => {
    const siguiente = esMiPunto ? null : puntoId;
    guardarMiPunto(window.localStorage, siguiente);
    setMiPunto(siguiente);
  };

  const compartir = async () => {
    const url = new URL(window.location.href);
    url.searchParams.set("dia", day);
    url.searchParams.set("hora", clock);
    url.searchParams.set("punto", puntoId);
    try {
      if (navigator.share) await navigator.share({ title: "Horarios de paso · Jerez", url: url.toString() });
      else await navigator.clipboard.writeText(url.toString());
      setCopiado(true);
    } catch {
      // El usuario canceló la hoja de compartir: no hay nada que anunciar.
    }
  };

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Cuándo pasan"
        title="Horarios de paso"
        description="Elige un punto de la carrera y mira quién llega, a qué hora y cuánto falta. También puedes consultar el programa completo del día."
        className="mb-0"
      />

      <div className="segmented max-w-md" role="tablist" aria-label="Vista de horarios">
        <button
          type="button"
          role="tab"
          aria-selected={vista === "punto"}
          onClick={() => setVista("punto")}
        >
          Por punto
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={vista === "dia"}
          onClick={() => setVista("dia")}
        >
          Por día
        </button>
      </div>

      {vista === "punto" ? (
        <div className="space-y-5">
          <SelectorDia day={day} onCambiar={(id) => setSimulated({ day: id })} />

          <div className="scroll-fade-x no-scrollbar -mx-4 flex snap-x gap-2 overflow-x-auto px-4 pb-1" role="group" aria-label="Punto de la carrera">
            {PUNTOS_HORARIO.map((entrada) => {
              const activo = entrada.id === puntoId;
              return (
                <button
                  key={entrada.id}
                  type="button"
                  onClick={() => setPuntoId(entrada.id)}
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
                </button>
              );
            })}
          </div>

          {miPunto && (
            <p className="flex flex-wrap items-center gap-2 text-small">
              <Star className="h-4 w-4 fill-current text-gold-300" aria-hidden />
              Tu punto es{" "}
              <strong className="font-semibold text-cream">
                {PUNTOS_HORARIO.find((entrada) => entrada.id === miPunto)?.nombre ?? miPunto}
              </strong>
              . Se recuerda solo en este dispositivo.
            </p>
          )}

          <section className="card overflow-hidden" aria-label={`Horarios en ${punto.nombre}`}>
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 px-5 py-5 sm:px-6">
              <div className="min-w-0">
                <p className="eyebrow">{getDay(day).nombre} · {clock}</p>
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
                <button
                  type="button"
                  onClick={compartir}
                  className="btn-outline px-3 sm:px-4"
                >
                  {copiado ? <Check className="h-4 w-4 text-emerald-300" aria-hidden /> : <Share2 className="h-4 w-4 text-gold-300" aria-hidden />}
                  {copiado ? "Copiado" : "Compartir"}
                </button>
              </div>
            </div>

            {!horarios ? (
              <div className="flex items-center gap-3 px-6 py-10 text-sm text-cream/85">
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-gold-300/70 border-t-transparent" aria-hidden />
                Cargando los horarios del día…
              </div>
            ) : horarios.pasos.length === 0 ? (
              <div className="px-6 py-10 text-center">
                <p className="font-medium text-cream">No hay cofradías que pasen por este punto.</p>
                <p className="text-small mt-2">Prueba con otro día o con la Catedral.</p>
              </div>
            ) : (
              <ol className="divide-y divide-white/[0.08]">
                {horarios.pasos.map((paso) => (
                  <FilaPaso key={paso.cofradiaId} paso={paso} punto={puntoId} />
                ))}
              </ol>
            )}
          </section>

          <div className="flex flex-wrap items-center gap-3">
            <Link href={`/mapa?point=${punto.pointId ?? ""}&dia=${day}&hora=${clock}`} className="btn-primary">
              <MapPin className="h-4 w-4" aria-hidden /> Verlo en el mapa
            </Link>
            <span className="text-small">
              {isDemo ? `Momento simulado · ${label}` : `Momento actual · ${label}`}
            </span>
          </div>

          <DemoNotice compact />
          <p className="text-small">
            Las horas de los controles publicados son del programa de 2026 aplicado a 2027. Los tiempos
            intermedios se estiman a partir del recorrido y pueden variar. Consulta el programa oficial.
          </p>
        </div>
      ) : (
        <VistaDia datos={datos} day={day} />
      )}
    </div>
  );
}

function SelectorDia({ day, onCambiar }: { day: DayId; onCambiar: (id: DayId) => void }) {
  const activoRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    activoRef.current?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [day]);

  return (
    <div className="scroll-fade-x no-scrollbar -mx-4 flex snap-x gap-2 overflow-x-auto px-4 pb-1" role="group" aria-label="Día de la Semana Santa">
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
            <span className="text-xs font-medium opacity-80">{entrada.fecha.slice(5).replace("-", "/")}</span>
            <span className="text-sm font-semibold">{entrada.nombreCorto}</span>
          </button>
        );
      })}
    </div>
  );
}

function FilaPaso({
  paso,
  punto,
}: {
  paso: PasoPorPuntoHorario;
  punto: string;
}) {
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
          className="focus-ring block truncate text-base font-semibold text-cream hover:text-gold-200"
        >
          {paso.nombreCorto}
        </Link>
        <p className="text-small truncate">
          Último paso {paso.horaCola} · {paso.lugar}
        </p>
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1">
        <span className="kpi text-xl text-gold-200">{paso.horaCabeza}</span>
        <Badge tone={estado.tono}>{estado.texto}</Badge>
      </div>
      <div className="flex w-full items-center justify-between gap-2 pl-15 sm:w-auto">
        <span className={cn(
          "text-xs font-medium uppercase tracking-wide",
          paso.fuente === "oficial" ? "text-emerald-300/90" : "text-cream/70",
        )}>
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

function VistaDia({ datos, day }: { datos: Datos | null; day: DayId }) {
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
        <Link href="/programa" className="btn-outline px-4">
          <CalendarClock className="h-4 w-4 text-gold-300" aria-hidden /> Imprimir programa
        </Link>
      </div>

      {!datos ? (
        <div className="flex items-center gap-3 px-6 py-10 text-sm text-cream/85">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-gold-300/70 border-t-transparent" aria-hidden />
          Cargando el programa…
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[34rem] text-left text-sm">
            <caption className="sr-only">Horarios de salida, carrera, estación y recogida de {getDay(day).nombre}</caption>
            <thead className="border-b border-white/10 text-xs uppercase tracking-wide text-gold-300/90">
              <tr>
                <th scope="col" className="px-5 py-3 font-semibold">Hermandad</th>
                <th scope="col" className="px-3 py-3 font-semibold">Salida</th>
                <th scope="col" className="px-3 py-3 font-semibold">Carrera</th>
                <th scope="col" className="px-3 py-3 font-semibold">Estación</th>
                <th scope="col" className="px-5 py-3 font-semibold">Recogida</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.07]">
              {agenda.map((entrada) => (
                <tr key={entrada.id} className="transition hover:bg-white/[0.035]">
                  <th scope="row" className="px-5 py-3 font-medium">
                    <Link href={`/cofradias/${entrada.slug}`} className="focus-ring inline-flex min-h-11 items-center gap-2 hover:text-gold-200">
                      <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: entrada.colores.acento }} aria-hidden />
                      {entrada.nombreCorto}
                    </Link>
                  </th>
                  <td className="px-3 py-3 tabular-nums text-cream/90">{entrada.horario.salida}</td>
                  <td className="px-3 py-3 tabular-nums text-cream/90">{entrada.horario.carreraInicio}</td>
                  <td className="px-3 py-3 tabular-nums text-cream/90">{entrada.horario.estacion}</td>
                  <td className="px-5 py-3 tabular-nums text-cream/90">{entrada.horario.recogida}</td>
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
        <Clock3 className="h-4 w-4 text-gold-300" aria-hidden /> horas del programa 2026 aplicadas a 2027.
      </div>
    </section>
  );
}
