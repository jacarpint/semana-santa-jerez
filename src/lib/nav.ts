import {
  BookOpen,
  CalendarClock,
  Radio,
  Star,
  type LucideIcon,
} from "lucide-react";

export interface DestinoNav {
  href: string;
  label: string;
  icon: LucideIcon;
}

/**
 * Cuatro destinos, una sola fuente de verdad: lo que pasa ahora, cuándo pasa
 * por donde estás, tu semana guardada y lo que hay que saber para moverte.
 *
 * «Ahora» es la portada en vivo (lista + acceso al mapa). El mapa sigue
 * teniendo su propia ruta para enlaces profundos y para quien prefiere la
 * vista de mapa; ambas comparten el mismo destino de navegación.
 */
export const NAV_PRINCIPAL: readonly DestinoNav[] = [
  { href: "/", label: "Ahora", icon: Radio },
  { href: "/horarios", label: "Horarios", icon: CalendarClock },
  { href: "/plan", label: "Mi Semana", icon: Star },
  { href: "/guia", label: "Guía", icon: BookOpen },
];

/** Rutas que pertenecen a cada destino (alias incluidos). */
const ALIAS_DESTINO: Readonly<Record<string, readonly string[]>> = {
  "/": ["/", "/mapa"],
};

/** ¿El destino está activo para la ruta actual? */
export function esDestinoActivo(href: string, pathname: string): boolean {
  const alias = ALIAS_DESTINO[href];
  if (alias) {
    return alias.some((ruta) => (ruta === "/" ? pathname === "/" : pathname.startsWith(ruta)));
  }
  return pathname.startsWith(href);
}
