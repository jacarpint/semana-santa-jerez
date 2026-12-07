"use client";

/**
 * Envoltorio común de MapLibre GL para las páginas de mapa.
 *
 * - Crea el mapa una sola vez y lo destruye al desmontar.
 * - Gestiona la cascada de estilos públicos: si un estilo no carga (red, CORS
 *   o bloqueo del proveedor) salta automáticamente al siguiente y, como
 *   último recurso, a un fondo nocturno propio que siempre funciona.
 * - Avisa a la página (`onStyleReady`) cada vez que hay un estilo nuevo para
 *   que vuelva a instalar sus fuentes y capas con `setData`.
 *
 * No pinta controles de interfaz: el selector de estilo y la leyenda viven en
 * los componentes de cada página para no imponer un diseño único.
 */

import { useEffect, useId, useRef, useState } from "react";
import {
  getVersion,
  getWorkerUrl,
  Map as MapLibreMap,
  ScaleControl,
  setWorkerUrl,
} from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import Link from "next/link";
import { ESTILOS_MAPA, type EstiloMapa } from "./estilos";
import { cn } from "@/lib/cn";

export type { EstiloMapa };
export { ESTILOS_MAPA };

declare global {
  interface Window {
    /** Instancia de MapLibre expuesta para depuración y pruebas E2E. */
    __mapaPrueba?: MapLibreMap | null;
  }
}

/** Tiempo máximo que esperamos a que un estilo esté listo antes de pasar al siguiente. */
const TIMEOUT_ESTILO_MS = 6500;

/**
 * MapLibre 6 carga su parser de teselas en un web worker cuyo archivo debe
 * servirse aparte. Los estilos públicos y el propio visor funcionan sin él,
 * pero sin worker no se dibujan teselas ni GeoJSON.
 *
 * La app intenta, por orden:
 *  1. un worker copiado a `/public/maplibre/` (recomendado en producción),
 *  2. el worker que el bundler haya podido emitir por defecto,
 *  3. el mismo archivo servido desde el CDN del paquete (unpkg).
 *
 * Así el mapa funciona aunque el bundler no emita el worker, y queda listo
 * para producción en cuanto se copie el archivo a `public/`.
 */
let workerPreparado: Promise<void> | null = null;

async function existeUrl(url: string): Promise<boolean> {
  if (!url) return false;
  try {
    const absoluta = new URL(url, window.location.href);
    if (absoluta.origin !== window.location.origin) return true;
    const respuesta = await fetch(absoluta.href, { method: "HEAD", cache: "force-cache" });
    return respuesta.ok;
  } catch {
    return false;
  }
}

async function prepararWorker(): Promise<void> {
  if (workerPreparado) return workerPreparado;
  workerPreparado = (async () => {
    const candidatos = ["/maplibre/maplibre-gl-worker.mjs", getWorkerUrl()];
    for (const candidato of candidatos) {
      if (await existeUrl(candidato)) {
        try {
          setWorkerUrl(candidato);
        } catch {
          // Si la URL no es válida seguimos con el siguiente candidato.
        }
        return;
      }
    }
    // Último recurso: el worker oficial del mismo paquete desde su CDN.
    try {
      setWorkerUrl(`https://unpkg.com/maplibre-gl@${getVersion()}/dist/maplibre-gl-worker.mjs`);
    } catch {
      // Sin worker la app sigue cargando, aunque el mapa no pintará teselas.
    }
  })();
  return workerPreparado;
}

/**
 * Ajustes de interfaz de MapLibre con la estética de la app. Se inyectan con el
 * componente y desaparecen al desmontarlo.
 */
