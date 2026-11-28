"use client";

import { CloudRain, Sun, Umbrella, Wind } from "lucide-react";
import type { DayId, Horario } from "@/lib/types";
import { getRiesgoCofradia, NIVEL_INFO } from "@/lib/weather-risk";
import { useWeather } from "@/lib/use-weather";
import { Badge, Card } from "@/components/ui";

/**
 * Riesgo de lluvia para la ventana real de la cofradía. Se calcula en cliente
 * para no congelar la previsión en el build estático.
 */
export function CofradiaWeatherRisk({
  nombreCorto,
  dia,
  horario,
}: {
  nombreCorto: string;
  dia: DayId;
  horario: Horario;
}) {
  const { weather, error } = useWeather();

  if (error) {
    return (
      <Card className="p-4">
        <p className="eyebrow">Meteo</p>
        <p className="mt-2 text-[0.8125rem] leading-relaxed text-cream/90">
          No se ha podido consultar la previsión. Inténtalo de nuevo más tarde.
        </p>
      </Card>
    );
  }

  if (!weather) {
    return (
      <Card className="p-4" aria-busy="true">
        <p className="eyebrow">Meteo</p>
        <p className="mt-2 text-[0.8125rem] text-cream/90">Consultando la previsión…</p>
      </Card>
    );
  }

  const riesgo = getRiesgoCofradia({ dia, horario }, weather);
  if (!riesgo) {
    return (
      <Card className="p-4">
        <p className="eyebrow flex items-center gap-2">
          <CloudRain className="h-3.5 w-3.5" aria-hidden />
          Riesgo de lluvia
        </p>
        <p className="mt-2 text-[0.8125rem] leading-relaxed text-cream/90">
          La previsión para {nombreCorto} estará disponible cuando su fecha entre en el horizonte de
          10 días. En modo simulación no se mezcla la meteo real con el calendario de demostración.
        </p>
      </Card>
    );
  }

  const info = NIVEL_INFO[riesgo.nivel];

  return (
    <Card className="p-4">
      <div className="flex items-start justify-between gap-2">
        <p className="eyebrow flex items-center gap-2">
          <CloudRain className="h-3.5 w-3.5" aria-hidden />
          Riesgo de lluvia
        </p>
        <Badge tone={info.tone}>{info.label}</Badge>
      </div>

      <p className="mt-2 text-sm leading-relaxed text-cream/90">{riesgo.resumen}</p>
      <p className="mt-1.5 text-[0.8125rem] leading-relaxed text-cream/90">{riesgo.detalle}</p>

      <dl className="mt-3 grid grid-cols-3 gap-2 text-center">
        <div className="rounded-xl bg-white/[0.04] px-2 py-2">
          <dt className="flex items-center justify-center gap-1 text-[0.75rem] uppercase tracking-[0.12em] text-cream/90">
            <Umbrella className="h-3 w-3" aria-hidden />
            Lluvia
          </dt>
          <dd className="mt-0.5 text-sm font-semibold tabular-nums text-cream">{riesgo.probMax} %</dd>
        </div>
        <div className="rounded-xl bg-white/[0.04] px-2 py-2">
          <dt className="flex items-center justify-center gap-1 text-[0.75rem] uppercase tracking-[0.12em] text-cream/90">
            <CloudRain className="h-3 w-3" aria-hidden />
            Intensidad
          </dt>
          <dd className="mt-0.5 text-sm font-semibold tabular-nums text-cream">
            {riesgo.mmMax.toFixed(1)} mm/h
          </dd>
        </div>
        <div className="rounded-xl bg-white/[0.04] px-2 py-2">
          <dt className="flex items-center justify-center gap-1 text-[0.75rem] uppercase tracking-[0.12em] text-cream/90">
            <Wind className="h-3 w-3" aria-hidden />
            Rachas
          </dt>
          <dd className="mt-0.5 text-sm font-semibold tabular-nums text-cream">{riesgo.rachasMax} km/h</dd>
        </div>
      </dl>

      {riesgo.ventanaSeca && (
        <p className="mt-3 flex items-start gap-1.5 rounded-xl bg-emerald-400/[0.06] px-2.5 py-2 text-[0.8125rem] leading-relaxed text-cream/80">
          <Sun className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-200" aria-hidden />
          Ventana más seca: <strong className="text-cream/80">{riesgo.ventanaSeca.desde}–{riesgo.ventanaSeca.hasta}</strong>.
        </p>
      )}

      <p className="mt-2 text-[0.75rem] leading-relaxed text-cream/85">
        Previsión orientativa de Open-Meteo. Las suspensiones las decide cada hermandad: consulta los
        avisos oficiales.
      </p>
    </Card>
  );
}
