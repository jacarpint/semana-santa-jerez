"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Crosshair,
  LocateFixed,
  MapPin,
  MapPinned,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { Badge, Card, DemoNotice, EmptyState, Skeleton } from "@/components/ui";
import { BotonAbrirReloj } from "@/components/ui/BotonAbrirReloj";
import { useSimClock } from "@/lib/sim-clock";
import { getPoint } from "@/lib/data/places";
import { fmtRelativo } from "@/lib/format";
import {
  descripcionDistancia,
  ETIQUETA_ESTADO,
  formatearDistancia,
  ordenarPorCercania,
  RADIOS_CERCA,
  type RadioCerca,
} from "@/lib/cerca";
import type { DayId, EstadoCofradia, Horario, LatLng } from "@/lib/types";

interface CofradiaPosicion {
  slug: string;
  nombre: string;
  dia: DayId;
  estado: EstadoCofradia;
  posicion: LatLng | null;
  cola: LatLng | null;
  hitoSiguiente: string | null;
  minutosParaEncierro: number;
  horario: Horario;
}

interface RespuestaPosiciones {
  at: string;
  dia: DayId;
  hora: string;
  cofradias: CofradiaPosicion[];
}

type EstadoUbicacion =
  | "inactivo"
  | "pidiendo"
  | "activo"
  | "referencia"
  | "error"
  | "sin-soporte";

const REFERENCIA_ARENAL: LatLng = (() => {
  try {
    const punto = getPoint("p-arenal");
    return { lat: punto.lat, lon: punto.lon };
  } catch {
    return { lat: 36.683, lon: -6.139 };
  }
})();

function tonoEstado(estado: EstadoCofradia): "green" | "plum" | "gold" | "outline" {
  if (estado === "en-carrera") return "plum";
  if (estado === "en-la-calle") return "green";
  if (estado === "volviendo") return "gold";
  return "outline";
}

function etiquetaRadio(metros: number): string {
  return RADIOS_CERCA.find((radio) => radio.metros === metros)?.etiqueta ?? `${metros} m`;
}

