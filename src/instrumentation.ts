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

/**
 * Errores de servidor no controlados. Se registra ruta, método y digest (nunca
 * el mensaje ni cabeceras), para poder cruzar el error con el log del usuario.
 */
export const onRequestError: import("next").Instrumentation.onRequestError = async (
  error,
  request,
  context,
) => {
  const digest =
    typeof error === "object" && error !== null && "digest" in error
      ? String((error as { digest?: unknown }).digest ?? "") || null
      : null;

  const { registrar } = await import("./lib/log");
  registrar("http.error", "error", {
    ruta: request.path,
    metodo: request.method,
    digest,
    tipo: context.routerKind ?? null,
    fase: context.renderSource ?? null,
  });

  const { reportarError } = await import("./lib/observabilidad");
  await reportarError("http.error", {
    ruta: request.path,
    metodo: request.method,
    digest,
    tipo: context.routerKind ?? null,
    fase: context.renderSource ?? null,
  });
};
