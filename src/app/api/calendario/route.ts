import { NextResponse } from "next/server";
import { comprobarAccesoApi } from "@/lib/api/acceso";
import { getCofradiasRuntime } from "@/lib/data/runtime";
import { eventoDeCofradia, generarICS } from "@/lib/calendar";
import type { Cofradia } from "@/lib/types";

export const runtime = "nodejs";

/**
 * Calendario iCalendar de una cofradía, de un día o de una lista.
 *
 * - `?cofradia=las-angustias`
 * - `?dia=domingo-ramos`
 * - `?cofradias=slug1,slug2` (para "Mi Semana")
 */
export async function GET(request: Request): Promise<NextResponse> {
  const acceso = await comprobarAccesoApi(request, "calendario");
  if ("response" in acceso) return acceso.response;

  const url = new URL(request.url);
  const slug = url.searchParams.get("cofradia");
  const dia = url.searchParams.get("dia");
  const lista = url.searchParams.get("cofradias");
  const semana = url.searchParams.get("semana");
  const todas = await getCofradiasRuntime();

  let cofradias: Cofradia[] = [];
  let nombre = "Semana Santa de Jerez";
  let descripcion =
    "Horarios de la Semana Santa de Jerez. Datos base del programa oficial 2026 aplicados a 2027.";
  let archivo = "semana-santa-jerez.ics";

  if (slug) {
    const cofradia = todas.find((c) => c.slug === slug || c.id === slug);
    if (!cofradia) {
      return NextResponse.json({ error: "Hermandad no encontrada." }, { status: 404 });
    }
    cofradias = [cofradia];
    nombre = `${cofradia.nombreCorto} · Semana Santa de Jerez`;
    archivo = `${cofradia.slug}.ics`;
  } else if (dia) {
    cofradias = todas.filter((c) => c.dia === (dia as Cofradia["dia"]));
    if (cofradias.length === 0) {
      return NextResponse.json({ error: "Día no válido o sin hermandades." }, { status: 404 });
    }
    nombre = `Semana Santa de Jerez · ${dia}`;
    archivo = `semana-santa-jerez-${dia}.ics`;
  } else if (lista) {
    const ids = new Set(
      lista
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean),
    );
    cofradias = todas.filter((cofradia) => ids.has(cofradia.slug) || ids.has(cofradia.id));
    if (cofradias.length === 0) {
      return NextResponse.json({ error: "No hay hermandades seleccionadas." }, { status: 404 });
    }
    nombre = "Mi Semana · Semana Santa de Jerez";
    descripcion = "Agenda de las hermandades guardadas en Mi Semana.";
    archivo = "mi-plan-semana-santa-jerez.ics";
  } else if (semana) {
    cofradias = todas;
    nombre = "Semana Santa de Jerez 2027";
    archivo = "semana-santa-jerez-2027.ics";
  } else {
    return NextResponse.json(
      { error: "Indica ?cofradia=, ?dia=, ?cofradias= o ?semana=1." },
      { status: 400 },
    );
  }

  const origen = process.env.NEXT_PUBLIC_SITE_URL?.trim() || url.origin;
  const suscribir = url.searchParams.get("suscribir") === "1";
  const ics = generarICS(
    cofradias.map((cofradia) => eventoDeCofradia(cofradia, origen)),
    { nombre, descripcion, urlBase: origen },
  );

  return new NextResponse(ics, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `${suscribir ? "inline" : "attachment"}; filename="${archivo}"`,
      "Cache-Control": "public, max-age=3600",
    },
  });
}
