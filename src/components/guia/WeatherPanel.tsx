import {
  Cloud,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSun,
  Droplets,
  Droplet,
  Sun,
  Thermometer,
  Wind,
} from "lucide-react";
import type { WeatherNow } from "@/lib/types";
import { getRiesgoDia, NIVEL_INFO } from "@/lib/weather-risk";

function IconoTiempo({ codigo, className }: { codigo: number; className?: string }) {
  if (codigo === 0 || codigo === 1) return <Sun className={className} aria-hidden />;
  if (codigo === 2) return <CloudSun className={className} aria-hidden />;
  if (codigo === 3) return <Cloud className={className} aria-hidden />;
  if (codigo === 45 || codigo === 48) return <CloudFog className={className} aria-hidden />;
  if ([51, 53, 55, 61, 63, 65, 80, 81, 82].includes(codigo))
    return <CloudRain className={className} aria-hidden />;
  if ([95, 96, 99].includes(codigo)) return <CloudLightning className={className} aria-hidden />;
  return <Cloud className={className} aria-hidden />;
}

const DIAS = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];

/**
 * Panel del tiempo propio de la guía. Recibe los datos ya resueltos desde el
 * servidor (`getWeather`), por lo que no necesita ser cliente.
 */
export function WeatherPanel({ weather }: { weather: WeatherNow }) {
  const lluviaAlta = weather.lluviaProb >= 40;

  return (
    <div className="space-y-4">
      <div className="card overflow-hidden">
        <div className="grid gap-5 p-5 sm:grid-cols-[auto_1fr] sm:items-center">
          <div className="flex items-center gap-4">
            <span className="grid h-16 w-16 place-items-center rounded-2xl bg-gold-400/10 text-gold-200 ring-1 ring-gold-400/20">
              <IconoTiempo codigo={weather.codigo} className="h-8 w-8" />
            </span>
            <div>
              <p className="font-display text-4xl leading-none text-cream">
                {weather.temperatura}°
              </p>
              <p className="mt-1 text-sm text-cream/60">{weather.descripcion}</p>
              <p className="mt-0.5 text-[0.6875rem] text-cream/35">
                Sensación de {weather.sensacion}°
              </p>
            </div>
          </div>

          <dl className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl bg-white/[0.04] px-2 py-2.5">
              <dt className="flex items-center justify-center gap-1 text-[0.5625rem] uppercase tracking-[0.12em] text-cream/35">
                <Droplets className="h-3 w-3" aria-hidden />
                Lluvia
              </dt>
              <dd
                className={
                  lluviaAlta
                    ? "mt-1 text-sm font-semibold tabular-nums text-red-200"
                    : "mt-1 text-sm font-semibold tabular-nums text-cream"
                }
              >
                {weather.lluviaProb} %
              </dd>
            </div>
            <div className="rounded-xl bg-white/[0.04] px-2 py-2.5">
              <dt className="flex items-center justify-center gap-1 text-[0.5625rem] uppercase tracking-[0.12em] text-cream/35">
                <Wind className="h-3 w-3" aria-hidden />
                Viento
              </dt>
              <dd className="mt-1 text-sm font-semibold tabular-nums text-cream">
                {weather.viento} km/h
              </dd>
            </div>
            <div className="rounded-xl bg-white/[0.04] px-2 py-2.5">
              <dt className="flex items-center justify-center gap-1 text-[0.5625rem] uppercase tracking-[0.12em] text-cream/35">
                <Droplet className="h-3 w-3" aria-hidden />
                Humedad
              </dt>
              <dd className="mt-1 text-sm font-semibold tabular-nums text-cream">
                {weather.humedad} %
              </dd>
            </div>
          </dl>
        </div>

        <div className="border-t border-white/[0.06] px-5 py-3">
          <div className="flex items-center gap-2 text-[0.6875rem] text-cream/45">
            <Thermometer className="h-3.5 w-3.5" aria-hidden />
            Probabilidad de lluvia de las próximas horas
            <span className="ml-auto tabular-nums text-cream/70">{weather.lluviaProb} %</span>
          </div>
          <div
            className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10"
            role="img"
            aria-label={`Probabilidad de lluvia: ${weather.lluviaProb} %`}
          >
            <div
              className={
                lluviaAlta
                  ? "h-full rounded-full bg-red-400/80"
                  : "h-full rounded-full bg-gradient-to-r from-gold-400 to-gold-200"
              }
              style={{ width: `${Math.max(2, Math.min(100, weather.lluviaProb))}%` }}
            />
          </div>
        </div>
      </div>

      {weather.horas.length > 0 && (
        <div className="card p-5">
          <p className="eyebrow">Próximas horas</p>
          <div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-6">
            {weather.horas.slice(0, 6).map((hora) => (
              <div
                key={hora.hora}
                className="rounded-xl bg-white/[0.04] px-2 py-2 text-center"
              >
                <p className="text-[0.625rem] text-cream/40">{hora.hora}</p>
                <IconoTiempo
                  codigo={hora.codigo}
                  className="mx-auto my-1 h-4 w-4 text-gold-200"
                />
                <p className="text-xs font-medium text-cream/80">{hora.temperatura}°</p>
                <p className="text-[0.625rem] text-cream/35">{hora.lluviaProb} %</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {weather.dias.length > 0 && (
        <div className="card p-5">
          <p className="eyebrow">Próximos días</p>
          <ul className="mt-3 space-y-2">
            {weather.dias.map((dia) => {
              const fecha = new Date(`${dia.fecha}T12:00:00`);
              const riesgo = getRiesgoDia(dia.fecha, weather);
              return (
                <li key={dia.fecha} className="flex items-center gap-2 text-xs">
                  <span className="w-8 text-cream/45">{DIAS[fecha.getDay()]}</span>
                  <IconoTiempo codigo={dia.codigo} className="h-3.5 w-3.5 text-cream/60" />
                  <span className="text-cream/45">{dia.fecha.slice(8)}/{dia.fecha.slice(5, 7)}</span>
                  <span className="ml-auto tabular-nums text-cream/75">
                    {dia.min}° / {dia.max}°
                  </span>
                  <span className="w-10 text-right tabular-nums text-cream/35">
                    {dia.lluviaProb} %
                  </span>
                  {riesgo && (
                    <span className={`w-14 text-right text-[0.5625rem] font-medium ${NIVEL_INFO[riesgo.nivel].color}`}>
                      {NIVEL_INFO[riesgo.nivel].label}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <p className="text-[0.625rem] leading-relaxed text-cream/30">
        Fuente: Open-Meteo (sin clave) · actualización cada 15 minutos · datos orientativos, no
        sustituyen a los avisos oficiales de la AEMET.
      </p>
    </div>
  );
}
