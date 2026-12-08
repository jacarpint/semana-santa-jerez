/**
 * Capas meteorológicas embebidas.
 *
 * - Radar: composición observada de AEMET (sin clave), servida por un proxy
 *   propio y pintada como una única imagen sobre MapLibre.
 * - Viento: rejilla de Open-Meteo (sin clave) dibujada como partículas con
 *   estelas (o flechas estáticas si se prefiere menos movimiento).
 *
 * No se sale a ningún servicio externo ni se incrusta un iframe: las imágenes
 * y los datos pasan por la app.
 */

/** Esquinas de un ráster en el orden que espera MapLibre (`ImageSource`). */
export type RadarBounds = [
  [number, number],
  [number, number],
  [number, number],
  [number, number],
];

/**
 * La composición `compo/penbal` de AEMET es una malla fija para toda la
 * península y Baleares. AEMET la devuelve como `[lng, lat]` y desordenada; aquí
 * ya está en orden MapLibre: noroeste, noreste, sureste, suroeste.
 */
export const RADAR_AEMET_BOUNDS: RadarBounds = [
  [-16.08, 51.3],
  [12.14, 51.3],
  [12.14, 27.22],
  [-16.08, 27.22],
];

export interface RadarFrame {
  /** Instante observado del marco, en epoch ms. */
  time: number;
  /** Nombre del fichero publicado por AEMET (`radwYYYYMMDDHHMM_3857.png`). */
  file: string;
  /** URL same-origin del PNG (proxy de la app). */
  url: string;
}

export interface RadarData {
  /** Hora del último marco disponible, en epoch ms. */
  actualizado: number | null;
  /** Fuente del radar; AEMET mientras no haya otra. */
  fuente: "AEMET" | null;
  /** Marcos del más antiguo al más reciente. */
  frames: RadarFrame[];
  /** Esquinas del ráster en orden MapLibre. */
  bounds: RadarBounds;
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

/** Hora de pared de Madrid de un marco de radar. */
export function horaFrameRadar(time: number): string {
  return new Intl.DateTimeFormat("es-ES", {
    timeZone: "Europe/Madrid",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(time));
}

/**
 * Rampa de color del viento, de calma a racha fuerte. Se usa en el lienzo de
 * partículas y en la leyenda, para que ambos cuenten lo mismo.
 */
export const ESCALA_VIENTO = [
  { kmh: 0, color: "#7dd3fc" },
  { kmh: 15, color: "#38bdf8" },
  { kmh: 30, color: "#22d3ee" },
  { kmh: 45, color: "#a3e635" },
  { kmh: 60, color: "#facc15" },
  { kmh: 80, color: "#fb923c" },
] as const;

function aRgb(hex: string): [number, number, number] {
  const limpio = hex.replace("#", "");
  return [
    Number.parseInt(limpio.slice(0, 2), 16),
    Number.parseInt(limpio.slice(2, 4), 16),
    Number.parseInt(limpio.slice(4, 6), 16),
  ];
}

/** Color de la rampa para una velocidad en km/h (interpolación lineal). */
export function colorViento(kmh: number): string {
  const escala = ESCALA_VIENTO;
  const valor = Math.max(0, kmh);
  if (valor >= escala[escala.length - 1]!.kmh) return escala[escala.length - 1]!.color;
  for (let i = 1; i < escala.length; i += 1) {
    const alto = escala[i]!;
    if (valor > alto.kmh) continue;
    const bajo = escala[i - 1]!;
    const t = (valor - bajo.kmh) / (alto.kmh - bajo.kmh);
    const [r1, g1, b1] = aRgb(bajo.color);
    const [r2, g2, b2] = aRgb(alto.color);
    const mezcla = (a: number, b: number) => Math.round(a + (b - a) * t);
    return `rgb(${mezcla(r1, r2)}, ${mezcla(g1, g2)}, ${mezcla(b1, b2)})`;
  }
  return escala[0]!.color;
}

/** Gradiente CSS de la escala de viento para la leyenda. */
export function gradienteViento(): string {
  const paradas = ESCALA_VIENTO.map(
    (parada) => `${parada.color} ${Math.round((parada.kmh / 80) * 100)}%`,
  );
  return `linear-gradient(90deg, ${paradas.join(", ")})`;
}
