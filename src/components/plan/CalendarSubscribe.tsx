"use client";

import { useEffect, useRef, useState } from "react";
import { CalendarPlus, Check, Copy } from "lucide-react";
import { urlSuscripcionICS, urlWebcal } from "@/lib/calendar-subscription";

/** Enlace y URL para suscribirse al calendario de Mi plan. */
export function CalendarSubscribe({ slugs }: { slugs: string[] }) {
  const [abierto, setAbierto] = useState(false);
  const [origen, setOrigen] = useState("");
  const [copiado, setCopiado] = useState(false);
  const [errorCopiar, setErrorCopiar] = useState(false);
  const errorTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    setOrigen(window.location.origin);
  }, []);

  useEffect(
    () => () => {
      if (errorTimeoutRef.current !== null) window.clearTimeout(errorTimeoutRef.current);
    },
    [],
  );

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
      setErrorCopiar(true);
      if (errorTimeoutRef.current !== null) window.clearTimeout(errorTimeoutRef.current);
      errorTimeoutRef.current = window.setTimeout(() => setErrorCopiar(false), 5000);
    }
  };

  return (
    <div className="card p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="eyebrow flex items-center gap-2">
            <CalendarPlus className="h-4 w-4" aria-hidden />
            Calendario suscribible
          </p>
          <p className="text-body mt-2 max-w-2xl">
            Añade Mi Semana a Google Calendar, Apple Calendar u Outlook. El calendario se actualiza
            solo cuando cambian los horarios publicados.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setAbierto((valor) => !valor)}
          aria-expanded={abierto}
          aria-controls="suscripcion-calendario"
          className="btn-outline"
        >
          <CalendarPlus className="h-4 w-4" aria-hidden />
          {abierto ? "Ocultar URL" : "Suscribirme"}
        </button>
      </div>

      {abierto && (
        <div id="suscripcion-calendario" className="surface mt-4 p-4">
          <label htmlFor="url-calendario" className="label block">
            URL del calendario
          </label>
          <input
            id="url-calendario"
            readOnly
            value={url}
            onFocus={(event) => event.currentTarget.select()}
            className="field mt-2 font-mono text-xs"
          />
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <a href={webcal} className="btn-outline">
              <CalendarPlus className="h-4 w-4" aria-hidden />
              Abrir en Calendar
            </a>
            <button type="button" onClick={copiar} className="btn-outline">
              {copiado ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
              {copiado ? "Copiada" : "Copiar URL"}
            </button>
            <span className="text-small p-1" role="status" aria-live="polite">
              {copiado
                ? "URL copiada al portapapeles"
                : errorCopiar
                  ? "No se pudo copiar: selecciona la URL y cópiala manualmente."
                  : ""}
            </span>
          </div>
          <p className="text-small mt-3">
            En Google Calendar: «Otros calendarios → Añadir por URL». En Apple Calendar: «Archivo →
            Nueva suscripción de calendario». La URL incluye solo los slugs de tus favoritas.
          </p>
        </div>
      )}
    </div>
  );
}
