"use client";

import { useEffect, useState } from "react";
import { Square, Volume2 } from "lucide-react";

/**
 * Lee en voz alta el contenido de lectura fácil con la voz del navegador.
 * No envía texto a ningún servidor ni usa servicios externos.
 */
export function EscucharPagina() {
  const [leyendo, setLeyendo] = useState(false);
  const [soportado, setSoportado] = useState(true);

  useEffect(() => {
    setSoportado(
      typeof window !== "undefined" &&
        typeof window.speechSynthesis !== "undefined" &&
        typeof window.SpeechSynthesisUtterance !== "undefined",
    );
    return () => {
      if (typeof window !== "undefined") window.speechSynthesis?.cancel();
    };
  }, []);

  if (!soportado) {
    return (
      <p className="text-[0.6875rem] text-cream/50">
        Tu navegador no permite leer en voz alta. Puedes usar el lector de tu dispositivo.
      </p>
    );
  }

  const alternar = () => {
    const sintesis = window.speechSynthesis;
    if (leyendo) {
      sintesis.cancel();
      setLeyendo(false);
      return;
    }

    const contenido = document.getElementById("lectura-facil");
    const texto = contenido?.innerText?.replace(/\s+/g, " ").trim();
    if (!texto) return;

    sintesis.cancel();
    const locucion = new SpeechSynthesisUtterance(texto);
    locucion.lang = "es-ES";
    locucion.rate = 0.95;
    locucion.onend = () => setLeyendo(false);
    locucion.onerror = () => setLeyendo(false);
    sintesis.speak(locucion);
    setLeyendo(true);
  };

  return (
    <div className="flex flex-col items-start gap-1">
      <button
        type="button"
        onClick={alternar}
        aria-pressed={leyendo}
        className="btn-outline text-xs"
      >
        {leyendo ? (
          <>
            <Square className="h-3.5 w-3.5" aria-hidden />
            Parar la lectura
          </>
        ) : (
          <>
            <Volume2 className="h-3.5 w-3.5" aria-hidden />
            Escuchar esta página
          </>
        )}
      </button>
      <p className="text-[0.625rem] text-cream/45" role="status">
        {leyendo ? "Leyendo en voz alta…" : "Voz del navegador, sin enviar datos."}
      </p>
    </div>
  );
}
