import { NextResponse } from "next/server";
import { getWeather } from "@/lib/weather";
import type { VientoData, VientoPunto } from "@/lib/weather-layers";

export const dynamic = "force-dynamic";

/**
 * Rejilla de viento alrededor de Jerez con Open-Meteo (sin clave).
 *
 * 9×9 puntos separados ~2,2 km sobre un marco algo mayor que la ciudad: la capa
 * del mapa interpola el campo y dibuja partículas con estelas; cuanto más
 * continua es la rejilla, menos se nota el «pegote» de cada punto.
 */
const LAT_MIN = 36.6;
const LAT_MAX = 36.78;
const LON_MIN = -6.24;
const LON_MAX = -6.02;
const LADO = 9;

const HEADERS = {
  "Cache-Control": "public, max-age=900, stale-while-revalidate=1800",
} as const;

interface OpenMeteoLocation {
  latitude?: number;
  longitude?: number;
  current?: {
    wind_speed_10m?: number;
    wind_direction_10m?: number;
    wind_gusts_10m?: number;
  };
}

function rejilla(): { lat: number; lon: number }[] {
  const puntos: { lat: number; lon: number }[] = [];
  for (let i = 0; i < LADO; i += 1) {
    for (let j = 0; j < LADO; j += 1) {
      puntos.push({
        lat: LAT_MIN + ((LAT_MAX - LAT_MIN) * i) / (LADO - 1),
        lon: LON_MIN + ((LON_MAX - LON_MIN) * j) / (LADO - 1),
      });
    }
  }
  return puntos;
}

function desdeClima(w: Awaited<ReturnType<typeof getWeather>>): VientoData {
  const puntos: VientoPunto[] = rejilla().map((punto) => ({
    ...punto,
    dir: w.vientoDir ?? 0,
    viento: w.viento,
    rachas: w.rachas ?? 0,
  }));
  return { actualizado: new Date().toISOString(), puntos };
}

export async function GET(): Promise<NextResponse> {
  const puntos = rejilla();

  try {
    const url = new URL("https://api.open-meteo.com/v1/forecast");
    url.searchParams.set("latitude", puntos.map((punto) => punto.lat.toFixed(4)).join(","));
    url.searchParams.set("longitude", puntos.map((punto) => punto.lon.toFixed(4)).join(","));
    url.searchParams.set("current", "wind_speed_10m,wind_direction_10m,wind_gusts_10m");
    url.searchParams.set("timezone", "Europe/Madrid");

    const respuesta = await fetch(url, {
      next: { revalidate: 900 },
      signal: AbortSignal.timeout(4000),
    });
    if (!respuesta.ok) throw new Error(`viento ${respuesta.status}`);
    const crudo = (await respuesta.json()) as OpenMeteoLocation[] | OpenMeteoLocation;
    const lista = Array.isArray(crudo) ? crudo : [crudo];

    const salida: VientoPunto[] = lista
      .map((item, indice) => {
        const base = puntos[indice] ?? puntos[0]!;
        return {
          lat: typeof item.latitude === "number" ? item.latitude : base.lat,
          lon: typeof item.longitude === "number" ? item.longitude : base.lon,
          dir: Math.round(item.current?.wind_direction_10m ?? 0),
          viento: Math.round(item.current?.wind_speed_10m ?? 0),
          rachas: Math.round(item.current?.wind_gusts_10m ?? 0),
        };
      })
      .filter((punto) => Number.isFinite(punto.lat) && Number.isFinite(punto.lon));

    if (salida.length === 0) throw new Error("rejilla vacía");
    const cuerpo: VientoData = { actualizado: new Date().toISOString(), puntos: salida };
    return NextResponse.json(cuerpo, { headers: HEADERS });
  } catch {
    // Si la rejilla falla, se usa el viento actual de Jerez en toda la ciudad.
    const clima = await getWeather();
    return NextResponse.json(desdeClima(clima), { headers: { "Cache-Control": "no-store" } });
  }
}
