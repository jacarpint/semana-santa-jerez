"use client";

import { Radio, Satellite } from "lucide-react";
import { cn } from "@/lib/cn";
import { useFuentePosiciones } from "@/lib/live/positions-source";

/**
 * Una única insignia de procedencia. Nunca afirma «en tiempo real» cuando las
 * posiciones son estimadas: decir la verdad es parte de la interfaz.
 */
export function FuenteDatos({ className }: { className?: string }) {
  const fuente = useFuentePosiciones();
  const enDirecto = fuente.estado === "directo";

  return (
    <span
      className={cn(
        "pointer-events-auto inline-flex min-h-11 max-w-full items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium backdrop-blur",
        enDirecto
          ? "border-emerald-400/45 bg-emerald-400/12 text-emerald-100"
          : "border-gold-400/35 bg-night-950/85 text-gold-100/90",
        className,
      )}
      title={fuente.detalle}
    >
      {enDirecto ? (
        <Satellite className="h-3.5 w-3.5 shrink-0" aria-hidden />
      ) : (
        <Radio className="h-3.5 w-3.5 shrink-0" aria-hidden />
      )}
      <span className="truncate">{enDirecto ? "En directo" : "Posición estimada"}</span>
      <span className="sr-only">. {fuente.detalle}</span>
    </span>
  );
}
