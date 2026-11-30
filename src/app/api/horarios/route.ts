import { NextResponse } from "next/server";
import { comprobarAccesoApi } from "@/lib/api/acceso";
import { getCofradiasRuntime, getRuntimeInfo } from "@/lib/data/runtime";
import { DEMO_DAYS, momentoDeJornada } from "@/lib/demo-clock";
import { getHorariosDelPunto, getPuntoHorario, PUNTOS_HORARIO } from "@/lib/live/horarios-punto";
import type { DayId } from "@/lib/types";

/** Horarios de paso por los puntos principales de la carrera. */
export const dynamic = "force-dynamic";

const HEADERS = { "Cache-Control": "no-store" };

export async function GET(request: Request) {
  const acceso = await comprobarAccesoApi(request, "cofradias");
  if ("response" in acceso) return acceso.response;

  const { searchParams } = new URL(request.url);
  const puntoId = searchParams.get("punto") ?? "catedral";
  const punto = getPuntoHorario(puntoId);
  if (!punto) {
    return NextResponse.json(
      { error: "punto_desconocido", puntos: PUNTOS_HORARIO.map((p) => p.id) },
      { status: 404, headers: HEADERS },
    );
  }

  const diaParam = searchParams.get("dia") ?? "sabado-santo";
  const dia = DEMO_DAYS.find((entrada) => entrada.id === diaParam)?.id as DayId | undefined;
  if (!dia) {
    return NextResponse.json(
      { error: "dia_desconocido", dias: DEMO_DAYS.map((entrada) => entrada.id) },
      { status: 400, headers: HEADERS },
    );
  }

  const horaParam = searchParams.get("hora") ?? "21:10";
  const hora = /^([01]\d|2[0-3]):[0-5]\d$/.test(horaParam) ? horaParam : "21:10";
  const ahora = momentoDeJornada(dia, hora);
  const [cofradias, info] = await Promise.all([getCofradiasRuntime(), getRuntimeInfo()]);

  const cuerpo = {
    source: info.source,
    version: info.version,
    aviso:
      "Horas oficiales de los controles publicados y tiempos estimados entre calles. Datos 2026 aplicados a 2027; no son oficiales.",
    ...getHorariosDelPunto(cofradias, punto, dia, ahora),
  };

  return NextResponse.json(cuerpo, { headers: HEADERS });
}
