"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  BadgeCheck,
  CalendarDays,
  Check,
  ImageDown,
  LocateFixed,
  Share2,
  Stamp,
  Trash2,
  Trophy,
} from "lucide-react";
import { CofradiaEmblema } from "@/components/cofradias/CofradiaEmblema";
import { Progress } from "@/components/ui";
import { cn } from "@/lib/cn";
import { getDay } from "@/lib/demo-clock";
import {
  PASAPORTE_EVENT,
  PASAPORTE_STORAGE_KEY,
  RADIO_SELLO_CERCA_M,
  alternarSello,
  deteccionSellosCerca,
  emblemasSellados,
  guardarPasaporte,
  leerPasaporte,
  pasaporteVacio,
  resumirPasaporte,
  sellada,
  textoCompartirPasaporte,
  type EstadoPasaporte,
  type SelloCerca,
} from "@/lib/passport";
import { compartirImagenPasaporte } from "@/lib/passport/image";
import { useSimClock } from "@/lib/sim-clock";
import type { Cofradia, CofradiaResumen, DayId } from "@/lib/types";

/** Estados del auto-sello por cercanía. */
type EstadoCerca =
  | "inactivo"
  | "pidiendo"
  | "sin-soporte"
  | "denegado"
  | "error"
  | "vacio"
  | "listo";


const DIAS_CON_SELLO: DayId[] = [
  "sabado-pasion",
  "domingo-ramos",
  "lunes-santo",
  "martes-santo",
  "miercoles-santo",
  "jueves-santo",
  "madrugada",
  "viernes-santo",
  "sabado-santo",
  "domingo-resurreccion",
];

