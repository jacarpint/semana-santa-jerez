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
      <div className="card relative overflow-hidden p-5">
        <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-gold-400/20 blur-2xl" aria-hidden />
        <p className="eyebrow flex items-center gap-2">
          <CalendarDays className="h-3.5 w-3.5" aria-hidden />
          En directo
        </p>
        <p className="mt-2 font-display text-3xl leading-tight text-gold-200">
          Estamos en plena Semana Santa
        </p>
        <p className="mt-2 text-xs text-cream/45">
          {info.fecha} · usa el reloj de la app para seguir a cada cofradía.
        </p>
      </div>
    );
  }

  return (
    <div className="card relative overflow-hidden p-5">
      <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-gold-400/10 blur-2xl" aria-hidden />
      <p className="eyebrow flex items-center gap-2">
        <CalendarDays className="h-3.5 w-3.5" aria-hidden />
        Cuenta atrás
      </p>
      <div className="mt-2 flex items-end gap-2">
        <span className="font-display text-5xl font-semibold tabular-nums leading-none text-gold-200">
          {info ? info.dias : "—"}
        </span>
        <span className="pb-1 text-sm text-cream/55">días para el Domingo de Ramos</span>
      </div>
      <p className="mt-3 text-xs text-cream/40">
        {info ? `${info.fecha} · Semana Santa ${info.year}` : "Calculando la próxima Semana Santa…"}
      </p>
    </div>
  );
}
