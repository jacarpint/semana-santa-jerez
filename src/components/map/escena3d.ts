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
  // Los edificios bajan de opacidad para no ocultar el cortejo a pie de calle.
  // Las capas 2D del cortejo se ocultan cuando la vista 3D está activa, así
  // que no se repintan aquí: sus colores siguen siendo los de la hermandad.
  if (map.getLayer(IDS.edificios3d)) {
    map.setPaintProperty(IDS.edificios3d, "fill-extrusion-opacity", activa ? 0.55 : 0.94);
  }
}
