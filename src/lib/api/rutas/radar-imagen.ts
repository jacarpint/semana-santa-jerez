/**
 * Proxy del PNG del radar de AEMET.
 *
 * AEMET no manda cabeceras CORS, así que la imagen no se puede leer desde el
 * navegador para recolorear el fondo. Este endpoint la sirve desde el mismo
 * origen. Solo acepta nombres de fichero del compuesto peninsular: nada de
 * URLs arbitrarias.
 */
const AEMET = "https://www.aemet.es/es/api-eltiempo/radar";
const FICHERO = /^radw\d{12}_3857\.png$/;

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  contexto: { params: Promise<{ file: string }> },
): Promise<Response> {
  const { file } = await contexto.params;
  if (!FICHERO.test(file)) {
    return new Response("No encontrado", { status: 404 });
  }

  try {
    const respuesta = await fetch(`${AEMET}/imagen-radar/compo/${file}`, {
      headers: { Accept: "image/png" },
      signal: AbortSignal.timeout(8000),
    });
    if (!respuesta.ok || !respuesta.body) {
      return new Response("Radar no disponible", { status: 502 });
    }
    return new Response(respuesta.body, {
      headers: {
        "Content-Type": "image/png",
        // Cada fichero lleva su instante en el nombre: no cambia nunca.
        "Cache-Control": "public, max-age=86400, immutable",
      },
    });
  } catch {
    return new Response("Radar no disponible", { status: 502 });
  }
}
