/**
 * Perfiles de calidad de la escena 3D.
 *
 * "Auto" mantiene la resolución nativa y baja la escala si los FPS caen de
 * forma sostenida. "Alta" sube algo el número de nazarenos; "Baja" reduce
 * resolución, nazarenos y efectos para móviles modestos.
 */

export type Calidad3D = "auto" | "alta" | "baja";

export interface PerfilCalidad {
  etiqueta: string;
  factorNazarenos: number;
  resolucion: number;
  bloom: boolean;
  fxaa: boolean;
}

export function perfilCalidad(calidad: Calidad3D, anchoVentana: number): PerfilCalidad {
  switch (calidad) {
    case "baja":
      return {
        etiqueta: "Baja",
        factorNazarenos: 0.55,
        resolucion: 0.7,
        bloom: false,
        fxaa: true,
      };
    case "alta":
      return {
        etiqueta: "Alta",
        factorNazarenos: 1.15,
        resolucion: 1,
        bloom: anchoVentana >= 768,
        fxaa: true,
      };
    default:
      return {
        etiqueta: "Auto",
        factorNazarenos: 1,
        resolucion: 1,
        bloom: anchoVentana >= 768,
        fxaa: true,
      };
  }
}

export interface EstadoAuto {
  resolucion: number;
  muestrasBajas: number;
  muestrasAltas: number;
}

/**
 * Ajuste automático por FPS. Tres muestras por debajo de 24 bajan la resolución
 * al 70 %; seis muestras por encima de 50 la recuperan en pasos del 15 %.
 */
export function siguienteResolucionAuto(
  fps: number,
  estado: EstadoAuto,
): EstadoAuto {
  let { resolucion, muestrasBajas, muestrasAltas } = estado;

  muestrasBajas = fps < 24 ? muestrasBajas + 1 : 0;
  muestrasAltas = fps > 50 ? muestrasAltas + 1 : 0;

  if (muestrasBajas >= 3 && resolucion > 0.7) {
    resolucion = 0.7;
    muestrasBajas = 0;
    muestrasAltas = 0;
  } else if (muestrasAltas >= 6 && resolucion < 1) {
    resolucion = Math.min(1, Math.round((resolucion + 0.15) * 100) / 100);
    muestrasAltas = 0;
  }

  return { resolucion, muestrasBajas, muestrasAltas };
}
