"use client";

/**
 * Vista cliente de `/rutas`: planificador de rutas peatonales que evita los cortes de la
 * Semana Santa. La hora de salida es la del reloj de la app (real o simulado).
 */

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  Accessibility,
  ArrowLeftRight,
  ArrowRight,
  CalendarClock,
  Clock3,
  Footprints,
  MapPinned,
  Route as RouteIcon,
  Sparkles,
} from "lucide-react";
import { useSimClockActions, useSimClockMinute } from "@/lib/sim-clock";
import { getPoint, POINTS } from "@/lib/data/places";
import { fmtHora } from "@/lib/format";
import type { LatLng, ModoRuta, Punto, RutaPlan } from "@/lib/types";
import {
  extremoDePunto,
  extremoDesdeCoordenada,
  type ExtremoRuta,
} from "@/lib/live/endpoints";
import { Badge, Card, DemoNotice, HeroFoto } from "@/components/ui";
import { PointSelect } from "@/components/routes/PointSelect";
import { RouteResult, RouteModelCard } from "@/components/routes/RouteResult";
import { LlegarATiempo } from "@/components/routes/LlegarATiempo";
import { cn } from "@/lib/cn";

const RouteMap = dynamic(() => import("@/components/routes/RouteMap"), {
  ssr: false,
  loading: () => (
    <div className="grid h-full w-full place-items-center bg-night-900">
      <p className="flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 text-[0.8125rem] text-cream/85">
        <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-gold-300/70 border-t-transparent" aria-hidden />
        Cargando el mapa…
      </p>
    </div>
  ),
});

const PRESETS: { id: string; etiqueta: string; desde: string; hasta: string }[] = [
  { id: "alameda-catedral", etiqueta: "Aparcamiento Alameda → Catedral", desde: "p-parking-alameda", hasta: "p-catedral" },
  { id: "arenal-larga", etiqueta: "Plaza del Arenal → Calle Larga", desde: "p-arenal", hasta: "p-larga" },
  { id: "casinos-arroyo", etiqueta: "Rotonda de los Casinos → Plaza del Arroyo", desde: "p-parking-casinos", hasta: "p-arroyo" },
];

