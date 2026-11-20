"use client";

/**
 * UI superpuesta del visor 3D: ningún widget por defecto de Cesium, solo los
 * controles propios de la aplicación. El layout es responsive:
 * - escritorio: panel lateral izquierdo + barra de tiempo centrada abajo;
 * - móvil: chips arriba a la derecha, hojas deslizantes y barra de tiempo.
 */

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  Camera,
  Clock3,
  Cross,
  ExternalLink,
  Info,
  KeyRound,
  Loader2,
  Move3d,
  RotateCcw,
  Route,
  Satellite,
  Settings2,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import { Badge, Progress, type BadgeTone } from "@/components/ui";
import { cn } from "@/lib/cn";
import { DEMO_DAYS } from "@/lib/demo-clock";
import type { Cofradia, CofradiaEnVivo, DayId } from "@/lib/types";
import type { VentanaCofradia } from "@/lib/horario";
import { getCofradiaStatus } from "@/lib/status";
import { fmtMinutos, fmtNumero } from "@/lib/format";
import type { CameraMode, LayerState, SceneStatus } from "./CesiumScene";

export interface SceneOverlayProps {
  cofradia: Cofradia;
  cofradiasDia: Cofradia[];
  day: DayId;
  vivo: CofradiaEnVivo;
  ventana: VentanaCofradia;
  now: Date;
  clock: string;
  clockLabel: string;
  isDemo: boolean;
  status: SceneStatus;
  cameraMode: CameraMode;
  layers: LayerState;
  windowStart: Date;
  windowEnd: Date;
  onSelectDay: (day: DayId) => void;
  onSelectCofradia: (id: string) => void;
  onCameraMode: (mode: CameraMode) => void;
  onToggleLayer: (layer: keyof LayerState) => void;
  onResetView: () => void;
  onRetryGoogle: () => void;
  onShift: (minutes: number) => void;
  onScrubMinutes: (minutes: number) => void;
  onNow: () => void;
}

const CAMERA_MODES: { id: CameraMode; label: string; icon: LucideIcon; hint: string }[] = [
  { id: "libre", label: "Libre", icon: Move3d, hint: "Mover y girar la cámara con el ratón o los dedos" },
  { id: "seguir", label: "Seguir paso", icon: Camera, hint: "La cámara acompaña al paso por el recorrido" },
  { id: "aereo", label: "Aéreo", icon: Satellite, hint: "Vista general del itinerario de la cofradía" },
];

const LAYERS: { id: keyof LayerState; label: string; icon: LucideIcon; hint: string }[] = [
  { id: "recorrido", label: "Recorrido", icon: Route, hint: "Trazado del itinerario" },
  { id: "nazarenos", label: "Nazarenos", icon: Users, hint: "Cortejo de nazarenos" },
  { id: "pasos", label: "Pasos", icon: Cross, hint: "Pasos e imágenes" },
  { id: "edificios", label: "Edificios", icon: Building2, hint: "3D Tiles de Google o edificios esquemáticos" },
];

const TONO_A_BADGE: Record<string, BadgeTone> = {
  pendiente: "neutral",
  activa: "gold",
  carrera: "wine",
  finalizada: "outline",
};

const chipBase =
  "inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full px-3 text-xs font-medium ring-1 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-300";
const chipOn = "bg-gold-400/15 text-gold-200 ring-gold-400/40";
const chipOff = "bg-white/[0.04] text-cream/60 ring-white/10 hover:bg-white/[0.08] hover:text-cream";

/* -------------------------------------------------------------------------- */
/* Indicadores                                                                */
/* -------------------------------------------------------------------------- */

