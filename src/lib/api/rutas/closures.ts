import { NextResponse } from "next/server";
import { comprobarAccesoApi } from "@/lib/api/acceso";
import { CortesSchema, validarRespuesta } from "@/lib/api/contracts";
import { getCortesActivos } from "@/lib/cortes";
import { getCofradiasRuntime } from "@/lib/data/runtime";
import { cortesConTrazado } from "@/lib/data/streets";
import { getAjustes } from "@/lib/db/ajustes";
import { dayIdOfDate, momentoDeJornada, toHHMM } from "@/lib/demo-clock";
import type { DayId } from "@/lib/types";
import { registrar } from "@/lib/log";

/**
 * API pública de cortes de calle (simulados).
 * GET /api/closures?day=sabado-santo&time=21:10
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

/** Fallo del contrato: se registra el detalle y se responde 500 tipado. */
function respuestaInvalida(detalle: string): NextResponse {
  registrar("api.closures.respuesta_invalida", "error", { detalle });
  return NextResponse.json(
    { error: "respuesta_invalida" },
    {
      status: 500,
      headers: {
        "Cache-Control": "no-store",
          },
    },
  );
}

/**
 * Momento y día pedidos. El día de la respuesta debe ser el de `?day` (o el que
 * corresponda a `?at`), no un valor fijo: el cliente lo usa para casar los
 * cortes con la jornada que está viendo.
 */
const HORA_VALIDA = /^([01]\d|2[0-3]):[0-5]\d$/;

function resolveMoment(
  searchParams: URLSearchParams,
): { when: Date; dayId: DayId } | { error: string } {
  const at = searchParams.get("at");
  if (at) {
    const parsed = new Date(at);
    if (!Number.isNaN(parsed.getTime())) return { when: parsed, dayId: dayIdOfDate(parsed) };
  }
  const day = searchParams.get("day");
  const time = searchParams.get("time") ?? "21:10";
  if (!HORA_VALIDA.test(time)) return { error: "Hora `time` no válida (HH:MM)" };
  const dayId: DayId = day && DAY_IDS.has(day) ? (day as DayId) : "sabado-santo";
  // Misma regla que el mapa: una hora anterior al corte pertenece a la
  // madrugada siguiente y no al mismo día civil.
  return { when: momentoDeJornada(dayId, time), dayId };
}

export async function GET(request: Request) {
  const acceso = await comprobarAccesoApi(request, "closures");
  if ("response" in acceso) return acceso.response;

  const { searchParams } = new URL(request.url);
  const momento = resolveMoment(searchParams);
  if ("error" in momento) {
    return NextResponse.json(
      { error: momento.error },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }
  const { when, dayId } = momento;
  const { margenCorteMin } = await getAjustes();
  const cofradias = await getCofradiasRuntime();
  const cortes = getCortesActivos(when, cofradias, margenCorteMin);

  const cuerpo = {
    source: "simulated",
    at: when.toISOString(),
    dia: dayId,
    hora: toHHMM(when),
    total: cortes.length,
    // La ruta ya calculaba los cortes con este margen: devolverlo permite al
    // cliente explicar el tramo ocupado sin pedir /api/configuracion aparte.
    margenCorteMin,
    cortes: cortesConTrazado(cortes),
  };

  const validado = validarRespuesta(CortesSchema, cuerpo);
  if (!validado.ok) return respuestaInvalida(validado.detalle);
  return NextResponse.json(validado.datos, {
    headers: {
      "Cache-Control": "no-store",
      },
  });
}
