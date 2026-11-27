/**
 * Pantalla siempre encendida (Screen Wake Lock).
 *
 * En la calle, de noche y con una mano ocupada, el móvil se apaga a los 30 s
 * justo cuando esperas el paso. Este módulo encapsula la API (que exige gesto
 * del usuario y se libera sola al ocultar la pestaña) y vuelve a pedir el
 * bloqueo al regresar a la pestaña.
 */

let sentinel: WakeLockSentinel | null = null;
let activo = false;
let avisoLiberado: (() => void) | null = null;

export function wakeLockSoportado(): boolean {
  return typeof navigator !== "undefined" && "wakeLock" in navigator;
}

/** Pide el bloqueo de pantalla. Devuelve false si el navegador lo rechaza. */
export async function activarPantalla(): Promise<boolean> {
  if (!wakeLockSoportado()) return false;
  try {
    const bloqueo = await navigator.wakeLock.request("screen");
    sentinel = bloqueo;
    activo = true;
    bloqueo.addEventListener("release", () => {
      if (sentinel === bloqueo) {
        sentinel = null;
        activo = false;
        avisoLiberado?.();
      }
    });
    return true;
  } catch {
    activo = false;
    return false;
  }
}

export async function desactivarPantalla(): Promise<void> {
  const bloqueo = sentinel;
  sentinel = null;
  activo = false;
  try {
    await bloqueo?.release();
  } catch {
    // Ya estaba liberado por el sistema.
  }
}

export function pantallaActiva(): boolean {
  return activo;
}

/** Aviso opcional cuando el sistema libera el bloqueo por su cuenta. */
export function alLiberarPantalla(callback: (() => void) | null): void {
  avisoLiberado = callback;
}