function ModeChip({ status }: { status: SceneStatus }) {
  if (status.webglError) {
    return (
      <Badge tone="wine" className="px-3 py-2">
        <AlertTriangle className="h-3.5 w-3.5" aria-hidden />
        Sin WebGL
      </Badge>
    );
  }
  if (status.mode === "google") {
    return (
      <Badge tone="green" className="px-3 py-2">
        {status.tilesLoading ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
        ) : (
          <Satellite className="h-3.5 w-3.5" aria-hidden />
        )}
        Google 3D Tiles
      </Badge>
    );
  }
  if (status.mode === "inicializando") {
    return (
      <Badge tone="gold" className="px-3 py-2">
        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
        Conectando…
      </Badge>
    );
  }
  return (
    <Badge tone="plum" className="px-3 py-2">
      <Building2 className="h-3.5 w-3.5" aria-hidden />
      Modo estilizado
    </Badge>
  );
}

function ErrorBanner({
  status,
  onRetry,
}: {
  status: SceneStatus;
  onRetry: () => void;
}) {
  if (!status.googleError) return null;
  return (
    <div
      role="alert"
      className="pointer-events-auto w-[min(92vw,540px)] rounded-2xl border border-amber-400/30 bg-night-900/95 p-3 text-xs shadow-xl shadow-black/50 backdrop-blur"
    >
      <p className="flex items-start gap-2 font-medium text-amber-200">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
        No se pudieron cargar las 3D Tiles de Google
      </p>
      <p className="mt-1.5 leading-relaxed text-cream/65">{status.googleError}</p>
      <div className="mt-2.5 flex flex-wrap items-center gap-2">
        <button type="button" onClick={onRetry} className="btn-outline min-h-10 px-3 py-1.5 text-xs">
          <RotateCcw className="h-3.5 w-3.5" aria-hidden /> Reintentar
        </button>
        <Link href="/guia#api-key" className="btn-ghost min-h-10 px-2 py-1.5 text-xs">
          Cómo activar la clave <ExternalLink className="h-3 w-3" aria-hidden />
        </Link>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Controles                                                                  */
/* -------------------------------------------------------------------------- */

function Controls({
  cofradia,
  cofradiasDia,
  day,
  cameraMode,
  layers,
  status,
  isDemo,
  onSelectDay,
  onSelectCofradia,
  onCameraMode,
  onToggleLayer,
  onResetView,
}: Pick<
  SceneOverlayProps,
  | "cofradia"
  | "cofradiasDia"
  | "day"
  | "cameraMode"
  | "layers"
  | "status"
  | "isDemo"
  | "onSelectDay"
  | "onSelectCofradia"
  | "onCameraMode"
  | "onToggleLayer"
  | "onResetView"
>) {
  return (
    <div className="space-y-4">
      <section aria-labelledby="3d-dia">
        <p id="3d-dia" className="eyebrow">
          Día de la Semana Santa
        </p>
        <div className="scroll-x mt-2" role="group" aria-label="Día de la Semana Santa">
          {DEMO_DAYS.map((info) => (
            <button
              key={info.id}
              type="button"
              onClick={() => onSelectDay(info.id)}
              aria-pressed={day === info.id}
              className={cn(chipBase, "shrink-0", day === info.id ? chipOn : chipOff)}
            >
              {info.nombreCorto}
            </button>
          ))}
        </div>
        <p className="mt-1.5 text-[11px] leading-relaxed text-cream/40">
          Datos del programa oficial 2026 aplicados a 2027. Al elegir día, el reloj salta a una hora con
          cofradías en la calle; fuera de la semana real, la escena arranca igualmente en una hora
          de cortejo.
        </p>
      </section>

      <section aria-labelledby="3d-cofradia">
        <p id="3d-cofradia" className="eyebrow">
          Hermandad
        </p>
        <div className="mt-2 space-y-1.5" role="group" aria-label="Hermandad">
          {cofradiasDia.map((item) => {
            const activa = item.id === cofradia.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectCofradia(item.id)}
                aria-pressed={activa}
                className={cn(
                  "flex min-h-11 w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left ring-1 transition",
                  activa
                    ? "bg-gold-400/10 ring-gold-400/40"
                    : "bg-white/[0.03] ring-white/10 hover:bg-white/[0.07]",
                )}
              >
                <span
                  className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-base"
                  style={{
                    backgroundColor: `${item.colores.tunica}22`,
                    border: `1px solid ${item.colores.acento}66`,
                  }}
                  aria-hidden
                >
                  {item.emblema}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-xs font-medium text-cream">{item.nombreCorto}</span>
                  <span className="block truncate text-[10px] text-cream/40">
                    {item.horario.salida} · {item.nazarenos} nazarenos
                  </span>
                </span>
                {activa && <ArrowRight className="h-3.5 w-3.5 shrink-0 text-gold-300" aria-hidden />}
              </button>
            );
          })}
        </div>
      </section>

      <section aria-labelledby="3d-camara">
        <p id="3d-camara" className="eyebrow">
          Cámara
        </p>
        <div className="mt-2 grid grid-cols-3 gap-1.5" role="group" aria-label="Modo de cámara">
          {CAMERA_MODES.map((mode) => {
            const Icon = mode.icon;
            const activo = cameraMode === mode.id;
            const deshabilitado = mode.id === "seguir" && !status.followAvailable;
            return (
              <button
                key={mode.id}
                type="button"
                onClick={() => onCameraMode(mode.id)}
                aria-pressed={activo}
                disabled={deshabilitado}
                title={
                  deshabilitado
                    ? "La cofradía no está en la calle en este momento"
                    : mode.hint
                }
                className={cn(
                  chipBase,
                  "flex-col gap-1 px-1 py-2 text-[10px] leading-none",
                  activo ? chipOn : chipOff,
                  deshabilitado && "cursor-not-allowed opacity-40",
                )}
              >
                <Icon className="h-4 w-4" aria-hidden />
                {mode.label}
              </button>
            );
          })}
        </div>
      </section>

      <section aria-labelledby="3d-capas">
        <p id="3d-capas" className="eyebrow">
          Capas
        </p>
        <div className="mt-2 grid grid-cols-2 gap-1.5" role="group" aria-label="Capas de la escena">
          {LAYERS.map((layer) => {
            const Icon = layer.icon;
            const activo = layers[layer.id];
            return (
              <button
                key={layer.id}
                type="button"
                onClick={() => onToggleLayer(layer.id)}
                aria-pressed={activo}
                title={layer.hint}
                className={cn(chipBase, "justify-start gap-1.5 px-2.5", activo ? chipOn : chipOff)}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden />
                <span className="truncate">{layer.label}</span>
              </button>
            );
          })}
        </div>
        {status.mode === "google" && (
          <p className="mt-1.5 flex items-start gap-1.5 text-[10px] leading-relaxed text-cream/40">
            <Info className="mt-0.5 h-3 w-3 shrink-0" aria-hidden />
            «Edificios» muestra u oculta las 3D Tiles reales; nazarenos y pasos van encima.
          </p>
        )}
        {status.mode !== "google" && (
          <p className="mt-1.5 flex items-start gap-1.5 text-[10px] leading-relaxed text-cream/40">
            <Info className="mt-0.5 h-3 w-3 shrink-0" aria-hidden />
            Sin clave de Google se dibuja un centro esquemático: edificios, ventanas y el recorrido
            real de cada hermandad.
          </p>
        )}
      </section>

      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={onResetView} className="btn-outline min-h-10 flex-1 px-3 py-2 text-xs">
          <RotateCcw className="h-3.5 w-3.5" aria-hidden /> Restablecer vista
        </button>
        {isDemo && (
          <Link href="/guia#api-key" className="btn-ghost min-h-10 px-2 py-2 text-xs">
            <KeyRound className="h-3.5 w-3.5" aria-hidden /> Clave 3D
          </Link>
        )}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Panel de estado de la cofradía                                             */
/* -------------------------------------------------------------------------- */

function StatusCard({
  cofradia,
  vivo,
  now,
  status,
}: Pick<SceneOverlayProps, "cofradia" | "vivo" | "now" | "status">) {
  const info = getCofradiaStatus(cofradia, now);
  const tono = TONO_A_BADGE[info.tono] ?? "neutral";
  const horaHito = vivo.hitoSiguiente ?? "—";

  const detalle =
    vivo.estado === "antes"
      ? `Salida a las ${cofradia.horario.salida} · faltan ${fmtMinutos(vivo.minutosParaSalida)}`
      : vivo.estado === "recogida"
        ? `Encierro completado a las ${cofradia.horario.encierro}`
        : vivo.estado === "volviendo"
          ? `De vuelta a ${cofradia.templo} · encierra en ${fmtMinutos(vivo.minutosParaEncierro)}`
          : `Próximo hito: ${horaHito} · ${Math.round(vivo.progreso * 100)}% del recorrido`;

  return (
    <div className="card p-4">
      <div className="flex items-start gap-2.5">
        <span
          className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-lg"
          style={{
            backgroundColor: `${cofradia.colores.tunica}22`,
            border: `1px solid ${cofradia.colores.acento}66`,
          }}
          aria-hidden
        >
          {cofradia.emblema}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-lg leading-tight text-cream">
            {cofradia.nombreCorto}
          </p>
          <p className="mt-0.5 truncate text-[11px] text-cream/45">{cofradia.templo}</p>
        </div>
        <Badge tone={tono} className="shrink-0">
          {info.label}
        </Badge>
      </div>

      <p className="mt-2.5 text-xs leading-relaxed text-cream/60">{detalle}</p>
      <Progress value={vivo.progreso} className="mt-2.5" />

      <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 text-[11px]">
        <div>
          <dt className="text-cream/35">Salida</dt>
          <dd className="font-medium tabular-nums text-cream/80">{cofradia.horario.salida}</dd>
        </div>
        <div>
          <dt className="text-cream/35">Encierro</dt>
          <dd className="font-medium tabular-nums text-cream/80">{cofradia.horario.encierro}</dd>
        </div>
        <div className="col-span-2">
          <dt className="text-cream/35">Estado</dt>
          <dd className="leading-relaxed text-cream/65">{info.descripcion}</dd>
        </div>
      </dl>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-2.5">
        <Link
          href={`/cofradias/${cofradia.slug}`}
          className="inline-flex min-h-10 items-center gap-1 text-xs font-medium text-gold-300 transition hover:text-gold-200"
        >
          Ver ficha completa <ArrowRight className="h-3.5 w-3.5" aria-hidden />
        </Link>
        <span className="text-[10px] tabular-nums text-cream/35">
          {status.nazarenos > 0
            ? `${status.nazarenos} de ${fmtNumero(cofradia.nazarenos)} nazarenos · ${status.pasos} pasos`
            : "Cortejo fuera de la calle"}
        </span>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Barra de tiempo                                                            */
/* -------------------------------------------------------------------------- */

function TimeDock({
  now,
  clock,
  clockLabel,
  ventana,
  windowStart,
  windowEnd,
  isDemo,
  onShift,
  onScrubMinutes,
  onNow,
}: Pick<
  SceneOverlayProps,
  | "now"
  | "clock"
  | "clockLabel"
  | "ventana"
  | "windowStart"
  | "windowEnd"
  | "isDemo"
  | "onShift"
  | "onScrubMinutes"
  | "onNow"
>) {
  const total = Math.max(1, Math.round((windowEnd.getTime() - windowStart.getTime()) / 60000));
  const valor = Math.max(
    0,
    Math.min(total, Math.round((now.getTime() - windowStart.getTime()) / 60000)),
  );
  const marcadores = [
    { label: "Salida", fecha: ventana.salida },
    { label: "Carrera", fecha: ventana.carreraInicio },
    { label: "Catedral", fecha: ventana.carreraFin },
    { label: "Encierro", fecha: ventana.encierro },
  ].map((m) => ({
    label: m.label,
    pct: Math.max(
      0,
      Math.min(100, ((m.fecha.getTime() - windowStart.getTime()) / (windowEnd.getTime() - windowStart.getTime())) * 100),
    ),
  }));

  return (
    <div className="pointer-events-auto rounded-2xl border border-white/10 bg-night-900/90 p-2.5 shadow-2xl shadow-black/50 backdrop-blur-xl">
      <div className="flex items-center gap-2">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onShift(-15)}
            className={cn(chipBase, chipOff, "px-2.5")}
            aria-label="Retroceder 15 minutos"
          >
            −15
          </button>
          <button
            type="button"
            onClick={() => onShift(-5)}
            className={cn(chipBase, chipOff, "px-2.5")}
            aria-label="Retroceder 5 minutos"
          >
            −5
          </button>
        </div>

        <div className="min-w-0 flex-1 text-center">
          <p className="flex items-center justify-center gap-1.5 font-display text-xl leading-none tabular-nums text-gold-200">
            <Clock3 className="h-3.5 w-3.5 text-gold-300/70" aria-hidden />
            {clock}
          </p>
          <p className="mt-0.5 truncate text-[10px] text-cream/40">
            {clockLabel} · {isDemo ? "simulación demo" : "hora real"}
          </p>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onShift(5)}
            className={cn(chipBase, chipOff, "px-2.5")}
            aria-label="Avanzar 5 minutos"
          >
            +5
          </button>
          <button
            type="button"
            onClick={() => onShift(15)}
            className={cn(chipBase, chipOff, "px-2.5")}
            aria-label="Avanzar 15 minutos"
          >
            +15
          </button>
          <button
            type="button"
            onClick={onNow}
            className={cn(chipBase, chipOff, "px-2.5")}
            aria-label="Volver al reloj real"
            title="Volver al reloj real"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden />
          </button>
        </div>
      </div>

      <div className="relative mt-2 pt-3">
        <input
          type="range"
          min={0}
          max={total}
          step={5}
          value={valor}
          onChange={(event) => onScrubMinutes(Number(event.target.value))}
          className="h-6 w-full cursor-pointer accent-[#d4af37]"
          aria-label="Recorrer la hora del cortejo entre la salida y el encierro"
        />
        <div className="pointer-events-none absolute inset-x-0 top-0 hidden h-3 sm:block" aria-hidden>
          {marcadores.map((m) => (
            <span
              key={m.label}
              className="absolute -translate-x-1/2 text-[9px] uppercase tracking-wide text-cream/30"
              style={{ left: `${m.pct}%` }}
            >
              {m.label}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Overlay principal                                                          */
/* -------------------------------------------------------------------------- */

export function SceneOverlay(props: SceneOverlayProps) {
  const {
    cofradia,
    cofradiasDia,
    day,
    vivo,
    ventana,
    now,
    clock,
    clockLabel,
    isDemo,
    status,
    cameraMode,
    layers,
    windowStart,
    windowEnd,
    onSelectDay,
    onSelectCofradia,
    onCameraMode,
    onToggleLayer,
    onResetView,
    onRetryGoogle,
    onShift,
    onScrubMinutes,
    onNow,
  } = props;

  const [panel, setPanel] = useState<"ninguno" | "ajustes" | "info">("ninguno");
  const info = useMemo(() => getCofradiaStatus(cofradia, now), [cofradia, now]);
  const tono = TONO_A_BADGE[info.tono] ?? "neutral";

  const controles = (
    <Controls
      cofradia={cofradia}
      cofradiasDia={cofradiasDia}
      day={day}
      cameraMode={cameraMode}
      layers={layers}
      status={status}
      isDemo={isDemo}
      onSelectDay={onSelectDay}
      onSelectCofradia={onSelectCofradia}
      onCameraMode={onCameraMode}
      onToggleLayer={onToggleLayer}
      onResetView={onResetView}
    />
  );

  return (
    <div className="pointer-events-none absolute inset-0 z-20 select-none">
      {/* Cargando el motor */}
      {status.mode === "inicializando" && !status.webglError && (
        <div className="absolute inset-x-0 top-0 z-10 flex justify-center p-3">
          <div className="flex items-center gap-2 rounded-full border border-white/10 bg-night-900/85 px-4 py-2 text-xs text-cream/70 backdrop-blur">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-gold-300" aria-hidden />
            Cargando Cesium y el recorrido…
          </div>
        </div>
      )}

      {/* Aviso de error de Google / WebGL */}
      {!status.webglError && status.googleError && (
        <div className="absolute inset-x-0 top-28 z-20 flex justify-center px-3 lg:top-2">
          <ErrorBanner status={status} onRetry={onRetryGoogle} />
        </div>
      )}

      {status.webglError && (
        <div className="pointer-events-auto absolute inset-0 z-20 grid place-items-center bg-night-950/70 p-4">
          <div className="card max-w-md p-6 text-center">
            <AlertTriangle className="mx-auto h-7 w-7 text-amber-300" aria-hidden />
            <p className="mt-3 font-display text-2xl text-cream">No se puede mostrar el 3D</p>
            <p className="mt-2 text-sm leading-relaxed text-cream/60">{status.webglError}</p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <Link href="/mapa" className="btn-primary min-h-10 px-4 py-2 text-sm">
                Abrir el mapa en vivo
              </Link>
              <Link href="/cofradias" className="btn-outline min-h-10 px-4 py-2 text-sm">
                Ver hermandades
              </Link>
            </div>
          </div>
        </div>
      )}

      {!status.webglError && (
        <>
          {/* Chip de estado de la cofradía (móvil) */}
          <div className="pointer-events-auto absolute left-3 top-3 z-20 max-w-[52%] lg:hidden">
            <button
              type="button"
              onClick={() => setPanel(panel === "info" ? "ninguno" : "info")}
              aria-expanded={panel === "info"}
              className="flex min-h-10 w-full items-center gap-2 rounded-full border border-white/10 bg-night-900/85 px-3 py-1.5 text-left backdrop-blur"
            >
              <span className="text-base" aria-hidden>
                {cofradia.emblema}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[11px] font-medium text-cream">
                  {cofradia.nombreCorto}
                </span>
                <span className="block truncate text-[9px] text-cream/45">{info.label}</span>
              </span>
              <Info className="h-3.5 w-3.5 shrink-0 text-cream/40" aria-hidden />
            </button>
          </div>

          {/* Acciones arriba a la derecha */}
          <div className="pointer-events-auto absolute right-3 top-3 z-20 flex items-center gap-2">
            <div className="hidden lg:block">
              <ModeChip status={status} />
            </div>
            <button
              type="button"
              onClick={() => setPanel(panel === "ajustes" ? "ninguno" : "ajustes")}
              aria-expanded={panel === "ajustes"}
              aria-label="Ajustes de la escena"
              className={cn(chipBase, chipOff, "h-10 w-10 px-0")}
            >
              <Settings2 className="h-4 w-4" aria-hidden />
            </button>
            <button
              type="button"
              onClick={onResetView}
              aria-label="Restablecer la vista de la cámara"
              title="Restablecer vista"
              className={cn(chipBase, chipOff, "h-10 w-10 px-0")}
            >
              <RotateCcw className="h-4 w-4" aria-hidden />
            </button>
          </div>

          {/* Indicador de modo (móvil, bajo el chip de cofradía) */}
          <div className="pointer-events-none absolute left-3 top-[3.75rem] z-20 lg:hidden">
            <ModeChip status={status} />
          </div>

          {/* Panel lateral de escritorio */}
          <aside className="pointer-events-auto absolute bottom-40 left-3 top-3 z-10 hidden w-[330px] overflow-y-auto pr-1 lg:block">
            <div className="space-y-2.5 pb-2">
              <div className="rounded-2xl border border-white/10 bg-night-900/90 p-4 backdrop-blur-xl">
                <p className="eyebrow">Experiencia 3D</p>
                <p className="mt-1 font-display text-2xl leading-tight text-cream">
                  Jerez, noche de cirios
                </p>
                <p className="mt-1 text-[11px] leading-relaxed text-cream/45">
                  Nazarenos y pasos sobre el Jerez real. Usa el reloj para recorrer la semana y
                  cambia de cámara para acompañar al paso.
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-night-900/90 p-4 backdrop-blur-xl">
                {controles}
              </div>
              <StatusCard cofradia={cofradia} vivo={vivo} now={now} status={status} />
              <p className="rounded-2xl border border-gold-400/15 bg-gold-400/[0.05] px-3 py-2 text-[10px] leading-relaxed text-cream/45">
                <span className="font-semibold text-gold-200">Datos de demostración.</span> Los
                modelos son representaciones esquemáticas: en producción se sustituirían por
                glTF reales.
              </p>
            </div>
          </aside>

          {/* Barra de tiempo */}
          <div className="pointer-events-none absolute inset-x-2 bottom-36 z-20 sm:bottom-32 lg:bottom-4 lg:left-1/2 lg:right-auto lg:w-[560px] lg:-translate-x-1/2">
            <TimeDock
              now={now}
              clock={clock}
              clockLabel={clockLabel}
              ventana={ventana}
              windowStart={windowStart}
              windowEnd={windowEnd}
              isDemo={isDemo}
              onShift={onShift}
              onScrubMinutes={onScrubMinutes}
              onNow={onNow}
            />
          </div>

          {/* Hoja de ajustes (móvil) */}
          {panel === "ajustes" && (
            <>
              <button
                type="button"
                aria-label="Cerrar ajustes"
                onClick={() => setPanel("ninguno")}
                className="pointer-events-auto absolute inset-0 z-30 bg-night-950/60 backdrop-blur-sm"
              />
              <div
                role="dialog"
                aria-modal="true"
                aria-label="Ajustes de la escena 3D"
                className="pointer-events-auto absolute inset-x-0 bottom-0 z-40 max-h-[78dvh] overflow-y-auto rounded-t-3xl border-t border-white/10 bg-night-900/95 p-4 pb-24 shadow-2xl shadow-black/60 backdrop-blur-xl"
              >
                <div className="mb-3 flex items-center justify-between">
                  <p className="font-display text-xl text-cream">Ajustes de la escena</p>
                  <button
                    type="button"
                    onClick={() => setPanel("ninguno")}
                    className="grid h-10 w-10 place-items-center rounded-full text-cream/60 transition hover:bg-white/5 hover:text-cream"
                    aria-label="Cerrar"
                  >
                    <X className="h-4 w-4" aria-hidden />
                  </button>
                </div>
                {controles}
              </div>
            </>
          )}

          {/* Hoja de información (móvil) */}
          {panel === "info" && (
            <>
              <button
                type="button"
                aria-label="Cerrar información de la cofradía"
                onClick={() => setPanel("ninguno")}
                className="pointer-events-auto absolute inset-0 z-30 bg-night-950/60 backdrop-blur-sm"
              />
              <div
                role="dialog"
                aria-modal="true"
                aria-label="Información de la cofradía"
                className="pointer-events-auto absolute inset-x-0 bottom-0 z-40 max-h-[78dvh] overflow-y-auto rounded-t-3xl border-t border-white/10 bg-night-900/95 p-4 pb-24 shadow-2xl shadow-black/60 backdrop-blur-xl"
              >
                <div className="mb-3 flex items-center justify-between">
                  <p className="font-display text-xl text-cream">{cofradia.nombreCorto}</p>
                  <button
                    type="button"
                    onClick={() => setPanel("ninguno")}
                    className="grid h-10 w-10 place-items-center rounded-full text-cream/60 transition hover:bg-white/5 hover:text-cream"
                    aria-label="Cerrar"
                  >
                    <X className="h-4 w-4" aria-hidden />
                  </button>
                </div>
                <StatusCard cofradia={cofradia} vivo={vivo} now={now} status={status} />
                <div className="mt-2.5 flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.03] px-3 py-2.5 text-[11px] text-cream/55">
                  <span className="flex items-center gap-1.5">
                    <Badge tone={tono}>{info.label}</Badge>
                    {status.mode === "google" ? "3D Tiles reales" : "Escena estilizada"}
                  </span>
                  <Link href="/guia#api-key" className="inline-flex min-h-10 items-center gap-1 text-gold-300">
                    Guía 3D <ArrowRight className="h-3 w-3" aria-hidden />
                  </Link>
                </div>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
