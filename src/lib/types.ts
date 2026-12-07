/**
 * Modelo de datos de la aplicación.
 *
 * IMPORTANTE: el dataset de `src/lib/data` se genera a partir del programa
 * oficial "Horarios e Itinerarios de la Semana Santa de Jerez 2026" (Unión de
 * Hermandades) y del mapa de servicios del Ayuntamiento. Los horarios de 2026
 * se aplican al calendario de 2027, los tiempos intermedios se interpolan
 * entre controles oficiales y la cartografía procede de OpenStreetMap.
 */

export type DayId =
  | "sabado-pasion"
  | "domingo-ramos"
  | "lunes-santo"
  | "martes-santo"
  | "miercoles-santo"
  | "jueves-santo"
  | "madrugada"
  | "viernes-santo"
  | "sabado-santo"
  | "domingo-resurreccion";

export interface LatLng {
  lat: number;
  lon: number;
}

export interface DayInfo {
  id: DayId;
  nombre: string;
  nombreCorto: string;
  /** Fecha de la Semana Santa de demostración (2027). */
  fecha: string; // ISO date (YYYY-MM-DD)
  descripcion: string;
  color: string;
}

export type TipoPaso = "cristo" | "virgen" | "misterio" | "palio";

export interface Paso {
  id: string;
  nombre: string;
  tipo: TipoPaso;
  autor: string;
  año: number;
  descripcion: string;
}

export interface ColoresCofradia {
  /** Color principal de la túnica. */
  tunica: string;
  /** Color del capirote (puede repetir túnica). */
  capirote: string;
  /** Color del escudo/cíngulo y acentos. */
  acento: string;
}

export interface Horario {
  /** Salida de la cruz de guía (HH:MM, hora local). */
  salida: string;
  /** Salida del último paso del cortejo (salida + tiempo de paso). */
  salidaUltimoPaso: string;
  /** Entrada de la cruz de guía en la carrera oficial (Plaza Aladro). */
  carreraInicio: string;
  /** Paso de la cruz de guía por la Plaza de la Asunción, si existe. */
  carreraAsuncion?: string;
  /** Estación de penitencia: Catedral o San Marcos. */
  estacion: string;
  /** Salida de la cabeza de la carrera oficial (Catedral o San Marcos). */
  carreraFin: string;
  /** Recogida de la cruz de guía en el templo. */
  recogidaCruz: string;
  /** Entrada del último paso en el templo. */
  recogida: string;
  /**
   * true si la carrera oficial no venía publicada en los controles y se ha
   * estimado a partir del itinerario. La UI debe indicarlo.
   */
  estimado?: boolean;
}

export type TipoControlHorario = "salida" | "carrera" | "estacion" | "recogida";

export interface ControlHorario {
  id: string;
  nombre: string;
  tipo: TipoControlHorario;
  /** Hora de paso de la cruz de guía. */
  horaCabeza: string;
  /** Hora de paso del último paso, si el programa la publica. */
  horaCola: string | null;
  /** Minutos desde medianoche, ajustados al día de la cofradía (puede superar 1440). */
  minutoCabeza: number;
  /** Minutos desde medianoche del último paso, ajustados al día de la cofradía. */
  minutoCola: number | null;
  lat?: number;
  lon?: number;
}

export interface HitoRecorrido extends LatLng {
  nombre: string;
  /** Minutos transcurridos desde la salida. */
  minuto: number;
}

export interface Recorrido {
  /** Puntos del itinerario con su minuto de paso (el primero es la salida). */
  hitos: HitoRecorrido[];
  /** Calles del trazado georreferenciado, en orden. */
  nombresCalles: string[];
  /**
   * Itinerario oficial publicado por la hermandad, en orden. Se conserva
   * separado de la geometría para no perder calles que el geocodificador no
   * resuelve (Palquillo, Asunción, plazas pequeñas…).
   */
  callesOficiales: string[];
  /** Duración total del cortejo desde la salida del primer nazareno. */
  duracionTotalMin: number;
}

export interface Cofradia {
  id: string;
  slug: string;
  nombre: string;
  nombreCorto: string;
  dia: DayId;
  templo: string;
  /** Punto (de `POINTS`) donde está el templo. */
  temploId: string;
  colores: ColoresCofradia;
  /** Número de hermanos de la corporación. */
  hermanos: number;
  /** Nazarenos aproximados que forman el cortejo (estimados si no hay dato oficial). */
  nazarenos: number;
  /**
   * Tiempo de paso oficial del cortejo en minutos ("TIEMPO DE PASO" del
   * programa de la Unión de Hermandades). Si falta, se estima por nazarenos.
   */
  tiempoPasoMin?: number;
  pasos: Paso[];
  horario: Horario;
  recorrido: Recorrido;
  /** Controles horarios oficiales (cruz de guía y último paso). */
  controles: ControlHorario[];
  historia: string;
  curiosidades: string[];
  /** Ids de `PUNTOS_RECOMENDADOS`. */
  puntosRecomendados: string[];
  /** Emoji/glifo representativo para listas y leyendas. */
  emblema: string;
}

