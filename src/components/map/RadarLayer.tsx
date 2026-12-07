"use client";

import { useEffect } from "react";
import type { Map as MapLibreMap, RasterTileSource } from "maplibre-gl";

const FUENTE = "radar-lluvia-src";
const CAPA = "radar-lluvia";

/**
 * Capa raster del radar de lluvia de RainViewer sobre MapLibre.
 *
 * El frame lo elige la página; aquí solo se sincroniza la fuente y se coloca
 * debajo de los recorridos para no tapar los cortejos. Todo ocurre dentro de
 * la app: no hay iframe ni enlace a un mapa externo.
 */
export function RadarLayer({
  map,
  styleVersion,
  activo,
  tiles,
}: {
  map: MapLibreMap | null;
  /** Sube cuando el estilo base termina de cargar. */
  styleVersion: number;
  activo: boolean;
  tiles: string | null;
}) {
  useEffect(() => {
    // Igual que la capa de viento: el estilo ya está instalado cuando
    // styleVersion > 0, aunque isStyleLoaded() aún esté cargando teselas.
    if (!map || styleVersion === 0) return;

    const quitar = () => {
      if (map.getLayer(CAPA)) map.removeLayer(CAPA);
      if (map.getSource(FUENTE)) map.removeSource(FUENTE);
    };

    if (!activo || !tiles) {
      quitar();
      return;
    }

    const existente = map.getSource(FUENTE) as RasterTileSource | undefined;
    if (existente) {
      existente.setTiles([tiles]);
    } else {
      map.addSource(FUENTE, {
        type: "raster",
        tiles: [tiles],
        tileSize: 256,
        // RainViewer no sirve teselas por encima de z10: MapLibre las escala.
        maxzoom: 10,
        attribution: "Radar © RainViewer",
      });
      map.addLayer(
        {
          id: CAPA,
          type: "raster",
          source: FUENTE,
          paint: {
            "raster-opacity": 0.58,
            "raster-fade-duration": 160,
            "raster-resampling": "linear",
          },
        },
        map.getLayer("recorridos-halo") ? "recorridos-halo" : undefined,
      );
    }
  }, [map, styleVersion, activo, tiles]);

  return null;
}
