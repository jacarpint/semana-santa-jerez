"use client";

/**
 * Página `/mapa`: seguimiento en vivo de la Semana Santa de Jerez.
 *
 * Mapa a pantalla completa debajo del encabezado fijo, con panel lateral en
 * escritorio y hoja inferior en móvil. Todo se calcula con el reloj de la app
 * (`useSimClock`), de modo que se puede recorrer la semana entera sin tocar la
 * fecha del dispositivo.
 */

import dynamic from "next/dynamic";
import { Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ChevronDown,
  ChevronUp,
  Compass,
  Construction,
  LocateFixed,
  Maximize2,
  Minus,
  Plus,
  Radio,
} from "lucide-react";
import { useSimClock } from "@/lib/sim-clock";
import { getEstadoEnVivo } from "@/lib/simulator";
import type { CorteActivo } from "@/lib/data/streets";
import { getCofradia, getCofradiasByDay } from "@/lib/data/cofradias";
import { POINTS, PUNTOS_RECOMENDADOS } from "@/lib/data/places";
import { getDay } from "@/lib/demo-clock";
import type { Punto, PuntoRecomendado } from "@/lib/types";
import { getDiaSnapshot } from "@/lib/live/snapshot";
import { fmtHora, fmtMinutos } from "@/lib/format";
import { Badge, DemoNotice, EmptyState } from "@/components/ui";
import { cn } from "@/lib/cn";
import { TimeScrubber } from "@/components/map/TimeScrubber";
import { CAPAS_POR_DEFECTO, MapLegend, type CapasVisibles } from "@/components/map/MapLegend";
import { LiveFeed } from "@/components/map/LiveFeed";
import { ClosureList } from "@/components/map/ClosureList";
import { CofradiaQuickCard } from "@/components/map/CofradiaQuickCard";
import type { LiveMapHandle } from "@/components/map/LiveMap";

const LiveMap = dynamic(() => import("@/components/map/LiveMap"), {
  ssr: false,
  loading: () => (
    <div className="absolute inset-0 grid place-items-center bg-night-900">
      <div className="flex items-center gap-3 rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 text-sm text-cream/60">
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-gold-300/70 border-t-transparent" aria-hidden />
        Preparando el mapa en vivo…
      </div>
    </div>
  ),
});

type Pestana = "vivas" | "cortes" | "ficha";

export default function MapaPage() {
  return (
    <Suspense fallback={<CargandoMapa />}>
      <MapaContenido />
    </Suspense>
  );
}

function CargandoMapa() {
  return (
    <section className="fixed inset-0 z-10 grid place-items-center bg-night-900" aria-label="Cargando el mapa en vivo">
      <div className="flex items-center gap-3 rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 text-sm text-cream/60">
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-gold-300/70 border-t-transparent" aria-hidden />
        Preparando el seguimiento en vivo…
      </div>
    </section>
  );
}

