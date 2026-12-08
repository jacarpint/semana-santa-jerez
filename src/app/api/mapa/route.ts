import { NextResponse } from "next/server";
import { comprobarAccesoApi } from "@/lib/api/acceso";
import {
  getAliasesRuntime,
  getCofradiasByDayRuntime,
  getCofradiasRuntime,
  getRuntimeInfo,
} from "@/lib/data/runtime";
import { resumirAgenda } from "@/lib/data/resumen";
import { getDay } from "@/lib/demo-clock";
import { getRecomendadosDelDia } from "@/lib/live/snapshot";
import { getAjustes } from "@/lib/db/ajustes";
import { SERVICIOS_2026 } from "@/lib/data/servicios-2026";
import type { DayId } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * El contenido del mapa solo cambia cuando el panel publica una versión nueva.
 * Una caché corta en el navegador/CDN ahorra trabajo sin arriesgar datos
 * viejos. Sin `stale-while-revalidate`: el margen de cortes vive en la BD y un
 * cuerpo viejo podía dibujar cortes con un margen distinto al del planificador
 * durante hasta cinco minutos. El ETag incluye el margen, así que tras 30 s se
 * revalida y llega el cuerpo nuevo si cambió.
 */
const CACHE_CONTROL = "public, max-age=30, must-revalidate";

const DAYS = new Set<DayId>([
  "sabado-pasion",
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

/**
 * ETag fuerte: la versión publicada, el margen de cortes y el día identifican
 * por completo el cuerpo (la fecha y los horarios dependen del día, no del
 * reloj). Si no hay versión se usa la fuente, para no confundir el dataset de
 * demostración con una publicación sin número.
 */
function etagDe(
  info: { source: "published" | "demo"; version: number | null },
  day: DayId,
  margenCorteMin: number,
): string {
  const marca = info.version === null ? info.source : `v${info.version}`;
  // El margen vive en la BD, no en la publicación: cambiarlo debe invalidar
  // la caché aunque no haya una versión nueva de la temporada. El build id
  // cierra la ventana en la que un despliegue cambia servicios o agenda sin
  // cambiar versión y el cliente conserva un 304 con el cuerpo anterior.
  const build = process.env.NEXT_PUBLIC_BUILD_ID ?? "dev";
  return `"${marca}-m${margenCorteMin}-b${build}-${day}"`;
}

/**
 * Compara la cabecera `If-None-Match` con nuestro ETag. Acepta listas, el
 * comodín `*` y la forma débil `W/"..."`, aunque el nuestro sea fuerte.
 */
function coincideIfNoneMatch(cabecera: string | null, etag: string): boolean {
  if (!cabecera) return false;
  return cabecera.split(",").some((valor) => {
    const limpio = valor.trim();
    return limpio === "*" || limpio === etag || limpio === `W/${etag}`;
  });
}

/**
 * Datos del mapa para un día: recorridos completos solo de ese día, puntos
 * recomendados y una agenda ligera de la semana para el próximo hito.
 *
 * Lee la temporada publicada por el panel con respaldo al dataset generado.
 */
export async function GET(request: Request): Promise<NextResponse> {
  const acceso = await comprobarAccesoApi(request, "mapa");
  if ("response" in acceso) return acceso.response;

  const requestUrl = new URL(request.url);
  const param = requestUrl.searchParams.get("day");
  const day: DayId = param && DAYS.has(param as DayId) ? (param as DayId) : "sabado-santo";

  // Primero solo la versión: si el cliente ya tiene ese ETag no hace falta
  // cargar las 46 cofradías ni resumir la agenda para responder 304.
  const [info, { margenCorteMin }] = await Promise.all([getRuntimeInfo(), getAjustes()]);
  const etag = etagDe(info, day, margenCorteMin);
  const cabeceras = {
    ETag: etag,
    "Cache-Control": CACHE_CONTROL,
  };
  if (coincideIfNoneMatch(request.headers.get("if-none-match"), etag)) {
    return new NextResponse(null, { status: 304, headers: cabeceras });
  }

  const [base, semana] = await Promise.all([
    getCofradiasByDayRuntime(day),
    getCofradiasRuntime(),
  ]);
  const cofradias =
    day === "madrugada"
      ? [
          ...(await getCofradiasByDayRuntime("jueves-santo")),
          ...base,
        ]
      : base;

  return NextResponse.json(
    {
      day,
      fecha: getDay(day).fecha,
      source: info.source,
      version: info.version,
      // El mismo margen que usan /api/closures y /api/rutas: el mapa no debe
      // pedir /api/configuracion por separado ni quedarse con el valor de entorno.
      margenCorteMin,
      // Slugs antiguos → actuales, para resolver enlaces compartidos.
      aliases: await getAliasesRuntime(),
      cofradias,
      puntos: getRecomendadosDelDia(day, semana),
      servicios: SERVICIOS_2026,
      agenda: semana.map(resumirAgenda),
    },
    { headers: cabeceras },
  );
}
