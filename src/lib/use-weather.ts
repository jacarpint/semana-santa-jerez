"use client";

import { useEffect, useState } from "react";
import type { WeatherNow } from "./types";

let cache: WeatherNow | null = null;
let inFlight: Promise<WeatherNow> | null = null;

/** Refresco del nowcast: los avisos de lluvia no pueden quedarse viejos. */
const REFRESCO_MS = 10 * 60_000;

async function cargar(force = false): Promise<WeatherNow> {
  if (cache && !force) return cache;
  if (!inFlight) {
    inFlight = fetch("/api/weather", { cache: "no-store" })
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

/** Hook compartido para la meteo del cliente (con refresco periódico). */
export function useWeather(): { weather: WeatherNow | null; error: boolean } {
  const [weather, setWeather] = useState<WeatherNow | null>(cache);
  const [error, setError] = useState(false);

  useEffect(() => {
    let activo = true;

    const actualizar = () => {
      cargar(Boolean(cache))
        .then((data) => {
          if (!activo) return;
          setWeather(data);
          setError(false);
        })
        .catch(() => {
          if (activo) setError(true);
        });
    };

    actualizar();
    const intervalo = window.setInterval(actualizar, REFRESCO_MS);
    return () => {
      activo = false;
      window.clearInterval(intervalo);
    };
  }, []);

  return { weather, error };
}
