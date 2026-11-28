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
        "focus-ring inline-flex min-h-11 items-center gap-2 rounded-full border border-gold-400/30 bg-gold-400/[0.08] px-5 text-sm font-semibold text-gold-200 transition hover:border-gold-400/55 hover:bg-gold-400/[0.16]",
        className,
      )}
    >
      <Clock3 className="h-4 w-4" aria-hidden />
      Abrir el reloj
    </button>
  );
}
