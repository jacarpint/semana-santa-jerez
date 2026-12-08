import type { WeatherDay, WeatherHour, WeatherMinuto, WeatherNow } from "./types";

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
    time?: string;
    temperature_2m?: number;
    apparent_temperature?: number;
    relative_humidity_2m?: number;
    weather_code?: number;
    precipitation?: number;
    wind_speed_10m?: number;
    wind_direction_10m?: number;
    wind_gusts_10m?: number;
  };
  minutely_15?: {
    time?: string[];
    precipitation?: number[];
    precipitation_probability?: number[];
    weather_code?: number[];
    wind_speed_10m?: number[];
    wind_direction_10m?: number[];
    wind_gusts_10m?: number[];
  };
  hourly?: {
    time?: string[];
    temperature_2m?: number[];
    weather_code?: number[];
    precipitation_probability?: number[];
    precipitation?: number[];
    wind_speed_10m?: number[];
    wind_direction_10m?: number[];
    wind_gusts_10m?: number[];
  };
  daily?: {
    time?: string[];
    temperature_2m_max?: number[];
    temperature_2m_min?: number[];
    weather_code?: number[];
    precipitation_probability_max?: number[];
    precipitation_sum?: number[];
    wind_gusts_10m_max?: number[];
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
    vientoDir: 0,
    rachas: 0,
    precipitacion: 0,
    humedad: 60,
    lluviaProb: 5,
    actualizado: new Date().toISOString(),
    minutos: [],
    horas: [],
    dias: [],
  };
}

function isoHourKey(fecha: string, hora: string): string {
  return `${fecha}T${hora}:00`;
}

export async function getWeather(): Promise<WeatherNow> {
  const url = new URL("https://api.open-meteo.com/v1/forecast");
  url.searchParams.set("latitude", String(LAT));
  url.searchParams.set("longitude", String(LON));
  url.searchParams.set(
    "current",
    "temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,precipitation,wind_speed_10m,wind_direction_10m,wind_gusts_10m",
  );
  url.searchParams.set(
    "minutely_15",
    "precipitation,precipitation_probability,weather_code,wind_speed_10m,wind_direction_10m,wind_gusts_10m",
  );
  url.searchParams.set(
    "hourly",
    "temperature_2m,weather_code,precipitation_probability,precipitation,wind_speed_10m,wind_direction_10m,wind_gusts_10m",
  );
  url.searchParams.set(
    "daily",
    "temperature_2m_max,temperature_2m_min,weather_code,precipitation_probability_max,precipitation_sum,wind_gusts_10m_max",
  );
  url.searchParams.set("timezone", "Europe/Madrid");
  url.searchParams.set("forecast_days", "10");

  try {
    const res = await fetch(url, {
      next: { revalidate: 300 },
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return fallback();
    const data = (await res.json()) as OpenMeteoResponse;
    const current = data.current;
    if (!current) return fallback();

    const hourly = data.hourly;
    const allHoras: WeatherHour[] =
      hourly?.time?.map((iso, i) => {
        const fecha = iso.slice(0, 10);
        const hora = iso.slice(11, 16);
        return {
          fecha,
          hora,
          temperatura: Math.round(hourly.temperature_2m?.[i] ?? 0),
          codigo: hourly.weather_code?.[i] ?? 0,
          lluviaProb: hourly.precipitation_probability?.[i] ?? 0,
          lluviaMm: Number((hourly.precipitation?.[i] ?? 0).toFixed(1)),
          viento: Math.round(hourly.wind_speed_10m?.[i] ?? 0),
          vientoDir: Math.round(hourly.wind_direction_10m?.[i] ?? 0),
          rachas: Math.round(hourly.wind_gusts_10m?.[i] ?? 0),
        };
      }) ?? [];

    const allMinutos: WeatherMinuto[] =
      data.minutely_15?.time?.map((iso, i) => ({
        fecha: iso.slice(0, 10),
        hora: iso.slice(11, 16),
        codigo: data.minutely_15?.weather_code?.[i] ?? 0,
        lluviaProb: data.minutely_15?.precipitation_probability?.[i] ?? 0,
        lluviaMm: Number((data.minutely_15?.precipitation?.[i] ?? 0).toFixed(2)),
        viento: Math.round(data.minutely_15?.wind_speed_10m?.[i] ?? 0),
        vientoDir: Math.round(data.minutely_15?.wind_direction_10m?.[i] ?? 0),
        rachas: Math.round(data.minutely_15?.wind_gusts_10m?.[i] ?? 0),
      })) ?? [];
    const ahoraIso = current.time ?? "";
    let indiceMinuto = allMinutos.findIndex(
      (minuto) => `${minuto.fecha}T${minuto.hora}` >= ahoraIso,
    );
    if (indiceMinuto < 0) indiceMinuto = 0;
    const minutos = allMinutos.slice(indiceMinuto, indiceMinuto + 8);

    // La UI muestra "próximas horas": empezamos en la hora actual de Madrid,
    // no a las 00:00 del primer día. No usamos la hora local del servidor
    // porque puede estar en UTC.
    const partes = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Europe/Madrid",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      hourCycle: "h23",
    }).formatToParts(new Date());
    const parte = (tipo: string) => partes.find((p) => p.type === tipo)?.value ?? "";
    const nowKey = `${parte("year")}-${parte("month")}-${parte("day")}T${parte("hour")}:00:00`;
    const currentIndex = allHoras.findIndex((hora) => isoHourKey(hora.fecha, hora.hora) === nowKey);
    const horas = currentIndex >= 0 ? allHoras.slice(currentIndex) : allHoras;

    const dias: WeatherDay[] =
      data.daily?.time?.map((fecha, i) => ({
        fecha,
        max: Math.round(data.daily?.temperature_2m_max?.[i] ?? 0),
        min: Math.round(data.daily?.temperature_2m_min?.[i] ?? 0),
        codigo: data.daily?.weather_code?.[i] ?? 0,
        lluviaProb: data.daily?.precipitation_probability_max?.[i] ?? 0,
        lluviaMm: Number((data.daily?.precipitation_sum?.[i] ?? 0).toFixed(1)),
        vientoMax: Math.round(data.daily?.wind_gusts_10m_max?.[i] ?? 0),
      })) ?? [];

    return {
      temperatura: Math.round(current.temperature_2m ?? 0),
      sensacion: Math.round(current.apparent_temperature ?? 0),
      codigo: current.weather_code ?? 0,
      descripcion: descripcionClima(current.weather_code ?? 0),
      viento: Math.round(current.wind_speed_10m ?? 0),
      vientoDir: Math.round(current.wind_direction_10m ?? 0),
      rachas: Math.round(current.wind_gusts_10m ?? 0),
      precipitacion: Number((current.precipitation ?? 0).toFixed(2)),
      humedad: Math.round(current.relative_humidity_2m ?? 0),
      lluviaProb: horas[0]?.lluviaProb ?? 0,
      actualizado: new Date().toISOString(),
      minutos,
      horas,
      dias,
    };
  } catch {
    return fallback();
  }
}
