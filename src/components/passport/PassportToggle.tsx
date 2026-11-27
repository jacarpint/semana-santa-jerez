"use client";

import { useEffect, useState } from "react";
import { Stamp } from "lucide-react";
import { cn } from "@/lib/cn";
import {
  PASAPORTE_EVENT,
  PASAPORTE_STORAGE_KEY,
  alternarSello,
  guardarPasaporte,
  leerPasaporte,
  pasaporteVacio,
  sellada as estaSellada,
  type EstadoPasaporte,
} from "@/lib/passport";

/** Botón para sellar una hermandad desde su ficha. */
export function PassportToggle({
  slug,
  nombreCorto,
}: {
  slug: string;
  nombreCorto: string;
}) {
  const [estado, setEstado] = useState<EstadoPasaporte>(() => pasaporteVacio());
  const [montado, setMontado] = useState(false);

  useEffect(() => {
    setEstado(leerPasaporte());
    setMontado(true);

    const refrescar = () => setEstado(leerPasaporte());
    const onStorage = (event: StorageEvent) => {
      if (event.key === PASAPORTE_STORAGE_KEY) refrescar();
    };
    window.addEventListener(PASAPORTE_EVENT, refrescar);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(PASAPORTE_EVENT, refrescar);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const sellada = estaSellada(estado, slug);

  const alternar = () => {
    const siguiente = alternarSello(estado, slug);
    setEstado(siguiente);
    guardarPasaporte(siguiente);
  };

  return (
    <button
      type="button"
      onClick={alternar}
      disabled={!montado}
      aria-pressed={sellada}
      aria-label={
        sellada
          ? `Quitar el sello de ${nombreCorto} del pasaporte`
          : `Sellar ${nombreCorto} en el pasaporte`
      }
      title={sellada ? "Quitar del pasaporte" : "Sellar en el pasaporte"}
      className={cn(
        "focus-ring inline-flex items-center justify-center gap-2 rounded-full border px-4 py-2.5 text-sm font-medium transition disabled:opacity-60",
        sellada
          ? "border-emerald-400/50 bg-emerald-400/15 text-emerald-100 hover:bg-emerald-400/20"
          : "border-white/15 bg-white/[0.04] text-cream hover:border-gold-400/40 hover:bg-white/[0.07]",
      )}
    >
      <Stamp className={cn("h-4 w-4", sellada && "text-emerald-300")} aria-hidden />
      {sellada ? "Sellada" : "Sellar"}
    </button>
  );
}
