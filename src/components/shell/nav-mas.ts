import type { LucideIcon } from "lucide-react";
import {
  Accessibility,
  BookOpen,
  CalendarDays,
  Code2,
  Compass,
  Construction,
  House,
  Languages,
  MapPinned,
  MonitorPlay,
  Navigation,
  QrCode,
  Route,
  Stamp,
  Users,
} from "lucide-react";

export interface EnlaceHerramienta {
  href: string;
  label: string;
  icon: LucideIcon;
}

export interface GrupoHerramientas {
  titulo: string;
  enlaces: EnlaceHerramienta[];
}

/**
 * Funciones secundarias, agrupadas por intención. No son enlaces "perdidos":
 * cada grupo responde a una necesidad concreta fuera del núcleo (en vivo,
 * hermandades y mi plan).
 */
export const HERRAMIENTAS: GrupoHerramientas[] = [
  {
    titulo: "Para moverte",
    enlaces: [
      { href: "/rutas", label: "Rutas sin cortes", icon: Route },
      { href: "/llegar", label: "Cómo llegar", icon: Navigation },
    ],
  },
  {
    titulo: "En la calle",
    enlaces: [
      { href: "/cerca", label: "Cerca de mí", icon: MapPinned },
      { href: "/calle", label: "Mi calle", icon: House },
      { href: "/reportes", label: "Avisos de la calle", icon: Construction },
    ],
  },
  {
    titulo: "Ayuda y accesibilidad",
    enlaces: [
      { href: "/guia", label: "Guía práctica", icon: BookOpen },
      { href: "/accesible", label: "Accesibilidad", icon: Accessibility },
      { href: "/facil", label: "Lectura fácil", icon: Compass },
      { href: "/familia", label: "Guía para peques", icon: Users },
    ],
  },
  {
    titulo: "Comparte y guarda",
    enlaces: [
      { href: "/qr", label: "Carteles y QR", icon: QrCode },
      { href: "/pasaporte", label: "Pasaporte cofrade", icon: Stamp },
      { href: "/programa", label: "Programa imprimible", icon: CalendarDays },
    ],
  },
  {
    titulo: "Datos e idiomas",
    enlaces: [
      { href: "/api", label: "API y datos abiertos", icon: Code2 },
      { href: "/en", label: "English guide", icon: Languages },
      { href: "/fr", label: "Guide français", icon: Languages },
      { href: "/kiosco", label: "Modo kiosco", icon: MonitorPlay },
    ],
  },
] as const;
