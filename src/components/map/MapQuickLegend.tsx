import { COLOR_CORTE_FIJO, COLORES_RUTA } from "@/lib/map/palette";

/**
 * Claves del mapa siempre visibles. La leyenda completa de capas sigue en
 * «Capas»/«Herramientas»; aquí solo están los cuatro símbolos que hay que
 * interpretar de un vistazo mientras se está en la calle.
 */
const CLAVES = [
  {
    etiqueta: "Cortejo",
    muestra: (
      <span className="h-2.5 w-2.5 rounded-full bg-gold-300 shadow-[0_0_6px_1px_rgba(245,221,161,0.55)]" />
    ),
  },
  {
    etiqueta: "Recorrido",
    muestra: (
      <span
        className="h-0.5 w-5 rounded-full"
        style={{
          background: `linear-gradient(90deg, ${COLORES_RUTA[0]}, ${COLORES_RUTA[1]})`,
        }}
      />
    ),
  },
  {
    etiqueta: "Corte",
    // Solo se muestra cuando la capa está activa: por defecto los cortes se
    // calculan para el planificador pero no se dibujan sobre el mapa.
    cuando: "cortes" as const,
    muestra: (
      <span
        className="h-0.5 w-5 rounded-full"
        style={{ backgroundColor: COLOR_CORTE_FIJO }}
      />
    ),
  },
  {
    etiqueta: "Punto",
    muestra: <span className="h-2.5 w-2.5 rounded-full border border-plum-300 bg-plum-500" />,
  },
] as const;

export function MapQuickLegend({
  className = "",
  cortesVisibles = false,
}: {
  className?: string;
  cortesVisibles?: boolean;
}) {
  return (
    <div
      className={`surface flex max-w-[min(24rem,calc(100vw-1.5rem))] touch-pan-x items-center gap-x-3 gap-y-1 overflow-x-auto rounded-full px-3 py-1.5 text-xs font-medium text-cream/90 shadow-lg shadow-black/40 backdrop-blur ${className}`}
      role="group"
      aria-label="Claves del mapa"
    >
      {CLAVES.filter(
        (clave) => !("cuando" in clave) || clave.cuando !== "cortes" || cortesVisibles,
      ).map((clave) => (
        <span key={clave.etiqueta} className="inline-flex shrink-0 items-center gap-1.5">
          {clave.muestra}
          {clave.etiqueta}
        </span>
      ))}
    </div>
  );
}
