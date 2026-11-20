import type { Cofradia, DayId, Horario, Paso } from "../types";
import { DAY_ORDER } from "../demo-clock";
import { construirRecorrido, type RutaSpec } from "./route-builder";

/**
 * Hermandades de la Semana Santa de Jerez (DEMOSTRACIÓN).
 *
 * Los nombres de las corporaciones y de sus titulares se inspiran en la
 * Semana Santa jerezana, pero los horarios, recorridos, cifras de hermanos,
 * autores y textos son DATOS DE DEMOSTRACIÓN: no proceden del Consejo Local
 * de Hermandades y deben validarse antes de cualquier uso público.
 */

interface CofradiaSpec {
  id: string;
  slug: string;
  nombre: string;
  nombreCorto: string;
  dia: DayId;
  templo: string;
  temploId: string;
  colores: Cofradia["colores"];
  hermanos: number;
  nazarenos: number;
  pasos: Paso[];
  horario: Horario;
  ruta: RutaSpec;
  historia: string;
  curiosidades: string[];
  puntosRecomendados: string[];
  emblema: string;
}

const SPECS: CofradiaSpec[] = [
  {
    id: "la-borriquita",
    slug: "la-borriquita",
    nombre: "Hermandad de la Entrada de Jesús en Jerusalén",
    nombreCorto: "La Borriquita",
    dia: "domingo-ramos",
    templo: "Iglesia de San Miguel",
    temploId: "p-templo-san-miguel",
    colores: { tunica: "#f3efe4", capirote: "#7fb3d5", acento: "#d4af37" },
    hermanos: 1100,
    nazarenos: 420,
    pasos: [
      {
        id: "borriquita-misterio",
        nombre: "Jesús de la Entrada en Jerusalén",
        tipo: "misterio",
        autor: "Taller de los Roldán (demo)",
        año: 1765,
        descripcion:
          "Misterio de la borriquita con el Señor sobre la burra y el pueblo extendiendo palmas y mantos a su paso.",
      },
    ],
    horario: { salida: "16:30", carreraInicio: "18:00", carreraFin: "18:45", encierro: "21:00" },
    ruta: {
      salida: "sanMiguel",
      ida: ["sanMiguel", "santaClara", "caballeros", "progreso", "asuncion", "yerba", "arenal"],
      carrera: ["arenal", "consistorio", "encarnacion"],
      vuelta: [
        "encarnacion",
        "belen",
        "plazaSanLucas",
        "arroyo",
        "sanJuanPlaza",
        "ancha",
        "santiagoPlaza",
        "ponce",
        "sanJuan",
        "santaClara",
        "sanMiguel",
      ],
    },
    historia:
      "La hermandad abre la Semana Santa jerezana desde el barrio de San Miguel, con el cortejo de palmas y olivos que recuerda la entrada triunfal en Jerusalén. Es una de las cofradías con más niños entre sus nazarenos.",
    curiosidades: [
      "Los niños nazarenos estrenan túnica blanca y capirote celeste cada Domingo de Ramos.",
      "El paso va precedido por un ángel que guía el cortejo, uno de los momentos más aplaudidos de la tarde.",
    ],
    puntosRecomendados: ["r-mamelon", "r-larga"],
    emblema: "🌿",
  },
  {
    id: "sagrada-cena",
    slug: "sagrada-cena",
    nombre: "Hermandad Sacramental de la Sagrada Cena",
    nombreCorto: "La Sagrada Cena",
    dia: "domingo-ramos",
    templo: "Iglesia de San Dionisio",
    temploId: "p-templo-san-dionisio",
    colores: { tunica: "#5b2a86", capirote: "#4a2270", acento: "#d4af37" },
    hermanos: 850,
    nazarenos: 320,
    pasos: [
      {
        id: "cena-cristo",
        nombre: "Jesús de la Sagrada Cena",
        tipo: "misterio",
        autor: "Anónimo, siglo XVIII (demo)",
        año: 1730,
        descripcion:
          "Misterio de la institución de la Eucaristía, con el Señor y los apóstoles alrededor de la mesa.",
      },
      {
        id: "cena-virgen",
        nombre: "Nuestra Señora del Amparo",
        tipo: "palio",
        autor: "Anónimo, siglo XIX (demo)",
        año: 1840,
        descripcion: "Palio de besamanos con corona procesional y manto bordado en oro.",
      },
    ],
    horario: { salida: "18:15", carreraInicio: "20:00", carreraFin: "20:45", encierro: "23:15" },
    ruta: {
      salida: "sanDionisio",
      ida: ["sanDionisio", "asuncion", "yerba", "arenal"],
      carrera: ["arenal", "consistorio", "encarnacion"],
      vuelta: ["encarnacion", "belen", "plazaSanLucas", "arroyo", "sanJuanPlaza", "asuncion", "sanDionisio"],
    },
    historia:
      "Hermandad sacramental que cierra el Domingo de Ramos con un cortejo muy cuidado en el centro. Su misterio de la Cena es una de las composiciones más completas de la tarde.",
    curiosidades: [
      "El palio del Amparo estrena cada año un nuevo bordado en el faldón frontal.",
      "El cortejo recuperó la antigua insignia de la Sagrada Forma a comienzos del siglo XXI.",
    ],
    puntosRecomendados: ["r-catedral", "r-yerba"],
    emblema: "🍞",
  },
  {
    id: "la-paz",
    slug: "la-paz",
    nombre: "Hermandad de Nuestro Padre Jesús de la Paz",
    nombreCorto: "La Paz",
    dia: "lunes-santo",
    templo: "Iglesia de San Mateo",
    temploId: "p-templo-san-mateo",
    colores: { tunica: "#f3efe4", capirote: "#6a3d9a", acento: "#7a2a2a" },
    hermanos: 1250,
    nazarenos: 480,
    pasos: [
      {
        id: "paz-cristo",
        nombre: "Nuestro Padre Jesús de la Paz",
        tipo: "cristo",
        autor: "Anónimo, siglo XVIII (demo)",
        año: 1760,
        descripcion: "Cristo de la paz con la cruz camino del Calvario, de gran devoción popular.",
      },
      {
        id: "paz-virgen",
        nombre: "Nuestra Señora de la Paz y Esperanza",
        tipo: "palio",
        autor: "Anónimo, siglo XIX (demo)",
        año: 1866,
        descripcion: "Palio de la Paz, con manto verde y bordados en oro.",
      },
    ],
    horario: { salida: "19:30", carreraInicio: "21:15", carreraFin: "22:00", encierro: "00:45" },
    ruta: {
      salida: "sanMateo",
      ida: ["sanMateo", "plazaSanMateo", "porvera", "mamelon", "alamedaCristina", "larga", "cruceLarga", "casinos", "arenal"],
      carrera: ["arenal", "consistorio", "encarnacion"],
      vuelta: ["encarnacion", "belen", "plazaSanLucas", "arroyo", "sanJuanPlaza", "plazaSanAgustin", "porvera", "sanMateo"],
    },
    historia:
      "Una de las cofradías más numerosas del Lunes Santo, que baja desde San Mateo por Porvera hasta la carrera oficial. La cuadrilla de costaleros del Cristo es una de las más reconocidas de Jerez.",
    curiosidades: [
      "El recorrido de bajada por Porvera se ha convertido en uno de los tapices humanos más concurridos.",
      "El manto de la Virgen se bordó sobre terciopelo verde regalado por los vecinos del barrio.",
    ],
    puntosRecomendados: ["r-porvera", "r-arenal"],
    emblema: "🕊️",
  },
  {
    id: "la-yedra",
    slug: "la-yedra",
    nombre: "Hermandad de la Yedra",
    nombreCorto: "La Yedra",
    dia: "martes-santo",
    templo: "Iglesia de Santiago",
    temploId: "p-templo-santiago",
    colores: { tunica: "#2e6b4f", capirote: "#245741", acento: "#d4af37" },
    hermanos: 900,
    nazarenos: 360,
    pasos: [
      {
        id: "yedra-cristo",
        nombre: "Santísimo Cristo de la Yedra",
        tipo: "cristo",
        autor: "Anónimo, siglo XVII (demo)",
        año: 1685,
        descripcion: "Crucificado de gran carga devocional del barrio de Santiago.",
      },
      {
        id: "yedra-virgen",
        nombre: "Nuestra Señora de la Esperanza",
        tipo: "palio",
        autor: "Anónimo, siglo XVIII (demo)",
        año: 1725,
        descripcion: "Palio de la Esperanza del barrio de Santiago, con manto de terciopelo verde.",
      },
    ],
    horario: { salida: "19:00", carreraInicio: "20:30", carreraFin: "21:15", encierro: "23:45" },
    ruta: {
      salida: "santiago",
      ida: ["santiago", "sanJuan", "ancha", "sanJuanPlaza", "asuncion", "yerba", "arenal"],
      carrera: ["arenal", "consistorio", "encarnacion"],
      vuelta: ["encarnacion", "belen", "plazaSanLucas", "arroyo", "sanJuanPlaza", "ancha", "santiago"],
    },
    historia:
      "La cofradía del Martes Santo baja desde Santiago por la Calle Ancha, uno de los itinerarios más fotografiados de la semana. Su cortejo recupera el silencio de los barrios altos.",
    curiosidades: [
      "La bajada por Calle Ancha entre naranjos se hace sin banda, solo con el sonido de los cirios.",
      "El nombre de la hermandad procede de la yedra que cubría la fachada del antiguo templo.",
    ],
    puntosRecomendados: ["r-santiago", "r-larga"],
    emblema: "🌿",
  },
  {
    id: "la-coronacion",
    slug: "la-coronacion",
    nombre: "Hermandad de la Coronación de Espinas",
    nombreCorto: "La Coronación",
    dia: "miercoles-santo",
    templo: "Iglesia de San Juan de los Caballeros",
    temploId: "p-templo-san-juan",
    colores: { tunica: "#5b2a86", capirote: "#5b2a86", acento: "#f3efe4" },
    hermanos: 700,
    nazarenos: 280,
    pasos: [
      {
        id: "coronacion-cristo",
        nombre: "Jesús de la Coronación de Espinas",
        tipo: "cristo",
        autor: "Anónimo, siglo XVIII (demo)",
        año: 1750,
        descripcion: "Cristo sentado con la corona de espinas, en actitud de profunda serenidad.",
      },
      {
        id: "coronacion-virgen",
        nombre: "Nuestra Señora de la Salud",
        tipo: "palio",
        autor: "Anónimo, siglo XX (demo)",
        año: 1948,
        descripcion: "Palio de la Salud, de líneas sencillas y gran elegancia.",
      },
    ],
    horario: { salida: "19:45", carreraInicio: "21:30", carreraFin: "22:15", encierro: "01:00" },
    ruta: {
      salida: "sanJuan",
      ida: ["sanJuan", "sanJuanPlaza", "ancha", "asuncion", "yerba", "arenal"],
      carrera: ["arenal", "consistorio", "encarnacion"],
      vuelta: ["encarnacion", "belen", "plazaSanLucas", "arroyo", "sanJuanPlaza", "sanJuan"],
    },
    historia:
      "El Miércoles Santo jerezano se llena de palmas y penitencia con esta cofradía de San Juan, que recorre el centro histórico con un cortejo sobrio y muy ordenado.",
    curiosidades: [
      "Es la hermandad que más temprano monta el palco de la carrera oficial en la Cuesta de la Encarnación.",
      "Su banda de cornetas y tambores acompaña al Cristo desde hace más de cincuenta años.",
    ],
    puntosRecomendados: ["r-santiago", "r-arroyo"],
    emblema: "👑",
  },
  {
    id: "el-prendimiento",
    slug: "el-prendimiento",
    nombre: "Hermandad del Prendimiento",
    nombreCorto: "El Prendimiento",
    dia: "jueves-santo",
    templo: "Iglesia de la Victoria",
    temploId: "p-templo-victoria",
    colores: { tunica: "#7a2a2a", capirote: "#7a2a2a", acento: "#d4af37" },
    hermanos: 650,
    nazarenos: 260,
    pasos: [
      {
        id: "prendimiento-cristo",
        nombre: "Jesús del Prendimiento",
        tipo: "misterio",
        autor: "Anónimo, siglo XVIII (demo)",
        año: 1775,
        descripcion: "Misterio del prendimiento en el huerto, con la figura de Judas y los sayones.",
      },
      {
        id: "prendimiento-virgen",
        nombre: "Nuestra Señora del Desamparo",
        tipo: "palio",
        autor: "Anónimo, siglo XIX (demo)",
        año: 1880,
        descripcion: "Palio del Desamparo, con manto de terciopelo granate.",
      },
    ],
    horario: { salida: "18:30", carreraInicio: "20:15", carreraFin: "21:00", encierro: "23:45" },
    ruta: {
      salida: "victoria",
      ida: ["victoria", "ponce", "sanJuanPlaza", "ancha", "asuncion", "yerba", "arenal"],
      carrera: ["arenal", "consistorio", "encarnacion"],
      vuelta: ["encarnacion", "belen", "plazaSanLucas", "arroyo", "sanJuanPlaza", "ancha", "ponce", "victoria"],
    },
    historia:
      "Abre la tarde del Jueves Santo con un misterio de gran fuerza expresiva. El cortejo sale de la Victoria y desciende al centro por las calles del barrio de San Juan.",
    curiosidades: [
      "El misterio incorpora una imagen secundaria de un olivo centenario tallado en madera.",
      "La cofradía mantiene la tradición de repartir estampas a los niños del barrio durante el recorrido.",
    ],
    puntosRecomendados: ["r-alameda", "r-yerba"],
    emblema: "⚔️",
  },
  {
    id: "el-nazareno",
    slug: "el-nazareno",
    nombre: "Hermandad de Jesús Nazareno",
    nombreCorto: "El Nazareno",
    dia: "jueves-santo",
    templo: "Iglesia de San Marcos",
    temploId: "p-templo-san-marcos",
    colores: { tunica: "#5b2a86", capirote: "#5b2a86", acento: "#d4af37" },
    hermanos: 2200,
    nazarenos: 700,
    pasos: [
      {
        id: "nazareno-cristo",
        nombre: "Jesús Nazareno",
        tipo: "cristo",
        autor: "Anónimo, siglo XVII (demo)",
        año: 1665,
        descripcion:
          "Imagen de gran devoción en Jerez, con la cruz a cuestas y la mirada al pueblo. Es el paso más esperado de la madrugada.",
      },
      {
        id: "nazareno-virgen",
        nombre: "Nuestra Señora de los Dolores",
        tipo: "palio",
        autor: "Anónimo, siglo XVIII (demo)",
        año: 1740,
        descripcion: "Palio de los Dolores, con manto bordado y corona de orfebrería.",
      },
    ],
    horario: { salida: "23:00", carreraInicio: "00:40", carreraFin: "01:25", encierro: "04:00" },
    ruta: {
      salida: "sanMarcos",
      ida: ["sanMarcos", "mesones", "larga", "cruceLarga", "casinos", "arenal"],
      carrera: ["arenal", "consistorio", "encarnacion"],
      vuelta: ["encarnacion", "belen", "plazaSanLucas", "arroyo", "sanJuanPlaza", "asuncion", "progreso", "sanMarcos"],
    },
    historia:
      "La hermandad más numerosa de la Semana Santa de Jerez. Su salida a medianoche y la entrada en la Catedral congregan a miles de personas en el centro.",
    curiosidades: [
      "El cortejo supera las dos mil quinientas personas entre nazarenos, acólitos y banda.",
      "La entrada del Nazareno en la Catedral se retransmite en directo y es uno de los momentos más vistos del año.",
    ],
    puntosRecomendados: ["r-catedral", "r-larga", "r-porvera"],
    emblema: "✝️",
  },
  {
    id: "la-amargura",
    slug: "la-amargura",
    nombre: "Hermandad de la Amargura",
    nombreCorto: "La Amargura",
    dia: "madrugada",
    templo: "Iglesia de San Lucas",
    temploId: "p-templo-san-lucas",
    colores: { tunica: "#1c1a24", capirote: "#1c1a24", acento: "#cfd3dc" },
    hermanos: 550,
    nazarenos: 220,
    pasos: [
      {
        id: "amargura-cristo",
        nombre: "Santísimo Cristo de la Amargura",
        tipo: "cristo",
        autor: "Anónimo, siglo XVII (demo)",
        año: 1690,
        descripcion: "Crucificado de la madrugada, de gran recogimiento y devoción.",
      },
      {
        id: "amargura-virgen",
        nombre: "Nuestra Señora de la Amargura",
        tipo: "palio",
        autor: "Anónimo, siglo XIX (demo)",
        año: 1850,
        descripcion: "Palio negro de la Amargura, con manto de terciopelo y bordados en plata.",
      },
    ],
    horario: { salida: "01:30", carreraInicio: "03:00", carreraFin: "03:40", encierro: "06:00" },
    ruta: {
      salida: "sanLucas",
      ida: ["sanLucas", "plazaSanLucas", "arroyo", "sanJuanPlaza", "asuncion", "yerba", "arenal"],
      carrera: ["arenal", "consistorio", "encarnacion"],
      vuelta: ["encarnacion", "belen", "sanLucas"],
    },
    historia:
      "Es la cofradía del silencio y la madrugada. Su cortejo negro recorre el centro cuando las calles ya están vacías y solo se oyen los cirios y las saetas.",
    curiosidades: [
      "La hermandad pide silencio absoluto a su paso y no lleva banda, solo tambor destemplado.",
      "El encierro en San Lucas, al amanecer, reúne a los vecinos del barrio en la plaza.",
    ],
    puntosRecomendados: ["r-belen", "r-arroyo"],
    emblema: "🌑",
  },
  {
    id: "el-despojado",
    slug: "el-despojado",
    nombre: "Hermandad del Santo Despojado",
    nombreCorto: "El Despojado",
    dia: "viernes-santo",
    templo: "Iglesia de Santo Domingo",
    temploId: "p-templo-santo-domingo",
    colores: { tunica: "#f3efe4", capirote: "#7a2a2a", acento: "#d4af37" },
    hermanos: 800,
    nazarenos: 300,
    pasos: [
      {
        id: "despojado-cristo",
        nombre: "Jesús del Santo Despojado",
        tipo: "misterio",
        autor: "Anónimo, siglo XVIII (demo)",
        año: 1770,
        descripcion: "Misterio del despojo de las vestiduras antes de la crucifixión.",
      },
      {
        id: "despojado-virgen",
        nombre: "Nuestra Señora del Rosario",
        tipo: "palio",
        autor: "Anónimo, siglo XIX (demo)",
        año: 1875,
        descripcion: "Palio del Rosario, con manto blanco y bordados dorados.",
      },
    ],
    horario: { salida: "18:00", carreraInicio: "19:45", carreraFin: "20:30", encierro: "23:15" },
    ruta: {
      salida: "santoDomingo",
      ida: ["santoDomingo", "alamedaCristina", "honda", "mercado", "sanDionisio", "asuncion", "yerba", "arenal"],
      carrera: ["arenal", "consistorio", "encarnacion"],
      vuelta: [
        "encarnacion",
        "belen",
        "plazaSanLucas",
        "arroyo",
        "sanJuanPlaza",
        "asuncion",
        "sanDionisio",
        "mercado",
        "honda",
        "alamedaCristina",
        "santoDomingo",
      ],
    },
    historia:
      "El Viernes Santo jerezano tiene en el Despojado una de sus cofradías más solemnes. Sale de Santo Domingo con un cortejo de blanco y granate que recorre el centro en silencio.",
    curiosidades: [
      "La hermandad estrena cada Viernes Santo un nuevo estandarte bordado por las camareras de la Virgen.",
      "El paso del Despojado es el único de la jornada que se detiene ante la puerta de la Catedral.",
    ],
    puntosRecomendados: ["r-catedral", "r-alameda"],
    emblema: "🕊️",
  },
  {
    id: "la-soledad",
    slug: "la-soledad",
    nombre: "Hermandad de la Soledad",
    nombreCorto: "La Soledad",
    dia: "viernes-santo",
    templo: "Iglesia de San Miguel",
    temploId: "p-templo-san-miguel",
    colores: { tunica: "#1c1a24", capirote: "#1c1a24", acento: "#d4af37" },
    hermanos: 1000,
    nazarenos: 380,
    pasos: [
      {
        id: "soledad-cristo",
        nombre: "Santísimo Cristo de la Soledad",
        tipo: "cristo",
        autor: "Anónimo, siglo XVII (demo)",
        año: 1670,
        descripcion: "Cristo yacente o crucificado de la Soledad, imagen de gran antigüedad.",
      },
      {
        id: "soledad-virgen",
        nombre: "Nuestra Señora de la Soledad",
        tipo: "palio",
        autor: "Anónimo, siglo XVIII (demo)",
        año: 1735,
        descripcion: "Palio negro de la Soledad, con manto bordado en oro y corona de salida.",
      },
    ],
    horario: { salida: "20:00", carreraInicio: "21:45", carreraFin: "22:30", encierro: "01:15" },
    ruta: {
      salida: "sanMiguel",
      ida: ["sanMiguel", "santaClara", "caballeros", "progreso", "asuncion", "yerba", "arenal"],
      carrera: ["arenal", "consistorio", "encarnacion"],
      vuelta: ["encarnacion", "belen", "plazaSanLucas", "arroyo", "sanJuanPlaza", "caballeros", "sanMiguel"],
    },
    historia:
      "Cierra la tarde del Viernes Santo con el cortejo negro de la Soledad, uno de los más esperados por la carga emocional de su recogida en San Miguel.",
    curiosidades: [
      "El manto de la Virgen se guarda en una vitrina del templo y solo sale cuatro días al año.",
      "La recogida en San Miguel se hace con las puertas del templo abiertas al barrio.",
    ],
    puntosRecomendados: ["r-belen", "r-catedral"],
    emblema: "🌙",
  },
  {
    id: "la-esperanza",
    slug: "la-esperanza",
    nombre: "Hermandad de la Esperanza",
    nombreCorto: "La Esperanza",
    dia: "sabado-santo",
    templo: "Basílica de la Merced",
    temploId: "p-templo-merced",
    colores: { tunica: "#2e6b4f", capirote: "#f3efe4", acento: "#d4af37" },
    hermanos: 1200,
    nazarenos: 450,
    pasos: [
      {
        id: "esperanza-cristo",
        nombre: "Cristo de la Esperanza",
        tipo: "cristo",
        autor: "Anónimo, siglo XVIII (demo)",
        año: 1760,
        descripcion: "Cristo de la Esperanza, con la cruz a cuestas camino del Calvario.",
      },
      {
        id: "esperanza-virgen",
        nombre: "Nuestra Señora de la Esperanza",
        tipo: "palio",
        autor: "Anónimo, siglo XIX (demo)",
        año: 1885,
        descripcion: "Palio de la Esperanza, con manto verde y corona de oro.",
      },
    ],
    horario: { salida: "20:30", carreraInicio: "22:15", carreraFin: "23:00", encierro: "02:00" },
    ruta: {
      salida: "merced",
      ida: ["merced", "alamedaCristina", "larga", "cruceLarga", "casinos", "arenal"],
      carrera: ["arenal", "consistorio", "encarnacion"],
      vuelta: [
        "encarnacion",
        "belen",
        "plazaSanLucas",
        "arroyo",
        "sanJuanPlaza",
        "asuncion",
        "progreso",
        "yerba",
        "larga",
        "alamedaCristina",
        "merced",
      ],
    },
    historia:
      "La noche grande de Jerez. La Esperanza recorre el centro con uno de los cortejos más numerosos del Sábado Santo y su entrada en la Merced cierra la madrugada.",
    curiosidades: [
      "El palio de la Esperanza estrena cada año una nueva pareja de varales.",
      "La hermandad reparte flores a los enfermos del barrio antes de la salida.",
    ],
    puntosRecomendados: ["r-mamelon", "r-catedral", "r-larga"],
    emblema: "⭐",
  },
  {
    id: "el-resucitado",
    slug: "el-resucitado",
    nombre: "Hermandad del Resucitado",
    nombreCorto: "El Resucitado",
    dia: "domingo-resurreccion",
    templo: "Parroquia de San Pedro",
    temploId: "p-templo-san-pedro",
    colores: { tunica: "#f3efe4", capirote: "#f3efe4", acento: "#d4af37" },
    hermanos: 600,
    nazarenos: 250,
    pasos: [
      {
        id: "resucitado-cristo",
        nombre: "Jesús Resucitado",
        tipo: "cristo",
        autor: "Anónimo, siglo XX (demo)",
        año: 1962,
        descripcion: "Cristo resucitado, con estandarte de la victoria sobre la muerte.",
      },
      {
        id: "resucitado-virgen",
        nombre: "Nuestra Señora de la Alegría",
        tipo: "palio",
        autor: "Anónimo, siglo XX (demo)",
        año: 1980,
        descripcion: "Palio de la Alegría, con manto blanco y flores de azahar.",
      },
    ],
    horario: { salida: "10:00", carreraInicio: "11:15", carreraFin: "11:45", encierro: "13:30" },
    ruta: {
      salida: "sanPedro",
      ida: ["sanPedro", "honda", "mercado", "sanDionisio", "asuncion", "yerba", "arenal"],
      carrera: ["arenal", "consistorio", "encarnacion"],
      vuelta: [
        "encarnacion",
        "belen",
        "plazaSanLucas",
        "arroyo",
        "sanJuanPlaza",
        "asuncion",
        "sanDionisio",
        "mercado",
        "honda",
        "sanPedro",
      ],
    },
    historia:
      "La alegría de la Resurrección pone fin a la Semana Santa. El cortejo sale de San Pedro y recorre el centro con el estandarte blanco de la victoria.",
    curiosidades: [
      "Es la única cofradía de la semana que desfila de día con cirios apagados.",
      "Los niños del barrio acompañan al paso con palmas blancas hasta la plaza del Arenal.",
    ],
    puntosRecomendados: ["r-mamelon", "r-catedral"],
    emblema: "🌅",
  },
];

