"use client";

import { useEffect, useState } from "react";
import type { WeatherNow } from "./types";

let cache: WeatherNow | null = null;
let inFlight: Promise<WeatherNow> | null = null;

async function cargar(): Promise<WeatherNow> {
  if (cache) return cache;
  if (!inFlight) {
    inFlight = fetch("/api/weather")
      .then((response) => {
        if (!response.ok) throw new Error("sin meteo");
        return response.json() as Promise<WeatherNow>;
      })
      .then((data) => {
        cache = data;
        return data;
      })
      .finally(() => {
        inFlight = null;
      });
  }
  return inFlight;
}

/** Hook compartido para la meteo del cliente (una sola petición por sesión). */
export function useWeather(): { weather: WeatherNow | null; error: boolean } {
  const [weather, setWeather] = useState<WeatherNow | null>(cache);
  const [error, setError] = useState(false);

  useEffect(() => {
    let activo = true;
    cargar()
      .then((data) => {
        if (activo) setWeather(data);
      })
      .catch(() => {
        if (activo) setError(true);
      });
    return () => {
      activo = false;
    };
  }, []);

  return { weather, error };
}
