"use client";

/**
 * Mapa del planificador de rutas.
 *
 * Dibuja la ruta calculada (línea dorada), el origen y el destino, los cortes
 * activos en la hora de salida y los puntos del catálogo para poder elegir
 * origen/destino con un clic. El estilo base y el fallback vienen de `BaseMap`.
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
import type { CorteActivo } from "@/lib/types";
import type { LatLng, ModoRuta, Punto, RutaPlan } from "@/lib/types";
import type { ExtremoRuta } from "@/lib/live/endpoints";
import {
  cortesRutaGeoJSON,
  extremosRutaGeoJSON,
  lugaresGeoJSON,
  rutaGeoJSON,
  type FeatureCollectionLineas,
  type FeatureCollectionPuntos,
} from "@/lib/live/geojson-ruta";
import { ESTILOS_MAPA } from "@/components/map/estilos";
import BaseMap from "@/components/map/BaseMap";
import { useTema } from "@/components/shell/TemaToggle";
import { COLOR_CARRERA, COLOR_CREMA } from "@/lib/map/palette";
import { cn } from "@/lib/cn";

const CENTRO_JEREZ: [number, number] = [-6.1385, 36.6845];

const IDS = {
  cortes: "rutas-cortes-src",
  lugares: "rutas-lugares-src",
  ruta: "rutas-linea-src",
  extremos: "rutas-extremos-src",
} as const;

const vaciaLineas: FeatureCollectionLineas = { type: "FeatureCollection", features: [] };
const vaciaPuntos: FeatureCollectionPuntos = { type: "FeatureCollection", features: [] };

function texto(props: Record<string, unknown>, clave: string): string {
  const valor = props[clave];
  return typeof valor === "string" ? valor : "";
}

function escaparHtml(valor: string): string {
  return valor.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function htmlLugar(props: Record<string, unknown>): string {
  return `
    <div class="carrera-popup">
      <p class="carrera-popup__eyebrow">Punto del mapa</p>
      <h3 class="carrera-popup__title">${escaparHtml(texto(props, "nombre"))}</h3>
      <p class="carrera-popup__text">Toca «Elegir en el mapa» en el formulario y luego este punto para usarlo como origen o destino.</p>
    </div>`;
}

export interface RouteMapProps {
  ruta: RutaPlan | null;
  desde: ExtremoRuta | null;
  hasta: ExtremoRuta | null;
  cortes: CorteActivo[];
  lugares: Punto[];
  modo: ModoRuta;
  cargando: boolean;
  modoSeleccion: "origen" | "destino" | null;
  onElegirPunto: (punto: Punto) => void;
  onElegirCoordenada: (coordenada: LatLng) => void;
  className?: string;
}

export default function RouteMap({
  ruta,
  desde,
  hasta,
  cortes,
  lugares,
  modo,
  cargando,
  modoSeleccion,
  onElegirPunto,
  onElegirCoordenada,
  className,
}: RouteMapProps) {
  const mapaRef = useRef<MapLibreMap | null>(null);
  const estiloListoRef = useRef(false);
  const popupRef = useRef<Popup | null>(null);
  const ultimoEncuadreRef = useRef<string>("");
  const tema = useTema();
  const indiceEstiloTema = ESTILOS_MAPA.findIndex(
    (estilo) => estilo.id === (tema === "dia" ? "dia-cal" : "noche-cofrade"),
  );
  const [estiloIndex, setEstiloIndex] = useState(indiceEstiloTema);
  const [versionMapa, setVersionMapa] = useState(0);
  // En móvil el mapa mide 260 px: la leyenda arranca cerrada y se abre a mano.
  const [leyendaAbierta, setLeyendaAbierta] = useState(
    () => typeof window !== "undefined" && window.matchMedia("(min-width: 640px)").matches,
  );

  // El plano de rutas acompaña al tema igual que el mapa en vivo.
  useEffect(() => {
    if (indiceEstiloTema >= 0) setEstiloIndex(indiceEstiloTema);
  }, [indiceEstiloTema]);

  const callbacksRef = useRef({ onElegirPunto, onElegirCoordenada, modoSeleccion, lugares });
  callbacksRef.current = { onElegirPunto, onElegirCoordenada, modoSeleccion, lugares };

  const cortesGeo = useMemo(() => cortesRutaGeoJSON(cortes), [cortes]);
  const lugaresGeo = useMemo(() => lugaresGeoJSON(lugares), [lugares]);
  const rutaGeo = useMemo(() => rutaGeoJSON(ruta), [ruta]);
  const extremosGeo = useMemo(() => extremosRutaGeoJSON(desde, hasta), [desde, hasta]);

  const datosRef = useRef({ cortes: cortesGeo, lugares: lugaresGeo, ruta: rutaGeo, extremos: extremosGeo });
  datosRef.current = { cortes: cortesGeo, lugares: lugaresGeo, ruta: rutaGeo, extremos: extremosGeo };

  const instalarCapas = useCallback((map: MapLibreMap) => {
    const fuente = (id: string, datos: FeatureCollectionLineas | FeatureCollectionPuntos) => {
      if (!map.getSource(id)) map.addSource(id, { type: "geojson", data: datos });
    };
    fuente(IDS.cortes, vaciaLineas);
    fuente(IDS.lugares, vaciaPuntos);
    fuente(IDS.ruta, vaciaLineas);
    fuente(IDS.extremos, vaciaPuntos);

    const linea = (definicion: LineLayerSpecification) => {
      if (!map.getLayer(definicion.id)) map.addLayer(definicion);
    };
    const circulo = (definicion: CircleLayerSpecification) => {
      if (!map.getLayer(definicion.id)) map.addLayer(definicion);
    };

    linea({
      id: "rutas-cortes-fijos",
      type: "line",
      source: IDS.cortes,
      filter: ["==", ["get", "fijo"], true],
      layout: { "line-cap": "round", "line-join": "round" },
      paint: { "line-color": "#ff3b30", "line-width": 4, "line-opacity": 0.9 },
    });
    linea({
      id: "rutas-cortes-dinamicos",
      type: "line",
      source: IDS.cortes,
      filter: ["==", ["get", "fijo"], false],
      layout: { "line-cap": "round", "line-join": "round" },
      paint: { "line-color": "#fb923c", "line-width": 4, "line-opacity": 0.75, "line-dasharray": [0.6, 1] },
    });

    circulo({
      id: "rutas-lugares",
      type: "circle",
      source: IDS.lugares,
      paint: {
        "circle-radius": 4.5,
        "circle-color": [
          "match",
          ["get", "tipo"],
          "plaza",
          COLOR_CARRERA,
          "templo",
          "#a56ad6",
          "mirador",
          "#86efac",
          "gastronomia",
          "#fb923c",
          "servicio",
          "#94a3b8",
          COLOR_CREMA,
        ],
        "circle-stroke-width": 1.5,
        "circle-stroke-color": "#06040c",
        "circle-opacity": 0.9,
      },
    });

    linea({
      id: "rutas-linea-casing",
      type: "line",
      source: IDS.ruta,
      layout: { "line-cap": "round", "line-join": "round" },
      paint: { "line-color": "#06040c", "line-width": 9, "line-opacity": 0.55 },
    });
    linea({
      id: "rutas-linea",
      type: "line",
      source: IDS.ruta,
      layout: { "line-cap": "round", "line-join": "round" },
      paint: { "line-color": COLOR_CARRERA, "line-width": 4.5, "line-opacity": 0.98 },
    });

    circulo({
      id: "rutas-extremos",
      type: "circle",
      source: IDS.extremos,
      paint: {
        "circle-radius": 7,
        "circle-color": ["match", ["get", "rol"], "origen", "#86efac", COLOR_CARRERA],
        "circle-stroke-width": 2.5,
        "circle-stroke-color": "#06040c",
      },
    });
    circulo({
      id: "rutas-extremos-aro",
      type: "circle",
      source: IDS.extremos,
      paint: {
        "circle-radius": 15,
        "circle-color": ["match", ["get", "rol"], "origen", "#86efac", COLOR_CARRERA],
        "circle-opacity": 0.14,
      },
    });
  }, []);

  const sincronizar = useCallback((map: MapLibreMap) => {
    const datos = datosRef.current;
    const poner = (id: string, valor: FeatureCollectionLineas | FeatureCollectionPuntos) => {
      const origen = map.getSource(id);
      if (origen) void (origen as GeoJSONSource).setData(valor);
    };
    poner(IDS.cortes, datos.cortes);
    poner(IDS.lugares, datos.lugares);
    poner(IDS.ruta, datos.ruta);
    poner(IDS.extremos, datos.extremos);
  }, []);

  const adjuntarInteracciones = useCallback((map: MapLibreMap) => {
    const popup = new Popup({ closeButton: true, closeOnClick: true, maxWidth: "260px", offset: 12 });
    popupRef.current = popup;

    map.on("click", (event: MapMouseEvent) => {
      const { modoSeleccion: seleccion, onElegirPunto: elegirPunto, onElegirCoordenada: elegirCoordenada, lugares: lista } =
        callbacksRef.current;

      let lugar: MapGeoJSONFeature | undefined;
      if (map.getLayer("rutas-lugares")) {
        lugar = map.queryRenderedFeatures(event.point, { layers: ["rutas-lugares"] })[0];
      }

      if (lugar) {
        const id = texto((lugar.properties ?? {}) as Record<string, unknown>, "id");
        const punto = lista.find((p) => p.id === id);
        if (seleccion && punto) {
          elegirPunto(punto);
          return;
        }
        if (!seleccion) {
          popup.setLngLat(event.lngLat).setHTML(htmlLugar((lugar.properties ?? {}) as Record<string, unknown>)).addTo(map);
          return;
        }
      }

      // Clic en el mapa: fija origen o destino si estamos en modo selección.
      if (seleccion) elegirCoordenada({ lat: event.lngLat.lat, lon: event.lngLat.lng });
    });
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

  useEffect(() => {
    const map = mapaRef.current;
    if (!map || !estiloListoRef.current) return;
    sincronizar(map);
  }, [cortesGeo, lugaresGeo, rutaGeo, extremosGeo, sincronizar]);

  // Cursor de selección sobre el mapa.
  useEffect(() => {
    const map = mapaRef.current;
    if (!map) return;
    const canvas = map.getCanvas();
    const anterior = canvas.style.cursor;
    canvas.style.cursor = modoSeleccion ? "crosshair" : "";
    return () => {
      canvas.style.cursor = anterior;
    };
  }, [modoSeleccion, versionMapa]);

  // Encuadre automático al cambiar origen, destino o modo.
  const firmaEncuadre = `${desde?.id ?? "-"}|${hasta?.id ?? "-"}|${modo}`;
  useEffect(() => {
    const map = mapaRef.current;
    if (!map || !ruta || ruta.puntos.length < 2) return;
    if (ultimoEncuadreRef.current === firmaEncuadre) return;
    ultimoEncuadreRef.current = firmaEncuadre;
    const bounds = new LngLatBounds();
    for (const punto of ruta.puntos) bounds.extend([punto.lon, punto.lat]);
    map.fitBounds(bounds, { padding: { top: 48, bottom: 48, left: 48, right: 48 }, duration: 700, maxZoom: 16.2 });
  }, [ruta, firmaEncuadre, versionMapa]);

  const estilo = ESTILOS_MAPA[estiloIndex] ?? ESTILOS_MAPA[0];

  return (
    <div className={cn("relative h-full min-h-[320px] w-full overflow-hidden", className)}>
      <BaseMap
        className="absolute inset-0"
        center={CENTRO_JEREZ}
        zoom={14.6}
        minZoom={13}
        maxZoom={19}
        styleIndex={estiloIndex}
        onStyleFallback={setEstiloIndex}
        onStyleReady={alEstiloListo}
        onMapReady={alMapaListo}
        ariaLabel="Mapa del planificador de rutas sin cortes"
      />

      {/* Aviso de modo selección */}
      {modoSeleccion && (
        <div className="pointer-events-none absolute inset-x-3 top-3 z-10 flex justify-center">
          <p className="rounded-full border border-gold-400/40 bg-night-900/95 px-3 py-1.5 text-[0.8125rem] font-medium text-gold-200 shadow-lg shadow-black/40">
            Toca el mapa para fijar el {modoSeleccion === "origen" ? "origen" : "destino"}
          </p>
        </div>
      )}

      {/* Cargando ruta */}
      {cargando && (
        <div className="pointer-events-none absolute inset-x-3 top-3 z-10 flex justify-center">
          <p className="flex items-center gap-2 rounded-full border border-white/10 bg-night-900/95 px-3 py-1.5 text-[0.8125rem] text-cream/90 shadow-lg shadow-black/40">
            <span className="h-3 w-3 animate-spin rounded-full border-2 border-gold-300/70 border-t-transparent" aria-hidden />
            Calculando ruta real…
          </p>
        </div>
      )}

      {/* Leyenda del modelo */}
      <div className="pointer-events-none absolute inset-x-2 bottom-8 z-10 flex flex-col items-start gap-1.5">
        {leyendaAbierta && (
          <div className="pointer-events-auto rounded-xl border border-white/10 bg-night-900 px-2.5 py-2 text-[0.75rem] text-cream/90 shadow-lg shadow-black/40">
            <p className="mb-1 text-[0.75rem] font-semibold uppercase tracking-[0.16em] text-cream/85">Leyenda</p>
            <ul className="grid grid-cols-2 gap-x-3 gap-y-1">
              <li className="flex items-center gap-1.5">
                <span className="h-0.5 w-4 rounded-full bg-gold-300" aria-hidden />{" "}
                {modo === "silla-ruedas" ? "Ruta accesible" : "Ruta a pie"}
              </li>
              <li className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full border border-night-950 bg-emerald-300" aria-hidden /> Origen
              </li>
              <li className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full border border-night-950 bg-gold-300" aria-hidden /> Destino
              </li>
              <li className="flex items-center gap-1.5">
                <span className="h-0.5 w-4 rounded-full bg-red-500" aria-hidden /> Corte fijo
              </li>
              <li className="flex items-center gap-1.5">
                <span className="h-0.5 w-4 border-t-2 border-dashed border-orange-400" aria-hidden /> Paso cofradía
              </li>
              <li className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-plum-400" aria-hidden /> Punto del mapa
              </li>
            </ul>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setLeyendaAbierta((valor) => !valor)}
            aria-expanded={leyendaAbierta}
            className="pointer-events-auto focus-ring inline-flex min-h-11 items-center rounded-full border border-white/10 bg-night-900/92 px-3 text-[0.75rem] text-cream/85 shadow-lg shadow-black/40 backdrop-blur transition hover:border-gold-400/30 hover:text-cream"
          >
            {leyendaAbierta ? "Ocultar leyenda" : "Leyenda"}
          </button>
          <button
            type="button"
            onClick={() => setEstiloIndex((indice) => (indice + 1) % ESTILOS_MAPA.length)}
            className="pointer-events-auto focus-ring inline-flex min-h-11 items-center rounded-full border border-white/10 bg-night-900/92 px-3 text-[0.75rem] text-cream/85 shadow-lg shadow-black/40 backdrop-blur transition hover:border-gold-400/30 hover:text-cream"
          >
            Mapa base: {estilo.label}
          </button>
        </div>
      </div>
    </div>
  );
}