const MAP_UI_CSS = `
.maplibregl-map { font-family: var(--font-sans, system-ui, sans-serif); }
.maplibregl-canvas:focus-visible { outline: 2px solid var(--color-gold-400); outline-offset: -2px; }
.maplibregl-ctrl-attrib {
  background: rgba(6, 4, 12, 0.72) !important;
  border-radius: 9999px;
  padding: 2px 8px;
  font-size: 10px;
  color: rgba(245, 239, 226, 0.55);
  backdrop-filter: blur(8px);
}
.maplibregl-ctrl-attrib a { color: rgba(245, 239, 226, 0.6) !important; }
.maplibregl-ctrl-attrib-button {
  filter: invert(1) opacity(0.55);
  /* WCAG 2.5.8: el botón de atribución de MapLibre mide 20×20 por defecto. */
  width: 28px !important;
  height: 28px !important;
  min-width: 28px;
  min-height: 28px;
  padding: 4px;
  margin: 2px;
}
.maplibregl-ctrl-group {
  background: rgba(10, 6, 18, 0.9) !important;
  border: 1px solid rgba(255, 255, 255, 0.1);
  box-shadow: 0 12px 30px rgba(0, 0, 0, 0.45) !important;
  backdrop-filter: blur(10px);
}
.maplibregl-ctrl-group button + button { border-top-color: rgba(255, 255, 255, 0.08) !important; }
.maplibregl-ctrl-group button span { filter: invert(1) opacity(0.8); }
.maplibregl-popup-content {
  background: rgba(10, 6, 18, 0.97) !important;
  color: var(--color-cream);
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 16px;
  padding: 12px 14px;
  box-shadow: 0 18px 50px rgba(0, 0, 0, 0.55);
  font-family: var(--font-sans, system-ui, sans-serif);
}
.maplibregl-popup-anchor-top .maplibregl-popup-tip { border-bottom-color: rgba(10, 6, 18, 0.97) !important; }
.maplibregl-popup-anchor-bottom .maplibregl-popup-tip { border-top-color: rgba(10, 6, 18, 0.97) !important; }
.maplibregl-popup-anchor-left .maplibregl-popup-tip { border-right-color: rgba(10, 6, 18, 0.97) !important; }
.maplibregl-popup-anchor-right .maplibregl-popup-tip { border-left-color: rgba(10, 6, 18, 0.97) !important; }
.maplibregl-popup-anchor-top-left .maplibregl-popup-tip { border-bottom-color: rgba(10, 6, 18, 0.97) !important; }
.maplibregl-popup-anchor-top-right .maplibregl-popup-tip { border-bottom-color: rgba(10, 6, 18, 0.97) !important; }
.maplibregl-popup-anchor-bottom-left .maplibregl-popup-tip { border-top-color: rgba(10, 6, 18, 0.97) !important; }
.maplibregl-popup-anchor-bottom-right .maplibregl-popup-tip { border-top-color: rgba(10, 6, 18, 0.97) !important; }
.maplibregl-popup-close-button {
  color: rgba(245, 239, 226, 0.6) !important;
  font-size: 20px;
  padding: 0 7px;
  border-radius: 0 16px 0 0;
}
.maplibregl-popup-close-button:hover { background: rgba(255, 255, 255, 0.06) !important; color: var(--color-cream) !important; }
.carrera-popup { max-width: 260px; }
.carrera-popup__eyebrow {
  margin: 0 0 3px;
  font-size: 9px;
  font-weight: 700;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: var(--color-gold-400);
}
.carrera-popup__title {
  margin: 0;
  font-family: var(--font-display, Georgia, serif);
  font-size: 17px;
  font-weight: 600;
  line-height: 1.15;
  color: var(--color-cream);
}
.carrera-popup__text {
  margin: 6px 0 0;
  font-size: 11.5px;
  line-height: 1.5;
  color: rgba(245, 239, 226, 0.62);
}
.carrera-popup__meta {
  margin: 8px 0 0;
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}
.carrera-popup__chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  border-radius: 9999px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  padding: 1px 7px;
  font-size: 10px;
  color: rgba(245, 239, 226, 0.7);
}
.carrera-popup__strong { color: var(--color-cream); font-weight: 600; }
.carrera-popup__link {
  color: var(--color-gold-300);
  font-size: 10.5px;
  font-weight: 600;
  text-decoration: underline;
  text-underline-offset: 2px;
}

/* Etiqueta de cada cortejo: pastilla de cristal + escudo en la cruz de guía. */
.maplibregl-marker.cortejo-marker {
  width: auto;
  height: auto;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 0 0 10px;
  border: 0;
  background: none;
  cursor: pointer;
  font-family: var(--font-sans, system-ui, sans-serif);
  filter: drop-shadow(0 8px 14px rgba(0, 0, 0, 0.6));
  transition: opacity 160ms ease, filter 160ms ease;
}
/* Zona de toque de 44 px aunque la pastilla visible sea más pequeña. */
.maplibregl-marker.cortejo-marker::before {
  content: "";
  position: absolute;
  inset: -10px;
}
.maplibregl-marker.cortejo-marker::after {
  content: "";
  width: 6px;
  height: 6px;
  margin-top: 3px;
  border-radius: 50%;
  background: var(--cortejo-acento, var(--color-gold-400));
  box-shadow: 0 0 0 3px rgba(6, 4, 12, 0.6), 0 0 12px var(--cortejo-acento, var(--color-gold-400));
}
.cortejo-marker__pastilla {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  max-width: 168px;
  padding: 4px 10px 4px 5px;
  border-radius: 9999px;
  border: 1px solid rgba(240, 210, 122, 0.34);
  background: rgba(10, 6, 18, 0.74);
  backdrop-filter: blur(10px) saturate(1.25);
  -webkit-backdrop-filter: blur(10px) saturate(1.25);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.07);
  color: var(--color-cream);
  font-size: 11.5px;
  font-weight: 600;
  line-height: 1.25;
  letter-spacing: 0.01em;
  white-space: nowrap;
  transition: border-color 160ms ease, background 160ms ease, transform 160ms ease;
}
.cortejo-marker__avatar {
  flex: none;
  display: grid;
  place-items: center;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  border: 1.5px solid var(--cortejo-acento, var(--color-gold-400));
  background: var(--cortejo-fondo, rgba(122, 42, 42, 0.4));
  font-size: 13px;
  line-height: 1;
  box-shadow: 0 0 0 2px rgba(6, 4, 12, 0.55);
}
.cortejo-marker__avatar svg { display: block; width: 100%; height: 100%; }
.cortejo-marker__etiqueta { overflow: hidden; text-overflow: ellipsis; }
.maplibregl-marker.cortejo-marker:not(.cortejo-marker--sel) { opacity: 0.86; }
.maplibregl-marker.cortejo-marker:hover,
.maplibregl-marker.cortejo-marker:focus-visible { opacity: 1; filter: drop-shadow(0 10px 18px rgba(0, 0, 0, 0.7)); }
.maplibregl-marker.cortejo-marker:hover .cortejo-marker__pastilla,
.maplibregl-marker.cortejo-marker:focus-visible .cortejo-marker__pastilla {
  border-color: rgba(240, 210, 122, 0.7);
  background: rgba(10, 6, 18, 0.88);
}
.maplibregl-marker.cortejo-marker--sel .cortejo-marker__pastilla {
  border-color: rgba(240, 210, 122, 0.9);
  background: rgba(28, 17, 9, 0.88);
  box-shadow: 0 0 0 1px rgba(240, 210, 122, 0.18), inset 0 1px 0 rgba(255, 255, 255, 0.09);
  transform: translateY(-1px) scale(1.04);
}
.maplibregl-marker.cortejo-marker:focus-visible { outline: 2px solid var(--color-gold-400); outline-offset: 3px; border-radius: 9999px; }
@media (prefers-reduced-motion: reduce) {
  .maplibregl-marker.cortejo-marker,
  .cortejo-marker__pastilla { transition: none; }
}
`;

