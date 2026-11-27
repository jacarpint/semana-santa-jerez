/**
 * Rutas temáticas editoriales.
 *
 * Cada parada apunta a un punto recomendado existente; la página resuelve su
 * nombre, coordenadas y consejo desde `places.ts`. Los ids se validan en un
 * test para que un cambio en el catálogo no deje enlaces rotos.
 */

export type TemaRuta =
  | "carrera"
  | "barrios"
  | "gastronomia"
  | "fotografia"
  | "madrugada";

export type MomentoRuta = "tarde" | "noche" | "madrugada";

export interface ParadaRuta {
  recomendadoId: string;
  /** Consejo propio de esta ruta, además del editorial del punto. */
  nota: string;
}

export interface RutaTematica {
  id: string;
  nombre: string;
  resumen: string;
  descripcion: string;
  tema: TemaRuta;
  momento: MomentoRuta;
  duracionMin: number;
  distanciaKm: number;
  paradas: ParadaRuta[];
  consejo: string;
}

export const TEMAS: Record<TemaRuta, string> = {
  carrera: "Carrera oficial",
  barrios: "Barrios",
  gastronomia: "Gastronomía",
  fotografia: "Fotografía",
  madrugada: "Madrugada",
};

export const MOMENTOS: Record<MomentoRuta, string> = {
  tarde: "Tarde",
  noche: "Noche",
  madrugada: "Madrugada",
};

