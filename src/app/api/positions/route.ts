import { NextResponse } from "next/server";
import { comprobarAccesoApi } from "@/lib/api/acceso";
import { PosicionesSchema, validarRespuesta } from "@/lib/api/contracts";
import { getCofradiasRuntime, getRuntimeInfo } from "@/lib/data/runtime";
import { estaEnLaCalle, getEstadoEnVivo } from "@/lib/simulator";
import { getVentana } from "@/lib/horario";
import { DEMO_DAYS, dayIdOfDate, momentoDeJornada, toHHMM } from "@/lib/demo-clock";
import type { DayId } from "@/lib/types";
import { registrar } from "@/lib/log";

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

const DAY_IDS = new Set<string>(DEMO_DAYS.map((dia) => dia.id));

/** Fallo del contrato: se registra el detalle y se responde 500 tipado. */
function respuestaInvalida(detalle: string): NextResponse {
  registrar("api.positions.respuesta_invalida", "error", { detalle });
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

/** Momento y día pedidos: un día fuera del contrato es un error del cliente. */
function resolveMoment(
  searchParams: URLSearchParams,
): { when: Date; dayId: DayId } | { error: string } {
  const at = searchParams.get("at");
  if (at) {
    const parsed = new Date(at);
    if (Number.isNaN(parsed.getTime())) return { error: "Fecha `at` no válida" };
    return { when: parsed, dayId: dayIdOfDate(parsed) };
  }
  const day = searchParams.get("day") ?? "sabado-santo";
  if (!DAY_IDS.has(day)) return { error: `Día \`${day}\` no reconocido` };
  const time = searchParams.get("time") ?? "21:10";
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return { error: "Hora `time` no válida (HH:MM)" };
  // Misma regla que el reloj y el mapa: una hora anterior al corte de la
  // jornada pertenece a la madrugada siguiente. Antes la API la situaba en el
  // mismo día civil y podía devolver posiciones distintas a las del mapa.
  return { when: momentoDeJornada(day as DayId, time), dayId: day as DayId };
}

export async function GET(request: Request) {
  const acceso = await comprobarAccesoApi(request, "positions");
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
  const [datos, info] = await Promise.all([getCofradiasRuntime(), getRuntimeInfo()]);

  const cofradias = datos.map((cofradia) => {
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
      minutosParaRecogida: vivo.minutosParaRecogida,
      horario: { ...cofradia.horario },
      ventana: {
        salida: ventana.salida.toISOString(),
        salidaUltimoPaso: ventana.salidaUltimoPaso.toISOString(),
        estacion: ventana.estacion.toISOString(),
        recogidaCruz: ventana.recogidaCruz.toISOString(),
        recogida: ventana.recogida.toISOString(),
      },
    };
  });

  const activas = cofradias.filter((c) => estaEnLaCalle(c.estado));

  const cuerpo = {
    source: "simulated",
    mode: "demo",
    version: info.version,
    generatedAt: new Date().toISOString(),
    at: when.toISOString(),
    dia: dayId,
    hora: toHHMM(when),
    resumen: {
      total: cofradias.length,
      enLaCalle: activas.length,
      enCarrera: cofradias.filter((c) => c.estado === "en-carrera").length,
    },
    cofradias,
  };

  // 46 posiciones con su ventana: la validación es barata, pero se hace sin
  // `throw` para no romper la respuesta con una excepción sin contexto.
  const validado = validarRespuesta(PosicionesSchema, cuerpo);
  if (!validado.ok) return respuestaInvalida(validado.detalle);
  return NextResponse.json(validado.datos, {
    headers: {
      "Cache-Control": "no-store",
      },
  });
}
