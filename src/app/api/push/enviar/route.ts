import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { enviarPendientes } from "@/lib/push/send";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function autorizado(request: Request): boolean {
  const secret = process.env.PUSH_CRON_SECRET;
  if (!secret) return false;
  // El secreto viaja en la cabecera: en la URL acabaría en logs y proxies.
  const coincidencia = request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i);
  if (!coincidencia) return false;
  const recibido = Buffer.from(coincidencia[1]!.trim());
  const esperado = Buffer.from(secret);
  return recibido.length === esperado.length && timingSafeEqual(recibido, esperado);
}

async function ejecutar(request: Request): Promise<NextResponse> {
  if (!process.env.PUSH_CRON_SECRET) {
    return NextResponse.json(
      { error: "PUSH_CRON_SECRET no está configurado." },
      { status: 503 },
    );
  }
  if (!autorizado(request)) {
    return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  }
  const resultado = await enviarPendientes();
  return NextResponse.json(resultado, { headers: { "Cache-Control": "no-store" } });
}

export async function GET(request: Request): Promise<NextResponse> {
  return ejecutar(request);
}

export async function POST(request: Request): Promise<NextResponse> {
  return ejecutar(request);
}
