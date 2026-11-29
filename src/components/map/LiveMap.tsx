"use client";

/**
 * Mapa del seguimiento en vivo.
 *
 * Capas (todas en GeoJSON y actualizadas con `setData`):
 *  - recorrido completo de cada cofradía del día, con su color,
 *  - cortejo en vivo (espina + nazarenos + cabeza/cola + pasos),
 *  - cortes de calle activos,
 *  - puntos recomendados y templos.
 *
 * El mapa se crea una única vez (en `BaseMap`) y este componente se limita a
 * instalar las capas, sincronizar datos y gestionar la interacción.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  type CircleLayerSpecification,
  type GeoJSONSource,
  type LineLayerSpecification,
  LngLatBounds,
  type Map as MapLibreMap,
  type MapGeoJSONFeature,
  type MapMouseEvent,
  Popup,
} from "maplibre-gl";
import type { Cofradia, CofradiaEnVivo, LatLng, Punto, PuntoRecomendado } from "@/lib/types";
import type { CorteActivo } from "@/lib/data/streets";
import { getEdge, getNode } from "@/lib/data/streets";
import { distanceM } from "@/lib/geo";
import { useSimClock } from "@/lib/sim-clock";
import { useSaveMode } from "@/lib/save-mode";
import { COLOR_CORTE_DINAMICO, COLOR_CORTE_FIJO } from "@/lib/map/palette";
import { cn } from "@/lib/cn";
import { MapPopupContent, type ContenidoPopup } from "./MapPopupContent";
import BaseMap from "./BaseMap";
import { useCortejoMarkers } from "./useCortejoMarkers";
import { useModelos3D } from "./useModelos3D";
import type { CapasVisibles } from "@/lib/map-view/capas";
import type { PuntoMapa } from "@/lib/live/snapshot";
import {
  cortejo3DGeoJSON,
  cortejoGeoJSON,
  cortesGeoJSON,
  puntosGeoJSON,
  recorridosGeoJSON,
  serviciosGeoJSON,
  templosGeoJSON,
  type CapasCortejo,
  type FeatureCollectionLineas,
  type FeatureCollectionPoligonos,
  type FeatureCollectionPuntos,
} from "@/lib/live/geojson";

const CENTRO_JEREZ: [number, number] = [-6.1385, 36.6845];
const ZOOM_INICIAL = 15.7;

export interface LiveMapHandle {
  centrarEnJerez: () => void;
  zoom: (delta: number) => void;
  encuadrarSeleccion: () => void;
  centrarEnCorte: (corte: CorteActivo) => void;
  /** Gira la cámara alrededor del centro, en grados. */
  girar: (grados: number) => void;
  /** Vuelve a mirar al norte (rumbo 0). */
  orientarAlNorte: () => void;
  /** Alterna entre vista cenital y vista inclinada. */
  alternarInclinacion: () => void;
}

interface DatosCapas {
  recorridos: FeatureCollectionLineas;
  cortejo: CapasCortejo;
  cortejo3d: FeatureCollectionPoligonos;
  cortes: FeatureCollectionLineas;
  puntos: FeatureCollectionPuntos;
  servicios: FeatureCollectionPuntos;
  templos: FeatureCollectionPuntos;
  ubicacion: FeatureCollectionPuntos;
  capas: CapasVisibles;
}

const IDS = {
  recorridos: "recorridos",
  espina: "cortejo-espina-src",
  nazarenos: "nazarenos-src",
  extremos: "extremos-src",
  pasos: "pasos-src",
  cortejo3d: "cortejo-3d-src",
  cortes: "cortes-src",
  puntos: "puntos-src",
  servicios: "servicios-src",
  templos: "templos-src",
  ubicacion: "ubicacion-src",
  edificios3d: "edificios-3d",
} as const;

const CORTEJO_3D_LAYER = "cortejo-3d";

const vaciaLineas: FeatureCollectionLineas = { type: "FeatureCollection", features: [] };
const vaciaPuntos: FeatureCollectionPuntos = { type: "FeatureCollection", features: [] };
const vaciaPoligonos: FeatureCollectionPoligonos = { type: "FeatureCollection", features: [] };

/** Padding de cámara para que el cortejo no quede bajo el panel lateral. */
function paddingCamara(panelAbierto: boolean, ancho: number, alto: number) {
  const movil = ancho < 1024;
  if (!movil) return { top: 120, bottom: 80, left: 520, right: 60 };
  // En móvil, con la hoja abierta el mapa útil es la franja entre el header y el panel.
  if (panelAbierto) {
    return { top: 70, bottom: Math.round(alto * 0.58) + 70, left: 20, right: 20 };
  }
  return { top: 130, bottom: 300, left: 24, right: 24 };
}

/** Quien pide movimiento reducido no quiere transiciones de cámara. */
function duracionCamara(ms: number): number {
  if (typeof window === "undefined") return ms;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : ms;
}

function propsDe(feature: MapGeoJSONFeature): Record<string, unknown> {
  return (feature.properties ?? {}) as Record<string, unknown>;
}

function texto(props: Record<string, unknown>, clave: string): string {
  const valor = props[clave];
  return typeof valor === "string" ? valor : "";
}

/** MapLibre necesita HTML: lo renderiza React, sin escapar a mano. */
function htmlDe(contenido: ContenidoPopup): string {
  return renderToStaticMarkup(<MapPopupContent contenido={contenido} />);
}

