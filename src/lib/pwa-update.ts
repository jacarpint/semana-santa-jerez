/**
 * Canal entre el registro del service worker y el aviso de nueva versión.
 *
 * El SW se registra con un query distinto en cada build, así que el navegador
 * siempre descarga el script nuevo. Aquí guardamos el worker que quedó en
 * espera (`waiting`) para que el usuario decida cuándo recargar: actualizar a
 * mitad de una consulta mezclaría HTML del build nuevo con JS del antiguo.
 */

export const PWA_UPDATE_EVENT = "carrera-oficial:pwa-update";

let workerEnEspera: ServiceWorker | null = null;
let recargarAlCambiar = false;

export function hayActualizacion(): boolean {
  return workerEnEspera !== null;
}

export function anunciarActualizacion(worker: ServiceWorker | null): void {
  workerEnEspera = worker;
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(PWA_UPDATE_EVENT));
  }
}

/** Pide al worker en espera que tome el control y recarga una sola vez. */
export function aplicarActualizacion(): void {
  if (!workerEnEspera) return;
  recargarAlCambiar = true;
  workerEnEspera.postMessage({ type: "SKIP_WAITING" });
  workerEnEspera = null;
}

/** Se llama desde `controllerchange`; evita recargas en bucle. */
export function alCambiarControlador(): void {
  if (!recargarAlCambiar) return;
  recargarAlCambiar = false;
  window.location.reload();
}