export const RUTAS_TEMATICAS: RutaTematica[] = [
  {
    id: "carrera-oficial",
    nombre: "La carrera oficial, paso a paso",
    resumen:
      "El eje que comparten casi todas las hermandades, desde el Arenal hasta la Catedral.",
    descripcion:
      "Un recorrido para entender la Semana Santa de Jerez: primero el ambiente del Arenal y la Alameda, después la recta de Calle Larga y, al final, la estación de penitencia frente a la Catedral. Es la ruta más concurrida; ve con tiempo y elige un lado de la acera.",
    tema: "carrera",
    momento: "tarde",
    duracionMin: 90,
    distanciaKm: 1.4,
    paradas: [
      {
        recomendadoId: "r-alameda",
        nota: "Empieza en la Alameda Cristina, el punto más tranquilo de la tarde.",
      },
      {
        recomendadoId: "r-arenal",
        nota: "Sigue hasta el Arenal para ver entrar los cortejos en la carrera oficial.",
      },
      {
        recomendadoId: "r-larga",
        nota: "La recta de Calle Larga permite ver el cortejo completo de frente.",
      },
      {
        recomendadoId: "r-catedral",
        nota: "Termina en la Catedral, el momento de la estación de penitencia.",
      },
    ],
    consejo:
      "La carrera oficial está cortada todo el día: cruza solo por los pasos de peatones habilitados y no invadas los palcos.",
  },
  {
    id: "barrios-con-solera",
    nombre: "Barrios con solera",
    resumen:
      "Santiago, el Arroyo y San Lucas: el Jerez de las plazas pequeñas y las saetas desde los balcones.",
    descripcion:
      "Una ruta para salir del circuito más masificado y ver cómo trabajan los barrios. La plaza de Santiago y el Arroyo tienen el paso muy cerca; San Lucas guarda las recogidas más íntimas de la madrugada. Si vas con prisa, haz solo los dos primeros tramos.",
    tema: "barrios",
    momento: "tarde",
    duracionMin: 120,
    distanciaKm: 2.6,
    paradas: [
      {
        recomendadoId: "r-santiago",
        nota: "Sube por Calle Ancha y colócate en el lateral de la plaza.",
      },
      {
        recomendadoId: "r-arroyo",
        nota: "En el Arroyo el cortejo pasa muy cerca; respeta el hueco de los balcones.",
      },
      {
        recomendadoId: "r-belen",
        nota: "Si aguantas hasta la madrugada, San Lucas es otro Jerez.",
      },
      {
        recomendadoId: "r-porvera",
        nota: "La rampa de Porvera es el punto donde más se luce el costalero.",
      },
    ],
    consejo:
      "Los barrios se recorren sin prisa y con calzado cómodo; muchas aceras son estrechas y hay que dejar paso al cortejo.",
  },
  {
    id: "tapeo-entre-pasos",
    nombre: "Tapeo entre pasos",
    resumen:
      "Una ruta de bares con terraza y cortejos a pocos metros, pensada para hacer por la tarde.",
    descripcion:
      "La Calle de la Yerba es el mejor ejemplo de cómo se vive la Semana Santa en Jerez: una barra, una terraza y el cortejo asomando por la esquina. Desde allí se baja al Arenal y se termina en Larga. Ideal para ir en grupo y alternar una parada con la siguiente.",
    tema: "gastronomia",
    momento: "tarde",
    duracionMin: 120,
    distanciaKm: 1.2,
    paradas: [
      {
        recomendadoId: "r-yerba",
        nota: "Empieza por la Yerba; hay terrazas con el cortejo a pocos metros.",
      },
      {
        recomendadoId: "r-arenal",
        nota: "Baja al Arenal para el cambio de ambiente y la entrada en carrera.",
      },
      {
        recomendadoId: "r-larga",
        nota: "Termina en Larga, con bares abiertos hasta el paso del último cortejo.",
      },
    ],
    consejo:
      "No te confíes con la última ronda: los cortes de calle cambian y el cortejo siempre tiene prioridad.",
  },
  {
    id: "fotografia",
    nombre: "Fotografía y miradores",
    resumen:
      "Plazas amplias, rampas y la cuesta de la Catedral para buscar luz y encuadres distintos.",
    descripcion:
      "Tres paradas con carácter para quien quiere algo más que una foto de móvil: la plaza del Mamelón, la rampa de Porvera y la subida a la Catedral. La luz de la tarde y las farolas de la noche cambian por completo el mismo paso.",
    tema: "fotografia",
    momento: "noche",
    duracionMin: 75,
    distanciaKm: 1.1,
    paradas: [
      {
        recomendadoId: "r-mamelon",
        nota: "Plaza amplia para planos generales y para refugiarte si llueve.",
      },
      {
        recomendadoId: "r-porvera",
        nota: "La rampa da profundidad y tensión al paso de los costaleros.",
      },
      {
        recomendadoId: "r-catedral",
        nota: "La cuesta de la Catedral es el encuadre más reconocible de la carrera.",
      },
    ],
    consejo:
      "No uses flash a contraluz de los cirios y no bloquees el paso; si llevas trípode, ocupa el borde de la acera.",
  },
  {
    id: "madrugada",
    nombre: "La madrugada y las recogidas",
    resumen:
      "San Lucas, Santiago y el Arroyo cuando la ciudad baja el volumen y el cortejo vuelve a casa.",
    descripcion:
      "La madrugada del Jueves al Viernes Santo tiene otro ritmo: menos público, más silencio y recogidas que se viven de cerca. Esta ruta empieza en San Lucas, sube a Santiago y termina en el Arroyo. Si vas solo, avisa a alguien y vuelve por calles iluminadas.",
    tema: "madrugada",
    momento: "madrugada",
    duracionMin: 120,
    distanciaKm: 2.2,
    paradas: [
      {
        recomendadoId: "r-belen",
        nota: "San Lucas es el punto de las recogidas íntimas; llega antes de que cierre el cerco.",
      },
      {
        recomendadoId: "r-santiago",
        nota: "La plaza de Santiago a esas horas es otro mundo, con el cortejo casi en silencio.",
      },
      {
        recomendadoId: "r-arroyo",
        nota: "Termina en el Arroyo y comprueba la hora del último encierro.",
      },
    ],
    consejo:
      "De madrugada hay menos transporte y bares abiertos: planifica la vuelta y no cruces por donde no veas salida.",
  },
];