export function CercaView() {
  const { day, clock, label, isDemo } = useSimClock();
  const [montado, setMontado] = useState(false);
  const [posicion, setPosicion] = useState<LatLng | null>(null);
  const [precision, setPrecision] = useState<number | null>(null);
  const [estadoUbicacion, setEstadoUbicacion] = useState<EstadoUbicacion>("inactivo");
  const [radio, setRadio] = useState<RadioCerca>(1000);
  const [datos, setDatos] = useState<RespuestaPosiciones | null>(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refresco, setRefresco] = useState(0);
  const [actualizado, setActualizado] = useState<Date | null>(null);
  const watchRef = useRef<number | null>(null);

  useEffect(() => {
    setMontado(true);
    return () => {
      if (watchRef.current !== null && typeof navigator !== "undefined") {
        navigator.geolocation.clearWatch(watchRef.current);
      }
    };
  }, []);

  const activarUbicacion = useCallback(() => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setEstadoUbicacion("sin-soporte");
      return;
    }
    if (watchRef.current !== null) {
      navigator.geolocation.clearWatch(watchRef.current);
      watchRef.current = null;
    }
    setEstadoUbicacion("pidiendo");
    setError(null);
    watchRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        setPosicion({ lat: pos.coords.latitude, lon: pos.coords.longitude });
        setPrecision(pos.coords.accuracy ?? null);
        setEstadoUbicacion("activo");
      },
      (err) => {
        setEstadoUbicacion("error");
        setError(
          err.code === err.PERMISSION_DENIED
            ? "No diste permiso de ubicación. Puedes usar la Plaza del Arenal como referencia."
            : "No se pudo obtener tu ubicación. Prueba otra vez o usa el Arenal como referencia.",
        );
      },
      { enableHighAccuracy: false, maximumAge: 15_000, timeout: 12_000 },
    );
  }, []);

  const usarArenal = useCallback(() => {
    setPosicion(REFERENCIA_ARENAL);
    setPrecision(null);
    setEstadoUbicacion("referencia");
    setError(null);
  }, []);

  const quitarUbicacion = useCallback(() => {
    if (watchRef.current !== null && typeof navigator !== "undefined") {
      navigator.geolocation.clearWatch(watchRef.current);
      watchRef.current = null;
    }
    setPosicion(null);
    setPrecision(null);
    setEstadoUbicacion("inactivo");
    setDatos(null);
    setActualizado(null);
  }, []);

  useEffect(() => {
    if (!posicion) return;
    let cancelado = false;

    const cargar = async () => {
      try {
        const respuesta = await fetch(
          `/api/positions?day=${day}&time=${encodeURIComponent(clock)}`,
          { cache: "no-store" },
        );
        if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`);
        const json = (await respuesta.json()) as RespuestaPosiciones;
        if (cancelado) return;
        setDatos(json);
        setActualizado(new Date());
        setError(null);
      } catch {
        if (!cancelado) {
          setError("No se pudieron cargar las posiciones. Comprueba la conexión.");
        }
      } finally {
        if (!cancelado) setCargando(false);
      }
    };

    setCargando(true);
    cargar();
    const id = window.setInterval(() => {
      if (!document.hidden) cargar();
    }, 30_000);
    const onVisible = () => {
      if (!document.hidden) cargar();
    };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      cancelado = true;
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [posicion, day, clock, refresco]);

  const cercanas = useMemo(
    () => (posicion && datos ? ordenarPorCercania(datos.cofradias, posicion, radio) : []),
    [datos, posicion, radio],
  );

  const activas = useMemo(
    () => (datos ? datos.cofradias.filter((cofradia) => cofradia.posicion || cofradia.cola).length : 0),
    [datos],
  );

  const textoUbicacion = (() => {
    switch (estadoUbicacion) {
      case "pidiendo":
        return "Pidiendo permiso de ubicación…";
      case "activo":
        return precision
          ? `Ubicación activa (±${Math.round(precision)} m).`
          : "Ubicación activa.";
      case "referencia":
        return "Usando la Plaza del Arenal como referencia.";
      case "sin-soporte":
        return "Este navegador no permite compartir la ubicación. Puedes usar el Arenal.";
      case "error":
        return error ?? "No se pudo obtener la ubicación.";
      default:
        return "Activa la ubicación para ver qué cofradías tienes cerca.";
    }
  })();

  const radioLabel = etiquetaRadio(radio);

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Radar de calle · sin enviar tu ubicación"
        title="Qué tienes cerca"
        description="Ordena las cofradías que están en la calle por distancia a ti, con el rumbo y el siguiente hito de su recorrido. Tu ubicación se queda en el navegador: solo se piden el día y la hora a la API."
        actions={
          <Link href="/mapa" className="btn-outline text-xs">
            <MapPinned className="h-3.5 w-3.5" aria-hidden />
            Mapa en vivo
          </Link>
        }
      />

      <Card className="space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-2">
            <Crosshair className="mt-0.5 h-4 w-4 shrink-0 text-gold-300" aria-hidden />
            <div>
              <p role="status" aria-live="polite" aria-atomic="true" className="text-sm font-medium text-cream">
                {textoUbicacion}
              </p>
              <p className="text-[0.6875rem] text-cream/45">
                {montado ? `${label} · ${isDemo ? "reloj de demostración" : "hora real"}` : "—"}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={activarUbicacion} className="btn-primary text-xs">
              <LocateFixed className="h-3.5 w-3.5" aria-hidden />
              {posicion ? "Actualizar ubicación" : "Activar ubicación"}
            </button>
            {!posicion && (
              <button type="button" onClick={usarArenal} className="btn-outline text-xs">
                <MapPin className="h-3.5 w-3.5" aria-hidden />
                Usar el Arenal
              </button>
            )}
            {posicion && (
              <button type="button" onClick={quitarUbicacion} className="btn-ghost text-xs">
                Quitar ubicación
              </button>
            )}
          </div>
        </div>

        <fieldset className="flex flex-wrap items-center gap-2">
          <legend className="sr-only">Radio de búsqueda</legend>
          <span className="mr-1 text-[0.6875rem] text-cream/45">Radio:</span>
          {RADIOS_CERCA.map((opcion) => (
            <button
              key={opcion.metros}
              type="button"
              onClick={() => setRadio(opcion.metros)}
              aria-pressed={radio === opcion.metros}
              className={
                radio === opcion.metros
                  ? "rounded-full border border-gold-400/40 bg-gold-400/15 px-3 py-1.5 text-[0.6875rem] font-medium text-gold-100"
                  : "rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-[0.6875rem] text-cream/60 transition hover:border-white/20 hover:text-cream"
              }
            >
              {opcion.etiqueta}
            </button>
          ))}
          {posicion && (
            <button
              type="button"
              onClick={() => setRefresco((valor) => valor + 1)}
              disabled={cargando}
              className="ml-auto inline-flex items-center gap-1 text-[0.6875rem] text-cream/50 transition hover:text-cream disabled:opacity-50"
            >
              <RefreshCw className={`h-3 w-3 ${cargando ? "animate-spin" : ""}`} aria-hidden />
              {cargando ? "Actualizando…" : "Actualizar"}
            </button>
          )}
        </fieldset>

        <p className="flex items-start gap-2 border-t border-white/[0.06] pt-3 text-[0.6875rem] leading-relaxed text-cream/40">
          <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
          La ubicación no se envía a ningún servidor ni se guarda. Las posiciones son simuladas
          mientras no haya GPS real.
        </p>
      </Card>

      {!montado ? (
        <div className="space-y-3" aria-busy="true" aria-label="Cargando el radar">
          <Skeleton className="h-16" />
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
        </div>
      ) : !posicion ? (
        <EmptyState
          icon={<MapPin className="h-6 w-6" aria-hidden />}
          title="Dinos dónde estás"
          description="Activa la ubicación para ordenar las cofradías por distancia. Si prefieres no compartirla, usa la Plaza del Arenal como referencia y verás el mismo radar desde el centro."
          action={
            <div className="mt-1 flex flex-wrap justify-center gap-2">
              <button type="button" onClick={activarUbicacion} className="btn-primary">
                <LocateFixed className="h-4 w-4" aria-hidden />
                Activar ubicación
              </button>
              <button type="button" onClick={usarArenal} className="btn-outline">
                Usar el Arenal
              </button>
            </div>
          }
        />
      ) : (!datos && !error) ? (
        <div className="space-y-3" aria-busy="true" aria-label="Buscando cofradías cerca">
          <Skeleton className="h-16" />
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-cream/70" role="status">
              <strong className="font-semibold text-cream">{cercanas.length}</strong>{" "}
              {cercanas.length === 1 ? "cofradía" : "cofradías"} a menos de {radioLabel}
              {activas > 0 && (
                <span className="text-cream/45"> · {activas} en la calle ahora</span>
              )}
            </p>
            <p className="text-[0.6875rem] text-cream/40">
              {actualizado
                ? `Actualizado a las ${actualizado.toLocaleTimeString("es-ES", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}`
                : "—"}
            </p>
          </div>

          {error && (
            <p className="rounded-2xl border border-amber-400/25 bg-amber-400/[0.06] px-4 py-3 text-xs text-amber-100">
              {error}
            </p>
          )}

          {cercanas.length === 0 ? (
            <EmptyState
              icon={<Crosshair className="h-6 w-6" aria-hidden />}
              title={`Nada a menos de ${radioLabel}`}
              description={
                activas === 0
                  ? "Ahora mismo no hay cofradías en la calle según el reloj. Cambia la hora en el reloj de la app para ver otro momento de la semana."
                  : "Amplía el radio o cambia la hora para encontrar otros cortejos."
              }
              action={
                <div className="mt-1 flex flex-wrap justify-center gap-2">
                  <BotonAbrirReloj />
                  {radio < 2000 && (
                    <button
                      type="button"
                      onClick={() => setRadio(radio === 500 ? 1000 : 2000)}
                      className="btn-outline"
                    >
                      Ampliar el radio
                    </button>
                  )}
                </div>
              }
            />
          ) : (
            <ul className="grid gap-3 lg:grid-cols-2">
              {cercanas.map(({ cofradia, distancia, rumbo }) => (
                <li key={cofradia.slug} className="card p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[0.625rem] font-semibold uppercase tracking-[0.14em] text-gold-200/80">
                        {descripcionDistancia(distancia, rumbo)}
                      </p>
                      <h2 className="mt-1 font-display text-lg leading-tight text-cream">
                        <Link
                          href={`/cofradias/${cofradia.slug}`}
                          className="transition hover:text-gold-200"
                        >
                          {cofradia.nombre}
                        </Link>
                      </h2>
                    </div>
                    <Badge tone={tonoEstado(cofradia.estado)}>
                      {ETIQUETA_ESTADO[cofradia.estado]}
                    </Badge>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.6875rem] text-cream/50">
                    {cofradia.hitoSiguiente && (
                      <span>Siguiente: {cofradia.hitoSiguiente}</span>
                    )}
                    {cofradia.minutosParaEncierro > 0 &&
                      cofradia.minutosParaEncierro <= 120 && (
                        <span className="text-gold-200/80">
                          Encierra {fmtRelativo(cofradia.minutosParaEncierro)}
                        </span>
                      )}
                    <span className="text-cream/35">
                      {formatearDistancia(distancia)} a pie en línea recta
                    </span>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-3 text-[0.6875rem]">
                    <Link
                      href={`/mapa?cofradia=${cofradia.slug}`}
                      className="inline-flex items-center gap-1 font-medium text-gold-300/85 transition hover:text-gold-200"
                    >
                      <MapPinned className="h-3 w-3" aria-hidden />
                      Ver en el mapa
                    </Link>
                    <Link
                      href={`/cofradias/${cofradia.slug}`}
                      className="inline-flex items-center gap-1 text-cream/45 transition hover:text-cream"
                    >
                      Ficha y recorrido
                      <ArrowRight className="h-3 w-3" aria-hidden />
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      <DemoNotice />
    </div>
  );
}
