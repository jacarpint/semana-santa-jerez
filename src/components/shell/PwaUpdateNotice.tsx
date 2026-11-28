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
      className="surface-strong no-print fixed inset-x-3 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-[70] mx-auto flex max-w-md items-center gap-3 px-4 py-3 shadow-2xl shadow-black/70 lg:inset-x-auto lg:bottom-6 lg:right-6 lg:ml-auto rise-in"
    >
      <RefreshCw className="h-5 w-5 shrink-0 text-gold-300" aria-hidden />
      <p className="min-w-0 flex-1 text-sm leading-snug text-cream/80">
        <strong className="font-semibold text-cream">Nueva versión disponible.</strong> Recarga para
        ver los últimos cambios.
      </p>
      <button
        type="button"
        onClick={aplicarActualizacion}
        className="focus-ring inline-flex min-h-11 shrink-0 items-center rounded-full bg-gold-400/20 px-4 text-sm font-semibold text-gold-200 transition hover:bg-gold-400/30"
      >
        Actualizar
      </button>
      <button
        type="button"
        onClick={() => setVisible(false)}
        aria-label="Cerrar el aviso de nueva versión"
        className="focus-ring grid h-11 w-11 shrink-0 place-items-center rounded-full text-cream/80 transition hover:bg-white/[0.06] hover:text-cream"
      >
        <X className="h-4 w-4" aria-hidden />
      </button>
    </div>
  );
}