export function PassportBoard({ cofradias }: { cofradias: CofradiaResumen[] }) {
  const [estado, setEstado] = useState<EstadoPasaporte>(() => pasaporteVacio());
  const [montado, setMontado] = useState(false);
  const [dia, setDia] = useState<DayId | "todos">("todos");
  const [borrando, setBorrando] = useState(false);
  const [compartiendo, setCompartiendo] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  const { now: ahora, day: diaActual } = useSimClock();
  const [puedeGeolocalizar, setPuedeGeolocalizar] = useState(false);
  const [estadoCerca, setEstadoCerca] = useState<EstadoCerca>("inactivo");
  const [candidatos, setCandidatos] = useState<SelloCerca[]>([]);

  useEffect(() => {
    setEstado(leerPasaporte());
    setMontado(true);
    setPuedeGeolocalizar(typeof navigator !== "undefined" && "geolocation" in navigator);

    const refrescar = () => setEstado(leerPasaporte());
    const onStorage = (event: StorageEvent) => {
      if (event.key === PASAPORTE_STORAGE_KEY) refrescar();
    };
    window.addEventListener(PASAPORTE_EVENT, refrescar);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(PASAPORTE_EVENT, refrescar);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  useEffect(() => {
    if (!aviso) return;
    const id = window.setTimeout(() => setAviso(null), 3600);
    return () => window.clearTimeout(id);
  }, [aviso]);

  const resumen = useMemo(() => resumirPasaporte(estado, cofradias), [estado, cofradias]);

  const ordenadas = useMemo(
    () =>
      [...cofradias].sort(
        (a, b) =>
          getDay(a.dia).fecha.localeCompare(getDay(b.dia).fecha) ||
          a.horario.salida.localeCompare(b.horario.salida),
      ),
    [cofradias],
  );

  const visibles = useMemo(
    () => (dia === "todos" ? ordenadas : ordenadas.filter((c) => c.dia === dia)),
    [ordenadas, dia],
  );

  const alternar = (slug: string) => {
    const siguiente = alternarSello(estado, slug);
    setEstado(siguiente);
    guardarPasaporte(siguiente);
  };

  const compartir = async () => {
    const texto = textoCompartirPasaporte(resumen);
    const url = `${window.location.origin}/pasaporte`;

    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({ title: "Mi pasaporte cofrade", text: texto, url });
        return;
      } catch {
        // Cancelado o no disponible: probamos el portapapeles.
      }
    }
    try {
      await navigator.clipboard.writeText(`${texto}\n${url}`);
      setAviso("Pasaporte copiado al portapapeles");
    } catch {
      setAviso("No se pudo compartir. Copia la dirección del navegador.");
    }
  };

  const compartirImagen = async () => {
    setCompartiendo(true);
    try {
      const resultado = await compartirImagenPasaporte({
        resumen,
        emblemas: emblemasSellados(estado, cofradias),
        url: `${window.location.origin}/pasaporte`,
      });
      setAviso(resultado === "compartido" ? "Imagen compartida" : "Imagen descargada");
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      setAviso("No se pudo generar la imagen. Inténtalo de nuevo.");
    } finally {
      setCompartiendo(false);
    }
  };

  const borrar = () => {
    const vacio = pasaporteVacio();
    setEstado(vacio);
    guardarPasaporte(vacio);
    setBorrando(false);
    setAviso("Pasaporte borrado");
  };

  /**
   * Carga los recorridos del día y calcula qué hermandades están a menos de
   * `RADIO_SELLO_CERCA_M`. La ubicación se queda en el dispositivo: a la API
   * solo se le pide el día del reloj, nunca las coordenadas.
   */
  const cargarCerca = async (coords: GeolocationCoordinates) => {
    try {
      const respuesta = await fetch(`/api/mapa?day=${diaActual}`, { cache: "no-store" });
      if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`);
      const datos = (await respuesta.json()) as { cofradias?: Cofradia[] };
      const recorridos = Array.isArray(datos.cofradias) ? datos.cofradias : [];
      const cerca = deteccionSellosCerca({
        posicion: { lat: coords.latitude, lon: coords.longitude },
        cofradias: recorridos,
        when: ahora,
      }).filter((candidato) => !sellada(estado, candidato.slug));
      setCandidatos(cerca);
      setEstadoCerca(cerca.length > 0 ? "listo" : "vacio");
    } catch {
      setEstadoCerca("error");
    }
  };

  const buscarCerca = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setEstadoCerca("sin-soporte");
      return;
    }
    setCandidatos([]);
    setEstadoCerca("pidiendo");
    navigator.geolocation.getCurrentPosition(
      (posicion) => {
        void cargarCerca(posicion.coords);
      },
      (error) => {
        setEstadoCerca(error.code === error.PERMISSION_DENIED ? "denegado" : "error");
      },
      { enableHighAccuracy: true, maximumAge: 30_000, timeout: 12_000 },
    );
  };

  /** Sella un candidato con el mismo mecanismo que el resto del tablero. */
  const sellarDesdeCerca = (candidato: SelloCerca) => {
    if (!sellada(estado, candidato.slug)) alternar(candidato.slug);
    const resto = candidatos.filter((item) => item.slug !== candidato.slug);
    setCandidatos(resto);
    if (resto.length === 0) setEstadoCerca("inactivo");
    setAviso(`Sello de ${candidato.nombreCorto} añadido`);
  };

  const descartarCerca = () => {
    setCandidatos([]);
    setEstadoCerca("inactivo");
  };

  const textoCerca = (() => {
    switch (estadoCerca) {
      case "pidiendo":
        return "Pidiendo permiso de ubicación y buscando hermandades cerca…";
      case "listo":
        return `${candidatos.length} ${
          candidatos.length === 1 ? "hermandad" : "hermandades"
        } en la calle a menos de ${RADIO_SELLO_CERCA_M} m`;
      case "vacio":
        return `Ahora mismo no hay ninguna hermandad en la calle a menos de ${RADIO_SELLO_CERCA_M} m.`;
      case "denegado":
        return "No diste permiso de ubicación. Puedes sellar a mano cuando veas la hermandad.";
      case "sin-soporte":
        return "Este navegador no permite obtener la ubicación.";
      case "error":
        return "No se pudieron cargar los recorridos del día. Inténtalo otra vez.";
      default:
        return "";
    }
  })();

  if (!montado) {
    return (
      <div className="space-y-4" aria-busy="true" aria-label="Cargando tu pasaporte">
        <div className="grid gap-3 sm:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="card h-20 animate-pulse" />
          ))}
        </div>
        <div className="card h-32 animate-pulse" />
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="card h-28 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="card px-4 py-3">
          <p className="eyebrow flex items-center gap-2">
            <Stamp className="h-3.5 w-3.5" aria-hidden />
            Sellos
          </p>
          <p className="mt-1 font-display text-3xl tabular-nums text-cream">
            {resumen.selladas}
            <span className="text-lg text-cream/50">/{resumen.total}</span>
          </p>
          <Progress
            value={resumen.porcentaje}
            label="Progreso del pasaporte"
            className="mt-2"
            tone="gold"
          />
        </div>
        <div className="card px-4 py-3">
          <p className="eyebrow flex items-center gap-2">
            <BadgeCheck className="h-3.5 w-3.5" aria-hidden />
            Pasos vistos
          </p>
          <p className="mt-1 font-display text-3xl tabular-nums text-cream">{resumen.pasos}</p>
          <p className="mt-1 text-[0.6875rem] text-cream/55">
            Suma de los pasos de las hermandades selladas.
          </p>
        </div>
        <div className="card px-4 py-3">
          <p className="eyebrow flex items-center gap-2">
            <CalendarDays className="h-3.5 w-3.5" aria-hidden />
            Días completos
          </p>
          <p className="mt-1 font-display text-3xl tabular-nums text-cream">
            {resumen.diasCompletos}
          </p>
          <p className="mt-1 text-[0.6875rem] text-cream/55">
            Días en los que has sellado todas sus hermandades.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={compartir} className="btn-outline text-xs">
          <Share2 className="h-3.5 w-3.5" aria-hidden />
          Compartir pasaporte
        </button>
        <button
          type="button"
          onClick={compartirImagen}
          disabled={compartiendo}
          className="btn-outline text-xs disabled:opacity-60"
        >
          <ImageDown className="h-3.5 w-3.5" aria-hidden />
          {compartiendo ? "Generando imagen…" : "Compartir imagen"}
        </button>
        {!borrando ? (
          <button
            type="button"
            onClick={() => setBorrando(true)}
            className="btn-ghost text-xs text-cream/60"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden />
            Borrar pasaporte
          </button>
        ) : (
          <span className="inline-flex flex-wrap items-center gap-2 rounded-full border border-red-400/25 bg-red-400/[0.06] px-3 py-1.5 text-[0.6875rem] text-red-100">
            ¿Borrar todos los sellos?
            <button
              type="button"
              onClick={borrar}
              className="font-semibold text-red-200 underline underline-offset-2"
            >
              Sí, borrar
            </button>
            <button
              type="button"
              onClick={() => setBorrando(false)}
              className="text-cream/70 underline underline-offset-2"
            >
              Cancelar
            </button>
          </span>
        )}
        <p
          className={aviso ? "text-[0.6875rem] text-emerald-300" : "sr-only"}
          role="status"
          aria-live="polite"
        >
          {aviso ?? ""}
        </p>
      </div>

      {puedeGeolocalizar && (
        <section aria-labelledby="cerca-sellos" className="card space-y-3 p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="max-w-xl">
              <h2 id="cerca-sellos" className="font-display text-xl text-cream">
                Sellar cerca de mí
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-cream/60">
                Calculamos en tu dispositivo qué hermandades pasan a menos de{" "}
                {RADIO_SELLO_CERCA_M} m y te proponemos el sello. La ubicación no se envía ni se
                guarda: solo se piden los recorridos del día del reloj de la app.
              </p>
            </div>
            <button
              type="button"
              onClick={buscarCerca}
              disabled={estadoCerca === "pidiendo"}
              aria-describedby="cerca-estado"
              className="btn-outline min-h-11 text-xs"
            >
              <LocateFixed className="h-3.5 w-3.5" aria-hidden />
              {estadoCerca === "pidiendo" ? "Buscando cerca…" : "Sellar cerca de mí"}
            </button>
          </div>

          <p
            id="cerca-estado"
            role="status"
            aria-live="polite"
            aria-atomic="true"
            className={cn(
              "text-[0.6875rem] leading-relaxed",
              estadoCerca === "denegado" || estadoCerca === "error"
                ? "text-amber-100"
                : estadoCerca === "listo"
                  ? "text-emerald-200"
                  : "text-cream/60",
            )}
          >
            {textoCerca}
          </p>

          {estadoCerca === "listo" && candidatos.length > 0 && (
            <div className="rounded-2xl border border-gold-400/25 bg-gold-400/[0.06] p-3">
              <p className="text-xs leading-relaxed text-cream/70">
                Confirma lo que has visto. Cada sello se guarda solo en este navegador.
              </p>
              <ul className="mt-2 space-y-2">
                {candidatos.map((candidato) => (
                  <li
                    key={candidato.slug}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-night-900/40 px-3 py-2"
                  >
                    <div className="min-w-0">
                      <p className="font-display text-base text-cream">{candidato.nombreCorto}</p>
                      <p className="mt-0.5 text-[0.6875rem] leading-relaxed text-cream/60">
                        {candidato.motivo}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => sellarDesdeCerca(candidato)}
                      aria-label={`Sellar ${candidato.nombreCorto} en el pasaporte`}
                      className="focus-ring inline-flex min-h-11 items-center gap-1.5 rounded-full border border-emerald-400/45 bg-emerald-400/15 px-4 text-xs font-medium text-emerald-100 transition hover:bg-emerald-400/20"
                    >
                      <Stamp className="h-3.5 w-3.5" aria-hidden />
                      Sellar
                    </button>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                onClick={descartarCerca}
                className="btn-ghost mt-2 min-h-11 text-xs text-cream/70"
              >
                Descartar
              </button>
            </div>
          )}
        </section>
      )}

      <section aria-labelledby="logros" className="space-y-3">
        <div className="flex items-end justify-between gap-3">
          <div>
            <h2 id="logros" className="font-display text-2xl text-cream">
              Logros
            </h2>
            <p className="mt-1 text-sm text-cream/55">
              Se desbloquean al sellar hermandades. Todo se guarda en este dispositivo.
            </p>
          </div>
          <span className="text-xs text-cream/50">
            {resumen.logros.filter((l) => l.conseguido).length}/{resumen.logros.length}
          </span>
        </div>
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {resumen.logros.map((logro) => (
            <li
              key={logro.id}
              className={cn(
                "rounded-2xl border p-4",
                logro.conseguido
                  ? "border-gold-400/30 bg-gold-400/[0.07]"
                  : "border-white/[0.07] bg-white/[0.02]",
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <Trophy
                  className={cn(
                    "h-4 w-4",
                    logro.conseguido ? "text-gold-300" : "text-cream/30",
                  )}
                  aria-hidden
                />
                <span className="text-[0.625rem] tabular-nums text-cream/45">{logro.progreso}</span>
              </div>
              <p
                className={cn(
                  "mt-2 font-display text-lg",
                  logro.conseguido ? "text-cream" : "text-cream/55",
                )}
              >
                {logro.nombre}
              </p>
              <p className="mt-0.5 text-[0.6875rem] leading-relaxed text-cream/55">
                {logro.descripcion}
              </p>
              <p
                className={cn(
                  "mt-2 inline-flex items-center gap-1 text-[0.625rem] font-semibold uppercase tracking-[0.12em]",
                  logro.conseguido ? "text-emerald-300" : "text-cream/35",
                )}
              >
                {logro.conseguido && <Check className="h-3 w-3" aria-hidden />}
                {logro.conseguido ? "Conseguido" : "Pendiente"}
              </p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="sellos" className="space-y-3">
        <div>
          <h2 id="sellos" className="font-display text-2xl text-cream">
            Tus sellos
          </h2>
          <p className="mt-1 max-w-3xl text-sm leading-relaxed text-cream/55">
            Pulsa **Sellar** cuando hayas visto a una hermandad. Puedes hacerlo también desde su
            ficha; el sello se guarda solo en este navegador.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filtrar por día">
          <button
            type="button"
            onClick={() => setDia("todos")}
            aria-pressed={dia === "todos"}
            className={cn(
              "focus-ring rounded-full border px-3 py-1.5 text-xs transition",
              dia === "todos"
                ? "border-gold-400/50 bg-gold-400/15 text-gold-200"
                : "border-white/10 bg-white/[0.03] text-cream/65 hover:text-cream",
            )}
          >
            Todos ({resumen.selladas}/{resumen.total})
          </button>
          {DIAS_CON_SELLO.map((day) => {
            const progreso = resumen.porDia.find((item) => item.dia === day);
            if (!progreso) return null;
            return (
              <button
                key={day}
                type="button"
                onClick={() => setDia(day)}
                aria-pressed={dia === day}
                className={cn(
                  "focus-ring rounded-full border px-3 py-1.5 text-xs transition",
                  dia === day
                    ? "border-gold-400/50 bg-gold-400/15 text-gold-200"
                    : "border-white/10 bg-white/[0.03] text-cream/65 hover:text-cream",
                )}
              >
                {getDay(day).nombreCorto} ({progreso.selladas}/{progreso.total})
              </button>
            );
          })}
        </div>

        {resumen.selladas === 0 && (
          <div className="rounded-2xl border border-gold-400/20 bg-gold-400/[0.05] p-4">
            <p className="text-sm font-medium text-gold-100">Tu pasaporte está en blanco</p>
            <p className="mt-1 text-xs leading-relaxed text-cream/60">
              Empieza por la hermandad que tengas más cerca. Al sellarla se activará el primer
              logro.
            </p>
          </div>
        )}

        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {visibles.map((cofradia) => {
            const tieneSello = sellada(estado, cofradia.slug);
            const fecha = estado.sellos[cofradia.slug];
            return (
              <li
                key={cofradia.slug}
                className={cn(
                  "card flex flex-col gap-3 p-4",
                  tieneSello && "border-emerald-400/25 bg-emerald-400/[0.03]",
                )}
              >
                <div className="flex items-start gap-3">
                  <CofradiaEmblema cofradia={cofradia} tamano="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-display text-lg text-cream">
                      {cofradia.nombreCorto}
                    </p>
                    <p className="mt-0.5 truncate text-[0.6875rem] text-cream/55">{cofradia.templo}</p>
                    <p className="mt-1 flex flex-wrap items-center gap-x-2 text-[0.625rem] text-cream/55">
                      <span>{getDay(cofradia.dia).nombreCorto}</span>
                      <span aria-hidden>·</span>
                      <span>{cofradia.horario.salida}</span>
                      <span aria-hidden>·</span>
                      <span>
                        {cofradia.numeroPasos} {cofradia.numeroPasos === 1 ? "paso" : "pasos"}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="mt-auto flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => alternar(cofradia.slug)}
                    aria-pressed={tieneSello}
                    aria-label={
                      tieneSello
                        ? `Quitar el sello de ${cofradia.nombreCorto}`
                        : `Sellar ${cofradia.nombreCorto} en el pasaporte`
                    }
                    className={cn(
                      "focus-ring inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition",
                      tieneSello
                        ? "border-emerald-400/45 bg-emerald-400/15 text-emerald-100 hover:bg-emerald-400/20"
                        : "border-white/15 bg-white/[0.04] text-cream hover:border-gold-400/40 hover:bg-white/[0.07]",
                    )}
                  >
                    <Stamp className={cn("h-3.5 w-3.5", tieneSello && "text-emerald-300")} aria-hidden />
                    {tieneSello ? "Sellada" : "Sellar"}
                  </button>
                  <Link
                    href={`/cofradias/${cofradia.slug}`}
                    className="text-[0.6875rem] text-cream/55 underline-offset-2 hover:text-cream hover:underline"
                  >
                    Ver ficha
                  </Link>
                </div>

                {tieneSello && fecha && (
                  <p className="text-[0.625rem] text-emerald-200/80">
                    Sellada el{" "}
                    {new Date(fecha).toLocaleDateString("es-ES", {
                      day: "numeric",
                      month: "long",
                    })}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
