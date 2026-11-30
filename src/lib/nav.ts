import { CalendarClock, Radio, Star, type LucideIcon } from "lucide-react";

export interface DestinoNav {
  href: string;
  label: string;
  icon: LucideIcon;
}

/**
 * Tres destinos, una sola fuente de verdad. El seguimiento en vivo manda; los
 * horarios son el segundo destino y «Mi plan» guarda lo que sigue el usuario.
 * La portada queda como entrada de marca/SEO, enlazada desde el logotipo, y el
 * resto de secciones viven en el menú de herramientas.
 */
export const NAV_PRINCIPAL: readonly DestinoNav[] = [
  { href: "/mapa", label: "En vivo", icon: Radio },
  { href: "/horarios", label: "Horarios", icon: CalendarClock },
  { href: "/plan", label: "Mi plan", icon: Star },
];

/** ¿El destino está activo para la ruta actual? */
export function esDestinoActivo(href: string, pathname: string): boolean {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}
