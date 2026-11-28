import { NextResponse } from "next/server";
import { comprobarAccesoApi } from "@/lib/api/acceso";
import { PosicionesSchema, validarRespuesta } from "@/lib/api/contracts";
import { getCofradiasRuntime, getRuntimeInfo } from "@/lib/data/runtime";
import { getEstadoEnVivo } from "@/lib/simulator";
import { getVentana } from "@/lib/horario";
import { dayDate, dayIdOfDate, toHHMM } from "@/lib/demo-clock";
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

/** Fallo del contrato: se registra el detalle y se responde 500 tipado. */
function respuestaInvalida(detalle: string): NextResponse {
  console.error(`[api/positions] respuesta_invalida: ${detalle}`);
  return NextResponse.json(
    { error: "respuesta_invalida" },
    {
      status: 500,
      headers: {
        "Cache-Control": "no-store",
        "Access-Control-Allow-Origin": "*",
      },
    },
  );
}

/** Momento y día pedidos: la cabecera `dia` debe casar con `?day` o `?at`. */
function resolveMoment(searchParams: URLSearchParams): { when: Date; dayId: DayId } {
  const at = searchParams.get("at");
  if (at) {
    const parsed = new Date(at);
    if (!Number.isNaN(parsed.getTime())) return { when: parsed, dayId: dayIdOfDate(parsed) };
  }
  const day = searchParams.get("day");
  const time = searchParams.get("time") ?? "21:10";
  const dayId: DayId = day && DAY_IDS.has(day) ? (day as DayId) : "sabado-santo";
  const base = dayDate(dayId);
  const [h, m] = time.split(":").map(Number);
  base.setHours(h || 0, m || 0, 0, 0);
  return { when: base, dayId };
}

export async function GET(request: Request) {
  const acceso = await comprobarAccesoApi(request, "positions");
  if ("response" in acceso) return acceso.response;

  const { searchParams } = new URL(request.url);
  const { when, dayId } = resolveMoment(searchParams);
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

  const activas = cofradias.filter(
    (c) => c.estado === "en-la-calle" || c.estado === "en-carrera" || c.estado === "volviendo",
  );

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
      "Access-Control-Allow-Origin": "*",
    },
  });
}
