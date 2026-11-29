"use client";

/**
 * Etiquetas de los cortejos en el mapa.
 *
 * Se usan marcadores HTML (no capas `symbol`) por dos razones: el acabado
 * semitransparente con borde redondeado y el glifo del escudo no se pueden
 * conseguir con las fuentes vectoriales del mapa base. Los marcadores viven
 * en el DOM de MapLibre, aguantan cambios de estilo y no fuerzan a recrear
 * el mapa cada vez que avanza el reloj.
 */

import { useEffect, useRef } from "react";
import { Marker, type Map as MapLibreMap } from "maplibre-gl";
import type { CofradiaEnVivo } from "@/lib/types";
import { escudoSvg } from "@/components/cofradias/EscudoCofradia";

interface EntradaMarcador {
  marker: Marker;
  boton: HTMLButtonElement;
  avatar: HTMLSpanElement;
  etiqueta: HTMLSpanElement;
}

export function useCortejoMarkers({
  map,
  vivos,
  seleccionadaId,
  visible,
  etiquetasVisibles,
  onSeleccionar,
}: {
  map: MapLibreMap | null;
  vivos: CofradiaEnVivo[];
  seleccionadaId: string | null;
  visible: boolean;
  /** En móvil solo se rotulan la cofradía seleccionada y las más avanzadas. */
  etiquetasVisibles?: Set<string> | null;
  onSeleccionar: (id: string) => void;
}) {
  const marcadores = useRef(new Map<string, EntradaMarcador>());
  const onSeleccionarRef = useRef(onSeleccionar);
  onSeleccionarRef.current = onSeleccionar;

  useEffect(() => {
    if (!map) return;
    const registro = marcadores.current;
    const activos = new Set<string>();

    for (const vivo of vivos) {
      const posicion = vivo.posicion;
      if (!posicion) continue;

      const { id, nombreCorto, colores } = vivo.cofradia;
      activos.add(id);

      let entrada = registro.get(id);
      if (!entrada) {
        const boton = document.createElement("button");
        boton.type = "button";
        boton.className = "cortejo-marker";
        boton.addEventListener("click", (evento) => {
          evento.stopPropagation();
          onSeleccionarRef.current(id);
        });

        const pastilla = document.createElement("span");
        pastilla.className = "cortejo-marker__pastilla";
        const avatar = document.createElement("span");
        avatar.className = "cortejo-marker__avatar";
        avatar.setAttribute("aria-hidden", "true");
        const etiqueta = document.createElement("span");
        etiqueta.className = "cortejo-marker__etiqueta";
        pastilla.append(avatar, etiqueta);
        boton.append(pastilla);

        entrada = {
          marker: new Marker({ element: boton, anchor: "bottom" })
            .setLngLat([posicion.lon, posicion.lat])
            .addTo(map),
          boton,
          avatar,
          etiqueta,
        };
        registro.set(id, entrada);
      }

      // El reloj mueve la cabeza cada segundo: solo cambiamos coordenadas y
      // texto, sin reconstruir el DOM ni volver a añadir el marcador.
      entrada.marker.setLngLat([posicion.lon, posicion.lat]);
      const escudo = escudoSvg(vivo.cofradia, 22);
      if (entrada.avatar.innerHTML !== escudo) entrada.avatar.innerHTML = escudo;
      const conEtiqueta = !etiquetasVisibles || etiquetasVisibles.has(id);
      entrada.etiqueta.textContent = conEtiqueta ? nombreCorto : "";
      entrada.boton.classList.toggle("cortejo-marker--compacto", !conEtiqueta);
      entrada.boton.setAttribute("aria-label", `Seleccionar ${nombreCorto} en el mapa`);
      entrada.boton.setAttribute("aria-pressed", String(id === seleccionadaId));
      entrada.boton.classList.toggle("cortejo-marker--sel", id === seleccionadaId);
      entrada.boton.style.setProperty("--cortejo-acento", colores.acento);
      entrada.boton.style.setProperty("--cortejo-fondo", `${colores.tunica}38`);
      entrada.boton.style.display = visible ? "" : "none";
    }

    for (const [id, entrada] of registro) {
      if (activos.has(id)) continue;
      entrada.marker.remove();
      registro.delete(id);
    }
  }, [map, vivos, seleccionadaId, visible, etiquetasVisibles]);

  useEffect(() => {
    const registro = marcadores.current;
    return () => {
      for (const entrada of registro.values()) entrada.marker.remove();
      registro.clear();
    };
  }, []);
}
