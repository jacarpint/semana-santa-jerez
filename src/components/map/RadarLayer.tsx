"use client";

import { useEffect, useRef } from "react";
import type { ImageSource, Map as MapLibreMap } from "maplibre-gl";
import { recolorearRadar } from "@/lib/radar-image";
import type { RadarBounds, RadarFrame } from "@/lib/weather-layers";

const FUENTE = "radar-aemet-src";
const CAPA = "radar-aemet";
/**
 * Imagen transparente de 1×1. La fuente se crea con ella para que el marco
 * real entre por `updateImage` ya recoloreado: nunca se ve el fondo gris de
 * AEMET ni siquiera un fotograma.
 */
const PIXEL_VACIO =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAACXBIWXMAAAPoAAAD6AG1e1JrAAAADUlEQVQImWNgYGBgAAAABQABh6FO1AAAAABJRU5ErkJggg==";

/** Decodifica el PNG y lo devuelve recoloreado en un bitmap listo para MapLibre. */
async function crearBitmapRecoloreado(blob: Blob): Promise<ImageBitmap> {
  const original = await createImageBitmap(blob);
  const lienzo = document.createElement("canvas");
  lienzo.width = original.width;
  lienzo.height = original.height;
  const contexto = lienzo.getContext("2d", { willReadFrequently: true });
  if (!contexto) {
    original.close();
    throw new Error("sin contexto 2D");
  }
  contexto.drawImage(original, 0, 0);
  original.close();

  const imagen = contexto.getImageData(0, 0, lienzo.width, lienzo.height);
  recolorearRadar(imagen);
  contexto.putImageData(imagen, 0, 0);

  return createImageBitmap(lienzo);
}

/**
 * Capa del radar observado de AEMET sobre MapLibre.
 *
 * Se pinta como una única imagen georreferenciada (`ImageSource`), no como
 * teselas: así no hay límite de zoom ni el error «Zoom Level Not Supported» de
 * otros proveedores. El marco lo elige la página; aquí solo se descarga, se
 * recolorea y se coloca debajo de los recorridos para no tapar los cortejos.
 */
export function RadarLayer({
  map,
  styleVersion,
  activo,
  frame,
  bounds,
}: {
  map: MapLibreMap | null;
  /** Sube cuando el estilo base termina de cargar. */
  styleVersion: number;
  activo: boolean;
  frame: RadarFrame | null;
  bounds: RadarBounds;
}) {
  const cacheRef = useRef<Map<string, ImageBitmap>>(new Map());

  useEffect(() => {
    // El estilo ya está instalado cuando styleVersion > 0, aunque
    // isStyleLoaded() aún esté cargando teselas.
    if (!map || styleVersion === 0) return;

    const quitar = () => {
      if (map.getLayer(CAPA)) map.removeLayer(CAPA);
      if (map.getSource(FUENTE)) map.removeSource(FUENTE);
    };

    if (!activo || !frame) {
      quitar();
      return;
    }

    const coordinates: RadarBounds = bounds;
    const existente = map.getSource(FUENTE) as ImageSource | undefined;
    if (existente) {
      existente.setCoordinates(coordinates);
    } else {
      map.addSource(FUENTE, {
        type: "image",
        url: PIXEL_VACIO,
        coordinates,
      });
      map.addLayer(
        {
          id: CAPA,
          type: "raster",
          source: FUENTE,
          paint: {
            "raster-opacity": 0.92,
            "raster-fade-duration": 0,
            "raster-resampling": "linear",
          },
        },
        map.getLayer("recorridos-halo") ? "recorridos-halo" : undefined,
      );
    }

    let cancelado = false;
    const controlador = new AbortController();

    const cargar = async () => {
      const cache = cacheRef.current;
      let bitmap = cache.get(frame.file);
      if (!bitmap) {
        const respuesta = await fetch(frame.url, {
          signal: controlador.signal,
          // El proxy ya cachea; esto evita pedir el mismo PNG dos veces.
          cache: "force-cache",
        });
        if (!respuesta.ok) throw new Error(`radar ${respuesta.status}`);
        bitmap = await crearBitmapRecoloreado(await respuesta.blob());
        cache.set(frame.file, bitmap);
        // El bucle usa 12 marcos; se guardan unos pocos más por si se salta.
        if (cache.size > 18) {
          const [clave, viejo] = cache.entries().next().value ?? [];
          if (clave !== undefined && viejo) {
            viejo.close();
            cache.delete(clave);
          }
        }
      }
      if (cancelado) return;
      const fuente = map.getSource(FUENTE) as ImageSource | undefined;
      fuente?.updateImage({ image: bitmap });
    };

    void cargar().catch((error: unknown) => {
      if (error instanceof DOMException && error.name === "AbortError") return;
      // Sin marco disponible el mapa sigue funcionando: la capa queda vacía y
      // el panel avisa de que el radar no está disponible.
    });

    return () => {
      cancelado = true;
      controlador.abort();
    };
  }, [map, styleVersion, activo, frame, bounds]);

  // Al desmontar, libera los bitmaps descargados.
  useEffect(() => {
    const cache = cacheRef.current;
    return () => {
      for (const bitmap of cache.values()) bitmap.close();
      cache.clear();
    };
  }, []);

  return null;
}
