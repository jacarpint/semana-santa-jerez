"use client";

import { useEffect } from "react";
import type { GeoJSONSource, Map as MapLibreMap } from "maplibre-gl";
import type { VientoPunto } from "@/lib/weather-layers";

const FUENTE = "viento-src";
const CAPA = "viento-flechas";

const aRadianes = (grados: number) => (grados * Math.PI) / 180;

/** Viento interpolado (IDW) en un punto a partir de la rejilla de Open-Meteo. */
function vientoEn(
  puntos: readonly VientoPunto[],
  lat: number,
  lon: number,
): { dir: number; viento: number; rachas: number } | null {
  if (puntos.length === 0) return null;
  const cos = Math.cos(aRadianes(lat));
  let pesoTotal = 0;
  let viento = 0;
  let rachas = 0;
  let ejeX = 0;
  let ejeY = 0;

  for (const punto of puntos) {
    const dLat = punto.lat - lat;
    const dLon = (punto.lon - lon) * cos;
    const d2 = dLat * dLat + dLon * dLon;
    if (d2 < 1e-10) {
      return { dir: punto.dir, viento: punto.viento, rachas: punto.rachas };
    }
    const peso = 1 / (d2 + 1e-9);
    pesoTotal += peso;
    viento += punto.viento * peso;
    rachas += punto.rachas * peso;
    ejeX += Math.sin(aRadianes(punto.dir)) * peso;
    ejeY += Math.cos(aRadianes(punto.dir)) * peso;
  }

  const dir = ((Math.atan2(ejeX, ejeY) * 180) / Math.PI + 360) % 360;
  return { dir, viento: viento / pesoTotal, rachas: rachas / pesoTotal };
}

/**
 * Flechas de viento repartidas por el encuadre actual del mapa.
 *
 * La rejilla de Open-Meteo es gruesa (~3 km) y en el zoom de calle casi no
 * caería ninguna flecha dentro de la pantalla. Por eso se genera una malla
 * proporcional al encuadre y se interpola el viento en cada celda. Al mover o
 * hacer zoom se recalcula, así siempre hay flechas visibles y legibles.
 */
export function VientoLayer({
  map,
  styleVersion,
  activo,
  puntos,
}: {
  map: MapLibreMap | null;
  styleVersion: number;
  activo: boolean;
  puntos: readonly VientoPunto[];
}) {
  useEffect(() => {
    // styleVersion > 0 significa que las capas de la app ya están instaladas.
    if (!map || styleVersion === 0) return;

    const quitar = () => {
      if (map.getLayer(CAPA)) map.removeLayer(CAPA);
      if (map.getSource(FUENTE)) map.removeSource(FUENTE);
    };

    if (!activo || puntos.length === 0) {
      quitar();
      return;
    }

    const generar = (): GeoJSON.FeatureCollection => {
      const bounds = map.getBounds();
      const norte = bounds.getNorth();
      const sur = bounds.getSouth();
      const oeste = bounds.getWest();
      const este = bounds.getEast();
      const latSpan = Math.max(0.0005, norte - sur);
      const lonSpan = Math.max(0.0005, este - oeste);
      // Separación de la malla en pantalla: 7 columnas y 5 filas.
      const columnas = 7;
      const filas = 5;
      // Longitud de la flecha: ~5 % de la altura visible.
      const longitud = latSpan * 0.055;

      const features: GeoJSON.Feature[] = [];
      for (let fila = 0; fila < filas; fila += 1) {
        for (let columna = 0; columna < columnas; columna += 1) {
          const lat = sur + (latSpan * (fila + 0.5)) / filas;
          const lon = oeste + (lonSpan * (columna + 0.5)) / columnas;
          const viento = vientoEn(puntos, lat, lon);
          if (!viento) continue;

          const rad = aRadianes((viento.dir + 180) % 360);
          const cosLat = Math.max(0.2, Math.cos(aRadianes(lat)));
          const dLat = Math.cos(rad) * longitud;
          const dLon = (Math.sin(rad) * longitud) / cosLat;
          const cabeza: [number, number] = [lon + dLon, lat + dLat];

          const vuelta = rad + Math.PI;
          const punta = longitud * 0.4;
          const ala = (angulo: number): [number, number] => [
            cabeza[0] + (Math.sin(angulo) * punta) / cosLat,
            cabeza[1] + Math.cos(angulo) * punta,
          ];

          features.push({
            type: "Feature",
            properties: {
              v: Math.round(viento.viento),
              g: Math.round(viento.rachas),
              dir: Math.round(viento.dir),
            },
            geometry: {
              type: "MultiLineString",
              coordinates: [
                [
                  [lon, lat],
                  cabeza,
                ],
                [cabeza, ala(vuelta + 0.5)],
                [cabeza, ala(vuelta - 0.5)],
              ],
            },
          });
        }
      }

      return { type: "FeatureCollection", features };
    };

    const existente = map.getSource(FUENTE) as GeoJSONSource | undefined;
    if (existente) {
      existente.setData(generar());
    } else {
      map.addSource(FUENTE, { type: "geojson", data: generar() });
      map.addLayer(
        {
          id: CAPA,
          type: "line",
          source: FUENTE,
          layout: { "line-cap": "round", "line-join": "round" },
          paint: {
            "line-color": [
              "interpolate",
              ["linear"],
              ["get", "v"],
              0,
              "#7dd3fc",
              15,
              "#38bdf8",
              30,
              "#e7c274",
              45,
              "#f59e0b",
              60,
              "#ef4444",
            ],
            "line-width": 1.8,
            "line-opacity": 0.9,
            "line-blur": 0.2,
          },
        },
        map.getLayer("recorridos-halo") ? "recorridos-halo" : undefined,
      );
    }

    const alMover = () => {
      const fuente = map.getSource(FUENTE) as GeoJSONSource | undefined;
      if (fuente) fuente.setData(generar());
    };
    map.on("moveend", alMover);
    map.on("zoomend", alMover);

    return () => {
      map.off("moveend", alMover);
      map.off("zoomend", alMover);
    };
  }, [map, styleVersion, activo, puntos]);

  return null;
}