/**
 * Cofradía sin la geometría del recorrido. Es lo que se envía a los
 * componentes de cliente que solo necesitan horarios, estado en vivo y datos
 * de tarjeta: así el navegador no descarga los ~500 KB de hitos de las 46
 * hermandades.
 */
export interface CofradiaResumen {
  id: string;
  slug: string;
  nombre: string;
  nombreCorto: string;
  dia: DayId;
  templo: string;
  /** Punto del mapa (de `POINTS`) donde está el templo. */
  temploId: string;
  /** Coordenadas del templo: primer hito del recorrido, si existe. */
  temploUbicacion: LatLng | null;
  colores: ColoresCofradia;
  hermanos: number;
  nazarenos: number;
  /** Tiempo de paso oficial, si el programa lo publica. */
  tiempoPasoMin?: number;
  numeroPasos: number;
  /** Nombres de los pasos, solo para la búsqueda del listado. */
  pasosNombres: string[];
  horario: Horario;
  /** Controles con lo mínimo para estado en vivo y línea de control. */
  controles: {
    id?: string;
    nombre: string;
    tipo?: TipoControlHorario;
    horaCabeza?: string;
    horaCola?: string | null;
    minutoCabeza: number;
    minutoCola?: number | null;
  }[];
  /** Mismo denominador de progreso que `posicionEnMinuto`. */
  duracionRecorridoMin: number;
  emblema: string;
}

/** Lo mínimo para saber qué está pasando en la calle (portada). */
export interface CofradiaAgenda {
  id: string;
  slug: string;
  nombreCorto: string;
  dia: DayId;
  templo: string;
  colores: ColoresCofradia;
  emblema: string;
  horario: Horario;
  /** Tiempo de paso oficial, si el programa lo publica. */
  tiempoPasoMin?: number;
  nazarenos?: number;
  controles: {
    id?: string;
    nombre: string;
    tipo?: TipoControlHorario;
    horaCabeza?: string;
    horaCola?: string | null;
    minutoCabeza: number;
    minutoCola?: number | null;
  }[];
  /** Duración del itinerario: evita dos denominadores de progreso distintos. */
  duracionRecorridoMin: number;
}

export type EstadoCofradia =
  | "antes"
  | "en-la-calle"
  | "en-carrera"
  | "volviendo"
  | "recogida";

export interface CofradiaEnVivo {
  cofradia: Cofradia;
  estado: EstadoCofradia;
  /** Posición de la cabeza del cortejo (null si no ha salido). */
  posicion: LatLng | null;
  /** Posición de la cola del cortejo. */
  cola: LatLng | null;
  /** Minutos desde la salida (negativo si aún no ha salido). */
  minuto: number;
  /** Progreso 0..1 del cortejo por su recorrido. */
  progreso: number;
  minutosParaSalida: number;
  minutosParaRecogida: number;
  /** Hito más cercano por el que ya ha pasado o está pasando. */
  hitoActual: string | null;
  hitoSiguiente: string | null;
}

export type TipoPunto =
  | "plaza"
  | "templo"
  | "mirador"
  | "servicio"
  | "barrio"
  | "gastronomia";

export interface Punto extends LatLng {
  id: string;
  nombre: string;
  tipo: TipoPunto;
  descripcion: string;
  /** Icono lucide (nombre exportado en minúsculas) o emoji. */
  icono?: string;
}

export type Aforo = "alto" | "medio" | "bajo";

export interface PuntoRecomendado {
  id: string;
  pointId: string;
  cofradias: string[];
  porque: string;
  consejo: string;
  aforo: Aforo;
}

export interface GraphNode extends LatLng {
  id: string;
  nombre: string;
}

export interface GraphEdge {
  id: string;
  from: string;
  to: string;
  calle: string;
  /** Minutos andando a paso normal. */
  minutos: number;
  /** Si la calle puede quedar cortada por el paso de una cofradía. */
  cortable: boolean;
  /** Tramo con escalones o pendiente fuerte (no apto para silla de ruedas). */
  escalones?: boolean;
}

export interface Corte {
  id: string;
  calle: string;
  edgeIds: string[];
  /** Trazado real del corte para pintarlo en el mapa. */
  geometria?: LatLng[];
  /** HH:MM del día de la cofradía. */
  inicio: string;
  fin: string;
  motivo: string;
  cofradiaIds: string[];
  /** Corte fijo de la carrera oficial (no depende de una cofradía concreta). */
  fijo?: boolean;
}

