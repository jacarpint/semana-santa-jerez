"use client";

import { Clock3 } from "lucide-react";
import { openClockPanel } from "@/components/shell/ClockBar";
import { cn } from "@/lib/cn";

/** Acción para estados vacíos que invitan a viajar en el tiempo. */
export function BotonAbrirReloj({ className }: { className?: string }) {
  return (
    <button
      type="button"
      onClick={openClockPanel}
      className={cn(
        "focus-ring inline-flex items-center gap-1.5 rounded-full border border-gold-400/30 bg-gold-400/10 px-3 py-1.5 text-[0.6875rem] font-medium text-gold-200 transition hover:bg-gold-400/20",
        className,
      )}
    >
      <Clock3 className="h-3.5 w-3.5" aria-hidden />
      Abrir el reloj
    </button>
  );
}
