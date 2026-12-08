"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, MapPin, Star } from "lucide-react";
import { PUNTOS_HORARIO } from "@/lib/live/horarios-punto";
import { leerMiPunto } from "@/lib/mi-punto";

/**
 * Resumen de «Mi punto» dentro de Mi Semana. Si el usuario ya eligió un sitio,
 * le lleva directamente a sus horarios; si no, le explica cómo elegirlo.
 */
export function MiPuntoCard() {
  const [puntoId, setPuntoId] = useState<string | null>(null);
  const [montado, setMontado] = useState(false);

  useEffect(() => {
    setPuntoId(leerMiPunto(window.localStorage));
    setMontado(true);
  }, []);

  if (!montado) return null;

  const punto = PUNTOS_HORARIO.find((entrada) => entrada.id === puntoId);

  return (
    <section className="card p-5 sm:p-6">
      <div className="flex items-start gap-4">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-gold-400/10 text-gold-300 ring-1 ring-inset ring-gold-400/20">
          {punto ? (
            <Star className="h-5 w-5 fill-current" aria-hidden />
          ) : (
            <MapPin className="h-5 w-5" aria-hidden />
          )}
        </span>
        <div className="min-w-0 flex-1">
          <p className="eyebrow">Mi punto</p>
          <h2 className="display mt-1 text-2xl leading-tight text-cream">
            {punto ? punto.nombre : "Elige dónde verlas"}
          </h2>
        </div>
      </div>

      {punto ? (
        <>
          <p className="mt-3 text-small">{punto.descripcion}</p>
          <p className="mt-2 text-xs text-cream/60">Guardado solo en este dispositivo.</p>
        </>
      ) : (
        <p className="mt-3 text-small">
          Guarda una esquina, una plaza o tu bar favorito y Horarios te dirá qué pasa por allí y a
          qué hora.
        </p>
      )}

      <Link
        href={punto ? `/horarios?punto=${punto.id}` : "/horarios"}
        className="btn-outline mt-4 w-full justify-center sm:w-auto"
      >
        {punto ? "Ver qué pasa por aquí" : "Elegir mi punto"}
        <ArrowRight className="h-4 w-4" aria-hidden />
      </Link>
    </section>
  );
}
