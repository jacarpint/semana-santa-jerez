"use client";

/**
 * Lista corta de lo que está pasando ahora mismo. Es el plan B del mapa y,
 * cuando el mapa está disponible, la forma de elegir un cortejo sin buscarlo
 * entre las etiquetas. Usa la misma tarjeta que la portada para que la
 * posición, el próximo control y la hora se lean igual en toda la app.
 */

import { MapPin } from "lucide-react";
import type { CofradiaEnVivo, LatLng } from "@/lib/types";
import { getLineaControl } from "@/lib/live/linea-control";
import { distanciaCortejo } from "@/lib/proximity";
import { cn } from "@/lib/cn";
import { LiveCofradiaCard } from "@/components/live/LiveCofradiaCard";

export function ListaEnLaCalle({
  vivos,
  now,
  onSeleccionar,
  miUbicacion = null,
  className,
}: {
  vivos: CofradiaEnVivo[];
  now: Date;
  onSeleccionar: (id: string) => void;
  miUbicacion?: LatLng | null;
  className?: string;
}) {
  if (vivos.length === 0) return null;

  // Con ubicación, lo más cercano primero: es la pregunta útil en la calle.
  // Sin ella se respeta el orden del simulador (progreso del recorrido).
  const filas = vivos
    .map((vivo) => ({
      vivo,
      linea: getLineaControl(vivo.cofradia, now),
      distancia: miUbicacion
        ? distanciaCortejo(vivo.posicion, vivo.cola, miUbicacion)
        : null,
    }))
    .sort((a, b) =>
      a.distancia !== null && b.distancia !== null
        ? a.distancia - b.distancia
        : b.linea.progreso - a.linea.progreso,
    );

  return (
    <ul
      className={cn("space-y-2", className)}
      aria-label="Cofradías en la calle ahora mismo"
    >
      {filas.map(({ vivo, linea, distancia }) => (
        <li key={vivo.cofradia.id}>
          <LiveCofradiaCard
            cofradia={vivo.cofradia}
            linea={linea}
            distanciaM={distancia}
            modo="seleccion"
            compacta
            onSeleccionar={() => onSeleccionar(vivo.cofradia.id)}
          />
        </li>
      ))}
      {miUbicacion && (
        <li className="flex items-center gap-1.5 px-1 pt-1 text-[0.6875rem] text-cream/70">
          <MapPin className="h-3 w-3 text-gold-300" aria-hidden />
          Ordenado por cercanía. La ubicación no sale de tu dispositivo.
        </li>
      )}
    </ul>
  );
}