export interface LiveMapProps {
  cofradias: Cofradia[];
  vivos: CofradiaEnVivo[];
  cortes: CorteActivo[];
  puntos: PuntoMapa[];
  servicios: Punto[];
  now: Date;
  seleccionadaId: string | null;
  onSeleccionarCofradia: (id: string | null) => void;
  /** Si la cámara sigue la cabeza del cortejo seleccionado. */
  seguir: boolean;
  capas: CapasVisibles;
  estiloIndex: number;
  onCambiarEstilo: (indice: number) => void;
  /** Extruye los edificios reales del mapa base (sin token ni geometría inventada). */
  vista3d?: boolean;
  /** Punto que se abre en un popup al llegar desde un enlace externo. */
  puntoDestacado?: { punto: Punto; recomendado?: PuntoRecomendado } | null;
  /** Ubicación del usuario (solo si ha dado permiso). */
  miUbicacion?: LatLng | null;
  /** La hoja inferior está abierta (afecta al encuadre de cámara). */
  panelAbierto?: boolean;
  /** Muestra el itinerario completo en vez de solo la ruta pendiente. */
  rutaCompleta?: boolean;
  /** El usuario ha movido el mapa a mano (para dejar de seguir la cabeza). */
  onInteraccion?: () => void;
  className?: string;
  /** Referencia mutable donde el mapa publica sus acciones de cámara. */
  apiRef?: { current: LiveMapHandle | null };
}

