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
import Link from "next/link";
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
  aplicarZoom,
  centrarEnCorte,
  centrarEnJerez,
  encuadrarSeleccion,
  girar,
  orientarAlNorte,
  paddingCamara,
  type PaddingCamara,
} from "@/lib/map-view/camara";
import { useSimClockSpeed } from "@/lib/sim-clock";
import { useSaveMode } from "@/lib/save-mode";
import { cn } from "@/lib/cn";
import { adjuntarInteracciones, htmlDe } from "./interacciones";
import { CORTEJO_3D_LAYER, IDS, instalarCapas } from "./capas";
import { aplicarVista3d } from "./escena3d";
import { nazarenosVisibles } from "@/lib/live/detalle";
import BaseMap from "./BaseMap";
import { useCortejoMarkers } from "./useCortejoMarkers";
import { useModelos3D } from "@/components/three-d/useModelos3D";
import { RadarLayer } from "./RadarLayer";
import { VientoLayer } from "./VientoLayer";
import { RADAR_AEMET_BOUNDS, type RadarBounds, type RadarFrame, type VientoPunto } from "@/lib/weather-layers";
import type { CapasVisibles } from "@/lib/map-view/capas";
import type { PuntoMapa } from "@/lib/live/snapshot";
import {
  carreraOficialGeoJSON,
  cortejo3DGeoJSON,
  cortejoGeoJSON,
  cortesGeoJSON,
  puntosGeoJSON,
  poligonosVacios,
  recorridosGeoJSON,
  serviciosGeoJSON,
  templosGeoJSON,
  tramosCortejoGeoJSON,
  type CapasCortejo,
  type FeatureCollectionLineas,
  type FeatureCollectionPoligonos,
  type FeatureCollectionPuntos,
} from "@/lib/live/geojson";

export interface LiveMapHandle {
  centrarEnJerez: () => void;
  /** Encuadra las posiciones de todos los cortejos en la calle. */
  encuadrarCortejos: () => void;
  zoom: (delta: number) => void;
  encuadrarSeleccion: () => void;
  centrarEnCorte: (corte: CorteActivo) => void;
  /** Gira la cámara alrededor del centro, en grados. */
  girar: (grados: number) => void;
  /** Vuelve a mirar al norte (rumbo 0). */
  orientarAlNorte: () => void;
}