export const COFRADIAS: Cofradia[] = SPECS.map((spec) => ({
  id: spec.id,
  slug: spec.slug,
  nombre: spec.nombre,
  nombreCorto: spec.nombreCorto,
  dia: spec.dia,
  templo: spec.templo,
  temploId: spec.temploId,
  colores: spec.colores,
  hermanos: spec.hermanos,
  nazarenos: spec.nazarenos,
  pasos: spec.pasos,
  horario: spec.horario,
  recorrido: construirRecorrido(spec.ruta, spec.horario),
  historia: spec.historia,
  curiosidades: spec.curiosidades,
  puntosRecomendados: spec.puntosRecomendados,
  emblema: spec.emblema,
})).sort((a, b) => {
  const dayDiff = DAY_ORDER.indexOf(a.dia) - DAY_ORDER.indexOf(b.dia);
  if (dayDiff !== 0) return dayDiff;
  return a.horario.salida.localeCompare(b.horario.salida);
});

const BY_SLUG = new Map(COFRADIAS.map((c) => [c.slug, c]));
const BY_ID = new Map(COFRADIAS.map((c) => [c.id, c]));

export function getCofradia(slugOrId: string): Cofradia | undefined {
  return BY_SLUG.get(slugOrId) ?? BY_ID.get(slugOrId);
}

/** Cofradías de un día, ordenadas por hora de salida. */
export function getCofradiasByDay(day: DayId): Cofradia[] {
  return COFRADIAS.filter((c) => c.dia === day);
}

/** Días con cofradías, en orden litúrgico. */
export const COFRADIA_DAYS: DayId[] = DAY_ORDER.filter((day) => COFRADIAS.some((c) => c.dia === day));

/** Resumen de la semana: número de cofradías y nazarenos por día. */
export function getResumenSemana() {
  return COFRADIA_DAYS.map((day) => {
    const cofradias = getCofradiasByDay(day);
    return {
      day,
      cofradias: cofradias.length,
      nazarenos: cofradias.reduce((acc, c) => acc + c.nazarenos, 0),
      hermanos: cofradias.reduce((acc, c) => acc + c.hermanos, 0),
    };
  });
}

export const TOTAL_COFRADIAS = COFRADIAS.length;
export const TOTAL_NAZARENOS = COFRADIAS.reduce((acc, c) => acc + c.nazarenos, 0);
