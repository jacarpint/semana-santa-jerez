"use client";

import { useState } from "react";
import { CheckCircle2, RotateCcw, XCircle } from "lucide-react";
import { PREGUNTAS_FAMILIA, acerto } from "@/lib/familia";
import { cn } from "@/lib/cn";

/** Mini juego de verdadero o falso para aprender cómo es un cortejo. */
export function QuizCortejo() {
  const [indice, setIndice] = useState(0);
  const [respuesta, setRespuesta] = useState<boolean | null>(null);
  const [aciertos, setAciertos] = useState(0);
  const [terminado, setTerminado] = useState(false);

  const total = PREGUNTAS_FAMILIA.length;
  const pregunta = PREGUNTAS_FAMILIA[indice];
  const correcta = respuesta !== null && acerto(pregunta, respuesta);

  const responder = (valor: boolean) => {
    if (respuesta !== null) return;
    setRespuesta(valor);
    if (acerto(pregunta, valor)) setAciertos((n) => n + 1);
  };

  const siguiente = () => {
    if (indice + 1 >= total) {
      setTerminado(true);
      return;
    }
    setIndice((n) => n + 1);
    setRespuesta(null);
  };

  const reiniciar = () => {
    setIndice(0);
    setRespuesta(null);
    setAciertos(0);
    setTerminado(false);
  };

  if (terminado) {
    return (
      <div className="rounded-2xl border border-gold-400/25 bg-gold-400/[0.05] p-5">
        <p className="eyebrow">Resultado</p>
        <p className="mt-2 font-display text-3xl text-cream">
          {aciertos} de {total}
        </p>
        <p className="mt-1 text-sm leading-relaxed text-cream/60">
          {aciertos === total
            ? "¡Perfecto! Ya sabes leer un cortejo como un cofrade."
            : "Buen trabajo. Puedes volver a intentarlo y explicar las respuestas en casa."}
        </p>
        <button type="button" onClick={reiniciar} className="btn-outline mt-4 text-xs">
          <RotateCcw className="h-3.5 w-3.5" aria-hidden />
          Jugar otra vez
        </button>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-5">
      <div className="flex items-center justify-between gap-3">
        <p className="eyebrow">
          Pregunta {indice + 1} de {total}
        </p>
        <p className="text-[0.6875rem] tabular-nums text-cream/50">{aciertos} aciertos</p>
      </div>

      <p className="mt-3 font-display text-xl leading-snug text-cream">{pregunta.afirmacion}</p>

      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => responder(true)}
          disabled={respuesta !== null}
          className={cn(
            "btn-outline text-xs disabled:opacity-60",
            respuesta !== null &&
              pregunta.correcta &&
              "border-emerald-400/50 bg-emerald-400/15 text-emerald-100",
          )}
        >
          Verdadero
        </button>
        <button
          type="button"
          onClick={() => responder(false)}
          disabled={respuesta !== null}
          className={cn(
            "btn-outline text-xs disabled:opacity-60",
            respuesta !== null &&
              !pregunta.correcta &&
              "border-emerald-400/50 bg-emerald-400/15 text-emerald-100",
          )}
        >
          Falso
        </button>
      </div>

      <div role="status" aria-live="polite">
        {respuesta !== null && (
          <div
            className={cn(
              "mt-4 flex items-start gap-2 rounded-xl border px-3 py-2.5 text-xs leading-relaxed",
              correcta
                ? "border-emerald-400/25 bg-emerald-400/[0.07] text-emerald-100"
                : "border-amber-400/25 bg-amber-400/[0.07] text-amber-100",
            )}
          >
            {correcta ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            ) : (
              <XCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            )}
            <span>
              <strong className="font-semibold">{correcta ? "¡Correcto!" : "Casi."}</strong>{" "}
              {pregunta.explicacion}
            </span>
          </div>
        )}
      </div>

      {respuesta !== null && (
        <button type="button" onClick={siguiente} className="btn-primary mt-4 text-xs">
          {indice + 1 >= total ? "Ver resultado" : "Siguiente pregunta"}
        </button>
      )}
    </div>
  );
}
