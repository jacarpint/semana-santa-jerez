import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { listCofradias } from "@/lib/db/cofradias";
import { generarCsv } from "@/lib/data/csv";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Descarga el CSV editable de cofradías (solo administrador).
 *
 * Es el mismo formato que acepta `/admin/importar`: se puede abrir en Excel,
 * corregir censos o nombres y volver a subirlo.
 */
export async function GET(): Promise<NextResponse> {
  if (!(await getSession())) {
    return NextResponse.json({ error: "no_autorizado" }, { status: 401 });
  }

  const cofradias = await listCofradias();
  return new NextResponse(generarCsv(cofradias), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="cofradias-2027.csv"',
      "Cache-Control": "no-store",
    },
  });
}
