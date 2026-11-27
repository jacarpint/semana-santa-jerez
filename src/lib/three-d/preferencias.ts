import type { Calidad3D } from "./calidad";

/**
 * Preferencia de calidad del visor 3D. Se guarda en el dispositivo para no
 * tener que elegirla en cada visita. Si no hay preferencia y el modo ahorro de
 * batería está activo, se empieza en calidad baja.
 */

export const CALIDAD_STORAGE_KEY = "carrera-oficial:3d:calidad:v1";

interface AlmacenCalidad {
  getItem(clave: string): string | null;
  setItem(clave: string, valor: string): void;
}

const VALIDAS: readonly Calidad3D[] = ["auto", "alta", "baja"];

export function esCalidad3D(valor: unknown): valor is Calidad3D {
  return typeof valor === "string" && VALIDAS.includes(valor as Calidad3D);
}

export function leerCalidad3D(
  almacen: AlmacenCalidad | null | undefined,
): Calidad3D | null {
  if (!almacen) return null;
  try {
    const valor = almacen.getItem(CALIDAD_STORAGE_KEY);
    return esCalidad3D(valor) ? valor : null;
  } catch {
    return null;
  }
}

export function guardarCalidad3D(
  almacen: AlmacenCalidad | null | undefined,
  calidad: Calidad3D,
): void {
  if (!almacen) return;
  try {
    almacen.setItem(CALIDAD_STORAGE_KEY, calidad);
  } catch {
    // Modo privado o cuota: se mantiene solo en la sesión.
  }
}

export function calidadInicial3D(
  almacen: AlmacenCalidad | null | undefined,
  ahorro: boolean,
): Calidad3D {
  return leerCalidad3D(almacen) ?? (ahorro ? "baja" : "auto");
}
