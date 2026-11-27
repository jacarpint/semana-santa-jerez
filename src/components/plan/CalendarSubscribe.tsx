"use client";

import { useEffect, useState } from "react";
import { CalendarPlus, Check, Copy } from "lucide-react";
import { urlSuscripcionICS, urlWebcal } from "@/lib/calendar-subscription";

/** Enlace y URL para suscribirse al calendario de Mi plan. */
export function CalendarSubscribe({ slugs }: { slugs: string[] }) {
  const [abierto, setAbierto] = useState(false);
  const [origen, setOrigen] = useState("");
  const [copiado, setCopiado] = useState(false);

  useEffect(() => {
    setOrigen(window.location.origin);
  }, []);

  useEffect(() => {
    if (!copiado) return;
    const id = window.setTimeout(() => setCopiado(false), 2600);
    return () => window.clearTimeout(id);
  }, [copiado]);

  if (slugs.length === 0) return null;

  const url = origen ? urlSuscripcionICS(origen, slugs) : "";
  const webcal = url ? urlWebcal(url) : "";

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiado(true);
    } catch {
      setCopiado(false);
    }
  };

  return (
    <div className="card p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="eyebrow flex items-center gap-2">
            <CalendarPlus className="h-3.5 w-3.5" aria-hidden />
            Calendario suscribible
          </p>
          <p className="mt-1 max-w-2xl text-xs leading-relaxed text-cream/55">
            Añade tu plan a Google Calendar, Apple Calendar u Outlook. El calendario se actualiza
            solo cuando cambian los horarios publicados.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setAbierto((valor) => !valor)}
          aria-expanded={abierto}
          aria-controls="suscripcion-calendario"
          className="btn-outline text-xs"
        >
          <CalendarPlus className="h-3.5 w-3.5" aria-hidden />
          {abierto ? "Ocultar URL" : "Suscribirme"}
        </button>
      </div>

      {abierto && (
        <div id="suscripcion-calendario" className="mt-3 rounded-xl border border-white/[0.07] bg-night-950/60 p-3">
          <label htmlFor="url-calendario" className="block text-[0.625rem] font-semibold uppercase tracking-[0.14em] text-cream/45">
            URL del calendario
          </label>
          <input
            id="url-calendario"
            readOnly
            value={url}
            onFocus={(event) => event.currentTarget.select()}
            className="mt-1.5 w-full rounded-lg border border-white/10 bg-night-950 px-2.5 py-2 font-mono text-[0.625rem] text-cream/80 outline-none focus:border-gold-400/50"
          />
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <a href={webcal} className="btn-outline text-xs">
              <CalendarPlus className="h-3.5 w-3.5" aria-hidden />
              Abrir en Calendar
            </a>
            <button type="button" onClick={copiar} className="btn-outline text-xs">
              {copiado ? <Check className="h-3.5 w-3.5" aria-hidden /> : <Copy className="h-3.5 w-3.5" aria-hidden />}
              {copiado ? "Copiada" : "Copiar URL"}
            </button>
            <span className="text-[0.625rem] p-1 text-cream/45" role="status" aria-live="polite">
              {copiado ? "URL copiada al portapapeles" : ""}
            </span>
          </div>
          <p className="mt-2 text-[0.625rem] leading-relaxed text-cream/40">
            En Google Calendar: «Otros calendarios → Añadir por URL». En Apple Calendar: «Archivo →
            Nueva suscripción de calendario». La URL incluye solo los slugs de tus favoritas.
          </p>
        </div>
      )}
    </div>
  );
}
