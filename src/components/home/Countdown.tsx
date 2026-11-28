"use client";

import { useEffect, useMemo, useState } from "react";
import { CalendarDays } from "lucide-react";
import {
  daysUntilNextSemanaSanta,
  isSemanaSantaWeek,
  longDateLabel,
  nextSemanaSanta,
} from "@/lib/demo-clock";

/**
 * Cuenta atrás hasta el próximo Domingo de Ramos. Se calcula en cliente para
 * no provocar diferencias de hidratación con la fecha del servidor.
 */
export function Countdown() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const info = useMemo(() => {
    if (!mounted) return null;
    const from = new Date();
    const { palmSunday, palmSundayYear } = nextSemanaSanta(from);
    return {
      dias: daysUntilNextSemanaSanta(from),
      fecha: longDateLabel(palmSunday),
      year: palmSundayYear,
      enSemana: isSemanaSantaWeek(from),
    };
  }, [mounted]);

  if (info?.enSemana) {
    return (
      <div className="card relative h-full overflow-hidden p-5">
        <div
          className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-gold-400/15 blur-2xl"
          aria-hidden
        />
        <p className="eyebrow flex items-center gap-2">
          <CalendarDays className="h-3.5 w-3.5" aria-hidden />
          En directo
        </p>
        <p className="mt-3 font-display text-2xl leading-tight text-gold-200">
          Estamos en plena Semana Santa
        </p>
        <p className="mt-2 text-body">{info.fecha}</p>
      </div>
    );
  }

  return (
    <div className="card relative h-full overflow-hidden p-5">
      <div
        className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-gold-400/10 blur-2xl"
        aria-hidden
      />
      <p className="eyebrow flex items-center gap-2">
        <CalendarDays className="h-3.5 w-3.5" aria-hidden />
        Cuenta atrás
      </p>
      <p className="mt-3 flex items-baseline gap-2.5">
        <span className="kpi text-5xl text-gold-200 sm:text-6xl">{info ? info.dias : "—"}</span>
        <span className="pb-1 text-sm leading-snug text-cream/75">
          días para el
          <br />
          Domingo de Ramos
        </span>
      </p>
      <p className="mt-3 text-[0.8125rem] leading-relaxed text-cream/70">
        {info ? `${info.fecha} · Semana Santa ${info.year}` : "Calculando la próxima Semana Santa…"}
      </p>
    </div>
  );
}
