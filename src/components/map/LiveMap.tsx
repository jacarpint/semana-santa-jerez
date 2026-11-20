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
import type { Cofradia, CofradiaEnVivo, Punto, PuntoRecomendado } from "@/lib/types";
import type { CorteActivo } from "@/lib/data/streets";
import { getEdge, getNode } from "@/lib/data/streets";
import { distanceM } from "@/lib/geo";
import { cn } from "@/lib/cn";
import BaseMap from "./BaseMap";
import type { CapasVisibles } from "./MapLegend";
import type { PuntoMapa } from "@/lib/live/snapshot";
import {
  cortejoGeoJSON,
  cortesGeoJSON,
  puntosGeoJSON,
  recorridosGeoJSON,
  templosGeoJSON,
  type CapasCortejo,
  type FeatureCollectionLineas,
  type FeatureCollectionPuntos,
} from "@/lib/live/geojson";

const CENTRO_JEREZ: [number, number] = [-6.1385, 36.6845];
const ZOOM_INICIAL = 15.7;

export interface LiveMapHandle {
  centrarEnJerez: () => void;
  zoom: (delta: number) => void;
  encuadrarSeleccion: () => void;
  centrarEnCorte: (corte: CorteActivo) => void;
}

interface DatosCapas {
  recorridos: FeatureCollectionLineas;
  cortejo: CapasCortejo;
  cortes: FeatureCollectionLineas;
  puntos: FeatureCollectionPuntos;
  templos: FeatureCollectionPuntos;
  capas: CapasVisibles;
}

const IDS = {
  recorridos: "recorridos",
  espina: "cortejo-espina-src",
  nazarenos: "nazarenos-src",
  extremos: "extremos-src",
  pasos: "pasos-src",
  cortes: "cortes-src",
  puntos: "puntos-src",
  templos: "templos-src",
} as const;

const vaciaLineas: FeatureCollectionLineas = { type: "FeatureCollection", features: [] };
const vaciaPuntos: FeatureCollectionPuntos = { type: "FeatureCollection", features: [] };

/** Padding de cámara para que el cortejo no quede bajo el panel lateral. */
function paddingCamara(panelAbierto: boolean) {
  if (typeof window === "undefined") return { top: 120, bottom: 120, left: 40, right: 40 };
  const movil = window.innerWidth < 1024;
  if (!movil) return { top: 120, bottom: 80, left: 460, right: 60 };
  // En móvil, con la hoja abierta el mapa útil es la franja entre el header y el panel.
  if (panelAbierto) {
    return { top: 70, bottom: Math.round(window.innerHeight * 0.62) + 70, left: 20, right: 20 };
  }
  return { top: 130, bottom: 300, left: 24, right: 24 };
}

function propsDe(feature: MapGeoJSONFeature): Record<string, unknown> {
  return (feature.properties ?? {}) as Record<string, unknown>;
}

function texto(props: Record<string, unknown>, clave: string): string {
  const valor = props[clave];
  return typeof valor === "string" ? valor : "";
}

