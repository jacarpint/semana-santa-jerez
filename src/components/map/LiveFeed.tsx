"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight, CalendarClock, Footprints, MapPinned } from "lucide-react";
import type { CofradiaEnVivo, LatLng } from "@/lib/types";
import type { ProximoHito } from "@/lib/simulator";
import { distanciaCortejo } from "@/lib/proximity";
import { getCuentaAtras } from "@/lib/status";
import { fmtHora } from "@/lib/format";
import { Progress } from "@/components/ui";
import { BotonAbrirReloj } from "@/components/ui/BotonAbrirReloj";
import { cn } from "@/lib/cn";
import { StatusDot } from "./StatusDot";

/**
 * Lista de cofradías que están ahora mismo en la calle. Cada fila selecciona
 * el cortejo en el mapa: nombre y estado arriba, progreso a lo ancho abajo.
 */
export function LiveFeed({
  vivos,
  seleccionadaId,
  onSeleccionar,
  siguiente,
  onIrASalida,
  compacto = false,
  miUbicacion = null,
}: {
  vivos: CofradiaEnVivo[];
  seleccionadaId: string | null;
  onSeleccionar: (id: string) => void;
  siguiente: ProximoHito | null;
  onIrASalida?: () => void;
  compacto?: boolean;
  miUbicacion?: LatLng | null;
}) {
  const [soloCerca, setSoloCerca] = useState(false);

  const vivosOrdenados = useMemo(() => {
    if (!miUbicacion || !soloCerca) return vivos;
    return [...vivos]
      .map((vivo) => ({
        vivo,
        distancia: distanciaCortejo(vivo.posicion, vivo.cola, miUbicacion),
      }))
      .sort((a, b) => (a.distancia ?? Infinity) - (b.distancia ?? Infinity))
      .map(({ vivo }) => vivo);
  }, [vivos, miUbicacion, soloCerca]);

  const distanciaDe = (vivo: CofradiaEnVivo) =>
    miUbicacion ? distanciaCortejo(vivo.posicion, vivo.cola, miUbicacion) : null;

  if (vivos.length === 0) {
    return (
      <div className="rounded-2xl border border-white/[0.07] bg-white/[0.03] p-4">
        <p className="flex items-center gap-2 text-sm text-cream/80">
          <CalendarClock className="h-4 w-4 text-gold-300" aria-hidden />
          No hay cortejos en la calle
        </p>
        {siguiente ? (
          <>
            <p className="mt-2 font-display text-xl leading-tight text-gold-200">{siguiente.descripcion}</p>
            <p className="mt-1 text-xs text-cream/60">
              {siguiente.minutos <= 1 ? "Ahora mismo" : `Dentro de ${siguiente.minutos} min`} ·{" "}
              {fmtHora(siguiente.hora)}
            </p>
          </>
        ) : (
          <p className="mt-1 text-xs text-cream/60">
            Abre el reloj (arriba a la derecha) para recorrer la semana.
          </p>
        )}
        <p className="mt-3 text-xs leading-relaxed text-cream/60">
          Usa el control de tiempo para avanzar hasta la siguiente salida: el mapa y esta lista se
          actualizan al instante.
        </p>
        {!siguiente && <BotonAbrirReloj className="mt-3" />}
        {siguiente && onIrASalida ? (
          <button
            type="button"
            onClick={onIrASalida}
            className="focus-ring mt-3 inline-flex min-h-11 items-center gap-1.5 rounded-full border border-gold-400/30 bg-gold-400/10 px-3 py-1.5 text-xs font-medium text-gold-200 transition hover:bg-gold-400/20"
          >
            <Footprints className="h-3.5 w-3.5" aria-hidden />
            Ir al próximo hito ({siguiente.minutos} min)
            <ArrowRight className="h-3.5 w-3.5" aria-hidden />
          </button>
        ) : null}
      </div>
    );
  }

  return (
    <ul className="space-y-2.5">
      {miUbicacion && vivos.length > 1 && (
        <li>
          <button
            type="button"
            onClick={() => setSoloCerca((valor) => !valor)}
            aria-pressed={soloCerca}
            className={cn(
              "focus-ring inline-flex min-h-9 items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs transition",
              soloCerca
                ? "border-gold-400/40 bg-gold-400/10 text-gold-200"
                : "border-white/10 bg-white/[0.03] text-cream/75 hover:text-cream",
            )}
          >
            <MapPinned className="h-3.5 w-3.5" aria-hidden />
            Cerca de mí
          </button>
        </li>
      )}
      {vivosOrdenados.map((vivo) => {
        const activo = vivo.cofradia.id === seleccionadaId;
        const distancia = distanciaDe(vivo);
        return (
          <li key={vivo.cofradia.id}>
            <button
              type="button"
              onClick={() => onSeleccionar(vivo.cofradia.id)}
              aria-pressed={activo}
              className={cn(
                "focus-ring w-full rounded-2xl border p-3.5 text-left transition",
                activo
                  ? "border-gold-400/45 bg-gold-400/[0.08]"
                  : "border-white/[0.07] bg-white/[0.03] hover:border-white/20 hover:bg-white/[0.05]",
              )}
            >
              <div className="flex items-start gap-3">
                <span
                  className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-lg"
                  style={{
                    backgroundColor: `${vivo.cofradia.colores.tunica}2b`,
                    border: `1px solid ${vivo.cofradia.colores.acento}66`,
                  }}
                  aria-hidden
                >
                  {vivo.cofradia.emblema}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-sm font-semibold text-cream">{vivo.cofradia.nombreCorto}</span>
                    <span className="shrink-0 text-xs font-semibold tabular-nums text-gold-200">
                      {Math.round(vivo.progreso * 100)} %
                    </span>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-cream/70">
                    <StatusDot estado={vivo.estado} />
                    <span className="min-w-0 flex-1 truncate">
                      {vivo.hitoSiguiente ? `Hacia ${vivo.hitoSiguiente}` : "Camino del templo"}
                    </span>
                    <span className="shrink-0 tabular-nums text-cream/60">{getCuentaAtras(vivo)}</span>
                  </div>
                  {distancia !== null && (
                    <p className="mt-1 text-[0.6875rem] font-medium tabular-nums text-gold-200/90">
                      {Math.round(distancia)} m de ti
                    </p>
                  )}
                </div>
              </div>
              <Progress
                value={vivo.progreso}
                label={`Progreso de ${vivo.cofradia.nombreCorto}`}
                tone={vivo.estado === "en-carrera" ? "gold" : "plum"}
                className="mt-3"
              />
            </button>
          </li>
        );
      })}

      {!compacto && (
        <li className="pt-1">
          <Link
            href="/cofradias"
            className="inline-flex min-h-9 items-center gap-1 text-xs font-medium text-gold-300 transition hover:text-gold-200"
          >
            <Footprints className="h-3.5 w-3.5" aria-hidden />
            Ver todas las hermandades <ArrowRight className="h-3.5 w-3.5" aria-hidden />
          </Link>
        </li>
      )}
    </ul>
  );
}
