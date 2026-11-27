"use client";

import { useEffect, useState } from "react";
import { RefreshCw, X } from "lucide-react";
import {
  aplicarActualizacion,
  hayActualizacion,
  PWA_UPDATE_EVENT,
} from "@/lib/pwa-update";

/** Aviso de nueva versión disponible: recargar es decisión del usuario. */
export function PwaUpdateNotice() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const actualizar = () => setVisible(hayActualizacion());
    actualizar();
    window.addEventListener(PWA_UPDATE_EVENT, actualizar);
    return () => window.removeEventListener(PWA_UPDATE_EVENT, actualizar);
  }, []);

  if (!visible) return null;

  return (
    <div
      role="status"
      className="no-print fixed inset-x-3 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-[70] mx-auto flex max-w-md items-center gap-3 rounded-2xl border border-gold-400/35 bg-night-900/95 px-3 py-2.5 shadow-2xl shadow-black/60 backdrop-blur-xl lg:inset-x-auto lg:bottom-6 lg:right-6 lg:ml-auto"
    >
      <RefreshCw className="h-4 w-4 shrink-0 text-gold-300" aria-hidden />
      <p className="min-w-0 flex-1 text-[0.6875rem] leading-snug text-cream/80">
        <strong className="font-semibold text-cream">Nueva versión disponible.</strong> Recarga para
        ver los últimos cambios.
      </p>
      <button
        type="button"
        onClick={aplicarActualizacion}
        className="focus-ring shrink-0 rounded-full bg-gold-400/20 px-3 py-1.5 text-[0.6875rem] font-medium text-gold-100 transition hover:bg-gold-400/30"
      >
        Actualizar
      </button>
      <button
        type="button"
        onClick={() => setVisible(false)}
        aria-label="Cerrar el aviso de nueva versión"
        className="focus-ring shrink-0 rounded-full p-1 text-cream/45 transition hover:text-cream"
      >
        <X className="h-3.5 w-3.5" aria-hidden />
      </button>
    </div>
  );
}
