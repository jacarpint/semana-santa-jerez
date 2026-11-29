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
  type GeoJSONSource,
  type Map as MapLibreMap,
  Popup,
} from "maplibre-gl";
import type { Cofradia, CofradiaEnVivo, LatLng, Punto, PuntoRecomendado } from "@/lib/types";
import type { CorteActivo } from "@/lib/data/streets";
import { distanceM } from "@/lib/geo";
import {
  CENTRO_JEREZ,
  ZOOM_INICIAL,
  alternarInclinacion,
  aplicarZoom,
  centrarEnCorte,
  centrarEnJerez,
  encuadrarSeleccion,
  girar,
  orientarAlNorte,
  paddingCamara,
} from "@/lib/map-view/camara";
import { useSimClock } from "@/lib/sim-clock";
import { useSaveMode } from "@/lib/save-mode";
import { cn } from "@/lib/cn";
import { adjuntarInteracciones, htmlDe } from "./interacciones";
import { CORTEJO_3D_LAYER, IDS, instalarCapas } from "./capas";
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

/** Quien pide movimiento reducido no quiere transiciones de cámara. */
function duracionCamara(ms: number): number {
  if (typeof window === "undefined") return ms;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : ms;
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
  const limpiarInteraccionesRef = useRef<(() => void) | null>(null);
  // El popup y los listeners se crean fuera de un efecto (al montar MapLibre),
  // así que su limpieza también debe ser explícita al desmontar.
  useEffect(
    () => () => {
      limpiarInteraccionesRef.current?.();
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

  const alMapaListo = useCallback((map: MapLibreMap) => {
    mapaRef.current = map;
    setMapa(map);
    const popup = new Popup({
      closeButton: true,
      closeOnClick: true,
      maxWidth: "290px",
      offset: 14,
    });
    popupRef.current = popup;
    limpiarInteraccionesRef.current = adjuntarInteracciones({
      map,
      popup,
      leerCapas: () => datosRef.current.capas,
      leerVivos: () => vivosRef.current,
      onSeleccionar: (id) => onSeleccionarRef.current(id),
      onInteraccion: () => onInteraccionRef.current?.(),
    });
    setVersionMapa((valor) => valor + 1);
  }, []);

  const alEstiloListo = useCallback(
    (map: MapLibreMap) => {
      mapaRef.current = map;
      estiloListoRef.current = true;
      setErrorEstilo(null);
      instalarCapas(map, vista3dRef.current);
      sincronizar(map);
      aplicarVista3d(map, vista3dRef.current);
      aplicarInclinacion(map, vista3dRef.current);
    },
    [sincronizar, aplicarVista3d, aplicarInclinacion],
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
    const padding = paddingCamara(panelAbierto, viewport.ancho, viewport.alto);
    apiRef.current = {
      centrarEnJerez() {
        const map = mapaRef.current;
        if (map) centrarEnJerez(map, padding);
      },
      zoom(delta: number) {
        const map = mapaRef.current;
        if (map) aplicarZoom(map, delta);
      },
      girar(grados: number) {
        const map = mapaRef.current;
        if (map) girar(map, grados);
      },
      orientarAlNorte() {
        const map = mapaRef.current;
        if (map) orientarAlNorte(map);
      },
      alternarInclinacion() {
        const map = mapaRef.current;
        if (map) alternarInclinacion(map);
      },
      encuadrarSeleccion() {
        const map = mapaRef.current;
        if (map && seleccionada) {
          encuadrarSeleccion(map, seleccionada.recorrido.hitos, padding);
        }
      },
      centrarEnCorte(corte: CorteActivo) {
        const map = mapaRef.current;
        if (map) centrarEnCorte(map, corte, padding);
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
