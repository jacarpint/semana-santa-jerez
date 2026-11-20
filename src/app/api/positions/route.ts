import { NextResponse } from "next/server";
import { COFRADIAS } from "@/lib/data/cofradias";
import { getEstadoEnVivo } from "@/lib/simulator";
import { getVentana } from "@/lib/horario";
import { dayDate, getDay, toHHMM } from "@/lib/demo-clock";
import type { DayId } from "@/lib/types";

/**
 * API pública de posiciones (modo SIMULADO).
 *
 * Es el contrato que en producción servirá el backend con GPS real: la app
 * consume exactamente esta forma. Ver `docs/API-POSICIONES.md`.
 *
 * GET /api/positions?day=sabado-santo&time=21:10
 * GET /api/positions?at=2027-03-27T21:10:00
 */
export const dynamic = "force-dynamic";

const DAY_IDS = new Set<string>([
  "domingo-ramos",
  "lunes-santo",
  "martes-santo",
  "miercoles-santo",
  "jueves-santo",
  "madrugada",
  "viernes-santo",
  "sabado-santo",
  "domingo-resurreccion",
]);

function resolveMoment(searchParams: URLSearchParams): Date {
  const at = searchParams.get("at");
  if (at) {
    const parsed = new Date(at);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  const day = searchParams.get("day");
  const time = searchParams.get("time") ?? "21:10";
  const dayId: DayId = day && DAY_IDS.has(day) ? (day as DayId) : "sabado-santo";
  const base = dayDate(dayId);
  const [h, m] = time.split(":").map(Number);
  base.setHours(h || 0, m || 0, 0, 0);
  return base;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const when = resolveMoment(searchParams);

  const cofradias = COFRADIAS.map((cofradia) => {
    const vivo = getEstadoEnVivo(cofradia, when);
    const ventana = getVentana(cofradia);
    return {
      id: cofradia.id,
      slug: cofradia.slug,
      nombre: cofradia.nombreCorto,
      dia: cofradia.dia,
      estado: vivo.estado,
      posicion: vivo.posicion,
      cola: vivo.cola,
      progreso: Number(vivo.progreso.toFixed(3)),
      hitoSiguiente: vivo.hitoSiguiente,
      minutosParaSalida: vivo.minutosParaSalida,
      minutosParaEncierro: vivo.minutosParaEncierro,
      horario: {
        salida: cofradia.horario.salida,
        carreraInicio: cofradia.horario.carreraInicio,
        carreraFin: cofradia.horario.carreraFin,
        encierro: cofradia.horario.encierro,
      },
      ventana: {
        salida: ventana.salida.toISOString(),
        encierro: ventana.encierro.toISOString(),
      },
    };
  });

  const activas = cofradias.filter(
    (c) => c.estado === "en-la-calle" || c.estado === "en-carrera" || c.estado === "volviendo",
  );

  return NextResponse.json(
    {
      source: "simulated",
      mode: "demo",
      generatedAt: new Date().toISOString(),
      at: when.toISOString(),
      dia: getDay(cofradias[0]?.dia ?? "sabado-santo").id,
      hora: toHHMM(when),
      resumen: {
        total: cofradias.length,
        enLaCalle: activas.length,
        enCarrera: cofradias.filter((c) => c.estado === "en-carrera").length,
      },
      cofradias,
    },
    {
      headers: {
        "Cache-Control": "no-store",
        "Access-Control-Allow-Origin": "*",
      },
    },
  );
}
