"use client";

import { useId, useState } from "react";
import { ChevronDown, Info } from "lucide-react";
import { cn } from "@/lib/cn";
import { PROCEDENCIA } from "@/lib/data-provenance";

interface DemoNoticeProps {
  className?: string;
  /** En impresión se muestra siempre el texto completo y sin controles. */
  modo?: "aviso" | "impresion";
}

/**
 * Aviso único de procedencia de datos. El resumen está siempre visible y el
 * texto completo se despliega a petición; así la honestidad no compite con el
 * contenido principal de cada página.
 */
export function DemoNotice({ className, modo = "aviso" }: DemoNoticeProps) {
  const [abierto, setAbierto] = useState(false);
  const detalleId = useId();

  if (modo === "impresion") {
    return (
      <div className={cn("rounded-xl border border-gold-400/40 px-3 py-2 text-[0.75rem] leading-snug", className)}>
        <p>
          <strong>{PROCEDENCIA.titulo}</strong> {PROCEDENCIA.detalle}
        </p>
      </div>
    );
  }

  return (
    <aside
      aria-label="Procedencia de los datos"
      className={cn(
        "rounded-2xl border border-gold-400/30 bg-gold-400/[0.07] px-4 py-2.5",
        className,
      )}
    >
      <div className="flex items-start gap-2.5">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-gold-300" aria-hidden />
        <div className="min-w-0 flex-1">
          <p className="text-[0.8125rem] leading-relaxed text-cream/85">
            <span className="font-semibold text-gold-200">{PROCEDENCIA.titulo}</span>{" "}
            {PROCEDENCIA.resumen}
          </p>
          <button
            type="button"
            onClick={() => setAbierto((valor) => !valor)}
            aria-expanded={abierto}
            aria-controls={detalleId}
            className="focus-ring mt-1 inline-flex min-h-9 items-center gap-1 rounded-lg text-[0.8125rem] font-semibold text-gold-200 transition hover:text-gold-100"
          >
            {abierto ? "Ocultar detalle" : "Ver detalle"}
            <ChevronDown
              className={cn("h-3.5 w-3.5 transition", abierto && "rotate-180")}
              aria-hidden
            />
          </button>
          {abierto && (
            <p
              id={detalleId}
              className="mt-1 border-t border-gold-400/20 pt-2 text-[0.8125rem] leading-relaxed text-cream/85"
            >
              {PROCEDENCIA.detalle}
            </p>
          )}
        </div>
      </div>
    </aside>
  );
}
