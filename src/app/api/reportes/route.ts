import { NextResponse } from "next/server";
import { getPoint } from "@/lib/data/places";
import {
  VENTANA_REPORTES_MS,
  reporteSchema,
} from "@/lib/data/reportes";
import { crearReporte, listarReportesAprobados } from "@/lib/db/reportes";
import { ipDe, permitir } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Avisos ciudadanos.
 *
 * POST /api/reportes  → crea un aviso pendiente de moderación (5 cada 10 min/IP)
 * GET  /api/reportes  → avisos aprobados en las últimas 6 horas
 */
export async function GET(): Promise<NextResponse> {
  const desde = new Date(Date.now() - VENTANA_REPORTES_MS);
  const reportes = await listarReportesAprobados(desde, 60);
  return NextResponse.json(
    {
      total: reportes.length,
      ventanaHoras: VENTANA_REPORTES_MS / 3_600_000,
      reportes,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(request: Request): Promise<NextResponse> {
  if (!permitir(`reportes:${ipDe(request)}`, 5, 10 * 60_000)) {
    return NextResponse.json(
      { error: "Demasiados avisos seguidos. Espera unos minutos." },
      { status: 429, headers: { "Cache-Control": "no-store" } },
    );
  }

  const body = await request.json().catch(() => null);
  const validado = reporteSchema.safeParse(body);
  if (!validado.success) {
    return NextResponse.json(
      {
        error: "Revisa el aviso",
        detalles: validado.error.issues.slice(0, 3).map((issue) => issue.message),
      },
      { status: 400 },
    );
  }

  const datos = validado.data;
  let lat = datos.lat ?? null;
  let lon = datos.lon ?? null;

  if (datos.puntoId) {
    try {
      const punto = getPoint(datos.puntoId);
      lat = punto.lat;
      lon = punto.lon;
    } catch {
      return NextResponse.json({ error: "Punto desconocido" }, { status: 400 });
    }
  }

  const reporte = await crearReporte({
    tipo: datos.tipo,
    descripcion: datos.descripcion,
    lat,
    lon,
    puntoId: datos.puntoId ?? null,
    cofradiaSlug: datos.cofradiaSlug ?? null,
  });

  return NextResponse.json(
    {
      ok: true,
      reporte,
      mensaje: "Aviso recibido. Se publicará cuando el equipo lo revise.",
    },
    { status: 201, headers: { "Cache-Control": "no-store" } },
  );
}
