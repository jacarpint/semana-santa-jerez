import {
  Bird,
  Cross,
  Crown,
  Flame,
  Heart,
  Leaf,
  Moon,
  MoonStar,
  Sunrise,
  Swords,
  Wheat,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/cn";
import type { CofradiaResumen } from "@/lib/types";

/** Campos mínimos para pintar el emblema y la franja de colores. */
type CofradiaConEmblema = Pick<CofradiaResumen, "colores" | "nombreCorto" | "emblema">;

const TAMANOS = {
  sm: "h-9 w-9 rounded-xl",
  md: "h-12 w-12 rounded-2xl",
  lg: "h-16 w-16 rounded-2xl",
  xl: "h-20 w-20 rounded-3xl",
} as const;

/**
 * Los emblemas provisionales del dataset son emojis. Se traducen a trazos
 * vectoriales para que la identidad visual sea uniforme en toda la app y no
 * dependa de la fuente del sistema operativo.
 */
const ICONOS: Record<string, LucideIcon> = {
  "🌿": Leaf,
  "👑": Crown,
  "🕯️": Flame,
  "✝️": Cross,
  "🌙": Moon,
  "🕊️": Bird,
  "❤️": Heart,
  "🍞": Wheat,
  "⚔️": Swords,
  "🌑": MoonStar,
  "🌅": Sunrise,
};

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
  const Icono = ICONOS[cofradia.emblema] ?? Flame;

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
        backgroundColor: `color-mix(in srgb, ${tunica} 24%, #0e0918)`,
        borderColor: `color-mix(in srgb, ${acento} 60%, transparent)`,
        boxShadow: `inset 0 0 18px color-mix(in srgb, ${acento} 12%, transparent), 0 0 22px color-mix(in srgb, ${acento} 10%, transparent)`,
        color: acento,
      }}
    >
      <Icono className="h-[52%] w-[52%]" strokeWidth={1.4} aria-hidden />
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
