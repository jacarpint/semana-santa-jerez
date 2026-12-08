"use client";

import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";
import { cn } from "@/lib/cn";
import {
  guardarTema,
  suscribirTema,
  temaActual,
  TEMA_DEFECTO,
  type Tema,
} from "@/lib/tema";

/** Hook con el tema actual. */
export function useTema(): Tema {
  return useSyncExternalStore(suscribirTema, temaActual, () => TEMA_DEFECTO);
}

/**
 * Botón de tema. En cabecera es un icono; en ajustes muestra la etiqueta.
 */
export function TemaToggle({
  className,
  compacto = false,
}: {
  className?: string;
  compacto?: boolean;
}) {
  const tema = useTema();
  const siguiente: Tema = tema === "dia" ? "noche" : "dia";

  return (
    <button
      type="button"
      onClick={() => guardarTema(siguiente)}
      aria-label={tema === "dia" ? "Cambiar al tema de noche" : "Cambiar al tema de día"}
      title={tema === "dia" ? "Tema de noche" : "Tema de día"}
      className={cn(
        "focus-ring inline-flex items-center justify-center gap-2 rounded-full border border-white/15 bg-white/[0.04] text-cream transition hover:border-gold-400/40 hover:bg-white/[0.07]",
        compacto ? "h-11 w-11" : "min-h-11 px-4 text-sm font-medium",
        className,
      )}
    >
      {tema === "dia" ? (
        <Moon className="h-4 w-4 text-gold-200" aria-hidden />
      ) : (
        <Sun className="h-4 w-4 text-gold-200" aria-hidden />
      )}
      {!compacto && <span>{tema === "dia" ? "Tema noche" : "Tema día"}</span>}
    </button>
  );
}
