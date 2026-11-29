"use client";

import { cn } from "@/lib/cn";
import { ETIQUETA_ESTADO, TONO_STYLES, tonoDeEstado } from "@/lib/status";
import type { EstadoCofradia } from "@/lib/types";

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
  const tono = TONO_STYLES[tonoDeEstado(estado)];
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-[0.8125rem] font-medium", tono.text, className)}>
      <span className={cn("h-1.5 w-1.5 rounded-full", tono.dot)} aria-hidden />
      {conEtiqueta ? ETIQUETA_ESTADO[estado] : null}
    </span>
  );
}

export function etiquetaEstado(estado: EstadoCofradia): string {
  return ETIQUETA_ESTADO[estado];
}
