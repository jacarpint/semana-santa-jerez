import type { WeatherNow } from "./types";

/**
 * Clima en Jerez con Open-Meteo (gratuito, sin clave).
 * Se consulta desde el servidor (route handler) para no exponer la IP del
 * usuario y poder cachear 15 minutos.
 */

const LAT = Number(process.env.NEXT_PUBLIC_WEATHER_LAT ?? 36.6858);
const LON = Number(process.env.NEXT_PUBLIC_WEATHER_LON ?? -6.1265);

const DESCRIPCIONES: Record<number, string> = {
  0: "Despejado",
  1: "Mayormente despejado",
  2: "Parcialmente nublado",
  3: "Nublado",
  45: "Niebla",
  48: "Niebla helada",
  51: "Llovizna ligera",
  53: "Llovizna moderada",
  55: "Llovizna intensa",
  61: "Lluvia ligera",
  63: "Lluvia moderada",
  65: "Lluvia intensa",
  71: "Nieve ligera",
  73: "Nieve moderada",
  75: "Nieve intensa",
  80: "Chubascos ligeros",
  81: "Chubascos moderados",
  82: "Chubascos intensos",
  95: "Tormenta",
  96: "Tormenta con granizo",
  99: "Tormenta fuerte con granizo",
};

export function descripcionClima(codigo: number): string {
  return DESCRIPCIONES[codigo] ?? "Variable";
}

interface OpenMeteoResponse {
  current?: {
    temperature_2m?: number;
    apparent_temperature?: number;
    relative_humidity_2m?: number;
    weather_code?: number;
    wind_speed_10m?: number;
    precipitation?: number;
  };
  hourly?: {
    time?: string[];
    temperature_2m?: number[];
    weather_code?: number[];
    precipitation_probability?: number[];
  };
  daily?: {
    time?: string[];
    temperature_2m_max?: number[];
    temperature_2m_min?: number[];
    weather_code?: number[];
    precipitation_probability_max?: number[];
  };
}

/** Datos de respaldo si la API no responde: noche típica de abril en Jerez. */
function fallback(): WeatherNow {
  return {
    temperatura: 16,
    sensacion: 15,
    codigo: 0,
    descripcion: "Sin datos en tiempo real",
    viento: 8,
    humedad: 60,
    lluviaProb: 5,
    actualizado: new Date().toISOString(),
    horas: [],
    dias: [],
  };
}

export async function getWeather(): Promise<WeatherNow> {
  const url = new URL("https://api.open-meteo.com/v1/forecast");
  url.searchParams.set("latitude", String(LAT));
  url.searchParams.set("longitude", String(LON));
  url.searchParams.set(
    "current",
    "temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m",
  );
  url.searchParams.set(
    "hourly",
    "temperature_2m,weather_code,precipitation_probability",
  );
  url.searchParams.set(
    "daily",
    "temperature_2m_max,temperature_2m_min,weather_code,precipitation_probability_max",
  );
  url.searchParams.set("timezone", "Europe/Madrid");
  url.searchParams.set("forecast_days", "3");

  try {
    const res = await fetch(url, { next: { revalidate: 900 } });
    if (!res.ok) return fallback();
    const data = (await res.json()) as OpenMeteoResponse;
    const current = data.current;
    if (!current) return fallback();

    const hourly = data.hourly;
    const horas =
      hourly?.time?.slice(0, 12).map((iso, i) => ({
        hora: iso.slice(11, 16),
        temperatura: Math.round(hourly.temperature_2m?.[i] ?? 0),
        codigo: hourly.weather_code?.[i] ?? 0,
        lluviaProb: hourly.precipitation_probability?.[i] ?? 0,
      })) ?? [];

    const daily = data.daily;
    const dias =
      daily?.time?.map((fecha, i) => ({
        fecha,
        max: Math.round(daily.temperature_2m_max?.[i] ?? 0),
        min: Math.round(daily.temperature_2m_min?.[i] ?? 0),
        codigo: daily.weather_code?.[i] ?? 0,
        lluviaProb: daily.precipitation_probability_max?.[i] ?? 0,
      })) ?? [];

    return {
      temperatura: Math.round(current.temperature_2m ?? 0),
      sensacion: Math.round(current.apparent_temperature ?? 0),
      codigo: current.weather_code ?? 0,
      descripcion: descripcionClima(current.weather_code ?? 0),
      viento: Math.round(current.wind_speed_10m ?? 0),
      humedad: Math.round(current.relative_humidity_2m ?? 0),
      lluviaProb: horas[0]?.lluviaProb ?? 0,
      actualizado: new Date().toISOString(),
      horas,
      dias,
    };
  } catch {
    return fallback();
  }
}
