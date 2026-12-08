"use client";

import Link from "next/link";
import { CloudRain, Compass, Umbrella, Wind } from "lucide-react";
import { useWeather } from "@/lib/use-weather";
import { getRiesgoAhora, NIVEL_LLUVIA_INFO } from "@/lib/weather-nowcast";
import { Badge, Card } from "@/components/ui";
import { cn } from "@/lib/cn";

function colorBarra(prob: number, mm: number): string {
  if (mm >= 1 || prob >= 70) return "bg-red-400/80";
  if (mm >= 0.2 || prob >= 40) return "bg-gold-400/85";
  if (prob > 0) return "bg-sky-400/55";
  return "bg-white/15";
}

/**
 * Nowcast de lluvia y viento para las próximas dos horas.
 * Es meteo real: se calcula con los bloques de 15 minutos de Open-Meteo y no
 * con el reloj simulado de la Semana Santa.
 */
export function PanelMeteo() {
  const { weather, error } = useWeather();

  if (error) {
    return (
      <Card className="p-5">
        <p className="eyebrow">Meteo real</p>
        <p className="mt-2 text-sm text-cream/90">
          No se ha podido consultar la previsión. Inténtalo de nuevo en unos minutos.
        </p>
      </Card>
    );
  }

  if (!weather) {
    return (
      <Card className="p-5" aria-busy="true">
        <p className="eyebrow">Meteo real</p>
        <p className="mt-2 text-sm text-cream/90">Consultando la previsión…</p>
      </Card>
    );
  }

  const riesgo = getRiesgoAhora(weather);
  const info = NIVEL_LLUVIA_INFO[riesgo.nivel];
  const minutos = weather.minutos ?? [];
  const maxProb = Math.max(40, ...minutos.map((minuto) => minuto.lluviaProb));

  return (
    <div className="space-y-5">
      <Card className="p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="eyebrow flex items-center gap-2">
              <CloudRain className="h-3.5 w-3.5" aria-hidden />
              Lluvia en las próximas 2 horas
            </p>
            <h2 className="display mt-1 text-2xl text-cream">{riesgo.titulo}</h2>
          </div>
          <Badge tone={info.tone}>{info.label}</Badge>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-cream/95">{riesgo.resumen}</p>
        <p className="mt-1.5 text-[0.8125rem] leading-relaxed text-cream/85">
          {riesgo.recomendacion}
        </p>

        <div className="mt-4 grid grid-cols-3 gap-2">
          <div className="stat-tile px-3 py-2.5 text-center">
            <Umbrella className="mx-auto mb-1 h-4 w-4 text-gold-300" aria-hidden />
            <p className="text-sm font-semibold tabular-nums text-cream">{riesgo.probMax} %</p>
            <p className="mt-0.5 text-[0.6875rem] uppercase tracking-wider text-cream/70">
              probabilidad
            </p>
          </div>
          <div className="stat-tile px-3 py-2.5 text-center">
            <CloudRain className="mx-auto mb-1 h-4 w-4 text-gold-300" aria-hidden />
            <p className="text-sm font-semibold tabular-nums text-cream">
              {riesgo.mmMax.toFixed(1)} mm
            </p>
            <p className="mt-0.5 text-[0.6875rem] uppercase tracking-wider text-cream/70">
              intensidad
            </p>
          </div>
          <div className="stat-tile px-3 py-2.5 text-center">
            <Wind className="mx-auto mb-1 h-4 w-4 text-gold-300" aria-hidden />
            <p className="text-sm font-semibold tabular-nums text-cream">{riesgo.rachasMax}</p>
            <p className="mt-0.5 text-[0.6875rem] uppercase tracking-wider text-cream/70">
              rachas km/h
            </p>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5 text-[0.8125rem] text-cream/90">
          <Compass className="h-4 w-4 text-gold-300" aria-hidden />
          Viento del <strong className="font-semibold text-cream">{riesgo.vientoDirTexto}</strong> a{" "}
          {riesgo.viento} km/h · rachas de {riesgo.rachasMax} km/h
        </div>

        {minutos.length > 0 && (
          <div className="mt-5">
            <div className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-2">
              <p className="label">Próximos 120 minutos</p>
              <p className="text-xs text-cream/70">Probabilidad de lluvia por tramos de 15 min</p>
            </div>
            <ol className="mt-2 grid grid-cols-4 gap-1.5 sm:grid-cols-8" aria-label="Previsión de lluvia por bloques de 15 minutos">
              {minutos.map((minuto, indice) => (
                <li key={`${minuto.fecha}T${minuto.hora}`} className="text-center">
                  <div
                    className="relative h-20 overflow-hidden rounded-lg bg-white/[0.05]"
                    title={`${minuto.hora}: ${minuto.lluviaProb} % · ${minuto.lluviaMm} mm · rachas ${minuto.rachas} km/h`}
                  >
                    <div
                      className={cn(
                        "absolute inset-x-0 bottom-0 rounded-t-md",
                        colorBarra(minuto.lluviaProb, minuto.lluviaMm),
                      )}
                      style={{ height: `${Math.max(4, (minuto.lluviaProb / maxProb) * 100)}%` }}
                    />
                  </div>
                  <span className="mt-1 block font-sans text-xs tabular-nums text-cream/85">
                    {minuto.hora}
                  </span>
                  <span className="block text-xs tabular-nums text-cream/70">
                    {indice === 0 ? "Ahora" : `${minuto.lluviaProb}%`}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        )}
      </Card>

      <Card className="p-5">
        <p className="eyebrow">Radar y viento en el mapa</p>
        <p className="mt-2 text-sm leading-relaxed text-cream/85">
          Abre el mapa con la capa de radar observado o con las partículas de viento. Son datos
          reales de ahora, dentro de la propia app.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link href="/mapa?capa=radar" className="btn-primary">
            <CloudRain className="h-4 w-4" aria-hidden />
            Ver radar
          </Link>
          <Link href="/mapa?capa=viento" className="btn-outline">
            <Wind className="h-4 w-4" aria-hidden />
            Ver viento
          </Link>
        </div>
        <p className="mt-4 text-[0.75rem] leading-relaxed text-cream/70">
          Fuente: previsión de Open-Meteo y radar observado de AEMET. La previsión es la real de ahora:
          si el reloj está en «Vista previa» (2027), no corresponde a ese día de la vista previa.
        </p>
      </Card>
    </div>
  );
}
