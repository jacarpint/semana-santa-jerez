"use client";

/**
 * Pestaña «Puntos» de la hoja del mapa: respuesta rápida a «¿quién pasa por
 * aquí y cuándo?». La vista completa vive en /horarios.
 */

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, MapPin, Star } from "lucide-react";
import type { Cofradia, DayId } from "@/lib/types";
import { fmtMinutos } from "@/lib/format";
import { cn } from "@/lib/cn";
import { Badge } from "@/components/ui";
import {
  getHorariosDelPunto,
  resumirPunto,
  PUNTOS_HORARIO,
} from "@/lib/live/horarios-punto";
import { leerMiPunto } from "@/lib/mi-punto";

export function PanelPuntos({
  cofradias,
  day,
  now,
  hora,
}: {
  cofradias: Cofradia[];
  day: DayId;
  now: Date;
  hora: string;
}) {
  const [puntoId, setPuntoId] = useState("catedral");
  const [miPunto, setMiPunto] = useState<string | null>(null);
  const activoRef = useRef<HTMLButtonElement | null>(null);
  const scrollerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const boton = activoRef.current;
    const scroller = scrollerRef.current;
    if (!boton || !scroller) return;
    const izquierda = boton.offsetLeft - (scroller.clientWidth - boton.offsetWidth) / 2;
    scroller.scrollTo({ left: Math.max(0, izquierda), behavior: "smooth" });
  }, [puntoId]);

  // Si la persona guardó un punto en Horarios, la hoja del mapa abre ahí.
  useEffect(() => {
    const guardado = leerMiPunto(window.localStorage);
    if (guardado && PUNTOS_HORARIO.some((entrada) => entrada.id === guardado)) {
      setMiPunto(guardado);
      setPuntoId(guardado);
    }
  }, []);

  const punto = PUNTOS_HORARIO.find((entrada) => entrada.id === puntoId) ?? PUNTOS_HORARIO[2];

  // El reloj late cada segundo, pero los horarios no cambian hasta el minuto.
  const minuto = Math.floor(now.getTime() / 60_000);
  const horarios = useMemo(
    () => getHorariosDelPunto(cofradias, punto, day, new Date(minuto * 60_000)),
    [cofradias, punto, day, minuto],
  );

  const proximos = horarios.pasos.filter((paso) => !paso.yaPasado).slice(0, 5);
  const resumen = resumirPunto(horarios);

  return (
    <div className="space-y-3" role="region" aria-label="Próximos horarios de paso">
      <div
        ref={scrollerRef}
        className="scroll-fade-x no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1"
        role="group"
        aria-label="Punto de paso"
      >
        {PUNTOS_HORARIO.map((entrada) => (
          <button
            key={entrada.id}
            ref={entrada.id === puntoId ? activoRef : undefined}
            type="button"
            onClick={() => setPuntoId(entrada.id)}
            aria-pressed={entrada.id === puntoId}
            className={cn(
              "focus-ring inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border px-3 text-sm font-semibold transition",
              entrada.id === puntoId
                ? "border-gold-400/50 bg-gold-400/15 text-gold-200"
                : "border-white/15 bg-white/[0.05] text-cream/85",
            )}
          >
            {entrada.id === miPunto ? (
              <Star className="h-3.5 w-3.5 fill-current" aria-hidden />
            ) : (
              <MapPin className="h-3.5 w-3.5" aria-hidden />
            )}
            {entrada.nombreCorto}
            {entrada.id === miPunto && <span className="sr-only"> (mi punto)</span>}
          </button>
        ))}
      </div>

      <div className="surface px-4 py-3">
        <p className="eyebrow flex items-center gap-1.5">
          {punto.nombre}
          {punto.id === miPunto && (
            <span className="inline-flex items-center gap-1 rounded-full bg-gold-400/15 px-2 py-0.5 text-[0.625rem] text-gold-200">
              <Star className="h-2.5 w-2.5 fill-current" aria-hidden /> Mi punto
            </span>
          )}
        </p>
        <p className="mt-1.5 text-sm text-cream/90">
          {resumen.pasando ? (
            <>
              <strong className="font-semibold text-gold-200">
                {resumen.pasando.nombreCorto}
              </strong>{" "}
              pasa ahora · último paso {resumen.pasando.horaCola}
            </>
          ) : resumen.siguiente ? (
            <>
              Nadie pasa ahora ·{" "}
              <strong className="font-semibold text-gold-200">
                {resumen.siguiente.nombreCorto}
              </strong>{" "}
              a las {resumen.siguiente.horaCabeza} (en{" "}
              {fmtMinutos(Math.max(0, resumen.siguiente.minutosParaCabeza))})
            </>
          ) : (
            "No quedan cofradías por pasar hoy."
          )}
        </p>
        {proximos.length === 0 ? (
          <p className="text-small mt-2">
            No quedan cofradías por pasar hoy. Mueve el reloj a otra jornada.
          </p>
        ) : (
          <ul className="mt-2 space-y-2">
            {proximos.map((paso) => (
              <li key={paso.cofradiaId} className="flex items-center gap-3">
                <span
                  className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-sm font-semibold"
                  style={{ backgroundColor: `${paso.tunica}30`, color: paso.acento }}
                  aria-hidden
                >
                  {paso.emblema || paso.nombreCorto.charAt(0)}
                </span>
                <span className="min-w-0 flex-1">
                  <Link
                    href={`/cofradias/${paso.slug}`}
                    className="focus-ring block truncate text-sm font-semibold text-cream hover:text-gold-200"
                  >
                    {paso.nombreCorto}
                  </Link>
                  <span className="block text-xs text-cream/75">
                    {paso.fuente === "oficial" ? "Control oficial" : "Estimado"}
                  </span>
                </span>
                <span className="shrink-0 text-right">
                  <span className="block font-sans text-base font-semibold tabular-nums text-gold-200">
                    {paso.horaCabeza}
                  </span>
                  <Badge tone={paso.pasandoAhora ? "green" : "gold"} className="px-1.5 py-0">
                    {paso.pasandoAhora ? "Pasando" : fmtMinutos(paso.minutosParaCabeza)}
                  </Badge>
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <Link
        href={`/horarios?dia=${day}&punto=${puntoId}&hora=${hora}`}
        className="focus-ring inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl border border-gold-400/35 bg-gold-400/[0.08] text-sm font-semibold text-gold-200 transition hover:bg-gold-400/15"
      >
        Ver todos los horarios <ArrowRight className="h-4 w-4" aria-hidden />
      </Link>
    </div>
  );
}
