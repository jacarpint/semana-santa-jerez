"use client";

import { Leaf, Smartphone } from "lucide-react";
import { useModoCalle } from "@/lib/modo-calle";
import { cn } from "@/lib/cn";

/** Fila conmutadora dentro del panel del reloj. */
export function ModoCalleFila() {
  const { activo, alternar, disponible, denegado } = useModoCalle();

  return (
    <div className="surface px-4 py-3.5">
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-sm font-semibold text-cream">
            {disponible ? <Smartphone className="h-4 w-4 text-gold-300" aria-hidden /> : <Leaf className="h-4 w-4 text-emerald-300" aria-hidden />}
            Modo calle
          </p>
          <p className="mt-1 text-[0.8125rem] leading-relaxed text-cream/75">
            {denegado
              ? "El navegador no permite mantener la pantalla encendida. El ahorro sigue activo."
              : activo
                ? "Pantalla encendida, reloj espaciado y sin animaciones."
                : "Mantén la pantalla encendida mientras esperas el paso."}
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={activo}
          aria-label="Modo calle"
          onClick={alternar}
          className="focus-ring -my-1.5 -mr-1 grid h-11 w-16 shrink-0 place-items-center rounded-full"
        >
          <span
            className={cn(
              "relative block h-8 w-14 rounded-full border transition",
              activo ? "border-emerald-400/50 bg-emerald-400/25" : "border-white/15 bg-white/10",
            )}
          >
            <span
              className={cn(
                "absolute top-1 h-6 w-6 rounded-full bg-cream shadow transition-all",
                activo ? "left-[25px]" : "left-1",
              )}
            />
          </span>
        </button>
      </div>
    </div>
  );
}
