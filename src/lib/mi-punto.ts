/**
 * «Mi punto»: el sitio donde el usuario va a ver las cofradías.
 *
 * Es una preferencia local, sin cuenta. Se guarda el id de uno de los puntos
 * de `PUNTOS_HORARIO` para que Horarios y Mi Semana puedan responder «¿qué
 * pasa por aquí?» sin pedir ubicación ni registro.
 */

export const MI_PUNTO_STORAGE_KEY = "carrera-oficial:mi-punto:v1";

interface AlmacenMiPunto {
  getItem(clave: string): string | null;
  setItem(clave: string, valor: string): void;
  removeItem(clave: string): void;
}

export function leerMiPunto(almacen: AlmacenMiPunto | null | undefined): string | null {
  if (!almacen) return null;
  try {
    const valor = almacen.getItem(MI_PUNTO_STORAGE_KEY);
    return valor && valor.trim() ? valor : null;
  } catch {
    return null;
  }
}

export function guardarMiPunto(
  almacen: AlmacenMiPunto | null | undefined,
  puntoId: string | null,
): void {
  if (!almacen) return;
  try {
    if (puntoId) almacen.setItem(MI_PUNTO_STORAGE_KEY, puntoId);
    else almacen.removeItem(MI_PUNTO_STORAGE_KEY);
  } catch {
    // Modo privado o cuota: la elección se mantiene solo en esta sesión.
  }
}
