/**
 * Arranque del servidor Node. Si Web Push está activado, inicia el planificador
 * que revisa los avisos cada minuto. En Edge no se ejecuta.
 */
export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  if (process.env.PUSH_ENABLED !== "true") return;
  const { iniciarScheduler } = await import("./lib/push/scheduler");
  iniciarScheduler();
}
