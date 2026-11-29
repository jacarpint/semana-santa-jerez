/**
 * Vista 3D del mapa en vivo: extrusión de edificios, respaldo extruido del
 * cortejo y inclinación de cámara. Aislada de `LiveMap` para poder cambiar el
 * proveedor de escena sin tocar la fachada del mapa.
 */

import type { Map as MapLibreMap } from "maplibre-gl";
import { CORTEJO_3D_LAYER, IDS } from "./capas";

export function aplicarVista3d(
  map: MapLibreMap,
  activa: boolean,
  modelosListos: boolean,
): void {
  if (map.getLayer(IDS.edificios3d)) {
    map.setLayoutProperty(IDS.edificios3d, "visibility", activa ? "visible" : "none");
  }
  // En 3D los nazarenos y los pasos son modelos reales (capa `modelos-3d-cortejos`).
  // Las huellas extruidas se quedan solo como respaldo hasta que cargan los GLB.
  if (map.getLayer(CORTEJO_3D_LAYER)) {
    map.setLayoutProperty(
      CORTEJO_3D_LAYER,
      "visibility",
      activa && !modelosListos ? "visible" : "none",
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
}

/**
 * Inclina la cámara. Se aplica también al terminar de cargar el estilo: si el
 * usuario pulsa «3D» antes de que las teselas estén listas, el efecto todavía
 * no tiene mapa utilizable y, si no, la capa se vería desde arriba en plano.
 */
export function aplicarInclinacion(
  map: MapLibreMap,
  activa: boolean,
  duracion: number,
): void {
  map.easeTo({
    pitch: activa ? 56 : 0,
    zoom: activa ? Math.max(map.getZoom(), 16) : map.getZoom(),
    duration: duracion,
    essential: true,
  });
}
