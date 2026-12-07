/**
 * Interacción del mapa en vivo: resolución de clics, cursor y popups.
 *
 * Vive fuera de `LiveMap` para que el componente solo componga capas y
 * efectos. Las funciones de lectura (`leerCapas`) evitan que el módulo
 * conozca los refs del componente.
 */

import { renderToStaticMarkup } from "react-dom/server";
import type { Map as MapLibreMap, MapGeoJSONFeature, MapMouseEvent, Popup } from "maplibre-gl";
import type { CapasVisibles } from "@/lib/map-view/capas";
import { MapPopupContent, type ContenidoPopup } from "./MapPopupContent";

export function propsDe(feature: MapGeoJSONFeature): Record<string, unknown> {
  return (feature.properties ?? {}) as Record<string, unknown>;
}

export function texto(props: Record<string, unknown>, clave: string): string {
  const valor = props[clave];
  return typeof valor === "string" ? valor : "";
}

/** MapLibre necesita HTML: lo renderiza React, sin escapar a mano. */
export function htmlDe(contenido: ContenidoPopup): string {
  return renderToStaticMarkup(<MapPopupContent contenido={contenido} />);
}

interface Opciones {
  map: MapLibreMap;
  popup: Popup;
  leerCapas: () => CapasVisibles;
  onSeleccionar: (id: string | null) => void;
  onInteraccion: () => void;
}

/** Registra los listeners y devuelve una función para retirarlos. */
export function adjuntarInteracciones({
  map,
  popup,
  leerCapas,
  onSeleccionar,
  onInteraccion,
}: Opciones): () => void {
  const alHacerClic = (event: MapMouseEvent) => {
    const punto = event.point;
    const capasAhora = leerCapas();

    const buscar = (capa: string): MapGeoJSONFeature[] => {
      if (!map.getLayer(capa)) return [];
      return map.queryRenderedFeatures(punto, { layers: [capa] });
    };

    // 1. La cabeza del cortejo es la acción principal: va antes que los
    //    popups y antes que la línea de recorrido (que es muy ancha).
    if (capasAhora.cortejo) {
      const cabeza = buscar("cabeza-circulo")[0];
      // `cabeza-circulo` dibuja también la cola (punto blanco). Solo la cruz
      // de guía selecciona: tocar la cola debe poder abrir lo que haya debajo.
      if (cabeza && texto(propsDe(cabeza), "rol") === "cabeza") {
        onSeleccionar(texto(propsDe(cabeza), "id") || null);
        return;
      }
    }

    // 2. Los pasos son círculos de color sobre el recorrido. Antes no se
    //    atendían: el clic caía en la línea de la ruta, seleccionaba la
    //    cofradía y (con el seguimiento automático) la cámara saltaba a la
    //    cruz de guía. Ahora identifican el paso y abren su ficha.
    if (capasAhora.cortejo) {
      const paso = buscar("pasos-circulo")[0];
      if (paso) {
        onSeleccionar(texto(propsDe(paso), "id") || null);
        popup
          .setLngLat(event.lngLat)
          .setHTML(htmlDe({ tipo: "paso", props: propsDe(paso) }))
          .addTo(map);
        return;
      }
    }

    // 3. Puntos y servicios antes que las rutas: si un punto cae sobre una
    //    línea, el toque debe abrir el punto, no seleccionar la cofradía.
    if (capasAhora.puntos) {
      const puntoRecomendado = buscar("puntos-circulo")[0];
      if (puntoRecomendado) {
        popup
          .setLngLat(event.lngLat)
          .setHTML(htmlDe({ tipo: "punto", props: propsDe(puntoRecomendado) }))
          .addTo(map);
        return;
      }
    }

    if (capasAhora.servicios) {
      const servicio = buscar("servicios-circulo")[0];
      if (servicio) {
        popup
          .setLngLat(event.lngLat)
          .setHTML(htmlDe({ tipo: "basico", props: propsDe(servicio) }))
          .addTo(map);
        return;
      }
    }

    if (capasAhora.cortes) {
      const corte = buscar("cortes-hit")[0];
      if (corte) {
        popup
          .setLngLat(event.lngLat)
          .setHTML(htmlDe({ tipo: "corte", props: propsDe(corte) }))
          .addTo(map);
        return;
      }
    }

    // 4. Solo el tramo que ocupa el cortejo ahora mismo es clicable. El resto
    //    del recorrido se ve, pero no selecciona: tocar una calle por la que
    //    la hermandad pasó (o pasará) ya no abre su ficha por error.
    if (capasAhora.cortejo) {
      const tramo = buscar("tramo-cortejo-hit")[0];
      if (tramo) {
        onSeleccionar(texto(propsDe(tramo), "id") || null);
        return;
      }
    }

    onSeleccionar(null);
  };

  const alMoverRaton = (event: MapMouseEvent) => {
    const capasAhora = leerCapas();
    const candidatas: string[] = [];
    if (capasAhora.puntos) candidatas.push("puntos-circulo");
    if (capasAhora.servicios) candidatas.push("servicios-circulo");
    if (capasAhora.cortes) candidatas.push("cortes-hit");
    if (capasAhora.cortejo) {
      candidatas.push("tramo-cortejo-hit", "pasos-circulo", "cabeza-circulo");
    }
    const disponibles = candidatas.filter((capa) => map.getLayer(capa));
    if (disponibles.length === 0) return;
    const features = map.queryRenderedFeatures(event.point, { layers: disponibles });
    map.getCanvas().style.cursor = features.length > 0 ? "pointer" : "";
  };

  map.on("click", alHacerClic);
  map.on("mousemove", alMoverRaton);
  map.on("dragstart", onInteraccion);

  return () => {
    map.off("click", alHacerClic);
    map.off("mousemove", alMoverRaton);
    map.off("dragstart", onInteraccion);
  };
}
