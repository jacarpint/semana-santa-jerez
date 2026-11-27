import { enviarPendientes } from "./send";

let started = false;

/**
 * Planificador interno para un despliegue Node de larga duración (VPS/Fly.io).
 * En plataformas sin proceso persistente, usa `/api/push/enviar` con un cron.
 */
export function iniciarScheduler(): void {
  if (started) return;
  started = true;

  const ejecutar = () => {
    void enviarPendientes().catch((error) => {
      console.error("[push] error en el planificador:", error);
    });
  };

  // Espera a que Next termine de arrancar y luego revisa cada minuto.
  setTimeout(ejecutar, 15_000);
  setInterval(ejecutar, 60_000);
}
