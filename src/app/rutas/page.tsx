import { Suspense } from "react";
import type { Metadata } from "next";
import { RutasView } from "@/components/routes/RutasView";

/**
 * Página `/rutas`. El cuerpo es cliente (usa el reloj de la app y el mapa), así
 * que vive en `RutasView` y aquí solo se define el metadato de la página: antes
 * heredaba el título genérico del layout (WCAG 2.4.2).
 */
export const metadata: Metadata = {
  title: "Rutas a pie que evitan los cortes",
  description:
    "Planificador de rutas peatonales y accesibles por Jerez durante la Semana Santa: evita las calles cortadas, calcula tiempos a pie y avisa de la hora de paso de cada cofradía.",
};

export default function RutasPage() {
  return (
    <Suspense
      fallback={
        <div className="grid min-h-[50vh] place-items-center">
          <p className="flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 text-xs text-cream/60">
            <span
              className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-gold-300/70 border-t-transparent"
              aria-hidden
            />
            Preparando el planificador…
          </p>
        </div>
      }
    >
      <RutasView />
    </Suspense>
  );
}
