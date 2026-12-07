/**
 * Capas meteorológicas embebidas.
 *
 * - Radar: frames públicos de RainViewer (sin clave) servidos como teselas
 *   raster sobre MapLibre.
 * - Viento: rejilla de Open-Meteo (sin clave) dibujada como flechas; no se
 *   sale a ningún servicio externo ni se incrusta un iframe.
 */

export interface RadarFrame {
  /** Epoch en segundos del frame. */
  time: number;
  /** Ruta del frame en el host de RainViewer. */
  path: string;
  tipo: "pasado" | "nowcast";
}

export interface RadarData {
  host: string | null;
  generated: number | null;
  frames: RadarFrame[];
}

export interface VientoPunto {
  lat: number;
  lon: number;
  /** Dirección desde la que sopla el viento, en grados. */
  dir: number;
  viento: number;
  rachas: number;
}

export interface VientoData {
  actualizado: string;
  puntos: VientoPunto[];
}

/** URL de teselas del frame de radar para MapLibre. */
export function radarTiles(host: string, frame: RadarFrame): string {
  return `${host}${frame.path}/256/{z}/{x}/{y}/2/1_1.png`;
}

/** Hora de pared de Madrid de un frame de radar. */
export function horaFrameRadar(time: number): string {
  return new Intl.DateTimeFormat("es-ES", {
    timeZone: "Europe/Madrid",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(time * 1000));
}
