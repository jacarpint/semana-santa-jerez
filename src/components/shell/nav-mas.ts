import type { LucideIcon } from "lucide-react";
import {
  Accessibility,
  BookOpen,
  CalendarDays,
  CloudRain,
  Languages,
  MapPinned,
  Route,
  ScrollText,
} from "lucide-react";

export interface EnlaceHerramienta {
  href: string;
  label: string;
  descripcion: string;
  icon: LucideIcon;
}

export interface GrupoHerramientas {
  titulo: string;
  enlaces: EnlaceHerramienta[];
}

/**
 * Navegación secundaria. Todo lo que no es seguir la Semana Santa en directo
 * vive aquí, en un único menú y agrupado por intención: planificar la salida,
 * entender la calle y leer la app en otro idioma.
 */
export const HERRAMIENTAS: GrupoHerramientas[] = [
  {
    titulo: "Para moverte",
    enlaces: [
      {
        href: "/rutas",
        label: "Rutas sin cortes",
        descripcion: "Ir andando sin topar con los cortejos",
        icon: Route,
      },
      {
        href: "/programa",
        label: "Programa de mano",
        descripcion: "Horarios de toda la semana",
        icon: CalendarDays,
      },
      {
        href: "/plano",
        label: "Plano imprimible",
        descripcion: "Carrera, servicios y pasos de peatones",
        icon: MapPinned,
      },
      {
        href: "/rutas/tematicas",
        label: "Rutas temáticas",
        descripcion: "Cinco recorridos comentados",
        icon: Route,
      },
    ],
  },
  {
    titulo: "Para entenderla",
    enlaces: [
      {
        href: "/guia",
        label: "Guía práctica",
        descripcion: "Cómo llegar, dónde colocarte y qué esperar",
        icon: BookOpen,
      },
      {
        href: "/meteo",
        label: "Lluvia y viento",
        descripcion: "Nowcast, radar y avisos de lluvia",
        icon: CloudRain,
      },
      {
        href: "/accesible",
        label: "Accesibilidad",
        descripcion: "Zonas PMR, lectura y tema de día",
        icon: Accessibility,
      },
    ],
  },
  {
    titulo: "Si vienes de fuera",
    enlaces: [
      {
        href: "/en",
        label: "English guide",
        descripcion: "Holy Week in Jerez",
        icon: Languages,
      },
      {
        href: "/fr",
        label: "Guide français",
        descripcion: "La Semaine Sainte à Jerez",
        icon: Languages,
      },
    ],
  },
  {
    titulo: "Transparencia",
    enlaces: [
      {
        href: "/creditos",
        label: "Créditos y licencias",
        descripcion: "Fotos, autoría y fuentes",
        icon: ScrollText,
      },
    ],
  },
] as const;
