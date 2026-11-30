/**
 * Procedencia de las posiciones del mapa.
 *
 * Hoy el simulador es la única fuente. Este módulo deja la interfaz preparada
 * para un backend GPS: basta con definir NEXT_PUBLIC_LIVE_POSITIONS_URL para
 * que la insignia distinga «en directo» de «dato antiguo» y caiga al simulador
 * sin que el usuario vea una afirmación falsa de tiempo real.
 */

"use client";

import { useEffect, useState } from "react";

export type EstadoPosiciones = "simulado" | "directo" | "antiguo" | "sin-conexion";

export interface FuentePosiciones {
  estado: EstadoPosiciones;
  etiqueta: string;
  detalle: string;
  actualizado: Date | null;
}

const URL_POSICIONES = process.env.NEXT_PUBLIC_LIVE_POSITIONS_URL ?? "";

function etiquetaDirecto(segundos: number): FuentePosiciones {
  return {
    estado: "directo",
    etiqueta: "En directo",
    detalle: `Posiciones actualizadas hace ${segundos} s`,
    actualizado: new Date(),
  };
}

/**
 * Estado de procedencia para la interfaz. Sin backend devuelve siempre
 * «Simulado · sin GPS»; con backend consulta la frescura cada 15 segundos.
 */
export function useFuentePosiciones(activo = true): FuentePosiciones {
  const [estado, setEstado] = useState<FuentePosiciones>({
    estado: "simulado",
    etiqueta: "Simulado · sin GPS",
    detalle: "Posiciones calculadas a partir de los horarios oficiales.",
    actualizado: null,
  });

  useEffect(() => {
    if (!activo || !URL_POSICIONES) return;
    let mounted = true;

    const comprobar = async () => {
      try {
        const respuesta = await fetch(`${URL_POSICIONES}/positions?day=sabado-santo`, {
          cache: "no-store",
        });
        if (!respuesta.ok) throw new Error("posiciones no disponibles");
        const cuerpo = (await respuesta.json()) as {
          source?: string;
          generatedAt?: string;
        };
        if (!mounted) return;
        const fecha = cuerpo.generatedAt ? new Date(cuerpo.generatedAt) : new Date();
        const segundos = Math.max(0, Math.round((Date.now() - fecha.getTime()) / 1000));
        setEstado(
          cuerpo.source === "gps" && segundos < 60
            ? etiquetaDirecto(segundos)
            : {
                estado: "antiguo",
                etiqueta: "Dato antiguo",
                detalle: `Última posición hace ${fmtSegundos(segundos)}. Se muestran estimaciones hasta que llegue una nueva.`,
                actualizado: fecha,
              },
        );
      } catch {
        if (!mounted) return;
        setEstado({
          estado: "sin-conexion",
          etiqueta: "Sin conexión",
          detalle: "Se muestran posiciones estimadas mientras no llega el dato en vivo.",
          actualizado: null,
        });
      }
    };

    void comprobar();
    const intervalo = window.setInterval(comprobar, 15_000);
    return () => {
      mounted = false;
      window.clearInterval(intervalo);
    };
  }, [activo]);

  return estado;
}

function fmtSegundos(segundos: number): string {
  if (segundos < 60) return `${segundos} s`;
  if (segundos < 3600) return `${Math.round(segundos / 60)} min`;
  return `${Math.round(segundos / 3600)} h`;
}
