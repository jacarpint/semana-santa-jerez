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
 * La portada queda como entrada de marca/SEO, enlazada desde el logotipo, y
 * el resto de secciones viven en el menú de herramientas.
 */
export const NAV_PRINCIPAL: readonly DestinoNav[] = [
  { href: "/mapa", label: "Ahora", icon: Radio },
  { href: "/horarios", label: "Horarios", icon: CalendarClock },
  { href: "/plan", label: "Mi Semana", icon: Star },
  { href: "/guia", label: "Guía", icon: BookOpen },
];

/** ¿El destino está activo para la ruta actual? */
export function esDestinoActivo(href: string, pathname: string): boolean {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}
