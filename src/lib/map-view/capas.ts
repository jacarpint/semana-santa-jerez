/** Capas que se pueden alternar en el mapa en vivo. */

export interface CapasVisibles {
  recorridos: boolean;
  carrera: boolean;
  cortejo: boolean;
  cortes: boolean;
  puntos: boolean;
  templos: boolean;
  servicios: boolean;
  /** Zonas y estacionamientos para personas con movilidad reducida. */
  pmr: boolean;
  /** Radar de lluvia (RainViewer, datos reales). */
  radar: boolean;
  /** Flechas de viento (Open-Meteo, datos reales). */
  viento: boolean;
}

/**
 * Los cortes se calculan siempre para el planificador, pero por defecto no se
 * dibujan sobre el mapa. En móvil se reducen puntos y templos para que los
 * cortejos sean protagonistas.
 */
export const CAPAS_POR_DEFECTO: CapasVisibles = {
  recorridos: true,
  carrera: true,
  cortejo: true,
  cortes: false,
  puntos: true,
  templos: true,
  // Los servicios son útiles, pero llenan el mapa de puntos azules y tapan
  // los cortejos. Se activan bajo demanda desde la leyenda.
  servicios: false,
  pmr: false,
  radar: false,
  viento: false,
};

export const CAPAS_MOVIL: CapasVisibles = {
  ...CAPAS_POR_DEFECTO,
  puntos: false,
  templos: false,
  // Los puntos azules de servicios llenaban el móvil de marcas sin contexto.
  // Se consultan desde Herramientas cuando se necesitan.
  servicios: false,
};

/** Estado inicial de capas según el ancho de la ventana (solo en cliente). */
export function capasIniciales(ancho: number | undefined): CapasVisibles {
  return ancho !== undefined && ancho < 768 ? CAPAS_MOVIL : CAPAS_POR_DEFECTO;
}