export default function LiveMap({
  cofradias,
  vivos,
  cortes,
  puntos,
  servicios,
  now,
  seleccionadaId,
  onSeleccionarCofradia,
  seguir,
  capas,
  estiloIndex,
  onCambiarEstilo,
  vista3d = false,
  puntoDestacado = null,
  miUbicacion = null,
  panelAbierto = false,
  rutaCompleta = false,
  onInteraccion,
  className,
  apiRef,
}: LiveMapProps) {
  const { velocidad } = useSimClock();
  const { ahorro } = useSaveMode();
  const mapaRef = useRef<MapLibreMap | null>(null);
  const [mapa, setMapa] = useState<MapLibreMap | null>(null);
  const estiloListoRef = useRef(false);
  const popupRef = useRef<Popup | null>(null);
  // El popup se crea fuera de un efecto (al montar MapLibre), así que su
  // limpieza también debe ser explícita al desmontar el componente.
  useEffect(
    () => () => {
      popupRef.current?.remove();
      popupRef.current = null;
    },
    [],
  );
  const ultimaSeguidaRef = useRef<{ lat: number; lon: number } | null>(null);
  const [versionMapa, setVersionMapa] = useState(0);
  /** El estilo activo no trae huellas de edificio: hay que avisar al usuario. */
  const [sinEdificios, setSinEdificios] = useState(false);
  const [sinModelos, setSinModelos] = useState(false);
  const [errorEstilo, setErrorEstilo] = useState<string | null>(null);
  // El padding de cámara depende del viewport real: al girar el móvil hay que
  // recalcularlo, no leer `window` dentro de cada efecto.
  const [viewport, setViewport] = useState({ ancho: 1024, alto: 768 });
  useEffect(() => {
    const actualizar = () =>
      setViewport({ ancho: window.innerWidth, alto: window.innerHeight });
    actualizar();
    window.addEventListener("resize", actualizar);
    return () => window.removeEventListener("resize", actualizar);
  }, []);
  /** Ref para que la instalación de capas no dependa del estado de la vista. */
  const vista3dRef = useRef(vista3d);
  /** Los modelos GLB ya están cargados y sustituyen a las huellas extruidas. */
  const modelosListosRef = useRef(false);

  const onSeleccionarRef = useRef(onSeleccionarCofradia);
  /** Los cortejos en la calle tienen prioridad al resolver clics en rutas solapadas. */
  const vivosRef = useRef(vivos);
  const onInteraccionRef = useRef(onInteraccion);

  const seleccionada = seleccionadaId ? cofradias.find((c) => c.id === seleccionadaId) ?? null : null;
  const vivoSeleccionada = seleccionadaId ? vivos.find((v) => v.cofradia.id === seleccionadaId) ?? null : null;

  const etiquetasVisibles = useMemo(() => {
    if (viewport.ancho >= 768) return null;
    const ids = new Set<string>();
    if (seleccionadaId) ids.add(seleccionadaId);
    for (const vivo of vivos.slice(0, 2)) ids.add(vivo.cofradia.id);
    return ids;
  }, [seleccionadaId, vivos, viewport.ancho]);

  /* ------------------------------------------------------------------ */
  /* GeoJSON memoizado                                                   */
  /* ------------------------------------------------------------------ */

  const recorridos = useMemo(
    () => recorridosGeoJSON(cofradias, seleccionadaId, rutaCompleta ? undefined : vivos),
    [cofradias, seleccionadaId, vivos, rutaCompleta],
  );
  const cortejo = useMemo(
    () => cortejoGeoJSON(vivos, now, seleccionadaId),
    [vivos, now, seleccionadaId],
  );
  const cortejo3d = useMemo(() => cortejo3DGeoJSON(vivos, now), [vivos, now]);
  const cortesGeo = useMemo(
    // Los cortes siguen calculándose para el planificador, pero no se dibujan.
    () => cortesGeoJSON(cortes.filter((corte) => !corte.fijo)),
    [cortes],
  );
  const ubicacionGeo = useMemo<FeatureCollectionPuntos>(
    () =>
      miUbicacion
        ? {
            type: "FeatureCollection",
            features: [
              {
                type: "Feature",
                properties: { id: "mi-ubicacion" },
                geometry: { type: "Point", coordinates: [miUbicacion.lon, miUbicacion.lat] },
              },
            ],
          }
        : { type: "FeatureCollection", features: [] },
    [miUbicacion],
  );
  const puntosGeo = useMemo(() => {
    const base = puntosGeoJSON(puntos);
    if (!puntoDestacado) return base;
    const yaEsta = base.features.some(
      (feature) => (feature.properties as Record<string, unknown> | null)?.pointId === puntoDestacado.punto.id,
    );
    if (yaEsta) return base;
    const sintetico: PuntoRecomendado = puntoDestacado.recomendado ?? {
      id: `destacado-${puntoDestacado.punto.id}`,
      pointId: puntoDestacado.punto.id,
      cofradias: [],
      porque: puntoDestacado.punto.descripcion,
      consejo: "",
      aforo: "medio",
    };
    const extra = puntosGeoJSON([{ punto: puntoDestacado.punto, recomendado: sintetico }]);
    return { type: "FeatureCollection" as const, features: [...base.features, ...extra.features] };
  }, [puntos, puntoDestacado]);
  const serviciosGeo = useMemo(() => serviciosGeoJSON(servicios), [servicios]);
  const templosGeo = useMemo(() => templosGeoJSON(cofradias), [cofradias]);

  const datosRef = useRef<DatosCapas>({
    recorridos,
    cortejo,
    cortejo3d,
    cortes: cortesGeo,
    puntos: puntosGeo,
    servicios: serviciosGeo,
    templos: templosGeo,
    ubicacion: ubicacionGeo,
    capas,
  });
  // Los handlers de MapLibre y el contenido de las capas leen estos espejos.
  // Se actualizan después del commit: escribir refs durante el render puede
  // dejar valores de un render abortado con React 19 concurrente.
  useEffect(() => {
    vista3dRef.current = vista3d;
    onSeleccionarRef.current = onSeleccionarCofradia;
    vivosRef.current = vivos;
    onInteraccionRef.current = onInteraccion;
    datosRef.current = {
      recorridos,
      cortejo,
      cortejo3d,
      cortes: cortesGeo,
      puntos: puntosGeo,
      servicios: serviciosGeo,
      templos: templosGeo,
      ubicacion: ubicacionGeo,
      capas,
    };
  });

  /* ------------------------------------------------------------------ */
  /* Instalación de fuentes y capas (también tras cambiar de estilo)    */
  /* ------------------------------------------------------------------ */

  const instalarCapas = useCallback(
    (map: MapLibreMap) => {
    const anadirFuente = (
      id: string,
      datos: FeatureCollectionLineas | FeatureCollectionPuntos | FeatureCollectionPoligonos,
    ) => {
      if (!map.getSource(id)) map.addSource(id, { type: "geojson", data: datos });
    };

    anadirFuente(IDS.cortes, vaciaLineas);
    anadirFuente(IDS.recorridos, vaciaLineas);
    anadirFuente(IDS.templos, vaciaPuntos);
    anadirFuente(IDS.espina, vaciaLineas);
    anadirFuente(IDS.nazarenos, vaciaPuntos);
    anadirFuente(IDS.extremos, vaciaPuntos);
    anadirFuente(IDS.pasos, vaciaPuntos);
    anadirFuente(IDS.cortejo3d, vaciaPoligonos);
    anadirFuente(IDS.puntos, vaciaPuntos);
    anadirFuente(IDS.servicios, vaciaPuntos);
    anadirFuente(IDS.ubicacion, vaciaPuntos);

    const capaLinea = (definicion: LineLayerSpecification) => {
      if (!map.getLayer(definicion.id)) map.addLayer(definicion);
    };
    const capaCirculo = (definicion: CircleLayerSpecification) => {
      if (!map.getLayer(definicion.id)) map.addLayer(definicion);
    };

    // Dos símbolos distintos: la carrera/corte fijo es rojo MACIZO; el paso
    // temporal de una cofradía es naranja DISCONTINUO. Así no se confunden.
    capaLinea({
      id: "cortes-fijos",
      type: "line",
      source: IDS.cortes,
      filter: ["==", ["get", "fijo"], true],
      layout: { "line-cap": "round", "line-join": "round" },
      paint: { "line-color": COLOR_CORTE_FIJO, "line-width": 4.5, "line-opacity": 0.95 },
    });
    capaLinea({
      id: "cortes-dinamicos",
      type: "line",
      source: IDS.cortes,
      filter: ["==", ["get", "fijo"], false],
      layout: { "line-cap": "round", "line-join": "round" },
      paint: {
        "line-color": COLOR_CORTE_DINAMICO,
        "line-width": 3.5,
        "line-opacity": 0.9,
        "line-dasharray": [1.2, 1.2],
      },
    });
    // Igual que los recorridos: una calle cortada se toca, no se apunta.
    capaLinea({
      id: "cortes-hit",
      type: "line",
      source: IDS.cortes,
      layout: { "line-cap": "round", "line-join": "round" },
      paint: { "line-color": "#000000", "line-width": 18, "line-opacity": 0.01 },
    });

    capaLinea({
      id: "recorridos-halo",
      type: "line",
      source: IDS.recorridos,
      layout: { "line-cap": "round", "line-join": "round" },
      paint: {
        "line-color": ["get", "color"],
        "line-width": ["case", ["get", "sel"], 12, 7],
        "line-opacity": ["case", ["get", "sel"], 0.22, 0.08],
        "line-blur": 5,
      },
    });
    capaLinea({
      id: "recorridos-linea",
      type: "line",
      source: IDS.recorridos,
      layout: { "line-cap": "round", "line-join": "round" },
      paint: {
        "line-color": ["get", "color"],
        "line-width": ["case", ["get", "sel"], 5, 1.8],
        "line-opacity": ["case", ["get", "sel"], 0.98, 0.22],
      },
    });
    // Zona sensible ancha: seleccionar una hermandad en el mapa no puede
    // depender de acertar en una línea de 2 px entre cuatro superpuestas.
    capaLinea({
      id: "recorridos-hit",
      type: "line",
      source: IDS.recorridos,
      layout: { "line-cap": "round", "line-join": "round" },
      paint: { "line-color": "#000000", "line-width": 22, "line-opacity": 0.01 },
    });

    capaCirculo({
      id: "templos-halo",
      type: "circle",
      source: IDS.templos,
      paint: { "circle-radius": 13, "circle-color": "#a56ad6", "circle-opacity": 0.12 },
    });
    capaCirculo({
      id: "templos-circulo",
      type: "circle",
      source: IDS.templos,
      paint: {
        "circle-radius": 5,
        "circle-color": "#46206b",
        "circle-stroke-width": 2,
        "circle-stroke-color": "#f5efe2",
        "circle-opacity": 0.95,
      },
    });

    capaLinea({
      id: "cortejo-espina",
      type: "line",
      source: IDS.espina,
      layout: { "line-cap": "round", "line-join": "round" },
      paint: {
        "line-color": ["get", "color"],
        "line-width": ["case", ["get", "sel"], 8, 5.5],
        "line-opacity": ["case", ["get", "sel"], 0.85, 0.55],
        "line-blur": 0.4,
      },
    });
    capaCirculo({
      id: "nazarenos-puntos",
      type: "circle",
      source: IDS.nazarenos,
      paint: {
        "circle-radius": 2.1,
        "circle-color": ["get", "color"],
        "circle-opacity": 0.82,
        "circle-stroke-width": 0.5,
        "circle-stroke-color": "#06040c",
      },
    });
    capaCirculo({
      id: "cabeza-halo",
      type: "circle",
      source: IDS.extremos,
      filter: ["==", ["get", "rol"], "cabeza"],
      paint: { "circle-radius": 14, "circle-color": "#f0d27a", "circle-opacity": 0.18 },
    });
    capaCirculo({
      id: "cabeza-circulo",
      type: "circle",
      source: IDS.extremos,
      paint: {
        "circle-radius": [
          "case",
          ["all", ["==", ["get", "rol"], "cabeza"], ["get", "sel"]],
          9,
          ["==", ["get", "rol"], "cabeza"],
          6.5,
          4,
        ],
        "circle-color": ["match", ["get", "rol"], "cabeza", "#f0d27a", "cola", "#f5efe2"],
        "circle-stroke-width": 2,
        "circle-stroke-color": "#06040c",
        "circle-opacity": 0.98,
      },
    });
    capaCirculo({
      id: "pasos-halo",
      type: "circle",
      source: IDS.pasos,
      paint: { "circle-radius": 13, "circle-color": ["get", "acento"], "circle-opacity": 0.14 },
    });
    capaCirculo({
      id: "pasos-circulo",
      type: "circle",
      source: IDS.pasos,
      paint: {
        "circle-radius": 5.5,
        "circle-color": ["get", "acento"],
        "circle-stroke-width": 1.5,
        "circle-stroke-color": "#06040c",
        "circle-opacity": 0.95,
      },
    });

    // Nazarenos y pasos como geometría 3D nativa: se apoya en el mismo buffer
    // de profundidad que los edificios y siempre se compone correctamente.
    if (!map.getLayer(CORTEJO_3D_LAYER)) {
      map.addLayer({
        id: CORTEJO_3D_LAYER,
        type: "fill-extrusion",
        source: IDS.cortejo3d,
        minzoom: 14.5,
        layout: { visibility: "none" },
        paint: {
          "fill-extrusion-height": ["coalesce", ["get", "altura"], 1.8],
          "fill-extrusion-base": ["coalesce", ["get", "base"], 0],
          "fill-extrusion-color": ["coalesce", ["get", "color"], "#f0d27a"],
          "fill-extrusion-opacity": 0.98,
          "fill-extrusion-vertical-gradient": true,
        },
      });
    }

    capaCirculo({
      id: "puntos-halo",
      type: "circle",
      source: IDS.puntos,
      paint: {
        "circle-radius": 14,
        "circle-color": "#f0d27a",
        "circle-opacity": 0.1,
        "circle-blur": 0.6,
      },
    });
    capaCirculo({
      id: "puntos-circulo",
      type: "circle",
      source: IDS.puntos,
      paint: {
        "circle-radius": 5.5,
        "circle-color": [
          "match",
          ["get", "tipo"],
          "plaza",
          "#f0d27a",
          "templo",
          "#a56ad6",
          "mirador",
          "#86efac",
          "gastronomia",
          "#fb923c",
          "servicio",
          "#94a3b8",
          "#f5efe2",
        ],
        "circle-stroke-width": 1.5,
        "circle-stroke-color": "#06040c",
      },
    });
    capaCirculo({
      id: "servicios-circulo",
      type: "circle",
      source: IDS.servicios,
      paint: {
        "circle-radius": 6,
        "circle-color": "#38bdf8",
        "circle-stroke-width": 2,
        "circle-stroke-color": "#06202c",
        "circle-opacity": 0.95,
      },
    });

    // "Estoy aquí": aro ancho y punto blanco con borde azul, siempre encima.
    capaCirculo({
      id: "ubicacion-halo",
      type: "circle",
      source: IDS.ubicacion,
      paint: { "circle-radius": 22, "circle-color": "#38bdf8", "circle-opacity": 0.16, "circle-blur": 1 },
    });
    capaCirculo({
      id: "ubicacion-punto",
      type: "circle",
      source: IDS.ubicacion,
      paint: {
        "circle-radius": 6,
        "circle-color": "#f8fafc",
        "circle-stroke-width": 3,
        "circle-stroke-color": "#0ea5e9",
        "circle-opacity": 1,
      },
    });

    // --- Ciudad en 3D con edificios reales --------------------------------
    // Se extruyen las huellas de edificio que ya traen las teselas vectoriales
    // del estilo base. No hay caserío inventado: lo que se levanta es el trazado
    // real de OpenStreetMap. Se instala siempre (aunque la vista esté en 2D) y
    // el interruptor solo cambia su visibilidad, de modo que al cambiar de
    // estilo la capa nunca quede perdida.
    const estilo = map.getStyle();
    const vectorId = Object.entries(estilo?.sources ?? {}).find(
      ([, fuente]) => fuente.type === "vector",
    )?.[0];
    // El nombre de la capa cambia según el esquema: OpenMapTiles (Noche
    // cofrade y OpenFreeMap) usa `building`; Protomaps (Carto Dark) usa
    // `buildings`. Se detecta leyendo la capa que ya trae el estilo.
    const capaFill = (estilo?.layers ?? []).find((capa) => {
      const props = capa as unknown as Record<string, unknown>;
      return (
        capa.type === "fill" &&
        typeof props["source-layer"] === "string" &&
        /build/i.test(capa.id)
      );
    }) as unknown as Record<string, unknown> | undefined;
    const sourceLayer = (capaFill?.["source-layer"] as string | undefined) ?? "building";

    // El estilo `liberty` de OpenFreeMap trae su propia extrusión blanca: se
    // oculta para no duplicar edificios ni romper la paleta nocturna.
    for (const capa of estilo?.layers ?? []) {
      if (capa.type === "fill-extrusion" && capa.id !== IDS.edificios3d) {
        map.setLayoutProperty(capa.id, "visibility", "none");
      }
    }

    if (vectorId && !map.getLayer(IDS.edificios3d)) {
      const antesDe = map.getLayer("recorridos-halo") ? "recorridos-halo" : undefined;
      map.addLayer(
        {
          id: IDS.edificios3d,
          type: "fill-extrusion",
          source: vectorId,
          "source-layer": sourceLayer,
          minzoom: 13.2,
          layout: { visibility: vista3dRef.current ? "visible" : "none" },
          paint: {
            // `render_height` (OpenMapTiles) o `height` (Protomaps); 8 m si no hay.
            "fill-extrusion-height": [
              "coalesce",
              ["to-number", ["get", "render_height"]],
              ["to-number", ["get", "height"]],
              8,
            ],
            "fill-extrusion-base": [
              "coalesce",
              ["to-number", ["get", "render_min_height"]],
              ["to-number", ["get", "min_height"]],
              0,
            ],
            "fill-extrusion-color": [
              "interpolate",
              ["linear"],
              [
                "coalesce",
                ["to-number", ["get", "render_height"]],
                ["to-number", ["get", "height"]],
                8,
              ],
              0,
              "#2a2038",
              12,
              "#3d2f50",
              25,
              "#554065",
              45,
              "#6b5478",
            ],
            "fill-extrusion-opacity": 0.94,
            "fill-extrusion-vertical-gradient": true,
          },
        },
        antesDe,
      );
    }
    },
    [],
  );

  /** Enciende o apaga la extrusión sin reconstruir la capa. */
  const aplicarVista3d = useCallback((map: MapLibreMap, activa: boolean) => {
    if (map.getLayer(IDS.edificios3d)) {
      map.setLayoutProperty(IDS.edificios3d, "visibility", activa ? "visible" : "none");
    }
    // En 3D los nazarenos y los pasos son modelos reales (capa `modelos-3d-cortejos`).
    // Las huellas extruidas se quedan solo como respaldo hasta que cargan los GLB.
    if (map.getLayer(CORTEJO_3D_LAYER)) {
      map.setLayoutProperty(
        CORTEJO_3D_LAYER,
        "visibility",
        activa && !modelosListosRef.current ? "visible" : "none",
      );
    }
    // En 3D la línea del itinerario no debe tapar las figuras del cortejo.
    if (map.getLayer("recorridos-linea")) {
      map.setPaintProperty(
        "recorridos-linea",
        "line-width",
        activa ? ["case", ["get", "sel"], 2.2, 1.2] : ["case", ["get", "sel"], 5, 1.8],
      );
    }
    // Cirios y pasos se leen mejor como luces sobre la ciudad; los edificios
    // bajan de opacidad para que no oculten el cortejo a pie de calle.
    if (map.getLayer("nazarenos-puntos")) {
      map.setPaintProperty(
        "nazarenos-puntos",
        "circle-color",
        activa ? "#ffd489" : ["get", "color"],
      );
      map.setPaintProperty("nazarenos-puntos", "circle-radius", activa ? 3.2 : 2.1);
    }
    if (map.getLayer("pasos-circulo")) {
      map.setPaintProperty("pasos-circulo", "circle-radius", activa ? 8 : 5.5);
    }
    if (map.getLayer(IDS.edificios3d)) {
      map.setPaintProperty(IDS.edificios3d, "fill-extrusion-opacity", activa ? 0.55 : 0.94);
    }
  }, []);

  /**
   * Inclina la cámara. Se aplica también al terminar de cargar el estilo: si el
   * usuario pulsa «3D» antes de que las teselas estén listas, el efecto todavía
   * no tiene mapa utilizable y, si no, la capa se vería desde arriba en plano.
   */
  const aplicarInclinacion = useCallback((map: MapLibreMap, activa: boolean) => {
    map.easeTo({
      pitch: activa ? 56 : 0,
      zoom: activa ? Math.max(map.getZoom(), 16) : map.getZoom(),
      duration: duracionCamara(700),
      essential: true,
    });
  }, []);

  const actualizarFuente = useCallback(
    (
      map: MapLibreMap,
      id: string,
      valor: FeatureCollectionLineas | FeatureCollectionPuntos | FeatureCollectionPoligonos,
    ) => {
      const fuente = map.getSource(id);
      if (fuente) void (fuente as GeoJSONSource).setData(valor);
    },
    [],
  );

  const aplicarVisibilidad = useCallback((map: MapLibreMap, clave: keyof CapasVisibles) => {
    const grupos: Record<keyof CapasVisibles, string[]> = {
      recorridos: ["recorridos-halo", "recorridos-linea", "recorridos-hit"],
      cortejo: ["cortejo-espina", "nazarenos-puntos", "cabeza-halo", "cabeza-circulo", "pasos-halo", "pasos-circulo"],
      cortes: ["cortes-fijos", "cortes-dinamicos", "cortes-hit"],
      puntos: ["puntos-halo", "puntos-circulo"],
      servicios: ["servicios-circulo"],
      templos: ["templos-halo", "templos-circulo"],
    };
    const visible = datosRef.current.capas[clave] && !(clave === "cortejo" && vista3dRef.current);
    for (const id of grupos[clave]) {
      if (map.getLayer(id)) map.setLayoutProperty(id, "visibility", visible ? "visible" : "none");
    }
  }, []);

  /** Datos que cambian con el reloj: se reescriben en cada tick. */
  const sincronizarCortejo = useCallback(
    (map: MapLibreMap) => {
      const datos = datosRef.current;
      actualizarFuente(map, IDS.espina, datos.cortejo.espina);
      actualizarFuente(map, IDS.cortejo3d, datos.cortejo3d);
      actualizarFuente(map, IDS.nazarenos, datos.cortejo.nazarenos);
      actualizarFuente(map, IDS.extremos, datos.cortejo.extremos);
      actualizarFuente(map, IDS.pasos, datos.cortejo.pasos);
      aplicarVisibilidad(map, "cortejo");
    },
    [actualizarFuente, aplicarVisibilidad],
  );

  /** Datos estáticos: no se tocan cuando solo avanza la hora. */
  const sincronizarEstaticos = useCallback(
    (map: MapLibreMap) => {
      const datos = datosRef.current;
      actualizarFuente(map, IDS.recorridos, datos.recorridos);
      actualizarFuente(map, IDS.cortes, datos.cortes);
      actualizarFuente(map, IDS.puntos, datos.puntos);
      actualizarFuente(map, IDS.servicios, datos.servicios);
      actualizarFuente(map, IDS.templos, datos.templos);
      actualizarFuente(map, IDS.ubicacion, datos.ubicacion);
      for (const clave of ["recorridos", "cortes", "puntos", "servicios", "templos"] as const) {
        aplicarVisibilidad(map, clave);
      }
    },
    [actualizarFuente, aplicarVisibilidad],
  );

  const sincronizar = useCallback(
    (map: MapLibreMap) => {
      sincronizarEstaticos(map);
      sincronizarCortejo(map);
    },
    [sincronizarEstaticos, sincronizarCortejo],
  );

  /* ------------------------------------------------------------------ */
  /* Interacción                                                        */
  /* ------------------------------------------------------------------ */

  const adjuntarInteracciones = useCallback((map: MapLibreMap) => {
    const popup = new Popup({ closeButton: true, closeOnClick: true, maxWidth: "290px", offset: 14 });
    popupRef.current = popup;

    const alHacerClic = (event: MapMouseEvent) => {
      const punto = event.point;
      const capasAhora = datosRef.current.capas;

      const buscar = (capa: string): MapGeoJSONFeature[] => {
        if (!map.getLayer(capa)) return [];
        return map.queryRenderedFeatures(punto, { layers: [capa] });
      };

      // 1. La cabeza del cortejo es la acción principal: va antes que los
      //    popups y antes que la línea de recorrido (que es muy ancha).
      if (capasAhora.cortejo) {
        const cabeza = buscar("cabeza-circulo")[0];
        // `cabeza-circulo` dibuja también la cola (punto blanco). Solo la cruz
        // de guía selecciona: tocar la cola debe poder abrir lo que haya debajo.
        if (cabeza && texto(propsDe(cabeza), "rol") === "cabeza") {
          onSeleccionarRef.current(texto(propsDe(cabeza), "id") || null);
          return;
        }
      }

      // 2. Si varias rutas se solapan en la carrera oficial, gana la de un
      //    cortejo que esté ahora en la calle, no la primera del render.
      if (capasAhora.recorridos) {
        const lineas = buscar("recorridos-hit");
        const idsEnCalle = new Set(vivosRef.current.map((vivo) => vivo.cofradia.id));
        const linea =
          lineas.find((entrada) => idsEnCalle.has(texto(propsDe(entrada), "id"))) ?? lineas[0];
        if (linea) {
          onSeleccionarRef.current(texto(propsDe(linea), "id") || null);
          return;
        }
      }

      if (capasAhora.puntos) {
        const puntoRecomendado = buscar("puntos-circulo")[0];
        if (puntoRecomendado) {
          popup
            .setLngLat(event.lngLat)
            .setHTML(htmlDe({ tipo: "punto", props: propsDe(puntoRecomendado) }))
            .addTo(map);
          return;
        }
      }

      if (capasAhora.servicios) {
        const servicio = buscar("servicios-circulo")[0];
        if (servicio) {
          popup
            .setLngLat(event.lngLat)
            .setHTML(htmlDe({ tipo: "basico", props: propsDe(servicio) }))
            .addTo(map);
          return;
        }
      }

      if (capasAhora.cortes) {
        const corte = buscar("cortes-hit")[0];
        if (corte) {
          popup
            .setLngLat(event.lngLat)
            .setHTML(htmlDe({ tipo: "corte", props: propsDe(corte) }))
            .addTo(map);
          return;
        }
      }

      onSeleccionarRef.current(null);
    };

    const alMoverRaton = (event: MapMouseEvent) => {
      const capasAhora = datosRef.current.capas;
      const candidatas: string[] = [];
      if (capasAhora.puntos) candidatas.push("puntos-circulo");
      if (capasAhora.servicios) candidatas.push("servicios-circulo");
      if (capasAhora.cortes) candidatas.push("cortes-hit");
      if (capasAhora.recorridos) candidatas.push("recorridos-hit");
      if (capasAhora.cortejo) candidatas.push("cabeza-circulo");
      const disponibles = candidatas.filter((capa) => map.getLayer(capa));
      if (disponibles.length === 0) return;
      const features = map.queryRenderedFeatures(event.point, { layers: disponibles });
      map.getCanvas().style.cursor = features.length > 0 ? "pointer" : "";
    };

    map.on("click", alHacerClic);
    map.on("mousemove", alMoverRaton);
    map.on("dragstart", () => onInteraccionRef.current?.());
  }, []);

  const alMapaListo = useCallback(
    (map: MapLibreMap) => {
      mapaRef.current = map;
      setMapa(map);
      adjuntarInteracciones(map);
      setVersionMapa((valor) => valor + 1);
    },
    [adjuntarInteracciones],
  );

  const alEstiloListo = useCallback(
    (map: MapLibreMap) => {
      mapaRef.current = map;
      estiloListoRef.current = true;
      setErrorEstilo(null);
      instalarCapas(map);
      sincronizar(map);
      aplicarVista3d(map, vista3dRef.current);
      aplicarInclinacion(map, vista3dRef.current);
    },
    [instalarCapas, sincronizar, aplicarVista3d, aplicarInclinacion],
  );

  // El cortejo se reescribe en cada tick del reloj; el resto de capas solo
  // cuando cambian sus datos o su visibilidad. Antes todo se subía a la GPU
  // cada segundo, incluso recorridos y puntos que no habían cambiado.
  useEffect(() => {
    const map = mapaRef.current;
    if (!map || !estiloListoRef.current) return;
    sincronizarCortejo(map);
  }, [cortejo, cortejo3d, sincronizarCortejo]);

  useEffect(() => {
    const map = mapaRef.current;
    if (!map || !estiloListoRef.current) return;
    sincronizarEstaticos(map);
  }, [recorridos, cortesGeo, puntosGeo, serviciosGeo, templosGeo, ubicacionGeo, capas, sincronizarEstaticos]);

  // Ciudad en 3D: `alEstiloListo` ya instala y sincroniza las capas cuando el
  // estilo está listo. Aquí solo se alterna visibilidad e inclinación, para no
  // volver a subir todas las fuentes al GPU en cada cambio de vista.
  useEffect(() => {
    const map = mapaRef.current;
    if (!map || !estiloListoRef.current) return;
    aplicarVista3d(map, vista3d);
    aplicarInclinacion(map, vista3d);
    setSinEdificios(vista3d && !map.getLayer(IDS.edificios3d));
  }, [vista3d, versionMapa, aplicarVista3d, aplicarInclinacion]);

  // La ubicación del usuario llega tras pedir permiso: se encuadra una vez.
  const ultimaUbicacionRef = useRef<string>("");
  useEffect(() => {
    const map = mapaRef.current;
    if (!map || !miUbicacion) return;
    const clave = `${miUbicacion.lat.toFixed(5)},${miUbicacion.lon.toFixed(5)}`;
    if (ultimaUbicacionRef.current === clave) return;
    ultimaUbicacionRef.current = clave;
    map.easeTo({
      center: [miUbicacion.lon, miUbicacion.lat],
      zoom: Math.max(map.getZoom(), 16.2),
      duration: 900,
      essential: true,
      padding: paddingCamara(panelAbierto, viewport.ancho, viewport.alto),
    });
  }, [miUbicacion, versionMapa, panelAbierto, viewport]);

  // Seguimiento suave de la cabeza del cortejo.
  useEffect(() => {
    if (!seguir || !seleccionadaId) {
      ultimaSeguidaRef.current = null;
      return;
    }
    const map = mapaRef.current;
    const posicion = vivoSeleccionada?.posicion;
    if (!map || !posicion) return;

    const anterior = ultimaSeguidaRef.current;
    ultimaSeguidaRef.current = { lat: posicion.lat, lon: posicion.lon };
    const distancia = anterior ? distanceM(anterior, posicion) : Number.POSITIVE_INFINITY;
    const umbral = velocidad > 1 ? Math.max(4, 14 / velocidad) : 14;
    if (distancia < umbral && map.getZoom() >= 15.6) return;

    map.easeTo({
      center: [posicion.lon, posicion.lat],
      zoom: Math.max(map.getZoom(), 16),
      // Con reproducción acelerada la cámara debe alcanzar al cortejo antes
      // del siguiente tick; si no, el seguimiento va detrás y parece un salto.
      duration: velocidad > 1 ? Math.max(180, 900 / velocidad) : 1100,
      essential: true,
      padding: paddingCamara(panelAbierto, viewport.ancho, viewport.alto),
    });
  }, [seguir, seleccionadaId, vivoSeleccionada?.posicion?.lat, vivoSeleccionada?.posicion?.lon, panelAbierto, velocidad, viewport]);

  // Punto destacado desde un enlace externo (`/mapa?point=...`).
  useEffect(() => {
    if (!puntoDestacado) return;
    const map = mapaRef.current;
    if (!map) return;
    const { punto, recomendado } = puntoDestacado;
    const popup = popupRef.current;
    const html = htmlDe(
      recomendado
        ? {
            tipo: "punto",
            props: {
              nombre: punto.nombre,
              porque: recomendado.porque,
              consejo: recomendado.consejo,
              aforo: recomendado.aforo,
            },
          }
        : {
            tipo: "basico",
            props: { nombre: punto.nombre, descripcion: punto.descripcion },
          },
    );
    if (popup) {
      popup.setLngLat([punto.lon, punto.lat]).setHTML(html).addTo(map);
    }
    map.easeTo({
      center: [punto.lon, punto.lat],
      zoom: 16.2,
      duration: 900,
      essential: true,
      padding: paddingCamara(panelAbierto, viewport.ancho, viewport.alto),
    });
    // Solo cuando llega un punto nuevo (o el mapa se acaba de crear): abrir el
    // panel de la hoja no debe recentrar el mapa en el punto destacado.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [puntoDestacado, versionMapa, viewport]);

  /* ------------------------------------------------------------------ */
  /* Acciones de cámara publicadas a la página                          */
  /* ------------------------------------------------------------------ */

  useEffect(() => {
    if (!apiRef) return;
    apiRef.current = {
      centrarEnJerez() {
        mapaRef.current?.easeTo({
          center: CENTRO_JEREZ,
          zoom: 15.2,
          duration: 700,
          padding: paddingCamara(panelAbierto, viewport.ancho, viewport.alto),
        });
      },
      zoom(delta: number) {
        const map = mapaRef.current;
        if (!map) return;
        map.easeTo({ zoom: Math.max(14, Math.min(21, map.getZoom() + delta)), duration: 280 });
      },
      girar(grados: number) {
        const map = mapaRef.current;
        if (!map) return;
        map.easeTo({ bearing: map.getBearing() + grados, duration: 260 });
      },
      orientarAlNorte() {
        mapaRef.current?.easeTo({ bearing: 0, duration: 320 });
      },
      alternarInclinacion() {
        const map = mapaRef.current;
        if (!map) return;
        map.easeTo({ pitch: map.getPitch() > 5 ? 0 : 55, duration: 420 });
      },
      encuadrarSeleccion() {
        const map = mapaRef.current;
        if (!map || !seleccionada || seleccionada.recorrido.hitos.length < 2) return;
        const bounds = new LngLatBounds();
        for (const hito of seleccionada.recorrido.hitos) bounds.extend([hito.lon, hito.lat]);
        map.fitBounds(bounds, { padding: paddingCamara(panelAbierto, viewport.ancho, viewport.alto), duration: 900, maxZoom: 16.4 });
      },
      centrarEnCorte(corte: CorteActivo) {
        const map = mapaRef.current;
        if (!map) return;
        const coordenadas: [number, number][] = [];
        for (const edgeId of corte.edgeIds) {
          try {
            const edge = getEdge(edgeId);
            const a = getNode(edge.from);
            const b = getNode(edge.to);
            coordenadas.push([a.lon, a.lat], [b.lon, b.lat]);
          } catch {
            // Arista desconocida: se ignora.
          }
        }
        if (coordenadas.length === 0) return;
        const lon = coordenadas.reduce((acc, c) => acc + c[0], 0) / coordenadas.length;
        const lat = coordenadas.reduce((acc, c) => acc + c[1], 0) / coordenadas.length;
        map.easeTo({ center: [lon, lat], zoom: 16.4, duration: 800, padding: paddingCamara(panelAbierto, viewport.ancho, viewport.alto) });
      },
    };
    return () => {
      if (apiRef) apiRef.current = null;
    };
  }, [apiRef, seleccionada, panelAbierto, viewport]);

  /* ------------------------------------------------------------------ */
  /* Etiquetas de cortejos (DOM sobre el mapa)                          */
  /* ------------------------------------------------------------------ */

  useCortejoMarkers({
    map: mapa,
    vivos,
    seleccionadaId,
    visible: capas.cortejo,
    etiquetasVisibles,
    onSeleccionar: (id) => onSeleccionarRef.current(id),
  });

  useModelos3D({
    map: mapa,
    vivos,
    now,
    activo: vista3d,
    visible: capas.cortejo,
    ahorro,
    onListo: () => {
      setSinModelos(false);
      modelosListosRef.current = true;
      if (mapa && vista3dRef.current) aplicarVista3d(mapa, true);
    },
    onError: () => setSinModelos(true),
  });

  /* ------------------------------------------------------------------ */
  /* Render                                                             */
  /* ------------------------------------------------------------------ */

  return (
    <div className={cn("relative h-full w-full overflow-hidden bg-night-900", className)}>
      <BaseMap
        className="absolute inset-0"
        center={CENTRO_JEREZ}
        zoom={ZOOM_INICIAL}
        minZoom={14}
        // Hasta 21 para poder acercarse a ver los modelos del cortejo en 3D.
        maxZoom={21}
        styleIndex={estiloIndex}
        onStyleFallback={onCambiarEstilo}
        onStyleReady={alEstiloListo}
        onMapReady={alMapaListo}
        onStyleError={setErrorEstilo}
        ariaLabel="Mapa del seguimiento en vivo de la Semana Santa de Jerez"
      />
      {sinEdificios && (
        <div className="pointer-events-none absolute inset-x-3 bottom-28 z-10 flex justify-center lg:bottom-10">
          <p
            role="status"
            className="surface-strong rounded-full border-amber-400/30 px-4 py-2.5 text-center text-sm text-amber-200 shadow-lg shadow-black/50"
          >
            Este mapa base no incluye edificios. Cambia a «Noche cofrade» u OpenFreeMap en «Capas».
          </p>
        </div>
      )}
      {errorEstilo && (
        <div className="pointer-events-none absolute inset-x-3 top-1/2 z-10 flex -translate-y-1/2 justify-center">
          <p role="alert" className="surface-strong max-w-md rounded-2xl px-5 py-4 text-center text-sm text-cream shadow-2xl shadow-black/60">
            {errorEstilo} Los horarios y las fichas siguen disponibles.
          </p>
        </div>
      )}
      {sinModelos && vista3d && (
        <div className="pointer-events-none absolute inset-x-3 bottom-20 z-10 flex justify-center lg:bottom-24">
          <p
            role="status"
            className="surface-strong rounded-full border-amber-400/30 px-4 py-2 text-center text-xs text-amber-200 shadow-lg shadow-black/50"
          >
            Modelos 3D no disponibles: se muestra la vista simplificada.
          </p>
        </div>
      )}
    </div>
  );
}
