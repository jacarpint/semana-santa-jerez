/** Límites compartidos por el panel, la API y los tests (sin Node). */
export const LIMITE_TOKEN_MIN = 30;
export const LIMITE_TOKEN_MAX = 1200;
export const LIMITE_TOKEN_DEFECTO = 300;

/**
 * Límite para quien consulta sin token, por IP y endpoint.
 *
 * Configurable para pruebas de carga y para redes con CGNAT (muchos móviles
 * comparten IP). En producción conviene mantenerlo bajo y cachear en CDN.
 */
function limiteAnonimo(): number {
  const bruto = Number(process.env.LIMITE_ANONIMO_POR_MINUTO ?? 120);
  return Number.isFinite(bruto) && bruto >= 10 ? Math.floor(bruto) : 120;
}

export const LIMITE_ANONIMO_POR_MINUTO = limiteAnonimo();
