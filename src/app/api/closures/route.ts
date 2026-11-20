import { NextResponse } from "next/server";
import { getCortesActivos } from "@/lib/data/streets";
import { dayDate, getDay, toHHMM } from "@/lib/demo-clock";
import type { DayId } from "@/lib/types";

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
  const cortes = getCortesActivos(when);

  return NextResponse.json(
    {
      source: "simulated",
      at: when.toISOString(),
      dia: getDay("sabado-santo").id,
      hora: toHHMM(when),
      total: cortes.length,
      cortes,
    },
    {
      headers: {
        "Cache-Control": "no-store",
        "Access-Control-Allow-Origin": "*",
      },
    },
  );
}
