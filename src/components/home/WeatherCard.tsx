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
import { direccionTexto } from "@/lib/weather-nowcast";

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

export function WeatherCard({
  weather,
  compacto = false,
}: {
  weather: WeatherNow;
  /** En la portada basta el dato de ahora; el detalle vive en la guía. */
  compacto?: boolean;
}) {
  return (
    <div className={compacto ? "card h-full p-5" : "card p-6 sm:p-8"}>
      <p className="eyebrow">{compacto ? "El tiempo en Jerez" : "Ahora mismo"}</p>

      <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-center gap-4">
          <WeatherIcon codigo={weather.codigo} className={compacto ? "h-10 w-10 text-gold-300" : "h-14 w-14 text-gold-300"} />
          <div>
            <p className={compacto ? "kpi text-4xl" : "kpi text-5xl"}>
              {weather.temperatura}°
            </p>
            <p className="mt-1.5 text-[0.8125rem] text-cream/70">{weather.descripcion}</p>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-2">
          <div className="stat-tile px-2.5 py-2 text-center">
            <Droplets className="mx-auto mb-1 h-3.5 w-3.5 text-gold-300" aria-hidden />
            <p className="text-[0.8125rem] font-semibold tabular-nums text-cream">
              {weather.lluviaProb} %
            </p>
            <p className="mt-0.5 text-[0.625rem] uppercase tracking-wider text-cream/60">lluvia</p>
          </div>
          <div className="stat-tile px-2.5 py-2 text-center">
            <Wind className="mx-auto mb-1 h-3.5 w-3.5 text-gold-300" aria-hidden />
            <p className="text-[0.8125rem] font-semibold tabular-nums text-cream">
              {weather.viento}
            </p>
            <p className="mt-0.5 text-[0.625rem] uppercase tracking-wider text-cream/60">km/h</p>
          </div>
          <div className="stat-tile px-2.5 py-2 text-center">
            <Sun className="mx-auto mb-1 h-3.5 w-3.5 text-gold-300" aria-hidden />
            <p className="text-[0.8125rem] font-semibold tabular-nums text-cream">
              {weather.sensacion}°
            </p>
            <p className="mt-0.5 text-[0.625rem] uppercase tracking-wider text-cream/60">
              sensación
            </p>
          </div>
        </div>
      </div>

      <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.75rem] text-cream/80">
        <span>
          Viento del <strong className="font-semibold text-cream">{direccionTexto(weather.vientoDir ?? 0)}</strong> a{" "}
          {weather.viento} km/h
          {weather.rachas !== undefined ? ` · rachas ${weather.rachas} km/h` : ""}
        </span>
        {weather.precipitacion !== undefined && weather.precipitacion > 0 && (
          <span className="text-sky-200">· {weather.precipitacion} mm ahora</span>
        )}
      </p>

      {!compacto && weather.horas.length > 0 && (
        <div className="mt-6 grid grid-cols-3 gap-2 sm:grid-cols-6">
          {weather.horas.slice(0, 6).map((hora) => (
            <div key={hora.hora} className="surface px-2 py-3 text-center">
              <p className="text-xs font-medium text-cream/80">{hora.hora}</p>
              <WeatherIcon codigo={hora.codigo} className="mx-auto my-2 h-5 w-5 text-gold-200" />
              <p className="font-sans text-lg tabular-nums text-cream">{hora.temperatura}°</p>
            </div>
          ))}
        </div>
      )}

      {!compacto && weather.dias.length > 0 && (
        <div className="mt-6 border-t border-white/[0.08] pt-4">
          <p className="label mb-2">Próximos días</p>
          {weather.dias.map((dia) => {
            const fecha = new Date(`${dia.fecha}T12:00:00`);
            const riesgo = getRiesgoDia(dia.fecha, weather);
            return (
              <div key={dia.fecha} className="flex items-center gap-3 border-b border-white/[0.05] py-2.5 text-sm last:border-b-0">
                <span className="w-8 font-medium text-cream/80">{DIAS[fecha.getDay()]}</span>
                <WeatherIcon codigo={dia.codigo} className="h-4 w-4 text-gold-200" />
                <span className="ml-auto tabular-nums text-cream">{dia.min}° / {dia.max}°</span>
                <span className="w-12 text-right tabular-nums text-cream/75">{dia.lluviaProb} %</span>
                {riesgo && (
                  <span className={`w-16 text-right text-xs font-semibold ${NIVEL_INFO[riesgo.nivel].color}`}>
                    {NIVEL_INFO[riesgo.nivel].label}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}

      <p className={compacto ? "mt-5 border-t border-white/[0.08] pt-3 text-[0.75rem] text-cream/60" : "text-small mt-5"}>
        {compacto ? (
          <>
            Open-Meteo ·{" "}
            <a href="/guia#tiempo" className="link-inline text-[0.75rem]">
              previsión de la semana
            </a>
          </>
        ) : (
          "Fuente: Open-Meteo · se actualiza cada pocos minutos"
        )}
      </p>
    </div>
  );
}
