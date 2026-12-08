"use client";

import Link from "next/link";
import { CloudRain, Pause, Play, Wind } from "lucide-react";
import {
  gradienteViento,
  horaFrameRadar,
  type RadarData,
  type VientoData,
  type VientoPunto,
} from "@/lib/weather-layers";
import { direccionTexto } from "@/lib/weather-nowcast";
import type { CapasVisibles } from "@/lib/map-view/capas";
import { cn } from "@/lib/cn";

const CENTRO_JEREZ = { lat: 36.6858, lon: -6.1265 };

/** Punto de la rejilla más cercano al centro de Jerez. */
function centro(puntos: readonly VientoPunto[] | undefined): VientoPunto | null {
  if (!puntos || puntos.length === 0) return null;
  let mejor: VientoPunto | null = null;
  let mejorDistancia = Infinity;
  for (const punto of puntos) {
    const distancia =
      (punto.lat - CENTRO_JEREZ.lat) ** 2 + (punto.lon - CENTRO_JEREZ.lon) ** 2;
    if (distancia < mejorDistancia) {
      mejorDistancia = distancia;
      mejor = punto;
    }
  }
  return mejor;
}

/**
 * Controles de las capas meteo dentro del mapa: reproducción del radar
 * observado de AEMET y resumen del viento. Todo con datos reales servidos por
 * la app.
 */
export function MeteoPanel({
  capas,
  radar,
  radarFrame,
  onRadarFrame,
  radarPlaying,
  onRadarPlaying,
  viento,
  className,
}: {
  capas: CapasVisibles;
  radar: RadarData | null;
  radarFrame: number;
  onRadarFrame: (indice: number) => void;
  radarPlaying: boolean;
  onRadarPlaying: (activo: boolean) => void;
  viento: VientoData | null;
  className?: string;
}) {
  const frames = radar?.frames ?? [];
  const frame = frames[Math.min(radarFrame, Math.max(0, frames.length - 1))] ?? null;
  const vientoCentro = centro(viento?.puntos);
  const activo = capas.radar || capas.viento;

  return (
    <section
      className={cn("surface w-[292px] max-w-full rounded-2xl p-4 text-sm", className)}
      aria-label="Meteo del mapa"
    >
      <div className="flex items-center justify-between gap-2">
        <p className="eyebrow flex items-center gap-1.5">
          <CloudRain className="h-3.5 w-3.5" aria-hidden />
          Meteo real
        </p>
        <Link
          href="/meteo"
          className="focus-ring inline-flex min-h-11 items-center rounded-lg px-2 text-[0.75rem] font-medium text-gold-300 hover:text-gold-200"
        >
          Detalle
        </Link>
      </div>
      <p className="mt-1.5 text-[0.75rem] leading-relaxed text-cream/75">
        Datos de ahora. No se mezclan con la vista previa de 2027.
      </p>

      {capas.radar && (
        <div className="mt-3">
          <p className="label">Radar observado</p>
          {frames.length === 0 ? (
            <p className="text-small mt-1">
              {radar ? "El radar de AEMET no está disponible ahora." : "Cargando el radar…"}
            </p>
          ) : frame ? (
            <>
              <div className="mt-2 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onRadarPlaying(!radarPlaying)}
                  aria-pressed={radarPlaying}
                  className="focus-ring inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-gold-400/35 bg-gold-400/10 px-2.5 text-[0.75rem] font-semibold text-gold-200"
                >
                  {radarPlaying ? (
                    <Pause className="h-3.5 w-3.5" aria-hidden />
                  ) : (
                    <Play className="h-3.5 w-3.5" aria-hidden />
                  )}
                  {radarPlaying ? "Pausar" : "Reproducir"}
                </button>
                <span className="font-sans text-sm font-semibold tabular-nums text-cream">
                  {horaFrameRadar(frame.time)}
                </span>
                <span className="text-[0.6875rem] uppercase tracking-wide text-cream/70">
                  observado
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={Math.max(0, frames.length - 1)}
                step={1}
                value={Math.min(radarFrame, frames.length - 1)}
                onChange={(evento) => onRadarFrame(Number(evento.target.value))}
                className="mt-2.5 w-full accent-[#d4af37]"
                aria-label="Marco del radar observado"
                aria-valuetext={horaFrameRadar(frame.time)}
              />
              <p className="mt-1 text-[0.6875rem] leading-relaxed text-cream/65">
                Últimas 2 h, un marco cada 10 min. AEMET publica con 10–20 min de retraso.
              </p>
              <p className="mt-1 text-[0.6875rem] text-cream/65">
                Radar:{" "}
                <a
                  href="https://www.aemet.es/es/eltiempo/observacion/radar"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-gold-300 underline underline-offset-2 hover:text-gold-200"
                >
                  © AEMET
                </a>{" "}
                · CC BY 4.0
              </p>
            </>
          ) : null}
        </div>
      )}

      {capas.viento && (
        <div className="mt-3">
          <p className="label flex items-center gap-1.5">
            <Wind className="h-3.5 w-3.5 text-gold-300" aria-hidden />
            Viento
          </p>
          <p className="mt-1 text-[0.75rem] leading-relaxed text-cream/80">
            Partículas hacia donde sopla; el color y la velocidad suben con los km/h.
          </p>
          <div className="mt-2">
            <span
              className="block h-1.5 w-full rounded-full"
              style={{ background: gradienteViento() }}
              aria-hidden
            />
            <span className="mt-1 flex justify-between text-[0.625rem] tabular-nums text-cream/60">
              <span>0</span>
              <span>20</span>
              <span>40</span>
              <span>60</span>
              <span>80 km/h</span>
            </span>
          </div>
          {vientoCentro ? (
            <p className="mt-1.5 text-[0.75rem] text-cream/90">
              Jerez: del <strong className="text-cream">{direccionTexto(vientoCentro.dir)}</strong> a{" "}
              {vientoCentro.viento} km/h · rachas {vientoCentro.rachas} km/h
            </p>
          ) : (
            <p className="mt-1.5 text-[0.75rem] text-cream/70">
              {viento ? "Sin datos de viento ahora." : "Cargando la rejilla de viento…"}
            </p>
          )}
        </div>
      )}

      {!activo && (
        <p className="mt-3 text-[0.75rem] leading-relaxed text-cream/75">
          Activa «Radar de lluvia» o «Viento» en las capas para verlos sobre el mapa.
        </p>
      )}
    </section>
  );
}
