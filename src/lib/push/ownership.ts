import { timingSafeEqual } from "node:crypto";

/**
 * Prueba de propiedad de una suscripción push.
 *
 * El secreto `auth` forma parte de la suscripción que el navegador guarda y
 * comparte con el servicio push. Enviarlo de vuelta demuestra que quien pide
 * borrar o probar la suscripción controla ese navegador, sin necesidad de una
 * cuenta. La comparación es en tiempo constante.
 */
export function authCoincide(esperado: string, recibido: unknown): boolean {
  if (typeof recibido !== "string" || recibido.length === 0) return false;
  const a = Buffer.from(esperado);
  const b = Buffer.from(recibido);
  return a.length === b.length && timingSafeEqual(a, b);
}
