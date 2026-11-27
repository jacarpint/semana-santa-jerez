"use client";

import { Leaf, Smartphone } from "lucide-react";
import { useModoCalle } from "@/lib/modo-calle";
import { cn } from "@/lib/cn";

/** Interruptor compacto del modo calle en la cabecera. */
export function ModoCalleBoton() {
  const { activo, alternar, disponible } = useModoCalle();
  if (!disponible) return null;

  return (
    <button
      type="button"
      onClick={alternar}
      aria-pressed={activo}
      title={activo ? "Desactivar modo calle" : "Activar modo calle: pantalla encendida y ahorro"}
      className={cn(
        "focus-ring grid h-9 w-9 place-items-center rounded-full border transition",
        activo
          ? "border-emerald-400/40 bg-emerald-400/15 text-emerald-200"
          : "border-white/10 bg-white/[0.03] text-cream/60 hover:text-cream",
      )}
    >
      <Leaf className="h-4 w-4" aria-hidden />
      <span className="sr-only">
        {activo ? "Modo calle activo. Pulsar para desactivar." : "Activar modo calle"}
      </span>
    </button>
  );
}

/** Fila conmutadora dentro del panel del reloj. */
export function ModoCalleFila() {
  const { activo, alternar, disponible, denegado } = useModoCalle();

  return (
    <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] px-3 py-2.5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="flex items-center gap-1.5 text-xs font-medium text-cream">
            {disponible ? <Smartphone className="h-3.5 w-3.5 text-gold-300" aria-hidden /> : <Leaf className="h-3.5 w-3.5 text-emerald-300" aria-hidden />}
            Modo calle
          </p>
          <p className="mt-0.5 text-[0.625rem] leading-relaxed text-cream/65">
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
          className={cn(
            "focus-ring relative h-6 w-11 shrink-0 rounded-full border transition",
            activo ? "border-emerald-400/50 bg-emerald-400/25" : "border-white/15 bg-white/10",
          )}
        >
          <span
            className={cn(
              "absolute top-1 h-4 w-4 rounded-full bg-cream transition-all",
              activo ? "left-[22px]" : "left-1",
            )}
          />
        </button>
      </div>
    </div>
  );
}