export function RutasView() {
  const { now, label, clock, day, mode: clockMode } = useSimClockMinute();
  const { advanceMinutes, resetToNow } = useSimClockActions();

  const [desde, setDesde] = useState<ExtremoRuta | null>(() => extremoDePunto(getPoint("p-parking-alameda")));
  const [hasta, setHasta] = useState<ExtremoRuta | null>(() => extremoDePunto(getPoint("p-catedral")));
  const [modo, setModo] = useState<ModoRuta>("peatonal");
  const [pickMode, setPickMode] = useState<"origen" | "destino" | null>(null);
  const [plan, setPlan] = useState<RutaPlan | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [intento, setIntento] = useState(0);

  // Enlaces desde rutas temáticas: /rutas?from=p-arenal&to=p-catedral&modo=peatonal
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const buscar = (id: string | null) => {
      if (!id) return null;
      try {
        return extremoDePunto(getPoint(id));
      } catch {
        return null;
      }
    };
    const desdeUrl = buscar(params.get("from"));
    const hastaUrl = buscar(params.get("to"));
    if (desdeUrl) setDesde(desdeUrl);
    if (hastaUrl) setHasta(hastaUrl);
    const modoUrl = params.get("modo");
    if (modoUrl === "peatonal" || modoUrl === "silla-ruedas") setModo(modoUrl);
  }, []);

  // El contexto de minuto ya entrega un instante estable dentro del minuto:
  // la ruta se recalcula al cambiar de minuto, no en cada tick del reloj.
  const cuando = now;

  const cortes = useMemo(() => plan?.cortes ?? [], [plan]);
  const horaSalida = fmtHora(cuando);

  // Cálculo de la ruta con el motor real (ORS o Valhalla) y fallback al grafo local.
  useEffect(() => {
    if (!desde || !hasta) {
      setPlan(null);
      setCargando(false);
      return;
    }
    setCargando(true);
    setError(null);
    const controller = new AbortController();
    const temporizador = window.setTimeout(async () => {
      try {
        const response = await fetch("/api/rutas", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            from: desde,
            to: hasta,
            when: cuando.toISOString(),
            day,
            time: clock,
            mode: clockMode,
            modo,
          }),
          signal: controller.signal,
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const resultado = (await response.json()) as RutaPlan;
        setPlan(resultado);
      } catch (cause) {
        if (cause instanceof DOMException && cause.name === "AbortError") return;
        // Si la API no responde no inventamos una ruta: el resultado explica
        // que no se ha podido calcular.
        setPlan(null);
        const servoNoDisponible = /HTTP 5\d\d/.test(String(cause));
        setError(
          servoNoDisponible
            ? "El planificador no está disponible ahora mismo. Inténtalo de nuevo en unos minutos; mientras tanto, sigue la señalización."
            : "No se ha podido contactar con el planificador. Comprueba tu conexión e inténtalo de nuevo.",
        );
      } finally {
        setCargando(false);
      }
    }, 180);
    return () => {
      controller.abort();
      window.clearTimeout(temporizador);
    };
  }, [desde, hasta, modo, cuando, intento, day, clock, clockMode]);

  const aplicarPunto = (punto: Punto) => {
    const extremo = extremoDePunto(punto);
    if (pickMode === "origen") setDesde(extremo);
    else if (pickMode === "destino") setHasta(extremo);
    setPickMode(null);
  };

  /** Selección directa desde el buscador: siempre fija el campo concreto. */
  const elegirComoOrigen = (punto: Punto) => {
    setDesde(extremoDePunto(punto));
    setPickMode(null);
  };
  const elegirComoDestino = (punto: Punto) => {
    setHasta(extremoDePunto(punto));
    setPickMode(null);
  };

  const aplicarCoordenada = (coordenada: LatLng) => {
    const extremo = extremoDesdeCoordenada(coordenada);
    if (pickMode === "origen") setDesde(extremo);
    else if (pickMode === "destino") setHasta(extremo);
    setPickMode(null);
  };

  const intercambiar = () => {
    setDesde(hasta);
    setHasta(desde);
    setPickMode(null);
  };

  const aplicarPreset = (preset: (typeof PRESETS)[number]) => {
    setDesde(extremoDePunto(getPoint(preset.desde)));
    setHasta(extremoDePunto(getPoint(preset.hasta)));
    setPickMode(null);
  };

  return (
    <div className="space-y-6">
      <HeroFoto
        fotoId="paso-dorado"
        eyebrow="Planificador de rutas"
        titulo="Muévete sin cortes"
        descripcion="Calcula cómo llegar andando entre dos puntos del centro esquivando la carrera oficial y el paso de las cofradías. Funciona también en silla de ruedas."
        compacta
        acciones={
          <>
            <Link href="#tu-ruta" className="btn-primary">
              <MapPinned className="h-4 w-4" aria-hidden />
              Calcular mi ruta
            </Link>
            <Link href="/rutas/tematicas" className="btn-ghost">
              <Sparkles className="h-4 w-4" aria-hidden />
              Rutas temáticas
            </Link>
          </>
        }
      />

      {/* El mapa manda: primero se ve la ciudad, después se elige la ruta. */}
      <div>
        <div className="h-[260px] sm:h-[420px] lg:h-[500px]">
          <RouteMap
            ruta={plan}
            desde={desde}
            hasta={hasta}
            cortes={cortes}
            lugares={POINTS}
            modo={modo}
            cargando={cargando}
            modoSeleccion={pickMode}
            onElegirPunto={aplicarPunto}
            onElegirCoordenada={aplicarCoordenada}
          />
        </div>
        <p className="mt-3 flex items-start gap-2 px-1 text-[0.8125rem] leading-relaxed text-cream/90">
          <CalendarClock className="mt-0.5 h-4 w-4 shrink-0 text-gold-300" aria-hidden />
          La ruta se dibuja en dorado y los cortes activos a las {horaSalida}: rojo para los fijos y
          naranja discontinuo para el paso de cofradías. Activa «Elegir en el mapa» para tocar un
          punto directamente.
        </p>
        {plan && (
          <a
            href="#resultado"
            className="focus-ring surface-strong sticky top-[calc(4.75rem+env(safe-area-inset-top))] z-20 mt-3 flex min-h-12 items-center justify-between gap-3 rounded-2xl px-4 text-sm font-medium text-cream shadow-lg shadow-black/40 lg:hidden"
          >
            <span className="kpi text-lg text-gold-200">{plan.minutos} min</span>
            <span className="min-w-0 flex-1 text-cream/90">
              {(plan.distanciaM / 1000).toLocaleString("es-ES", { maximumFractionDigits: 1 })} km · sin cortes
            </span>
            <ArrowRight className="h-4 w-4 shrink-0 text-gold-300" aria-hidden />
          </a>
        )}
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] lg:items-start">
        {/* ------------------------------------------------------------ */}
        {/* Formulario                                                   */}
        {/* ------------------------------------------------------------ */}
        <div id="tu-ruta" className="min-w-0 scroll-mt-24 space-y-5">
          <Card className="space-y-4 p-5 sm:p-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="eyebrow">Tu ruta</p>
                <h2 className="display mt-1 text-2xl text-cream">Origen y destino</h2>
              </div>
              <button
                type="button"
                onClick={intercambiar}
                disabled={!desde && !hasta}
                className="focus-ring grid h-11 w-11 place-items-center rounded-full border border-white/15 bg-white/[0.05] text-cream/90 transition hover:border-gold-400/50 hover:text-cream disabled:opacity-40"
                aria-label="Intercambiar origen y destino"
                title="Intercambiar origen y destino"
              >
                <ArrowLeftRight className="h-4 w-4" aria-hidden />
              </button>
            </div>

            <div className="surface flex gap-3 p-4">
              <span
                className="mt-1 grid h-7 w-7 shrink-0 place-items-center rounded-full border border-gold-400/30 bg-gold-400/10 text-xs font-semibold tabular-nums text-gold-200"
                aria-hidden
              >
                1
              </span>
              <div className="min-w-0 flex-1">
                <PointSelect
                  etiqueta="Origen"
                  icono={<span className="h-2 w-2 rounded-full bg-emerald-300" aria-hidden />}
                  valor={desde}
                  puntos={POINTS}
                  onSeleccionar={elegirComoOrigen}
                  onLimpiar={() => setDesde(null)}
                  onElegirEnMapa={() => setPickMode((valor) => (valor === "origen" ? null : "origen"))}
                  eligiendoEnMapa={pickMode === "origen"}
                />
              </div>
            </div>

            <div className="surface flex gap-3 p-4">
              <span
                className="mt-1 grid h-7 w-7 shrink-0 place-items-center rounded-full border border-gold-400/30 bg-gold-400/10 text-xs font-semibold tabular-nums text-gold-200"
                aria-hidden
              >
                2
              </span>
              <div className="min-w-0 flex-1">
                <PointSelect
                  etiqueta="Destino"
                  icono={<span className="h-2 w-2 rounded-full bg-gold-300" aria-hidden />}
                  valor={hasta}
                  puntos={POINTS}
                  onSeleccionar={elegirComoDestino}
                  onLimpiar={() => setHasta(null)}
                  onElegirEnMapa={() => setPickMode((valor) => (valor === "destino" ? null : "destino"))}
                  eligiendoEnMapa={pickMode === "destino"}
                />
              </div>
            </div>

            <div className="surface flex gap-3 p-4">
              <span
                className="mt-1 grid h-7 w-7 shrink-0 place-items-center rounded-full border border-gold-400/30 bg-gold-400/10 text-xs font-semibold tabular-nums text-gold-200"
                aria-hidden
              >
                3
              </span>
              <div className="min-w-0 flex-1">
                <p className="label flex items-center gap-1.5">
                  <Accessibility className="h-4 w-4 text-gold-300" aria-hidden />
                  Modo
                </p>
                <div className="mt-2 grid grid-cols-2 gap-2" role="group" aria-label="Modo de la ruta">
                  {(
                    [
                      { id: "peatonal", etiqueta: "A pie", icono: Footprints },
                      { id: "silla-ruedas", etiqueta: "Silla de ruedas", icono: Accessibility },
                    ] as const
                  ).map((opcion) => {
                    const Icono = opcion.icono;
                    const activo = modo === opcion.id;
                    return (
                      <button
                        key={opcion.id}
                        type="button"
                        onClick={() => setModo(opcion.id)}
                        aria-pressed={activo}
                        className={cn(
                          "focus-ring inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border px-3 text-sm font-medium transition",
                          activo
                            ? "border-gold-400/50 bg-gold-400/15 text-gold-200"
                            : "border-white/10 bg-white/[0.04] text-cream/90 hover:text-cream",
                        )}
                      >
                        <Icono className="h-4 w-4" aria-hidden />
                        {opcion.etiqueta}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="surface border-gold-400/20 p-4">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                <Clock3 className="h-4 w-4 text-gold-300" aria-hidden />
                <span className="label">Salida</span>
                <span className="kpi text-2xl text-gold-200">{horaSalida}</span>
                <Badge tone={clockMode === "simulado" ? "gold" : "green"} className="ml-auto">
                  {clockMode === "simulado" ? "Vista previa" : "Ahora"}
                </Badge>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={resetToNow}
                  className="focus-ring inline-flex min-h-11 items-center rounded-full border border-white/15 bg-white/[0.05] px-4 text-sm text-cream/90 transition hover:border-gold-400/40 hover:text-cream"
                  aria-label="Calcular la ruta para ahora mismo"
                >
                  Ahora
                </button>
                <button
                  type="button"
                  onClick={() => advanceMinutes(30)}
                  className="focus-ring inline-flex min-h-11 items-center rounded-full border border-white/15 bg-white/[0.05] px-4 text-sm text-cream/90 transition hover:border-gold-400/40 hover:text-cream"
                >
                  +30 min
                  <span className="sr-only">Calcular la ruta dentro de 30 minutos</span>
                </button>
                <button
                  type="button"
                  onClick={() => advanceMinutes(60)}
                  className="focus-ring inline-flex min-h-11 items-center rounded-full border border-white/15 bg-white/[0.05] px-4 text-sm text-cream/90 transition hover:border-gold-400/40 hover:text-cream"
                >
                  +1 h
                  <span className="sr-only">Calcular la ruta dentro de una hora</span>
                </button>
              </div>
              <p className="mt-2 text-[0.75rem] text-cream/85">
                {label} · la ruta se recalcula con los cortes previstos para esa hora.
              </p>
            </div>

            <p aria-live="polite" className="sr-only">
              {cargando
                ? "Calculando la ruta"
                : plan
                  ? `Ruta calculada: ${Math.round(plan.distanciaM)} metros, ${plan.minutos} minutos.`
                  : "No hay ruta disponible."}
            </p>
          </Card>

          <Card className="p-5">
            <p className="label flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-gold-300" aria-hidden />
              Rutas frecuentes
            </p>
            <div className="mt-3 space-y-2">
              {PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => aplicarPreset(preset)}
                  className="focus-ring surface flex min-h-11 w-full items-center gap-3 px-4 text-left text-sm text-cream/85 transition hover:border-gold-400/40 hover:text-cream"
                >
                  <RouteIcon className="h-4 w-4 shrink-0 text-gold-300" aria-hidden />
                  <span className="min-w-0 flex-1 truncate">{preset.etiqueta}</span>
                  <ArrowRight className="h-4 w-4 shrink-0 text-cream/60" aria-hidden />
                </button>
              ))}
            </div>
          </Card>
        </div>

        {/* ------------------------------------------------------------ */}
        {/* Resultado                                                    */}
        {/* ------------------------------------------------------------ */}
        <div id="resultado" className="min-w-0 scroll-mt-24 space-y-4">
          <RouteResult
            plan={plan}
            cargando={cargando}
            modo={modo}
            horaSalida={horaSalida}
            error={error}
            onReintentar={() => setIntento((valor) => valor + 1)}
          />
          <LlegarATiempo
            pasos={cargando ? [] : (plan?.cerca ?? [])}
            minutosCaminando={cargando ? null : (plan?.minutos ?? null)}
          />
          <RouteModelCard margenCorteMin={plan?.margenCorteMin} />
        </div>
      </div>

      <DemoNotice />
    </div>
  );
}
