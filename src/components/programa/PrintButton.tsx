"use client";

import { Printer } from "lucide-react";

/**
 * Botón de impresión. El texto es configurable porque el mismo botón sirve al
 * programa de mano y a la ficha de bolsillo de una hermandad.
 */
export function PrintButton({
  className = "",
  etiqueta = "Imprimir programa",
}: {
  className?: string;
  etiqueta?: string;
}) {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className={`btn-outline text-xs no-print ${className}`}
    >
      <Printer className="h-3.5 w-3.5" aria-hidden />
      {etiqueta}
    </button>
  );
}
