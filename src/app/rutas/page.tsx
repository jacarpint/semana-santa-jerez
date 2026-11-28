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
          <p className="surface flex items-center gap-3 rounded-full px-5 py-3 text-sm text-cream/90">
            <span
              className="h-4 w-4 animate-spin rounded-full border-2 border-gold-300/70 border-t-transparent"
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