function escaparHtml(valor: string): string {
  return valor
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function htmlPunto(props: Record<string, unknown>): string {
  const aforo = texto(props, "aforo");
  const etiquetaAforo = aforo === "alto" ? "Aforo alto" : aforo === "medio" ? "Aforo medio" : "Aforo bajo";
  return `
    <div class="carrera-popup">
      <p class="carrera-popup__eyebrow">Punto recomendado</p>
      <h3 class="carrera-popup__title">${escaparHtml(texto(props, "nombre"))}</h3>
      <p class="carrera-popup__text"><strong class="carrera-popup__strong">Por qué. </strong>${escaparHtml(
        texto(props, "porque"),
      )}</p>
      <p class="carrera-popup__text"><strong class="carrera-popup__strong">Consejo. </strong>${escaparHtml(
        texto(props, "consejo"),
      )}</p>
      <p class="carrera-popup__meta"><span class="carrera-popup__chip">${etiquetaAforo}</span></p>
    </div>`;
}

function htmlPuntoBasico(props: Record<string, unknown>): string {
  return `
    <div class="carrera-popup">
      <p class="carrera-popup__eyebrow">Punto de interés</p>
      <h3 class="carrera-popup__title">${escaparHtml(texto(props, "nombre"))}</h3>
      <p class="carrera-popup__text">${escaparHtml(texto(props, "descripcion"))}</p>
    </div>`;
}

function htmlCorte(props: Record<string, unknown>): string {
  const fijo = props.fijo === true;
  const hasta = texto(props, "hasta");
  return `
    <div class="carrera-popup">
      <p class="carrera-popup__eyebrow">${fijo ? "Corte fijo" : "Paso de cofradía"}</p>
      <h3 class="carrera-popup__title">${escaparHtml(texto(props, "calle"))}</h3>
      <p class="carrera-popup__text">${escaparHtml(texto(props, "motivo"))}</p>
      <p class="carrera-popup__meta"><span class="carrera-popup__chip">Reapertura ≈ ${escaparHtml(hasta)}</span></p>
    </div>`;
}

export interface LiveMapProps {
  cofradias: Cofradia[];
  vivos: CofradiaEnVivo[];
  cortes: CorteActivo[];
  puntos: PuntoMapa[];
  now: Date;
  seleccionadaId: string | null;
  onSeleccionarCofradia: (id: string | null) => void;
  /** Si la cámara sigue la cabeza del cortejo seleccionado. */
  seguir: boolean;
  capas: CapasVisibles;
  estiloIndex: number;
  onCambiarEstilo: (indice: number) => void;
  /** Punto que se abre en un popup al llegar desde un enlace externo. */
  puntoDestacado?: { punto: Punto; recomendado?: PuntoRecomendado } | null;
  /** La hoja inferior está abierta (afecta al encuadre de cámara). */
  panelAbierto?: boolean;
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
  now,
  seleccionadaId,
  onSeleccionarCofradia,
  seguir,
  capas,
  estiloIndex,
  onCambiarEstilo,
  puntoDestacado = null,
  panelAbierto = false,
  onInteraccion,
  className,
  apiRef,
}: LiveMapProps) {
  const mapaRef = useRef<MapLibreMap | null>(null);
  const estiloListoRef = useRef(false);
  const popupRef = useRef<Popup | null>(null);
  const ultimaSeguidaRef = useRef<{ lat: number; lon: number } | null>(null);
  const [versionMapa, setVersionMapa] = useState(0);

  const onSeleccionarRef = useRef(onSeleccionarCofradia);
  onSeleccionarRef.current = onSeleccionarCofradia;
  const onInteraccionRef = useRef(onInteraccion);
  onInteraccionRef.current = onInteraccion;

  const seleccionada = seleccionadaId ? cofradias.find((c) => c.id === seleccionadaId) ?? null : null;
  const vivoSeleccionada = seleccionadaId ? vivos.find((v) => v.cofradia.id === seleccionadaId) ?? null : null;

  /* ------------------------------------------------------------------ */
  /* GeoJSON memoizado                                                   */
  /* ------------------------------------------------------------------ */

  const recorridos = useMemo(() => recorridosGeoJSON(cofradias, seleccionadaId), [cofradias, seleccionadaId]);
  const cortejo = useMemo(
    () => cortejoGeoJSON(vivos, now, seleccionadaId),
    [vivos, now, seleccionadaId],
  );
  const cortesGeo = useMemo(() => cortesGeoJSON(cortes), [cortes]);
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
  const templosGeo = useMemo(() => templosGeoJSON(cofradias), [cofradias]);

  const datosRef = useRef<DatosCapas>({
    recorridos,
    cortejo,
    cortes: cortesGeo,
    puntos: puntosGeo,
    templos: templosGeo,
    capas,
  });
  datosRef.current = { recorridos, cortejo, cortes: cortesGeo, puntos: puntosGeo, templos: templosGeo, capas };

  /* ------------------------------------------------------------------ */
  /* Instalación de fuentes y capas (también tras cambiar de estilo)    */
  /* ------------------------------------------------------------------ */

  const instalarCapas = useCallback((map: MapLibreMap) => {
    const anadirFuente = (id: string, datos: FeatureCollectionLineas | FeatureCollectionPuntos) => {
      if (!map.getSource(id)) map.addSource(id, { type: "geojson", data: datos });
    };

    anadirFuente(IDS.cortes, vaciaLineas);
    anadirFuente(IDS.recorridos, vaciaLineas);
    anadirFuente(IDS.templos, vaciaPuntos);
    anadirFuente(IDS.espina, vaciaLineas);
    anadirFuente(IDS.nazarenos, vaciaPuntos);
    anadirFuente(IDS.extremos, vaciaPuntos);
    anadirFuente(IDS.pasos, vaciaPuntos);
    anadirFuente(IDS.puntos, vaciaPuntos);

    const capaLinea = (definicion: LineLayerSpecification) => {
      if (!map.getLayer(definicion.id)) map.addLayer(definicion);
    };
    const capaCirculo = (definicion: CircleLayerSpecification) => {
      if (!map.getLayer(definicion.id)) map.addLayer(definicion);
    };

    capaLinea({
      id: "cortes-brillo",
      type: "line",
      source: IDS.cortes,
      layout: { "line-cap": "round", "line-join": "round" },
      paint: { "line-color": "#ef4444", "line-width": 10, "line-opacity": 0.16, "line-blur": 4 },
    });
    capaLinea({
      id: "cortes-linea",
      type: "line",
      source: IDS.cortes,
      layout: { "line-cap": "butt", "line-join": "round" },
      paint: {
        "line-color": "#ef4444",
        "line-width": 3.4,
        "line-opacity": 0.95,
        "line-dasharray": [1.4, 1.1],
      },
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
        "line-width": ["case", ["get", "sel"], 4.6, 2.1],
        "line-opacity": ["case", ["get", "sel"], 0.95, 0.42],
      },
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
  }, []);

  const sincronizar = useCallback((map: MapLibreMap) => {
    const datos = datosRef.current;
    const actualizar = (id: string, valor: FeatureCollectionLineas | FeatureCollectionPuntos) => {
      const fuente = map.getSource(id);
      if (fuente) void (fuente as GeoJSONSource).setData(valor);
    };

    actualizar(IDS.recorridos, datos.recorridos);
    actualizar(IDS.espina, datos.cortejo.espina);
    actualizar(IDS.nazarenos, datos.cortejo.nazarenos);
    actualizar(IDS.extremos, datos.cortejo.extremos);
    actualizar(IDS.pasos, datos.cortejo.pasos);
    actualizar(IDS.cortes, datos.cortes);
    actualizar(IDS.puntos, datos.puntos);
    actualizar(IDS.templos, datos.templos);

    const grupos: Record<string, string[]> = {
      recorridos: ["recorridos-halo", "recorridos-linea"],
      cortejo: ["cortejo-espina", "nazarenos-puntos", "cabeza-halo", "cabeza-circulo", "pasos-halo", "pasos-circulo"],
      cortes: ["cortes-brillo", "cortes-linea"],
      puntos: ["puntos-halo", "puntos-circulo"],
      templos: ["templos-halo", "templos-circulo"],
    };
    for (const [clave, ids] of Object.entries(grupos)) {
      const visible = datos.capas[clave as keyof CapasVisibles];
      for (const id of ids) {
        if (map.getLayer(id)) map.setLayoutProperty(id, "visibility", visible ? "visible" : "none");
      }
    }
  }, []);

  /* ------------------------------------------------------------------ */
  /* Interacción                                                        */
  /* ------------------------------------------------------------------ */

  const adjuntarInteracciones = useCallback((map: MapLibreMap) => {
    const popup = new Popup({ closeButton: true, closeOnClick: true, maxWidth: "290px", offset: 14 });
    popupRef.current = popup;

    const alHacerClic = (event: MapMouseEvent) => {
      const punto = event.point;
      const capasAhora = datosRef.current.capas;

      const buscar = (capa: string): MapGeoJSONFeature | undefined => {
        if (!map.getLayer(capa)) return undefined;
        return map.queryRenderedFeatures(punto, { layers: [capa] })[0];
      };

      if (capasAhora.puntos) {
        const puntoRecomendado = buscar("puntos-circulo");
        if (puntoRecomendado) {
          popup
            .setLngLat(event.lngLat)
            .setHTML(htmlPunto(propsDe(puntoRecomendado)))
            .addTo(map);
          return;
        }
      }

      if (capasAhora.cortes) {
        const corte = buscar("cortes-linea");
        if (corte) {
          popup.setLngLat(event.lngLat).setHTML(htmlCorte(propsDe(corte))).addTo(map);
          return;
        }
      }

      if (capasAhora.recorridos) {
        const linea = buscar("recorridos-linea");
        if (linea) {
          onSeleccionarRef.current(texto(propsDe(linea), "id") || null);
          return;
        }
      }

      if (capasAhora.cortejo) {
        const cabeza = buscar("cabeza-circulo");
        if (cabeza) {
          onSeleccionarRef.current(texto(propsDe(cabeza), "id") || null);
          return;
        }
      }

      onSeleccionarRef.current(null);
    };

    const alMoverRaton = (event: MapMouseEvent) => {
      const capasAhora = datosRef.current.capas;
      const candidatas: string[] = [];
      if (capasAhora.puntos) candidatas.push("puntos-circulo");
      if (capasAhora.cortes) candidatas.push("cortes-linea");
      if (capasAhora.recorridos) candidatas.push("recorridos-linea");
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
      adjuntarInteracciones(map);
      setVersionMapa((valor) => valor + 1);
    },
    [adjuntarInteracciones],
  );

  const alEstiloListo = useCallback(
    (map: MapLibreMap) => {
      mapaRef.current = map;
      estiloListoRef.current = true;
      instalarCapas(map);
      sincronizar(map);
    },
    [instalarCapas, sincronizar],
  );

  // Sincroniza datos y visibilidad de capas cuando cambian.
  useEffect(() => {
    const map = mapaRef.current;
    if (!map || !estiloListoRef.current) return;
    sincronizar(map);
  }, [recorridos, cortejo, cortesGeo, puntosGeo, templosGeo, capas, sincronizar]);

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
    if (distancia < 14 && map.getZoom() >= 15.6) return;

    map.easeTo({
      center: [posicion.lon, posicion.lat],
      zoom: Math.max(map.getZoom(), 16),
      duration: 1100,
      essential: true,
      padding: paddingCamara(panelAbierto),
    });
  }, [seguir, seleccionadaId, vivoSeleccionada?.posicion?.lat, vivoSeleccionada?.posicion?.lon, panelAbierto]);

  // Punto destacado desde un enlace externo (`/mapa?point=...`).
  useEffect(() => {
    if (!puntoDestacado) return;
    const map = mapaRef.current;
    if (!map) return;
    const { punto, recomendado } = puntoDestacado;
    const popup = popupRef.current;
    const html = recomendado
      ? htmlPunto({
          nombre: punto.nombre,
          porque: recomendado.porque,
          consejo: recomendado.consejo,
          aforo: recomendado.aforo,
        })
      : htmlPuntoBasico({ nombre: punto.nombre, descripcion: punto.descripcion });
    if (popup) {
      popup.setLngLat([punto.lon, punto.lat]).setHTML(html).addTo(map);
    }
    map.easeTo({
      center: [punto.lon, punto.lat],
      zoom: 16.2,
      duration: 900,
      essential: true,
      padding: paddingCamara(panelAbierto),
    });
    // Solo cuando llega un punto nuevo (o el mapa se acaba de crear): abrir el
    // panel de la hoja no debe recentrar el mapa en el punto destacado.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [puntoDestacado, versionMapa]);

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
          padding: paddingCamara(panelAbierto),
        });
      },
      zoom(delta: number) {
        const map = mapaRef.current;
        if (!map) return;
        map.easeTo({ zoom: Math.max(14, Math.min(19, map.getZoom() + delta)), duration: 280 });
      },
      encuadrarSeleccion() {
        const map = mapaRef.current;
        if (!map || !seleccionada || seleccionada.recorrido.hitos.length < 2) return;
        const bounds = new LngLatBounds();
        for (const hito of seleccionada.recorrido.hitos) bounds.extend([hito.lon, hito.lat]);
        map.fitBounds(bounds, { padding: paddingCamara(panelAbierto), duration: 900, maxZoom: 16.4 });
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
        map.easeTo({ center: [lon, lat], zoom: 16.4, duration: 800, padding: paddingCamara(panelAbierto) });
      },
    };
    return () => {
      if (apiRef) apiRef.current = null;
    };
  }, [apiRef, seleccionada, panelAbierto]);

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
        maxZoom={19}
        styleIndex={estiloIndex}
        onStyleFallback={onCambiarEstilo}
        onStyleReady={alEstiloListo}
        onMapReady={alMapaListo}
        ariaLabel="Mapa del seguimiento en vivo de la Semana Santa de Jerez"
      />
    </div>
  );
}