export interface BaseMapProps {
  className?: string;
  center: [number, number];
  zoom: number;
  minZoom?: number;
  maxZoom?: number;
  /** Índice del estilo activo dentro de `ESTILOS_MAPA` (controlado). */
  styleIndex: number;
  /** La carga del estilo ha fallado: la página debe avanzar en la cascada. */
  onStyleFallback: (siguienteIndice: number) => void;
  /** Se llama cada vez que un estilo termina de cargar (incluye cambios). */
  onStyleReady: (map: MapLibreMap) => void;
  /** Se llama una sola vez, al crear el mapa. */
  onMapReady?: (map: MapLibreMap) => void;
  /** Ningún estilo de la cascada ha podido cargar: la página debe avisar. */
  onStyleError?: (mensaje: string) => void;
  /** Sin WebGL, la página puede ofrecer la lista como alternativa al mapa. */
  onAbrirLista?: () => void;
  interactive?: boolean;
  ariaLabel?: string;
}

export default function BaseMap({
  className,
  center,
  zoom,
  minZoom = 13,
  // Hasta 21: hace falta acercarse para ver los modelos del cortejo en la vista
  // 3D. MapLibre sobrescala las teselas vectoriales sin pedir niveles extra.
  maxZoom = 21,
  styleIndex,
  onStyleFallback,
  onStyleReady,
  onMapReady,
  onStyleError,
  onAbrirLista,
  interactive = true,
  ariaLabel = "Mapa de Jerez de la Frontera",
}: BaseMapProps) {
  // Los estilos de los controles y popups se inyectan en <head>: meter un
  // <style> dentro del JSX provoca una advertencia de React en cliente.
  useEffect(() => {
    const id = "mapa-ui-css";
    if (document.getElementById(id)) return;
    const estilo = document.createElement("style");
    estilo.id = id;
    estilo.textContent = MAP_UI_CSS;
    document.head.append(estilo);
    return () => {
      estilo.remove();
    };
  }, []);

  const contenedorRef = useRef<HTMLDivElement | null>(null);
  const mapaRef = useRef<MapLibreMap | null>(null);
  const listoRef = useRef(false);
  /** Índice del estilo que el mapa está intentando cargar ahora mismo. */
  const intentoRef = useRef(styleIndex);
  const temporizadorRef = useRef<number | null>(null);
  /** WebGL no disponible o el mapa no pudo crearse. */
  const [errorInicio, setErrorInicio] = useState<string | null>(null);
  const instruccionesId = useId();

  // Callbacks en refs: los listeners de MapLibre se registran una sola vez.
  const onStyleReadyRef = useRef(onStyleReady);
  const onMapReadyRef = useRef(onMapReady);
  const onFallbackRef = useRef(onStyleFallback);
  const onErrorRef = useRef(onStyleError);
  onStyleReadyRef.current = onStyleReady;
  onMapReadyRef.current = onMapReady;
  onFallbackRef.current = onStyleFallback;
  onErrorRef.current = onStyleError;

  const limpiarTemporizador = () => {
    if (temporizadorRef.current !== null) {
      window.clearTimeout(temporizadorRef.current);
      temporizadorRef.current = null;
    }
  };

  // Creación del mapa (una sola vez).
  useEffect(() => {
    const contenedor = contenedorRef.current;
    if (!contenedor) return;
    let cancelado = false;

    const limpiarMapa = (mapa: MapLibreMap | null, alCargarEstilo?: () => void, alFallar?: () => void) => {
      limpiarTemporizador();
      if (!mapa) return;
      if (alCargarEstilo) mapa.off("style.load", alCargarEstilo);
      if (alFallar) mapa.off("error", alFallar);
      mapa.remove();
      mapaRef.current = null;
      window.__mapaPrueba = null;
      listoRef.current = false;
    };

    const crearMapa = () => {
      const estiloInicial = ESTILOS_MAPA[intentoRef.current] ?? ESTILOS_MAPA[0];
      listoRef.current = false;

      let mapa: MapLibreMap;
      try {
        mapa = new MapLibreMap({
          container: contenedor,
          style: estiloInicial.style ?? estiloInicial.url ?? undefined,
          center,
          zoom,
          minZoom,
          maxZoom,
          maxPitch: 60,
          dragRotate: false,
          pitchWithRotate: false,
          renderWorldCopies: false,
          attributionControl: { compact: true },
          maplibreLogo: false,
          interactive,
          locale: {
            "NavigationControl.ZoomIn": "Acercar",
            "NavigationControl.ZoomOut": "Alejar",
            "NavigationControl.ResetBearing": "Orientar al norte",
            "AttributionControl.ToggleAttribution": "Ver atribución del mapa",
            "AttributionControl.MapFeedback": "Informar de un problema del mapa",
          },
        });
      } catch (error) {
        // Sin WebGL (o sin contexto) MapLibre lanza: se muestra un aviso útil
        // en lugar de dejar la caja vacía y el resto de la página roto.
        setErrorInicio(
          "Tu navegador no puede dibujar el mapa interactivo (WebGL no disponible). La información de la página sigue disponible.",
        );
        console.warn("[mapa] no se pudo crear el mapa:", error);
        return () => {};
      }

      mapaRef.current = mapa;
      window.__mapaPrueba = mapa;

      // Escala métrica y atribución: sin escala no se pueden leer distancias.
      try {
        mapa.addControl(new ScaleControl({ maxWidth: 96, unit: "metric" }), "bottom-right");
      } catch {
        // Si el control falla, el mapa sigue siendo utilizable.
      }

      const fallarEstilo = (indice: number) => {
        const siguiente = indice + 1;
        if (siguiente < ESTILOS_MAPA.length) onFallbackRef.current(siguiente);
        else
          onErrorRef.current?.(
            "No se pudo cargar ningún estilo del mapa. Comprueba tu conexión.",
          );
      };

      const programarTimeout = (indice: number) => {
        limpiarTemporizador();
        temporizadorRef.current = window.setTimeout(() => {
          if (listoRef.current || intentoRef.current !== indice) return;
          fallarEstilo(indice);
        }, TIMEOUT_ESTILO_MS);
      };

      const alCargarEstilo = () => {
        listoRef.current = true;
        limpiarTemporizador();
        mapa.resize();
        onStyleReadyRef.current(mapa);
      };

      const alFallar = () => {
        if (listoRef.current) return;
        // Puede llegar más de un error (estilo, sprite, glifos). Damos un margen
        // corto y, si el estilo sigue sin cargar, pasamos al siguiente.
        const indice = intentoRef.current;
        limpiarTemporizador();
        temporizadorRef.current = window.setTimeout(() => {
          if (listoRef.current || intentoRef.current !== indice) return;
          fallarEstilo(indice);
        }, 1200);
      };

      mapa.on("style.load", alCargarEstilo);
      mapa.on("error", alFallar);

      programarTimeout(intentoRef.current);
      onMapReadyRef.current?.(mapa);

      return () => limpiarMapa(mapa, alCargarEstilo, alFallar);
    };

    let limpiar = () => {};
    void prepararWorker().then(() => {
      if (cancelado) return;
      limpiar = crearMapa();
    });

    return () => {
      cancelado = true;
      limpiar();
    };
    // El mapa se crea una única vez; el resto de props se sincronizan aparte.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Cambio de estilo (selector manual o cascada automática).
  useEffect(() => {
    const mapa = mapaRef.current;
    if (!mapa) return;
    // El efecto de creación ya arrancó con este índice: no repetimos setStyle.
    if (styleIndex === intentoRef.current) return;

    intentoRef.current = styleIndex;
    listoRef.current = false;
    const estilo = ESTILOS_MAPA[styleIndex] ?? ESTILOS_MAPA[0];

    limpiarTemporizador();
    const fallar = () => {
      const siguiente = styleIndex + 1;
      if (siguiente < ESTILOS_MAPA.length) onFallbackRef.current(siguiente);
      else
        onErrorRef.current?.("No se pudo cargar ningún estilo del mapa. Comprueba tu conexión.");
    };

    temporizadorRef.current = window.setTimeout(() => {
      if (listoRef.current || intentoRef.current !== styleIndex) return;
      fallar();
    }, TIMEOUT_ESTILO_MS);

    try {
      mapa.setStyle(estilo.style ?? estilo.url ?? null);
    } catch {
      fallar();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [styleIndex]);

  return (
    <>

      <p id={instruccionesId} className="sr-only">
        Mapa interactivo. Con el teclado, usa las flechas para desplazarte y las teclas más y menos
        para acercar o alejar. También puedes arrastrar con el ratón o los dedos; los puntos y las
        líneas del mapa se pueden tocar para ver su información.
      </p>
      <div
        ref={contenedorRef}
        // MapLibre añade la clase .maplibregl-map con position:relative, que
        // anula "absolute". h-full/w-full garantizan las dimensiones reales.
        className={cn("h-full w-full", className)}
        role="application"
        aria-label={ariaLabel}
        aria-describedby={instruccionesId}
      >
        {errorInicio && (
          <div className="grid h-full w-full place-items-center bg-night-900 p-6 text-center">
            <div
              role="alert"
              className="surface-strong max-w-md rounded-2xl px-5 py-4 shadow-2xl shadow-black/60"
            >
              <p className="text-sm leading-relaxed text-cream/90">{errorInicio}</p>
              <div className="mt-3 flex flex-wrap justify-center gap-2">
                {onAbrirLista && (
                  <button type="button" onClick={onAbrirLista} className="btn-primary px-4">
                    Abrir lista en vivo
                  </button>
                )}
                <Link href="/horarios" className="btn-outline px-4">
                  Ver horarios
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
