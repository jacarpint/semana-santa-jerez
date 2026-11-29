import { Church, House, Radio, Star, type LucideIcon } from "lucide-react";

export interface DestinoNav {
  href: string;
  label: string;
  icon: LucideIcon;
}

/**
 * Los cuatro destinos principales. Es la única lista: la cabecera de
 * escritorio, la barra inferior móvil y cualquier otro consumidor leen de
 * aquí, así añadir una sección no obliga a editar dos arrays.
 */
export const NAV_PRINCIPAL: readonly DestinoNav[] = [
  { href: "/", label: "Inicio", icon: House },
  { href: "/mapa", label: "En vivo", icon: Radio },
  { href: "/cofradias", label: "Hermandades", icon: Church },
  { href: "/plan", label: "Mi plan", icon: Star },
];

/** ¿El destino está activo para la ruta actual? */
export function esDestinoActivo(href: string, pathname: string): boolean {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}
