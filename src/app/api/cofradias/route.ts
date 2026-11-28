import { NextResponse } from "next/server";
import { comprobarAccesoApi } from "@/lib/api/acceso";
import { CofradiaDetalleSchema, CofradiasListadoSchema, validarRespuesta } from "@/lib/api/contracts";
import { getCofradiaRuntime, getCofradiasRuntime, getRuntimeInfo } from "@/lib/data/runtime";
import { getHorasDePaso } from "@/lib/simulator";
import { registrar } from "@/lib/log";

/**
 * API pública de hermandades.
 * GET /api/cofradias          → listado
 * GET /api/cofradias?id=slug  → detalle
 */
export const dynamic = "force-dynamic";

const HEADERS = {
  "Cache-Control": "no-store",
  
};

/**
 * La respuesta se construye aquí, así que un fallo del contrato es siempre un
 * error de programación: se registra con detalle y se devuelve 500 en vez de
 * servir una forma distinta a la documentada.
 */
function respuestaInvalida(contexto: string, detalle: string): NextResponse {
  registrar("api.cofradias.respuesta_invalida", "error", { contexto, detalle });
  return NextResponse.json({ error: "respuesta_invalida" }, { status: 500, headers: HEADERS });
}

export async function GET(request: Request) {
  const acceso = await comprobarAccesoApi(request, "cofradias");
  if ("response" in acceso) return acceso.response;

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  const info = await getRuntimeInfo();

  if (id) {
    const cofradia = await getCofradiaRuntime(id);
    if (!cofradia) {
      return NextResponse.json({ error: "cofradia_no_encontrada" }, { status: 404 });
    }
    const cuerpo = {
      source: info.source,
      version: info.version,
      cofradia: {
        ...cofradia,
        horasDePaso: getHorasDePaso(cofradia),
      },
    };
    const validado = validarRespuesta(CofradiaDetalleSchema, cuerpo);
    if (!validado.ok) return respuestaInvalida("detalle", validado.detalle);
    return NextResponse.json(validado.datos, { headers: HEADERS });
  }

  const cofradias = await getCofradiasRuntime();
  const cuerpo = {
    source: info.source,
    version: info.version,
    aviso:
      info.source === "published"
        ? "Datos publicados desde el panel de administración."
        : "Horarios base del programa oficial 2026, aplicados al calendario de 2027.",
    total: cofradias.length,
    cofradias: cofradias.map((c) => ({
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
  };

  // El listado son 46 fichas: se valida sin `throw` para no convertir un fallo
  // de contrato en una excepción sin contexto en el log de Next.
  const validado = validarRespuesta(CofradiasListadoSchema, cuerpo);
  if (!validado.ok) return respuestaInvalida("listado", validado.detalle);
  return NextResponse.json(validado.datos, { headers: HEADERS });
}
