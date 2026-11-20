"use client";

/**
 * Experiencia 3D completa: reloj simulado, selección de día/cofradía, capas,
 * cámara y visor Cesium. Mantiene el estado de la UI y delega toda la escena en
 * `CesiumScene`, que se recrea solo cuando el usuario pide «Reintentar».
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { COFRADIAS, getCofradiasByDay } from "@/lib/data/cofradias";
import { dayIdOfDate, getDay, toHHMM } from "@/lib/demo-clock";
import type { DayId } from "@/lib/types";
import { getVentana } from "@/lib/horario";
import { useSimClock } from "@/lib/sim-clock";
import { getEstadoEnVivo } from "@/lib/simulator";
import { CesiumScene, type CameraMode, type LayerState, type SceneStatus } from "./CesiumScene";
import { SceneOverlay } from "./SceneOverlay";

/**
 * Clave de Google Maps Platform (Map Tiles API). Se inyecta en tiempo de build
 * porque empieza por `NEXT_PUBLIC_`; sin ella la escena funciona en modo
 * estilizado. Guía: `docs/GOOGLE-3D-TILES.md`.
 */
const GOOGLE_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ?? "";

const INITIAL_STATUS: SceneStatus = {
  mode: "inicializando",
  googleError: null,
  webglError: null,
  tilesLoading: false,
  instances: 0,
  nazarenos: 0,
  pasos: 0,
  groundZ: 0,
  followAvailable: false,
};

const INITIAL_LAYERS: LayerState = {
  recorrido: true,
  nazarenos: true,
  pasos: true,
  edificios: true,
};

export function ThreeDExperience({ active }: { active: boolean }) {
  const { now, day, clock, label, isDemo, setSimulated, advanceMinutes, resetToNow } =
    useSimClock();

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [cameraMode, setCameraMode] = useState<CameraMode>("libre");
  const [layers, setLayers] = useState<LayerState>(INITIAL_LAYERS);
  const [resetToken, setResetToken] = useState(0);
  const [sceneKey, setSceneKey] = useState(0);
  const [status, setStatus] = useState<SceneStatus>(INITIAL_STATUS);

  // Referencia al último "ahora" para decidir el arranque sin depender del
  // primer render (el reloj real de la app se resuelve al montar).
  const nowRef = useRef(now);
  const arranqueHechoRef = useRef(false);
  const setSimulatedRef = useRef(setSimulated);
  useEffect(() => {
    nowRef.current = now;
    setSimulatedRef.current = setSimulated;
  }, [now, setSimulated]);

  useEffect(() => {
    // Al abrir, elige la cofradía que ya está en la calle. Si no hay ninguna
    // (habitual fuera de la Semana Santa real, donde la hora del dispositivo se
    // aplica al día simulado), salta a la hora sugerida del día para que la
    // experiencia arranque con un cortejo en marcha. El usuario puede volver al
    // reloj real cuando quiera.
    const id = window.setTimeout(() => {
      if (arranqueHechoRef.current) return;
      arranqueHechoRef.current = true;
      const actual = nowRef.current;
      const dia = dayIdOfDate(actual);
      const delDia = getCofradiasByDay(dia);
      const enCalle = delDia.find((item) => {
        const estado = getEstadoEnVivo(item, actual).estado;
        return estado === "en-la-calle" || estado === "en-carrera" || estado === "volviendo";
      });
      if (enCalle) {
        setSelectedId(enCalle.id);
      } else {
        setSimulatedRef.current({ day: dia, time: getDay(dia).horaSugerida });
        // Reencuadra la cámara cuando el cortejo aparezca tras el salto de hora.
        setResetToken((token) => token + 1);
      }
    }, 700);
    return () => window.clearTimeout(id);
  }, []);

  const cofradiasDia = useMemo(() => getCofradiasByDay(day), [day]);
  // La cofradía elegida se mantiene aunque el reloj cruce la medianoche (por
  // ejemplo al recorrer el Nazareno); si no hay elección explícita, se toma la
  // primera del día actual.
  const cofradia = useMemo(
    () =>
      (selectedId ? COFRADIAS.find((item) => item.id === selectedId) : undefined) ??
      cofradiasDia[0] ??
      COFRADIAS[0],
    [cofradiasDia, selectedId],
  );
  const vivo = useMemo(() => getEstadoEnVivo(cofradia, now), [cofradia, now]);
  const ventana = useMemo(() => getVentana(cofradia), [cofradia]);
  const windowStart = useMemo(
    () => new Date(ventana.salida.getTime() - 45 * 60_000),
    [ventana],
  );
  const windowEnd = useMemo(
    () => new Date(ventana.encierro.getTime() + 45 * 60_000),
    [ventana],
  );

  /** Fija el reloj simulado a una fecha concreta (día y hora correctos). */
  const setClockAt = useCallback(
    (target: Date) => {
      setSimulated({ day: dayIdOfDate(target), time: toHHMM(target) });
    },
    [setSimulated],
  );

  /** Avance/retroceso del reloj simulado (±5 / ±15 min de la barra de tiempo). */
  const handleShift = useCallback(
    (minutes: number) => advanceMinutes(minutes),
    [advanceMinutes],
  );

  const handleScrub = useCallback(
    (minutes: number) => setClockAt(new Date(windowStart.getTime() + minutes * 60_000)),
    [windowStart, setClockAt],
  );

  const handleSelectDay = useCallback(
    (next: DayId) => {
      setSelectedId(null);
      // Salta a la hora sugerida del día para que haya cofradías en la calle.
      setSimulated({ day: next, time: getDay(next).horaSugerida });
    },
    [setSimulated],
  );

  const handleSelectCofradia = useCallback((id: string) => setSelectedId(id), []);

  const handleToggleLayer = useCallback((layer: keyof LayerState) => {
    setLayers((prev) => ({ ...prev, [layer]: !prev[layer] }));
  }, []);

  const handleResetView = useCallback(() => setResetToken((token) => token + 1), []);

  const handleNow = useCallback(() => {
    setSelectedId(null);
    resetToNow();
  }, [resetToNow]);

  const handleRetry = useCallback(() => {
    setStatus(INITIAL_STATUS);
    setSceneKey((key) => key + 1);
  }, []);

  return (
    <div className="relative h-full w-full">
      <CesiumScene
        key={sceneKey}
        cofradia={cofradia}
        when={now}
        cameraMode={cameraMode}
        layers={layers}
        resetToken={resetToken}
        active={active}
        googleKey={GOOGLE_KEY}
        onStatus={setStatus}
      />
      <SceneOverlay
        cofradia={cofradia}
        cofradiasDia={cofradiasDia}
        day={day}
        vivo={vivo}
        ventana={ventana}
        now={now}
        clock={clock}
        clockLabel={label}
        isDemo={isDemo}
        status={status}
        cameraMode={cameraMode}
        layers={layers}
        windowStart={windowStart}
        windowEnd={windowEnd}
        onSelectDay={handleSelectDay}
        onSelectCofradia={handleSelectCofradia}
        onCameraMode={setCameraMode}
        onToggleLayer={handleToggleLayer}
        onResetView={handleResetView}
        onRetryGoogle={handleRetry}
        onShift={handleShift}
        onScrubMinutes={handleScrub}
        onNow={handleNow}
      />
    </div>
  );
}

export default ThreeDExperience;