interface DatosCapas {
  recorridos: FeatureCollectionLineas;
  carrera: FeatureCollectionLineas;
  tramos: FeatureCollectionLineas;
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
  /** Padding medido de la interfaz real; si falta se estima por viewport. */
  padding?: PaddingCamara;
  /** Inclinación de la cámara en grados (0 = cenital, 56 = inclinada). */
  pitch?: number;
  /** Avisa de la inclinación final tras un gesto del usuario. */
  onPitchChange?: (pitch: number) => void;
  /** Muestra el itinerario completo en vez de solo la ruta pendiente. */
  rutaCompleta?: boolean;
  /** El usuario ha movido el mapa a mano (para dejar de seguir la cabeza). */
  onInteraccion?: () => void;
  /** Sin mapa disponible, abre la hoja con la lista de cofradías en la calle. */
  onAbrirLista?: () => void;
  /** Marco observado del radar de AEMET, o null. */
  radar?: RadarFrame | null;
  /** Esquinas del ráster del radar en orden MapLibre. */
  radarBounds?: RadarBounds;
  /** Rejilla de viento para la capa de partículas. */
  viento?: readonly VientoPunto[] | null;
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
  padding: paddingProp,
  pitch = 0,
  onPitchChange,
  rutaCompleta = false,
  onInteraccion,
  onAbrirLista,
  radar = null,
  radarBounds = RADAR_AEMET_BOUNDS,
  viento = null,
  className,
  apiRef,
}: LiveMapProps) {
  const { velocidad } = useSimClockSpeed();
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
  /** Sube cuando el estilo base termina de cargar: las capas meteo se reinstalan. */
  const [estiloVersion, setEstiloVersion] = useState(0);
  /** El estilo activo no trae huellas de edificio: hay que avisar al usuario. */
  const [sinEdificios, setSinEdificios] = useState(false);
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

  // Padding real medido por la página; si aún no está, estimación por viewport.
  const padding = useMemo(
    () => paddingProp ?? paddingCamara(panelAbierto, viewport.ancho, viewport.alto),
    [paddingProp, panelAbierto, viewport.ancho, viewport.alto],
  );
  // El popup de un punto no debe recentrarse al abrir la hoja; sí al llegar un
  // punto nuevo. El ref da el padding vigente sin añadirlo a las deps.
  const paddingRef = useRef(padding);
  useEffect(() => {
    paddingRef.current = padding;
  }, [padding]);

  const onPitchChangeRef = useRef(onPitchChange);
  useEffect(() => {
    onPitchChangeRef.current = onPitchChange;
  });
  // `pitchend` también salta al terminar una animación programática; no debe
  // devolver su valor intermedio al reducer como si fuera un gesto del usuario.
  const pitchProgramaticoRef = useRef(false);

  const maxNazarenos = useMemo(
    () => nazarenosVisibles(viewport.ancho, ahorro),
    [viewport.ancho, ahorro],
  );
  /** Ref para que la instalación de capas no dependa del estado de la vista. */
  const vista3dRef = useRef(vista3d);
  /** Los modelos GLB ya están cargados y sustituyen a las huellas extruidas. */
  const modelosListosRef = useRef(false);

  const onSeleccionarRef = useRef(onSeleccionarCofradia);
  const onInteraccionRef = useRef(onInteraccion);

  const seleccionada = seleccionadaId ? cofradias.find((c) => c.id === seleccionadaId) ?? null : null;
  const vivoSeleccionada = seleccionadaId ? vivos.find((v) => v.cofradia.id === seleccionadaId) ?? null : null;

  /* ------------------------------------------------------------------ */
  /* GeoJSON memoizado                                                   */
  /* ------------------------------------------------------------------ */

  const recorridos = useMemo(
    () => recorridosGeoJSON(cofradias, seleccionadaId, rutaCompleta ? undefined : vivos),
    [cofradias, seleccionadaId, vivos, rutaCompleta],
  );
  const carrera = useMemo(() => carreraOficialGeoJSON(), []);
  const tramos = useMemo(() => tramosCortejoGeoJSON(vivos), [vivos]);
  const cortejo = useMemo(
    () => cortejoGeoJSON(vivos, now, seleccionadaId, maxNazarenos),
    [vivos, now, seleccionadaId, maxNazarenos],
  );
  // Las huellas extruidas son el respaldo de los GLB: solo se generan si la
  // vista 3D está activa. En 2D se evitan cientos de polígonos por tick.
  const cortejo3d = useMemo(
    () => (vista3d ? cortejo3DGeoJSON(vivos, now, maxNazarenos) : poligonosVacios()),
    [vista3d, vivos, now, maxNazarenos],
  );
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
    carrera,
    tramos,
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
    onInteraccionRef.current = onInteraccion;
    datosRef.current = {
      recorridos,
      carrera,
      tramos,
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
      recorridos: ["recorridos-halo", "recorridos-linea"],
      carrera: ["carrera-oficial"],
      cortejo: [
        "cortejo-espina",
        "tramo-cortejo-hit",
        "nazarenos-puntos",
        "cabeza-halo",
        "cabeza-circulo",
        "pasos-halo",
        "pasos-circulo",
      ],
      cortes: ["cortes-fijos", "cortes-dinamicos", "cortes-hit"],
      puntos: ["puntos-halo", "puntos-circulo"],
      servicios: ["servicios-circulo"],
      pmr: ["pmr-circulo", "pmr-halo"],
      templos: ["templos-halo", "templos-circulo"],
      radar: ["radar-aemet"],
      viento: ["viento-flechas"],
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
      actualizarFuente(map, IDS.tramos, datos.tramos);
      if (vista3dRef.current) {
        actualizarFuente(map, IDS.cortejo3d, datos.cortejo3d);
      }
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
      actualizarFuente(map, IDS.carrera, datos.carrera);
      actualizarFuente(map, IDS.cortes, datos.cortes);
      actualizarFuente(map, IDS.puntos, datos.puntos);
      actualizarFuente(map, IDS.servicios, datos.servicios);
      actualizarFuente(map, IDS.templos, datos.templos);
      actualizarFuente(map, IDS.ubicacion, datos.ubicacion);
      for (const clave of [
        "recorridos",
        "carrera",
        "cortes",
        "puntos",
        "servicios",
        "pmr",
        "templos",
      ] as const) {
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
      aplicarVista3d(map, vista3dRef.current, modelosListosRef.current);
      setEstiloVersion((valor) => valor + 1);
    },
    [sincronizar],
  );

  // El cortejo se reescribe en cada tick del reloj; el resto de capas solo
  // cuando cambian sus datos o su visibilidad. Antes todo se subía a la GPU
  // cada segundo, incluso recorridos y puntos que no habían cambiado.
  useEffect(() => {
    const map = mapaRef.current;
    if (!map || !estiloListoRef.current) return;
    sincronizarCortejo(map);
  }, [cortejo, cortejo3d, tramos, sincronizarCortejo]);

  useEffect(() => {
    const map = mapaRef.current;
    if (!map || !estiloListoRef.current) return;
    sincronizarEstaticos(map);
  }, [
    recorridos,
    carrera,
    cortesGeo,
    puntosGeo,
    serviciosGeo,
    templosGeo,
    ubicacionGeo,
    capas,
    sincronizarEstaticos,
  ]);

  // Ciudad en 3D: `alEstiloListo` ya instala y sincroniza las capas cuando el
  // estilo está listo. Aquí solo se alterna visibilidad e inclinación, para no
  // volver a subir todas las fuentes al GPU en cada cambio de vista.
  useEffect(() => {
    const map = mapaRef.current;
    if (!map || !estiloListoRef.current) return;
    aplicarVista3d(map, vista3d, modelosListosRef.current);
    if (vista3d) {
      map.easeTo({
        zoom: Math.max(map.getZoom(), 16),
        duration: duracionCamara(700),
        essential: true,
      });
    }
    setSinEdificios(vista3d && !map.getLayer(IDS.edificios3d));
  }, [vista3d, versionMapa]);

  // Inclinación declarativa: el reducer es la fuente y los gestos del usuario
  // se devuelven con `pitchend` para que el botón refleje la cámara real.
  useEffect(() => {
    const map = mapa;
    if (!map || !estiloListoRef.current) return;
    if (Math.abs(map.getPitch() - pitch) < 0.5) return;
    pitchProgramaticoRef.current = true;
    map.easeTo({ pitch, duration: duracionCamara(420), essential: true });
  }, [mapa, pitch, versionMapa]);

  useEffect(() => {
    const map = mapa;
    if (!map) return;
    const alTerminar = () => {
      if (pitchProgramaticoRef.current) {
        pitchProgramaticoRef.current = false;
        return;
      }
      onPitchChangeRef.current?.(map.getPitch());
    };
    map.on("pitchend", alTerminar);
    return () => {
      map.off("pitchend", alTerminar);
    };
  }, [mapa]);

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
      padding,
    });
  }, [miUbicacion, versionMapa, padding]);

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
      padding,
    });
  }, [seguir, seleccionadaId, vivoSeleccionada?.posicion?.lat, vivoSeleccionada?.posicion?.lon, velocidad, padding]);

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
      padding: paddingRef.current,
    });
    // Solo cuando llega un punto nuevo (o el mapa se acaba de crear): abrir la
    // hoja no debe recentrar el mapa en el punto destacado.
  }, [puntoDestacado, versionMapa]);

  /* ------------------------------------------------------------------ */
  /* Acciones de cámara publicadas a la página                          */
  /* ------------------------------------------------------------------ */

  useEffect(() => {
    if (!apiRef) return;
    apiRef.current = {
      centrarEnJerez() {
        const map = mapaRef.current;
        if (map) centrarEnJerez(map, padding);
      },
      encuadrarCortejos() {
        const map = mapaRef.current;
        if (!map) return;
        const puntos = vivos.flatMap((vivo) =>
          [vivo.posicion, vivo.cola].filter((punto): punto is LatLng => punto !== null),
        );
        if (puntos.length < 2) {
          centrarEnJerez(map, padding);
          return;
        }
        const lons = puntos.map((punto) => punto.lon);
        const lats = puntos.map((punto) => punto.lat);
        map.fitBounds(
          [
            [Math.min(...lons), Math.min(...lats)],
            [Math.max(...lons), Math.max(...lats)],
          ],
          { padding, duration: 900, maxZoom: 16.6 },
        );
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
  }, [apiRef, seleccionada, padding, vivos]);

  /* ------------------------------------------------------------------ */
  /* Etiquetas de cortejos (DOM sobre el mapa)                          */
  /* ------------------------------------------------------------------ */

  useCortejoMarkers({
    map: mapa,
    vivos,
    seleccionadaId,
    visible: capas.cortejo,
    onSeleccionar: (id) => onSeleccionarRef.current(id),
  });

  const { listo: modelosListos, error: modelosError } = useModelos3D({
    map: mapa,
    vivos,
    now,
    activo: vista3d,
    visible: capas.cortejo,
    ahorro,
    maxNazarenos,
  });

  // El estado del hook es la única fuente; el ref solo sirve a los callbacks
  // de MapLibre, que no ven el render actual.
  useEffect(() => {
    modelosListosRef.current = modelosListos;
    if (modelosListos && mapa && vista3dRef.current) {
      aplicarVista3d(mapa, true, true);
    }
  }, [modelosListos, mapa]);

  /* ------------------------------------------------------------------ */
  /* Render                                                             */
  /* ------------------------------------------------------------------ */

  return (
    <div className={cn("bg-grid relative h-full w-full overflow-hidden bg-night-900", className)}>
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
        onAbrirLista={onAbrirLista}
        ariaLabel="Mapa del seguimiento en vivo de la Semana Santa de Jerez"
      />
      <RadarLayer
        map={mapa}
        styleVersion={estiloVersion}
        activo={capas.radar}
        frame={radar}
        bounds={radarBounds}
      />
      <VientoLayer
        map={mapa}
        styleVersion={estiloVersion}
        activo={capas.viento}
        puntos={viento ?? []}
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
      {errorEstilo && !panelAbierto && (
        <div className="pointer-events-none absolute inset-x-3 top-1/2 z-10 flex -translate-y-1/2 justify-center">
          <div
            role="alert"
            className="surface-strong pointer-events-auto max-w-md rounded-2xl px-5 py-4 text-center shadow-2xl shadow-black/60"
          >
            <p className="text-sm leading-relaxed text-cream">
              {errorEstilo} Los horarios y las fichas siguen disponibles.
            </p>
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
      {modelosError && vista3d && (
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
