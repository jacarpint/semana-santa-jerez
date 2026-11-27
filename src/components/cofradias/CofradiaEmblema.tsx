import { cn } from "@/lib/cn";
import type { CofradiaResumen } from "@/lib/types";

/** Campos mínimos para pintar el emblema y la franja de colores. */
type CofradiaConEmblema = Pick<CofradiaResumen, "colores" | "nombreCorto" | "emblema">;

const TAMANOS = {
  sm: "h-9 w-9 rounded-xl text-base",
  md: "h-12 w-12 rounded-2xl text-xl",
  lg: "h-16 w-16 rounded-2xl text-3xl",
  xl: "h-20 w-20 rounded-3xl text-4xl",
} as const;

/**
 * Emblema de la hermandad: el glifo sobre un fondo teñido con el color de la
 * túnica y el borde en el color de acento. Sin imágenes externas.
 */
export function CofradiaEmblema({
  cofradia,
  tamano = "md",
  className,
}: {
  cofradia: CofradiaConEmblema;
  tamano?: keyof typeof TAMANOS;
  className?: string;
}) {
  const { tunica, acento } = cofradia.colores;
  return (
    <span
      role="img"
      aria-label={`Emblema de ${cofradia.nombreCorto}`}
      className={cn(
        "grid shrink-0 place-items-center border shadow-inner shadow-black/30",
        TAMANOS[tamano],
        className,
      )}
      style={{
        backgroundColor: `color-mix(in srgb, ${tunica} 30%, #0a0612)`,
        borderColor: `color-mix(in srgb, ${acento} 55%, transparent)`,
        boxShadow: `0 0 24px color-mix(in srgb, ${acento} 12%, transparent)`,
      }}
    >
      <span aria-hidden>{cofradia.emblema}</span>
    </span>
  );
}

/** Franja con los tres colores de la hermandad (túnica, capirote, acento). */
export function FranjaColores({
  cofradia,
  className,
}: {
  cofradia: CofradiaConEmblema;
  className?: string;
}) {
  const { tunica, capirote, acento } = cofradia.colores;
  return (
    <span
      aria-hidden
      className={cn("block h-[3px] w-full", className)}
      style={{
        background: `linear-gradient(90deg, ${tunica} 0 34%, ${capirote} 34% 67%, ${acento} 67% 100%)`,
      }}
    />
  );
}

