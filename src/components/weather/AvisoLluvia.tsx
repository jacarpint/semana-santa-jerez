"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CloudRain, Wind, X } from "lucide-react";
import { useWeather } from "@/lib/use-weather";
import { getRiesgoAhora, NIVEL_LLUVIA_INFO } from "@/lib/weather-nowcast";
import { cn } from "@/lib/cn";

const CLAVE = "carrera-oficial:aviso-lluvia-oculto:v1";

/**
 * Aviso destacado de lluvia próxima. Es meteo real: no se mezcla con la vista
 * previa de 2027. Se oculta por ventana de lluvia, no para siempre.
 */
export function AvisoLluvia({ className }: { className?: string }) {
  const { weather } = useWeather();
  const [ocultoEn, setOcultoEn] = useState<string | null>(null);

  useEffect(() => {
    try {
      setOcultoEn(localStorage.getItem(CLAVE));
    } catch {
      // Sin almacén, el aviso se muestra siempre.
    }
  }, []);

  if (!weather) return null;
  const riesgo = getRiesgoAhora(weather);
  if (riesgo.nivel === "bajo" || !riesgo.ventana) return null;
  if (ocultoEn === riesgo.ventana.inicio) return null;

  const info = NIVEL_LLUVIA_INFO[riesgo.nivel];

  const ocultar = () => {
    setOcultoEn(riesgo.ventana?.inicio ?? null);
    try {
      localStorage.setItem(CLAVE, riesgo.ventana?.inicio ?? "");
    } catch {
      // Solo en esta sesión.
    }
  };

  return (
    <section
      className={cn(
        "flex flex-wrap items-start gap-3 rounded-2xl border px-4 py-3.5",
        riesgo.nivel === "medio"
          ? "border-gold-400/40 bg-gold-400/[0.09]"
          : "border-wine/50 bg-wine/[0.14]",
        className,
      )}
      role="status"
      aria-live="polite"
      aria-label="Aviso de lluvia"
    >
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-night-950/40 text-gold-200">
        <CloudRain className="h-5 w-5" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <p className="eyebrow">
          Meteo real · {info.label}
        </p>
        <p className="mt-1 text-sm font-semibold text-cream">
          {riesgo.titulo}:{" "}
          <span className="tabular-nums">
            {riesgo.ventana.desde}–{riesgo.ventana.hasta}
          </span>
        </p>
        <p className="mt-1 text-[0.8125rem] leading-relaxed text-cream/90">{riesgo.resumen}</p>
        <p className="mt-1 inline-flex items-center gap-1.5 text-[0.75rem] text-cream/80">
          <Wind className="h-3.5 w-3.5 text-gold-300" aria-hidden />
          Viento del {riesgo.vientoDirTexto} · rachas {riesgo.rachasMax} km/h
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        <Link href="/meteo" className="btn-outline min-h-11 px-3 text-[0.8125rem]">
          Ver meteo
        </Link>
        <button
          type="button"
          onClick={ocultar}
          className="focus-ring grid h-11 w-11 place-items-center rounded-full text-cream/80 transition hover:bg-white/5 hover:text-cream"
          aria-label="Ocultar el aviso de lluvia"
        >
          <X className="h-4 w-4" aria-hidden />
        </button>
      </div>
    </section>
  );
}
