import {
  Cloud,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSun,
  Droplets,
  Sun,
  Wind,
} from "lucide-react";
import type { WeatherNow } from "@/lib/types";
import { getRiesgoDia, NIVEL_INFO } from "@/lib/weather-risk";

function WeatherIcon({ codigo, className }: { codigo: number; className?: string }) {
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

export function WeatherCard({ weather }: { weather: WeatherNow }) {
  return (
    <div className="card p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="eyebrow">El tiempo en Jerez</p>
          <div className="mt-2 flex items-center gap-3">
            <WeatherIcon codigo={weather.codigo} className="h-9 w-9 text-gold-300" />
            <div>
              <p className="font-display text-3xl leading-none text-cream">
                {weather.temperatura}°
              </p>
              <p className="mt-1 text-xs text-cream/50">{weather.descripcion}</p>
            </div>
          </div>
        </div>
        <div className="space-y-1.5 text-right text-[0.6875rem] text-cream/50">
          <p className="flex items-center justify-end gap-1">
            <Droplets className="h-3.5 w-3.5" aria-hidden /> {weather.lluviaProb} % lluvia
          </p>
          <p className="flex items-center justify-end gap-1">
            <Wind className="h-3.5 w-3.5" aria-hidden /> {weather.viento} km/h
          </p>
          <p>Sensación {weather.sensacion}°</p>
        </div>
      </div>

      {weather.horas.length > 0 && (
        <div className="mt-4 grid grid-cols-4 gap-2 sm:grid-cols-6">
          {weather.horas.slice(0, 6).map((hora) => (
            <div key={hora.hora} className="rounded-xl bg-white/[0.04] px-2 py-2 text-center">
              <p className="text-[0.625rem] text-cream/40">{hora.hora}</p>
              <WeatherIcon codigo={hora.codigo} className="mx-auto my-1 h-4 w-4 text-gold-200" />
              <p className="text-xs font-medium text-cream/80">{hora.temperatura}°</p>
            </div>
          ))}
        </div>
      )}

      {weather.dias.length > 0 && (
        <div className="mt-3 space-y-1.5 border-t border-white/[0.06] pt-3">
          {weather.dias.map((dia) => {
            const fecha = new Date(`${dia.fecha}T12:00:00`);
            const riesgo = getRiesgoDia(dia.fecha, weather);
            return (
              <div key={dia.fecha} className="flex items-center gap-2 text-xs">
                <span className="w-8 text-cream/45">{DIAS[fecha.getDay()]}</span>
                <WeatherIcon codigo={dia.codigo} className="h-3.5 w-3.5 text-cream/60" />
                <span className="ml-auto tabular-nums text-cream/70">
                  {dia.min}° / {dia.max}°
                </span>
                <span className="w-10 text-right tabular-nums text-cream/35">{dia.lluviaProb} %</span>
                {riesgo && (
                  <span className={`w-14 text-right text-[0.5625rem] font-medium ${NIVEL_INFO[riesgo.nivel].color}`}>
                    {NIVEL_INFO[riesgo.nivel].label}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}

      <p className="mt-3 text-[0.625rem] text-cream/30">Fuente: Open-Meteo · se actualiza cada 15 minutos</p>
    </div>
  );
}
