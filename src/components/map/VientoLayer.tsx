"use client";

import { useEffect, useRef, useState } from "react";
import type { GeoJSONSource, Map as MapLibreMap } from "maplibre-gl";
import { colorViento, type VientoPunto } from "@/lib/weather-layers";
import {
  crearCampoViento,
  muestrearViento,
  vientoEn,
  type CampoViento,
} from "@/lib/viento-campo";

const FUENTE = "viento-src";
const CAPA = "viento-flechas";
const aRadianes = (grados: number) => (grados * Math.PI) / 180;
const METROS_POR_GRADO = 111_320;

interface Particula {
  lon: number;
  lat: number;
  edad: number;
  vida: number;
}

/** Caché de colores: `colorViento` se llama para cada partícula y fotograma. */
const cacheColor = new Map<number, string>();
function colorRapido(kmh: number): string {
  const clave = Math.round(kmh);
  let color = cacheColor.get(clave);
  if (!color) {
    color = colorViento(clave);
    cacheColor.set(clave, color);
  }
  return color;
}

/**
 * Viento animado sobre el mapa.
 *
 * Por defecto dibuja partículas con estelas en un lienzo transparente, como
 * las capas de viento de referencia: el campo de Open-Meteo se interpola una
 * vez y cada partícula avanza con la velocidad y dirección de su posición. Si
 * la persona pide menos movimiento o la batería está baja, cae a las flechas
 * estáticas de siempre (GeoJSON sobre MapLibre).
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
  const lienzoRef = useRef<HTMLCanvasElement | null>(null);
  const [particulas, setParticulas] = useState(true);

  // Menos movimiento si el sistema lo pide o si no queda batería.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const consulta = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (consulta.matches) setParticulas(false);

    const alCambiar = (evento: MediaQueryListEvent) => {
      if (evento.matches) setParticulas(false);
    };
    consulta.addEventListener("change", alCambiar);

    const nav = navigator as Navigator & {
      getBattery?: () => Promise<{ level: number; charging: boolean }>;
    };
    let vigente = true;
    nav
      .getBattery?.()
      .then((bateria) => {
        if (vigente && !bateria.charging && bateria.level <= 0.2) setParticulas(false);
      })
      .catch(() => {
        // Sin API de batería se mantienen las partículas.
      });

    return () => {
      vigente = false;
      consulta.removeEventListener("change", alCambiar);
    };
  }, []);

  /* ---------------------- Partículas (modo principal) ---------------------- */
  useEffect(() => {
    const mapa = map;
    const lienzo = lienzoRef.current;
    if (!mapa || !lienzo || !activo || !particulas || puntos.length === 0) return;

    const contexto = lienzo.getContext("2d");
    if (!contexto) return;

    let ancho = 1;
    let alto = 1;
    let campo: CampoViento | null = null;
    const lista: Particula[] = [];
    let objetivo = 0;
    let raf = 0;
    let anterior = 0;
    let vivo = true;

    const medir = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      ancho = Math.max(1, lienzo.clientWidth);
      alto = Math.max(1, lienzo.clientHeight);
      lienzo.width = Math.round(ancho * dpr);
      lienzo.height = Math.round(alto * dpr);
      contexto.setTransform(dpr, 0, 0, dpr, 0, 0);
      contexto.clearRect(0, 0, ancho, alto);
      objetivo = Math.max(
        220,
        Math.min(1300, Math.round((ancho * alto) / (ancho < 768 ? 900 : 1100))),
      );
    };

    const actualizarCampo = () => {
      const caja = mapa.getBounds();
      const oeste = caja.getWest();
      const este = caja.getEast();
      const sur = caja.getSouth();
      const norte = caja.getNorth();
      const margenLon = (este - oeste) * 0.3;
      const margenLat = (norte - sur) * 0.3;
      campo = crearCampoViento(puntos, {
        oeste: oeste - margenLon,
        este: este + margenLon,
        sur: sur - margenLat,
        norte: norte + margenLat,
      });
    };

    const reposicionar = (particula: Particula) => {
      const punto = mapa.unproject([Math.random() * ancho, Math.random() * alto]);
      particula.lon = punto.lng;
      particula.lat = punto.lat;
      particula.edad = Math.floor(Math.random() * 80);
      particula.vida = 70 + Math.random() * 90;
    };

    const sembrar = () => {
      while (lista.length < objetivo) {
        const particula: Particula = { lon: 0, lat: 0, edad: 0, vida: 0 };
        reposicionar(particula);
        lista.push(particula);
      }
      lista.length = objetivo;
    };

    const dibujar = (ahora: number) => {
      if (!vivo) return;
      const delta = Math.min(64, anterior === 0 ? 16 : ahora - anterior);
      anterior = ahora;

      // Estelas: se borra un poco de alfa en vez de pintar sobre el mapa, así
      // el lienzo sigue siendo transparente y se ve el callejero debajo.
      contexto.globalCompositeOperation = "destination-out";
      contexto.fillStyle = "rgba(0,0,0,0.09)";
      contexto.fillRect(0, 0, ancho, alto);
      contexto.globalCompositeOperation = "source-over";
      contexto.lineCap = "round";
      contexto.globalAlpha = 0.95;

      const zoom = mapa.getZoom();
      const metrosPorPixel =
        (156_543.03392 * Math.cos(aRadianes(mapa.getCenter().lat))) / 2 ** zoom;

      for (const particula of lista) {
        const muestra = campo ? muestrearViento(campo, particula.lat, particula.lon) : null;
        if (!muestra || muestra.velocidad < 0.6) {
          reposicionar(particula);
          continue;
        }

        // Velocidad en pantalla: constante entre zooms y proporcional al viento.
        const pixeles = muestra.velocidad * 2.2 * (delta / 1000);
        const metros = pixeles * metrosPorPixel;
        const rumbo = Math.atan2(muestra.u, muestra.v);
        const desde = mapa.project([particula.lon, particula.lat]);

        particula.lat += (metros * Math.cos(rumbo)) / METROS_POR_GRADO;
        particula.lon +=
          (metros * Math.sin(rumbo)) /
          (METROS_POR_GRADO * Math.max(0.2, Math.cos(aRadianes(particula.lat))));
        particula.edad += 1;

        const hasta = mapa.project([particula.lon, particula.lat]);
        const fuera =
          hasta.x < -24 || hasta.x > ancho + 24 || hasta.y < -24 || hasta.y > alto + 24;
        if (fuera || particula.edad > particula.vida) {
          reposicionar(particula);
          continue;
        }

        // Halo oscuro fino: el trazo claro se lee igual sobre el mapa diurno.
        contexto.strokeStyle = "rgba(8, 12, 22, 0.28)";
        contexto.lineWidth = 2.4;
        contexto.beginPath();
        contexto.moveTo(desde.x, desde.y);
        contexto.lineTo(hasta.x, hasta.y);
        contexto.stroke();

        contexto.strokeStyle = colorRapido(muestra.velocidad);
        contexto.lineWidth = 1.2;
        contexto.beginPath();
        contexto.moveTo(desde.x, desde.y);
        contexto.lineTo(hasta.x, hasta.y);
        contexto.stroke();
      }

      raf = requestAnimationFrame(dibujar);
    };

    medir();
    actualizarCampo();
    sembrar();
    raf = requestAnimationFrame(dibujar);

    const alMover = () => {
      actualizarCampo();
      sembrar();
    };
    const alRedimensionar = () => {
      medir();
      actualizarCampo();
      sembrar();
    };

    mapa.on("moveend", alMover);
    mapa.on("zoomend", alMover);
    window.addEventListener("resize", alRedimensionar);

    return () => {
      vivo = false;
      cancelAnimationFrame(raf);
      mapa.off("moveend", alMover);
      mapa.off("zoomend", alMover);
      window.removeEventListener("resize", alRedimensionar);
      contexto.clearRect(0, 0, ancho, alto);
    };
  }, [map, activo, particulas, puntos]);

  /* ------------------------ Flechas (modo reducido) ------------------------ */
  useEffect(() => {
    if (!map || styleVersion === 0) return;

    const quitar = () => {
      if (map.getLayer(CAPA)) map.removeLayer(CAPA);
      if (map.getSource(FUENTE)) map.removeSource(FUENTE);
    };

    if (!activo || particulas || puntos.length === 0) {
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
      const columnas = 7;
      const filas = 5;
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
  }, [map, styleVersion, activo, particulas, puntos]);

  return (
    <div
      aria-hidden="true"
      className={
        particulas
          ? "pointer-events-none absolute inset-0 h-full w-full"
          : "hidden"
      }
    >
      <canvas ref={lienzoRef} className="h-full w-full" />
    </div>
  );
}
