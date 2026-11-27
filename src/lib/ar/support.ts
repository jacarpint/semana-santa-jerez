/**
 * Detección y mensajes del prototipo de AR (WebXR).
 *
 * La lógica se mantiene pura para probarla sin navegador. La sesión real se
 * lanza en `src/lib/ar/webxr.ts`, que importa three.js solo en cliente.
 */

export type EstadoAR =
  | "comprobando"
  | "disponible"
  | "no-soportado"
  | "inseguro"
  | "error";

export interface EntornoAR {
  /** `window.isSecureContext` (HTTPS o localhost). */
  secureContext: boolean;
  /** Existe `navigator.xr`. */
  tieneXR: boolean;
  /** Resultado de `isSessionSupported("immersive-ar")`; null mientras se comprueba. */
  soportado: boolean | null;
}

export function evaluarSoporteAR({
  secureContext,
  tieneXR,
  soportado,
}: EntornoAR): EstadoAR {
  if (!secureContext) return "inseguro";
  if (!tieneXR) return "no-soportado";
  if (soportado === null) return "comprobando";
  return soportado ? "disponible" : "no-soportado";
}

export interface MensajeAR {
  titulo: string;
  descripcion: string;
}

export function mensajeSoporteAR(estado: EstadoAR): MensajeAR {
  switch (estado) {
    case "disponible":
      return {
        titulo: "AR disponible en este dispositivo",
        descripcion:
          "Puedes colocar el paso de demostración en el suelo, a tamaño real, y caminar alrededor.",
      };
    case "inseguro":
      return {
        titulo: "La AR necesita una conexión segura",
        descripcion:
          "Abre la app con HTTPS o en localhost para que el navegador permita WebXR.",
      };
    case "no-soportado":
      return {
        titulo: "Este dispositivo no ofrece AR WebXR",
        descripcion:
          "Prueba en un Android compatible con Chrome, o usa la vista 3D normal. La previsualización de abajo funciona en cualquier navegador.",
      };
    case "error":
      return {
        titulo: "No se pudo iniciar la AR",
        descripcion:
          "El navegador rechazó la sesión. Revisa los permisos de cámara o vuelve a intentarlo.",
      };
    default:
      return {
        titulo: "Comprobando si hay AR…",
        descripcion: "Estamos consultando el soporte de WebXR del navegador.",
      };
  }
}

/** Factor para llevar un modelo de altura desconocida a la altura real deseada. */
export function factorEscalaModelo(
  alturaModeloM: number,
  alturaDeseadaM = 3.2,
): number {
  if (!Number.isFinite(alturaModeloM) || alturaModeloM <= 0) return 1;
  if (!Number.isFinite(alturaDeseadaM) || alturaDeseadaM <= 0) return 1;
  return alturaDeseadaM / alturaModeloM;
}