/** Corte con el estado calculado para un instante concreto. */
export interface CorteActivo extends Corte {
  /** Hora estimada de reapertura ("HH:MM") o null si es fijo. */
  hasta: string | null;
  cofradiaNombre?: string;
  /**
   * Tramos resueltos desde el grafo. Permite pintar los cortes en clientes
   * que no descargan el callejero (por ejemplo, el planificador de rutas).
   */
  tramos?: LatLng[][];
}

export type ModoRuta = "peatonal" | "silla-ruedas";
export type ProveedorRuta = "ors" | "valhalla" | "local";

export interface PasoRuta {
  instruccion: string;
  distanciaM: number;
  minutos: number;
  calle?: string;
}

export interface RutaPlan {
  from: LatLng;
  to: LatLng;
  puntos: LatLng[];
  distanciaM: number;
  minutos: number;
  calles: string[];
  /** Cortes activos evitados por el camino elegido. */
  cortesEvitados: number;
  /** true si no se encontró alternativa y el camino cruza un corte. */
  cruzaCortes: boolean;
  /** Avisos adicionales (obras, escalones, etc.). */
  avisos: string[];
  /** Motor que ha calculado la ruta. */
  proveedor?: ProveedorRuta;
  /** Indicaciones giro a giro cuando el motor las devuelve. */
  pasos?: PasoRuta[];
  /** Cortes activos a la hora de salida, para pintarlos en el mapa. */
  cortes?: CorteActivo[];
  /** Cofradías que pasan cerca del destino (para «Llegar a tiempo»). */
  cerca?: PasoCercaDestino[];
  /** Minutos de margen aplicados a los cortes en esta respuesta. */
  margenCorteMin?: number;
}

/** Datos mínimos de una cofradía para la tarjeta «Llegar a tiempo». */
export interface CofradiaCercaDestino {
  id: string;
  slug: string;
  nombreCorto: string;
  emblema: string;
  tunica: string;
  acento: string;
}

/** Paso del cortejo por el destino de la ruta. */
export interface PasoCercaDestino {
  cofradia: CofradiaCercaDestino;
  distanciaM: number;
  lugar: string;
  /** ISO de la hora de paso de la cabeza. */
  cabeza: string;
  /** ISO de la hora de paso del último paso. */
  cola: string;
  minutosParaCabeza: number;
  minutosParaCola: number;
  pasandoAhora: boolean;
  yaPasado: boolean;
  duracionCortejoMin: number;
}

export interface WeatherHour {
  /** Fecha local YYYY-MM-DD. */
  fecha: string;
  /** Hora local HH:MM. */
  hora: string;
  temperatura: number;
  codigo: number;
  lluviaProb: number;
  lluviaMm: number;
  viento: number;
  /** Dirección desde la que sopla el viento, en grados. */
  vientoDir?: number;
  rachas: number;
}

/** Bloque de 15 minutos para el nowcast de lluvia. */
export interface WeatherMinuto {
  fecha: string;
  hora: string;
  codigo: number;
  lluviaProb: number;
  lluviaMm: number;
  viento: number;
  /** Dirección desde la que sopla el viento, en grados. */
  vientoDir: number;
  rachas: number;
}

export interface WeatherDay {
  fecha: string;
  max: number;
  min: number;
  codigo: number;
  lluviaProb: number;
  lluviaMm: number;
  vientoMax: number;
}

export interface WeatherNow {
  temperatura: number;
  sensacion: number;
  codigo: number;
  descripcion: string;
  viento: number;
  /** Dirección desde la que sopla el viento, en grados. */
  vientoDir?: number;
  /** Rachas actuales en km/h. */
  rachas?: number;
  /** Precipitación actual en mm. */
  precipitacion?: number;
  humedad: number;
  lluviaProb: number;
  actualizado: string;
  /** Bloques de 15 minutos de las próximas horas (nowcast). */
  minutos?: WeatherMinuto[];
  /** Pronóstico horario desde la hora actual hasta 10 días. */
  horas: WeatherHour[];
  /** Pronóstico diario. */
  dias: WeatherDay[];
}

export type TipoReporte = "corte" | "incidencia" | "aglomeracion" | "paso";
export type EstadoReporte = "pendiente" | "aprobado" | "rechazado";

/** Aviso ciudadano moderado por el panel. */
export interface ReporteCiudadano {
  id: string;
  tipo: TipoReporte;
  descripcion: string;
  lat: number | null;
  lon: number | null;
  puntoId: string | null;
  cofradiaSlug: string | null;
  estado: EstadoReporte;
  creadoEn: string;
  moderadoPor: string | null;
  moderadoEn: string | null;
}
