import { NextResponse } from "next/server";
import QRCode from "qrcode";
import { coloresQr, normalizarDestinoQr, type TemaQr } from "@/lib/qr";

export const runtime = "nodejs";

/**
 * Genera un QR SVG de una ruta interna.
 *
 * GET /api/qr?url=%2Fmapa&tema=oscuro&download=1
 */
export async function GET(request: Request): Promise<NextResponse> {
  const { searchParams } = new URL(request.url);
  const destino = normalizarDestinoQr(searchParams.get("url"));
  if (!destino) {
    return NextResponse.json(
      { error: "Indica una ruta interna válida, por ejemplo /mapa o /cofradias/la-entrega." },
      { status: 400 },
    );
  }

  const tema: TemaQr = searchParams.get("tema") === "claro" ? "claro" : "oscuro";
  const size = Math.min(1024, Math.max(96, Number(searchParams.get("size")) || 512));
  const descarga = searchParams.get("download") === "1";

  try {
    const svg = await QRCode.toString(destino, {
      type: "svg",
      margin: 1,
      width: size,
      errorCorrectionLevel: "M",
      color: coloresQr(tema),
    });

    return new NextResponse(svg, {
      headers: {
        "Content-Type": "image/svg+xml; charset=utf-8",
        "Content-Disposition": `${descarga ? "attachment" : "inline"}; filename="qr-carrera-oficial.svg"`,
        "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
      },
    });
  } catch {
    return NextResponse.json({ error: "No se pudo generar el QR." }, { status: 500 });
  }
}
