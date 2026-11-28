"use client";

import { cn } from "@/lib/cn";
import { TONO_STYLES, type TonoEstado } from "@/lib/status";
import type { EstadoCofradia } from "@/lib/types";

const TONO_POR_ESTADO: Record<EstadoCofradia, TonoEstado> = {
  antes: "pendiente",
  "en-la-calle": "activa",
  "en-carrera": "carrera",
  volviendo: "activa",
  recogida: "finalizada",
};

const ETIQUETA_CORTA: Record<EstadoCofradia, string> = {
  antes: "Aún no ha salido",
  "en-la-calle": "En la calle",
  "en-carrera": "En carrera",
  volviendo: "De vuelta",
  recogida: "Encerrada",
};

/** Punto de estado con color + texto: no depende solo del color (a11y). */
export function StatusDot({
  estado,
  className,
  conEtiqueta = true,
}: {
  estado: EstadoCofradia;
  className?: string;
  conEtiqueta?: boolean;
}) {
  const tono = TONO_STYLES[TONO_POR_ESTADO[estado]];
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-[0.8125rem] font-medium", tono.text, className)}>
      <span className={cn("h-1.5 w-1.5 rounded-full", tono.dot)} aria-hidden />
      {conEtiqueta ? ETIQUETA_CORTA[estado] : null}
    </span>
  );
}

export function etiquetaEstado(estado: EstadoCofradia): string {
  return ETIQUETA_CORTA[estado];
}
