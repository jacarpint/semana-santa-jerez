import type { Punto, PuntoRecomendado, TipoPunto } from "../types";
import { lugar } from "./lugares";
import { PUNTOS_RECOMENDADOS } from "./recomendados";
import { SERVICIOS_2026 } from "./servicios-2026";
import { TEMPLOS_2026 } from "./templos-2026";

/**
 * Puntos de interés de la app.
 *
 * - Los 46 templos de salida se generan desde el programa oficial 2026
 *   (`templos-2026.ts`).
 * - Los servicios (sanitarios, desfibriladores, aseos, zonas PMR, puestos de
 *   comida y pasos de peatones) proceden del mapa municipal de Semana Santa
 *   (`servicios-2026.ts`, KML del Ayuntamiento de Jerez).
 * - El resto son puntos editoriales del centro.
 */

type PuntoSpec = {
  id: string;
  lugarId: string;
  tipo: TipoPunto;
  descripcion: string;
  icono?: string;
};

const SPECS: PuntoSpec[] = [
  {
    id: "p-catedral",
    lugarId: "catedral",
    tipo: "templo",
    descripcion:
      "Estación de penitencia de las cofradías en carrera oficial. La cuesta de acceso es el momento más solemne.",
    icono: "Church",
  },
  {
    id: "p-arenal",
    lugarId: "arenal",
    tipo: "plaza",
    descripcion:
      "Corazón de la carrera oficial y punto de entrada de los cortejos. Palcos, público y el revoloteo de los cirios.",
    icono: "Landmark",
  },
  {
    id: "p-larga",
    lugarId: "larga",
    tipo: "plaza",
    descripcion:
      "La recta más larga del recorrido. Ideal para ver el cortejo completo desfilar de frente y sin aglomeraciones.",
    icono: "Footprints",
  },
  {
    id: "p-alameda",
    lugarId: "alamedaCristina",
    tipo: "plaza",
    descripcion:
      "Alameda arbolada junto a Santo Domingo. Buen sitio para esperar la llegada de las cofradías del barrio de San Marcos.",
    icono: "Trees",
  },
  {
    id: "p-mamelon",
    lugarId: "mamelon",
    tipo: "plaza",
    descripcion:
      "Plaza amplia con bares de tapas. Paso de las cofradías del norte camino de la carrera oficial.",
    icono: "Coffee",
  },
  {
    id: "p-arroyo",
    lugarId: "arroyo",
    tipo: "plaza",
    descripcion:
      "Plaza de barrio con el ambiente más familiar de la semana. Muy recomendable para ver saetas de cerca.",
    icono: "Heart",
  },
  {
    id: "p-santiago",
    lugarId: "santiagoPlaza",
    tipo: "mirador",
    descripcion:
      "Frente a la iglesia de Santiago. Vistas del cortejo bajando por Calle Ancha entre los naranjos.",
    icono: "Eye",
  },
  {
    id: "p-yerba",
    lugarId: "yerba",
    tipo: "gastronomia",
    descripcion:
      "Plaza gastronómica a dos pasos de la carrera oficial: tapeo y paso de cortejos sin perder el sitio.",
    icono: "UtensilsCrossed",
  },
  {
    id: "p-belen",
    lugarId: "belen",
    tipo: "mirador",
    descripcion:
      "Recogidas y recogidas del barrio de San Lucas. Menos público y momentos de mucha intimidad.",
    icono: "Moon",
  },
  {
    id: "p-sanjuan",
    lugarId: "sanJuanPlaza",
    tipo: "plaza",
    descripcion:
      "Junto a la iglesia de San Juan de los Caballeros. Salida de cortejos y primer tramo del recorrido.",
    icono: "Church",
  },
  {
    id: "p-porvera",
    lugarId: "porvera",
    tipo: "plaza",
    descripcion:
      "Rampa tradicional de paso de las hermandades del barrio alto, con las calles engalanadas.",
    icono: "Mountain",
  },
  {
    id: "p-mercado",
    lugarId: "mercado",
    tipo: "gastronomia",
    descripcion:
      "Parada obligada para tapear entre cofradía y cofradía. Zona de bares con más oferta del centro.",
    icono: "UtensilsCrossed",
  },
  {
    id: "p-parking-alameda",
    lugarId: "alamedaCristina",
    tipo: "servicio",
    descripcion:
      "Aparcamiento recomendado de la zona norte del centro. Suele completarse a media tarde.",
    icono: "SquareParking",
  },
  {
    id: "p-parking-casinos",
    lugarId: "casinos",
    tipo: "servicio",
    descripcion:
      "Aparcamiento junto a la rotonda de los Casinos, a 8 minutos andando de la carrera oficial.",
    icono: "SquareParking",
  },
  {
    id: "p-taxi-arenal",
    lugarId: "arenal",
    tipo: "servicio",
    descripcion:
      "Parada de taxi de la Plaza del Arenal. Alternativa al coche durante los cortes de tráfico.",
    icono: "CarTaxiFront",
  },
];

const puntosEditoriales: Punto[] = SPECS.map((spec) => {
  const l = lugar(spec.lugarId);
  return {
    id: spec.id,
    nombre: l.nombre,
    tipo: spec.tipo,
    lat: l.lat,
    lon: l.lon,
    descripcion: spec.descripcion,
    icono: spec.icono,
  };
});

export const POINTS: Punto[] = [...puntosEditoriales, ...TEMPLOS_2026, ...SERVICIOS_2026];

/**
 * Pasos de peatones del mapa municipal. La carrera oficial permanece cortada
 * todo el día, pero se puede cruzar por estos puntos.
 */
export const PASOS_PEATONALES: Punto[] = SERVICIOS_2026.filter((punto) =>
  punto.nombre.toLowerCase().includes("paso de peatones"),
);

const pointsById = new Map(POINTS.map((p) => [p.id, p]));

export function getPoint(id: string): Punto {
  const found = pointsById.get(id);
  if (!found) throw new Error(`Punto desconocido: ${id}`);
  return found;
}

export { PUNTOS_RECOMENDADOS };

const recomendadosById = new Map(PUNTOS_RECOMENDADOS.map((r) => [r.id, r]));

export function getPuntoRecomendado(id: string): PuntoRecomendado {
  const found = recomendadosById.get(id);
  if (!found) throw new Error(`Punto recomendado desconocido: ${id}`);
  return found;
}

/** Recomendados por los que pasa una cofradía (calculado por proximidad). */
export function getRecomendadosDeCofradia(cofradiaId: string): PuntoRecomendado[] {
  return PUNTOS_RECOMENDADOS.filter((r) => r.cofradias.includes(cofradiaId));
}

/** Puntos de interés por tipo (para filtros de la guía). */
export function getPointsByTipo(tipo: TipoPunto): Punto[] {
  return POINTS.filter((p) => p.tipo === tipo);
}
