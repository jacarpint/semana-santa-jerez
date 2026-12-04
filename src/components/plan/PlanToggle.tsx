"use client";

import { Heart } from "lucide-react";
import { cn } from "@/lib/cn";
import { alternarEnPlan, usePlanIds } from "@/lib/plan-store";

/**
 * Botón de "Mi plan". Antes de hidratar muestra el estado neutro y, una vez
 * leído `localStorage`, refleja si la cofradía ya está guardada.
 */
export function PlanToggle({
  slug,
  nombreCorto,
  className,
  compacto = false,
}: {
  slug: string;
  nombreCorto: string;
  className?: string;
  compacto?: boolean;
}) {
  const ids = usePlanIds();
  const guardada = ids.includes(slug);

  return (
    <button
      type="button"
      onClick={() => alternarEnPlan(slug)}
      aria-pressed={guardada}
      aria-label={
        guardada
          ? `En Mi Semana: quitar ${nombreCorto}`
          : `Añadir a Mi Semana: ${nombreCorto}`
      }
      title={guardada ? "Quitar de Mi Semana" : "Añadir a Mi Semana"}
      className={cn(
        "focus-ring inline-flex items-center justify-center gap-2 rounded-full border text-sm font-medium transition",
        compacto ? "min-h-11 px-4 text-sm" : "min-h-11 px-5",
        guardada
          ? "border-gold-400/50 bg-gold-400/15 text-gold-200 hover:bg-gold-400/20"
          : "border-white/15 bg-white/[0.04] text-cream hover:border-gold-400/40 hover:bg-white/[0.07]",
        className,
      )}
    >
      <Heart
        className={cn("h-4 w-4 transition", guardada && "scale-110 fill-current")}
        aria-hidden
      />
      {guardada ? "En Mi Semana" : "Añadir a Mi Semana"}
    </button>
  );
}