function MapaContenido() {
  const { now, day, isDemo, mode, label, setSimulated, advanceMinutes } = useSimClock();
  const mapaRef = useRef<LiveMapHandle | null>(null);
  const searchParams = useSearchParams();
  const parametrosAplicadosRef = useRef("");
  const centrarUrlPendienteRef = useRef(false);

  const [seleccionadaId, setSeleccionadaId] = useState<string | null>(null);
  const [seguir, setSeguir] = useState(false);
  const [hojaAbierta, setHojaAbierta] = useState(false);
  const [pestana, setPestana] = useState<Pestana>("vivas");
  const [capas, setCapas] = useState<CapasVisibles>(CAPAS_POR_DEFECTO);
  const [estiloIndex, setEstiloIndex] = useState(0);
  const [puntoDestacado, setPuntoDestacado] = useState<{
    punto: Punto;
    recomendado?: PuntoRecomendado;
  } | null>(null);

  const snapshot = useMemo(() => getDiaSnapshot(day, now), [day, now]);

  // Al cambiar de día, una cofradía seleccionada puede dejar de existir.
  useEffect(() => {
    if (seleccionadaId && !getCofradiasByDay(day).some((c) => c.id === seleccionadaId)) {
      setSeleccionadaId(null);
      setSeguir(false);
    }
  }, [day, seleccionadaId]);

  const cofradiaSeleccionada = useMemo(
    () => (seleccionadaId ? getCofradiasByDay(day).find((c) => c.id === seleccionadaId) ?? null : null),
    [day, seleccionadaId],
  );

  const vivoSeleccionada = useMemo(
    () => (cofradiaSeleccionada ? getEstadoEnVivo(cofradiaSeleccionada, now) : null),
    [cofradiaSeleccionada, now],
  );

  // Enlaces externos: /mapa?cofradia=<slug>&point=<pointId>
  useEffect(() => {
    const slug = searchParams.get("cofradia");
    const pointId = searchParams.get("point");
    if (!slug && !pointId) return;
    const clave = `${slug ?? ""}|${pointId ?? ""}`;
    if (parametrosAplicadosRef.current === clave) return;
    parametrosAplicadosRef.current = clave;

    if (slug) {
      const cofradia = getCofradia(slug);
      if (cofradia) {
        setSimulated({ day: cofradia.dia, time: getDay(cofradia.dia).horaSugerida });
        setSeleccionadaId(cofradia.id);
        setSeguir(true);
        setPestana("ficha");
        centrarUrlPendienteRef.current = true;
      }
    }

    if (pointId) {
      const recomendado =
        PUNTOS_RECOMENDADOS.find((r) => r.id === pointId) ??
        PUNTOS_RECOMENDADOS.find((r) => r.pointId === pointId);
      const punto = POINTS.find((p) => p.id === pointId) ?? (recomendado ? POINTS.find((p) => p.id === recomendado.pointId) : undefined);
      if (punto) setPuntoDestacado({ punto, recomendado });
    }
  }, [searchParams, setSimulated]);

  // Si venimos de un enlace con cofradía, encuadramos su recorrido en cuanto
  // el mapa está montado (el módulo de MapLibre se carga en diferido).
  useEffect(() => {
    if (!cofradiaSeleccionada || !centrarUrlPendienteRef.current) return;
    let intentos = 0;
    const intervalo = window.setInterval(() => {
      intentos += 1;
      if (mapaRef.current) {
        mapaRef.current.encuadrarSeleccion();
        centrarUrlPendienteRef.current = false;
        window.clearInterval(intervalo);
      } else if (intentos > 25) {
        centrarUrlPendienteRef.current = false;
        window.clearInterval(intervalo);
      }
    }, 200);
    return () => window.clearInterval(intervalo);
  }, [cofradiaSeleccionada]);

  const seleccionar = (id: string | null) => {
    setSeleccionadaId(id);
    if (id) {
      setSeguir(true);
      setPestana("ficha");
      setHojaAbierta(true);
    } else {
      setSeguir(false);
    }
  };

  const cortes: CorteActivo[] = snapshot.cortes;

  const centrarEnCorte = (corte: CorteActivo) => {
    mapaRef.current?.centrarEnCorte(corte);
    setHojaAbierta(false);
  };

  const totalCortes = cortes.length;

  const tabs: { id: Pestana; label: string; count?: number; icon: typeof Radio }[] = [
    { id: "vivas", label: "En la calle", count: snapshot.vivos.length, icon: Radio },
    { id: "cortes", label: "Cortes", count: totalCortes, icon: Construction },
    { id: "ficha", label: "Ficha", icon: Compass },
  ];

  return (
    <>
      <h1 className="sr-only">Seguimiento en vivo de la Semana Santa de Jerez</h1>

      <section className="fixed inset-0 z-10 overflow-hidden bg-night-900" aria-label="Mapa en vivo">
        <LiveMap
          apiRef={mapaRef}
          className="absolute inset-0"
          cofradias={snapshot.cofradias}
          vivos={snapshot.vivos}
          cortes={cortes}
          puntos={snapshot.puntos}
          now={now}
          seleccionadaId={seleccionadaId}
          onSeleccionarCofradia={seleccionar}
          seguir={seguir}
          capas={capas}
          estiloIndex={estiloIndex}
          onCambiarEstilo={setEstiloIndex}
          puntoDestacado={puntoDestacado}
          panelAbierto={hojaAbierta}
          onInteraccion={() => setSeguir(false)}
        />

        {/* ------------------------------------------------------------ */}
        {/* Capa de interfaz sobre el mapa                                */}
        {/* ------------------------------------------------------------ */}
        <div className="pointer-events-none absolute inset-0 z-20">
          {/* Control de tiempo: arriba en móvil, arriba a la izquierda en escritorio */}
          <div
            className={cn(
              "pointer-events-auto absolute inset-x-2 top-[68px] z-20 flex flex-col gap-2 lg:inset-x-auto lg:left-6 lg:top-20 lg:w-[408px]",
              hojaAbierta && "max-lg:hidden",
            )}
          >
            <TimeScrubber />
            <div className="flex justify-end">
              <MapLegend
                capas={capas}
                onToggle={(clave) => setCapas((prev) => ({ ...prev, [clave]: !prev[clave] }))}
                estiloIndex={estiloIndex}
                onEstilo={setEstiloIndex}
              />
            </div>
          </div>

          {/* Controles de cámara */}
          <div className="pointer-events-auto absolute right-2 bottom-[172px] z-20 flex flex-col gap-1.5 lg:right-6 lg:bottom-24">
            <BotonMapa etiqueta="Acercar el mapa" onClick={() => mapaRef.current?.zoom(1)}>
              <Plus className="h-4 w-4" aria-hidden />
            </BotonMapa>
            <BotonMapa etiqueta="Alejar el mapa" onClick={() => mapaRef.current?.zoom(-1)}>
              <Minus className="h-4 w-4" aria-hidden />
            </BotonMapa>
            <BotonMapa etiqueta="Centrar en el centro de Jerez" onClick={() => mapaRef.current?.centrarEnJerez()}>
              <LocateFixed className="h-4 w-4" aria-hidden />
            </BotonMapa>
            {cofradiaSeleccionada && (
              <BotonMapa
                etiqueta={`Ver el recorrido completo de ${cofradiaSeleccionada.nombreCorto}`}
                onClick={() => mapaRef.current?.encuadrarSeleccion()}
              >
                <Maximize2 className="h-4 w-4" aria-hidden />
              </BotonMapa>
            )}
          </div>

          {/* Panel lateral / hoja inferior */}
          <aside
            className={cn(
              "pointer-events-auto absolute inset-x-0 z-30 flex flex-col overflow-hidden rounded-t-3xl border border-white/10 bg-night-900/95 shadow-2xl shadow-black/60 backdrop-blur-xl transition-transform duration-300 ease-out",
              "bottom-[calc(3.75rem+env(safe-area-inset-bottom))] h-[62dvh]",
              "lg:inset-x-auto lg:bottom-6 lg:left-6 lg:top-[288px] lg:h-auto lg:w-[408px] lg:rounded-3xl lg:transition-none",
              hojaAbierta ? "translate-y-0" : "translate-y-[calc(100%-4.75rem)] lg:translate-y-0",
            )}
            aria-label="Panel de seguimiento en vivo"
          >            {/* Tirador / resumen (solo móvil) */}
            <button
              type="button"
              onClick={() => setHojaAbierta((valor) => !valor)}
              aria-expanded={hojaAbierta}
              aria-controls="panel-vivo"
              className="focus-ring w-full shrink-0 text-left lg:hidden"
            >
              <span className="mx-auto mt-1.5 block h-1 w-10 rounded-full bg-white/20" aria-hidden />
              <span className="flex items-center gap-3 px-4 pb-2.5 pt-2">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gold-400/15 text-gold-200">
                  <Radio className="h-4 w-4" aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-cream">
                    {cofradiaSeleccionada ? (
                      <>
                        {cofradiaSeleccionada.nombreCorto}
                        <span className="font-normal text-cream/40"> · seleccionada</span>
                      </>
                    ) : (
                      <>
                        {snapshot.vivos.length}{" "}
                        {snapshot.vivos.length === 1 ? "cofradía en la calle" : "cofradías en la calle"}
                        <span className="font-normal text-cream/40"> · {totalCortes} cortes</span>
                      </>
                    )}
                  </span>
                  <span className="mt-0.5 block truncate text-[11px] text-cream/45">
                    {snapshot.siguiente
                      ? `Siguiente: ${snapshot.siguiente.descripcion} · ${fmtHora(snapshot.siguiente.hora)}`
                      : "Sin cofradías en la calle. Mueve el reloj."}
                  </span>
                </span>
                <ChevronUp
                  className={cn("h-4 w-4 shrink-0 text-cream/50 transition", hojaAbierta && "rotate-180")}
                  aria-hidden
                />
              </span>
            </button>

            {/* Contenido del panel */}
            <div
              id="panel-vivo"
              className={cn("flex min-h-0 flex-1 flex-col border-t border-white/[0.06] lg:border-t-0", !hojaAbierta && "hidden lg:flex")}
            >
              <div className="hidden items-start justify-between gap-2 px-4 pb-1 pt-4 lg:flex">
                <div>
                  <p className="eyebrow">Panel en vivo</p>
                  <p className="mt-1 font-display text-xl text-cream">{label}</p>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <Badge tone={isDemo ? "gold" : "green"}>{isDemo ? "Datos de demostración" : "En directo"}</Badge>
                  <span className="text-[10px] text-cream/35">{mode === "simulado" ? "Reloj simulado" : "Reloj real"}</span>
                </div>
              </div>

              <div className="flex items-center gap-1 px-3 pt-3" role="tablist" aria-label="Secciones del panel en vivo">
                {tabs.map((tab) => {
                  const Icono = tab.icon;
                  const activa = pestana === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      id={`tab-${tab.id}`}
                      aria-selected={activa}
                      aria-controls="panel-vivo-tabpanel"
                      onClick={() => setPestana(tab.id)}
                      className={cn(
                        "focus-ring inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-[11px] font-medium transition",
                        activa
                          ? "bg-gold-400/15 text-gold-200 ring-1 ring-gold-400/30"
                          : "text-cream/50 hover:bg-white/[0.04] hover:text-cream/80",
                      )}
                    >
                      <Icono className="h-3.5 w-3.5" aria-hidden />
                      {tab.label}
                      {typeof tab.count === "number" && (
                        <span className={cn("tabular-nums", activa ? "text-gold-200/70" : "text-cream/35")}>
                          {tab.count}
                        </span>
                      )}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => setHojaAbierta(false)}
                  className="focus-ring ml-1 hidden rounded-xl p-2 text-cream/40 transition hover:text-cream sm:inline-flex lg:hidden"
                  aria-label="Cerrar el panel"
                >
                  <ChevronDown className="h-4 w-4" aria-hidden />
                </button>
              </div>

              <div
                role="tabpanel"
                id="panel-vivo-tabpanel"
                aria-label={`Sección ${pestana}`}
                className="min-h-0 flex-1 overflow-y-auto px-3 pb-4 pt-3"
              >
                {pestana === "vivas" && (
                  <div className="space-y-3">
                    <LiveFeed
                      vivos={snapshot.vivos}
                      seleccionadaId={seleccionadaId}
                      onSeleccionar={seleccionar}
                      siguiente={snapshot.siguiente}
                      onIrASalida={() => {
                        if (snapshot.siguiente) advanceMinutes(Math.max(1, snapshot.siguiente.minutos));
                      }}
                    />
                    {snapshot.vivos.length > 0 && (
                      <p className="px-1 text-[11px] leading-relaxed text-cream/35">
                        Toca una cofradía para seguir su cabeza en el mapa. El cortejo se dibuja con los
                        nazarenos y los pasos según los horarios de demostración.
                      </p>
                    )}
                  </div>
                )}

                {pestana === "cortes" && (
                  <div className="space-y-3">
                    <ClosureList cortes={cortes} onCentrar={centrarEnCorte} />
                    <p className="px-1 text-[11px] leading-relaxed text-cream/35">
                      Los cortes fijos son los de la carrera oficial y las obras; los dinámicos se generan
                      al paso de cada cortejo. La hora de reapertura es una estimación.
                    </p>
                  </div>
                )}

                {pestana === "ficha" &&
                  (vivoSeleccionada ? (
                    <CofradiaQuickCard
                      vivo={vivoSeleccionada}
                      siguiendo={seguir}
                      onSeguir={() => setSeguir((valor) => !valor)}
                      onVerRecorrido={() => mapaRef.current?.encuadrarSeleccion()}
                      onCerrar={() => seleccionar(null)}
                    />
                  ) : (
                    <EmptyState
                      icon={<Compass className="h-5 w-5" aria-hidden />}
                      title="Selecciona una cofradía"
                      description="Toca un recorrido en el mapa o una cofradía de la lista para ver su ficha rápida y seguir su cabeza."
                      action={
                        <button type="button" onClick={() => setPestana("vivas")} className="btn-outline text-xs">
                          Ver cofradías en la calle
                        </button>
                      }
                    />
                  ))}
              </div>

              <div className="shrink-0 space-y-2 border-t border-white/[0.06] px-3 py-3">
                <DemoNotice compact />
                <p className="text-[10px] leading-relaxed text-cream/35">
                  La posición de cada cortejo se calcula con sus horarios de demostración: no es GPS.
                  {snapshot.siguiente
                    ? ` Próximo hito: ${snapshot.siguiente.descripcion} en ${fmtMinutos(snapshot.siguiente.minutos)}.`
                    : ""}
                  {" "}
                  <Link href="/rutas" className="font-medium text-gold-300/90 underline-offset-2 hover:underline">
                    Planifica una ruta sin cortes
                  </Link>
                  .
                </p>
              </div>
            </div>
          </aside>
        </div>
      </section>

      {/* Enlace de respaldo para lectores de pantalla y navegación sin JS */}
      <p className="sr-only">
        {label}. {snapshot.vivos.length} cofradías en la calle y {totalCortes} cortes activos.
        <Link href="/rutas">Ir al planificador de rutas</Link>
      </p>
    </>
  );
}

function BotonMapa({
  etiqueta,
  onClick,
  children,
}: {
  etiqueta: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={etiqueta}
      title={etiqueta}
      className="focus-ring grid h-9 w-9 place-items-center rounded-xl border border-white/12 bg-night-900/90 text-cream/80 shadow-lg shadow-black/40 backdrop-blur transition hover:border-gold-400/40 hover:text-cream"
    >
      {children}
    </button>
  );
}
