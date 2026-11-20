import { NextResponse } from "next/server";
import { COFRADIAS } from "@/lib/data/cofradias";
import { getHorasDePaso } from "@/lib/simulator";

/**
 * API pública de hermandades (datos de demostración).
 * GET /api/cofradias          → listado
 * GET /api/cofradias?id=slug  → detalle
 */
export const revalidate = 3600;

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");

  if (id) {
    const cofradia = COFRADIAS.find((c) => c.slug === id || c.id === id);
    if (!cofradia) {
      return NextResponse.json({ error: "cofradia_no_encontrada" }, { status: 404 });
    }
    return NextResponse.json(
      {
        source: "simulated",
        cofradia: {
          ...cofradia,
          horasDePaso: getHorasDePaso(cofradia),
        },
      },
      { headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" } },
    );
  }

  return NextResponse.json(
    {
      source: "simulated",
      aviso: "Horarios base del programa oficial 2026, aplicados al calendario de 2027.",
      total: COFRADIAS.length,
      cofradias: COFRADIAS.map((c) => ({
        id: c.id,
        slug: c.slug,
        nombre: c.nombre,
        nombreCorto: c.nombreCorto,
        dia: c.dia,
        templo: c.templo,
        colores: c.colores,
        emblema: c.emblema,
        hermanos: c.hermanos,
        nazarenos: c.nazarenos,
        pasos: c.pasos.map((p) => ({ id: p.id, nombre: p.nombre, tipo: p.tipo })),
        horario: c.horario,
        duracionMin: c.recorrido.duracionTotalMin,
      })),
    },
    { headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" } },
  );
}
