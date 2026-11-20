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
  /** Hora de salida del templo (HH:MM, hora local). */
  salida: string;
  /** Entrada en la carrera oficial, en el Arco del Arenal. */
  carreraInicio: string;
  /** Salida de la carrera oficial, en la Catedral. */
  carreraFin: string;
  /** Hora de encierro en el templo. */
  encierro: string;
}

export interface HitoRecorrido extends LatLng {
  nombre: string;
  /** Minutos transcurridos desde la salida. */
  minuto: number;
}

export interface Recorrido {
  /** Puntos del itinerario con su minuto de paso (el primero es la salida). */
  hitos: HitoRecorrido[];
  /** Calles principales del itinerario, en orden. */
  nombresCalles: string[];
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
  historia: string;
  curiosidades: string[];
  /** Ids de `PUNTOS_RECOMENDADOS`. */
  puntosRecomendados: string[];
  /** Emoji/glifo representativo para listas y leyendas. */
  emblema: string;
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
  minutosParaEncierro: number;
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
  /** HH:MM del día de la cofradía. */
  inicio: string;
  fin: string;
  motivo: string;
  cofradiaIds: string[];
  /** Corte fijo de la carrera oficial (no depende de una cofradía concreta). */
  fijo?: boolean;
}

export type ModoRuta = "peatonal" | "silla-ruedas";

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
}

export interface WeatherNow {
  temperatura: number;
  sensacion: number;
  codigo: number;
  descripcion: string;
  viento: number;
  humedad: number;
  lluviaProb: number;
  actualizado: string;
  /** Pronóstico de las próximas horas. */
  horas: { hora: string; temperatura: number; codigo: number; lluviaProb: number }[];
  /** Pronóstico diario (3 días). */
  dias: { fecha: string; max: number; min: number; codigo: number; lluviaProb: number }[];
}
