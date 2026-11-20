import type { Punto, PuntoRecomendado, TipoPunto } from "../types";
import { lugar } from "./lugares";

type PuntoSpec = {
  id: string;
  lugarId: string;
  tipo: TipoPunto;
  descripcion: string;
  icono?: string;
};

const SPECS: PuntoSpec[] = [
  // --- Templos donde salen las hermandades --------------------------------
  {
    id: "p-templo-san-miguel",
    lugarId: "sanMiguel",
    tipo: "templo",
    descripcion: "Templo de salida de La Borriquita y La Soledad, en el barrio de San Miguel.",
    icono: "Church",
  },
  {
    id: "p-templo-san-dionisio",
    lugarId: "sanDionisio",
    tipo: "templo",
    descripcion: "Sede de la Sagrada Cena, junto a la Plaza de la Asunción.",
    icono: "Church",
  },
  {
    id: "p-templo-san-mateo",
    lugarId: "sanMateo",
    tipo: "templo",
    descripcion: "Templo de La Paz, en lo alto del barrio de San Mateo.",
    icono: "Church",
  },
  {
    id: "p-templo-santiago",
    lugarId: "santiago",
    tipo: "templo",
    descripcion: "Templo de La Yedra, presidiendo la plaza del barrio de Santiago.",
    icono: "Church",
  },
  {
    id: "p-templo-san-juan",
    lugarId: "sanJuan",
    tipo: "templo",
    descripcion: "Templo de La Coronación, en el barrio de San Juan de los Caballeros.",
    icono: "Church",
  },
  {
    id: "p-templo-victoria",
    lugarId: "victoria",
    tipo: "templo",
    descripcion: "Templo del Prendimiento, en la calle Ponce.",
    icono: "Church",
  },
  {
    id: "p-templo-san-marcos",
    lugarId: "sanMarcos",
    tipo: "templo",
    descripcion: "Templo del Nazareno, una de las salidas más multitudinarias de la semana.",
    icono: "Church",
  },
  {
    id: "p-templo-san-lucas",
    lugarId: "sanLucas",
    tipo: "templo",
    descripcion: "Templo de la Amargura, en el barrio de San Lucas.",
    icono: "Church",
  },
  {
    id: "p-templo-santo-domingo",
    lugarId: "santoDomingo",
    tipo: "templo",
    descripcion: "Templo del Despojado, junto a la Alameda Cristina.",
    icono: "Church",
  },
  {
    id: "p-templo-merced",
    lugarId: "merced",
    tipo: "templo",
    descripcion: "Basílica de la Merced, salida de La Esperanza la noche del Sábado Santo.",
    icono: "Church",
  },
  {
    id: "p-templo-san-pedro",
    lugarId: "sanPedro",
    tipo: "templo",
    descripcion: "Parroquia de San Pedro, salida del Resucitado el Domingo de Resurrección.",
    icono: "Church",
  },
  {
    id: "p-catedral",
    lugarId: "catedral",
    tipo: "templo",
    descripcion:
      "Estación de penitencia de todas las cofradías en carrera oficial. La cuesta de acceso es el momento más solemne de la noche.",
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
      "Recogidas y encierros del barrio de San Lucas. Menos público y momentos de mucha intimidad.",
    icono: "Moon",
  },
  {
    id: "p-sanjuan",
    lugarId: "sanJuanPlaza",
    tipo: "templo",
    descripcion:
      "Junto a la iglesia de San Juan de los Caballeros. Salida del templo y primer tramo del cortejo.",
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
  {
    id: "p-sanitaria",
    lugarId: "jerezCentro",
    tipo: "servicio",
    descripcion:
      "Punto de asistencia sanitaria del dispositivo municipal (ubicación orientativa de demostración).",
    icono: "Cross",
  },
];

export const POINTS: Punto[] = SPECS.map((spec) => {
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

const pointsById = new Map(POINTS.map((p) => [p.id, p]));

export function getPoint(id: string): Punto {
  const found = pointsById.get(id);
  if (!found) throw new Error(`Punto desconocido: ${id}`);
  return found;
}

type RecomendadoSpec = {
  id: string;
  pointId: string;
  cofradias: string[];
  porque: string;
  consejo: string;
  aforo: PuntoRecomendado["aforo"];
};

const RECOMENDADOS: RecomendadoSpec[] = [
  {
    id: "r-catedral",
    pointId: "p-catedral",
    cofradias: ["la-borriquita", "sagrada-cena", "el-nazareno", "la-soledad", "el-resucitado"],
    porque:
      "La estación de penitencia frente a la Catedral es el momento culminante: el paso se detiene y suenan las marchas.",
    consejo:
      "Llega con una hora de antelación y colócate en la cuesta. Después de la estación el cortejo desciende hacia la Plaza de la Encarnación.",
    aforo: "alto",
  },
  {
    id: "r-arenal",
    pointId: "p-arenal",
    cofradias: ["sagrada-cena", "la-paz", "la-coronacion", "el-despojado"],
    porque:
      "El Arco del Arenal es la puerta de entrada a la carrera oficial: el cortejo se recoge antes de entrar y el público aprieta.",
    consejo:
      "Para ver los pasos de frente, sitúate en el lateral de Consistorio. Los niños ven mejor desde las jardineras.",
    aforo: "alto",
  },
  {
    id: "r-larga",
    pointId: "p-larga",
    cofradias: ["la-borriquita", "la-yedra", "el-nazareno", "la-esperanza"],
    porque:
      "Una recta larga permite ver el cortejo completo, con los pasos meciéndose al compás de la banda.",
    consejo:
      "Busca un hueco en la acera izquierda según se sube: hay menos aglomeración y las fotos salen a contraluz de las farolas.",
    aforo: "alto",
  },
  {
    id: "r-arroyo",
    pointId: "p-arroyo",
    cofradias: ["la-amargura", "la-soledad"],
    porque:
      "Plaza de barrio con el paso muy cerca y saetas improvisadas desde los balcones. El Jerez más auténtico.",
    consejo:
      "Es un buen punto para quien busque silencio y no masificación. Respeta el silencio durante las saetas.",
    aforo: "bajo",
  },
  {
    id: "r-santiago",
    pointId: "p-santiago",
    cofradias: ["la-yedra", "la-coronacion"],
    porque:
      "Desde la plaza de Santiago se ve bajar el cortejo por Calle Ancha entre naranjos, un plano muy fotogénico.",
    consejo:
      "Sube por la Cuesta de Santiago antes de las 20:00; después la calle se corta al paso del cortejo.",
    aforo: "medio",
  },
  {
    id: "r-belen",
    pointId: "p-belen",
    cofradias: ["la-amargura", "la-soledad"],
    porque:
      "Las recogidas de madrugada en San Lucas son de los momentos más íntimos de la semana.",
    consejo:
      "Si vas a la madrugada, lleva abrigo: la plaza se queda fría y húmeda. El encierro se ve desde la calle Santa María.",
    aforo: "bajo",
  },
  {
    id: "r-yerba",
    pointId: "p-yerba",
    cofradias: ["sagrada-cena", "la-paz", "el-prendimiento"],
    porque:
      "Combinación perfecta de tapeo y desfile: bares con terraza y el cortejo pasando a pocos metros.",
    consejo:
      "Reserva mesa con antelación o pide en barra temprano. A partir de las 21:00 es difícil moverse por la plaza.",
    aforo: "medio",
  },
  {
    id: "r-mamelon",
    pointId: "p-mamelon",
    cofradias: ["la-borriquita", "la-esperanza", "el-resucitado"],
    porque:
      "Plaza espaciosa del barrio alto, buen punto para ver cortejos de día y refugiarse si llueve.",
    consejo:
      "Ideal con niños: hay espacio, bancos y bares con aseos. El paso de la Esperanza por aquí es muy lucido.",
    aforo: "medio",
  },
  {
    id: "r-porvera",
    pointId: "p-porvera",
    cofradias: ["el-nazareno", "la-esperanza", "la-yedra"],
    porque:
      "La rampa de Porvera obliga a los costaleros a apretar: el paso se mece y la banda redobla.",
    consejo:
      "Sitúate en la parte baja de la rampa para ver el esfuerzo de los costaleros de frente.",
    aforo: "bajo",
  },
  {
    id: "r-alameda",
    pointId: "p-alameda",
    cofradias: ["el-despojado", "el-prendimiento"],
    porque:
      "Alameda arbolada con las cofradías del barrio de San Marcos y Santo Domingo. Ambiente tranquilo de tarde.",
    consejo:
      "Buen sitio para ver la salida de las cofradías y luego bajar andando a la carrera oficial en 10 minutos.",
    aforo: "medio",
  },
];

export const PUNTOS_RECOMENDADOS: PuntoRecomendado[] = RECOMENDADOS;

const recomendadosById = new Map(PUNTOS_RECOMENDADOS.map((r) => [r.id, r]));

export function getPuntoRecomendado(id: string): PuntoRecomendado {
  const found = recomendadosById.get(id);
  if (!found) throw new Error(`Punto recomendado desconocido: ${id}`);
  return found;
}

/** Recomendados para una cofradía concreta. */
export function getRecomendadosDeCofradia(cofradiaId: string): PuntoRecomendado[] {
  return PUNTOS_RECOMENDADOS.filter((r) => r.cofradias.includes(cofradiaId));
}

/** Puntos de interés por tipo (para filtros de la guía). */
export function getPointsByTipo(tipo: TipoPunto): Punto[] {
  return POINTS.filter((p) => p.tipo === tipo);
}
