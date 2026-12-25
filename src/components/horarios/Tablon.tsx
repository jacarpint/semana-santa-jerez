"use client";

import { useMemo } from "react";
import Link from "next/link";
import { COLUMNAS_TABLON } from "@/lib/control-points";
import { getLineaControl } from "@/lib/live/linea-control";
import { fmtMinutos } from "@/lib/format";
import { cn } from "@/lib/cn";
import type { Cofradia } from "@/lib/types";

/**
 * Tablón de la jornada: la tabla que todo el mundo conoce del programa
 * impreso, pero con el estado en vivo de cada cofradía.
 *
 * Filas = cofradías del día, en orden de salida. Columnas = controles.
 * Cada celda lleva la hora de la cruz de guía y la del último paso. La fila
 * de un cortejo en la calle se resalta y su próximo control se marca.
 */
export function Tablon({
  cofradias,
  ahora,
  className,
}: {
  cofradias: Cofradia[];
  ahora: Date;
  className?: string;
}) {
  const filas = useMemo(
    () =>
      [...cofradias]
        .sort((a, b) => a.horario.salida.localeCompare(b.horario.salida))
        .map((cofradia) => ({ cofradia, linea: getLineaControl(cofradia, ahora) })),
    [cofradias, ahora],
  );

  if (filas.length === 0) {
    return (
      <p className={cn("px-1 py-6 text-sm text-cream/85", className)}>
        No hay hermandades este día.
      </p>
    );
  }

  return (
    <div className={cn("w-full", className)}>
      <div
        role="region"
        aria-label="Tablón de horarios. Desplázate en horizontal para ver todos los controles."
        className="overflow-x-auto rounded-2xl border border-white/[0.12]"
      >
        <table className="w-full min-w-[52rem] border-collapse text-left">
          <caption className="sr-only">
            Horarios de paso por los controles. Primera línea: cruz de guía; segunda: último paso.
          </caption>
          <thead>
            <tr className="border-b border-white/[0.12] bg-white/[0.04]">
              <th
                scope="col"
                className="sticky left-0 z-10 bg-night-900 px-3 py-3 text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-gold-200"
              >
                Cofradía
              </th>
              {COLUMNAS_TABLON.map((columna) => (
                <th
                  key={columna.clave}
                  scope="col"
                  className="px-3 py-3 text-center text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-gold-200"
                >
                  {columna.titulo}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filas.map(({ cofradia, linea }) => {
              const enLaCalle = linea.enLaCalle;
              return (
                <tr
                  key={cofradia.id}
                  className={cn(
                    "border-b border-white/[0.07] last:border-0",
                    enLaCalle && "bg-gold-400/[0.05]",
                  )}
                >
                  <th
                    scope="row"
                    className={cn(
                      "sticky left-0 z-10 min-w-[12rem] bg-night-900 px-3 py-2.5 text-left",
                      enLaCalle && "bg-night-800",
                    )}
                  >
                    <span className="flex items-center gap-2">
                      <span
                        className="h-7 w-1 shrink-0 rounded-full"
                        style={{ backgroundColor: cofradia.colores.acento }}
                        aria-hidden
                      />
                      <span className="min-w-0">
                        <Link
                          href={`/cofradias/${cofradia.slug}`}
                          className="focus-ring block truncate text-[0.8125rem] font-semibold text-cream hover:text-gold-200"
                        >
                          {cofradia.nombreCorto}
                        </Link>
                        <span className="block truncate text-[0.6875rem] text-cream/75">
                          {enLaCalle
                            ? linea.pasandoAhora
                              ? linea.pasandoAhora.tipo === "recogida"
                                ? "Entrando en el templo"
                                : linea.pasandoAhora.tipo === "salida"
                                  ? "Saliendo"
                                  : `En ${linea.pasandoAhora.nombreCorto}`
                              : linea.siguiente
                                ? `Hacia ${linea.siguiente.nombreCorto}`
                                : "De vuelta"
                            : linea.estado === "recogida"
                              ? "Recogida"
                              : `Sale en ${fmtMinutos(
                                  Math.max(0, linea.paradas[0]?.minutosParaCabeza ?? 0),
                                )}`}
                        </span>
                      </span>
                    </span>
                  </th>

                  {COLUMNAS_TABLON.map((columna) => {
                    const control = cofradia.controles.find(
                      (entrada) => entrada.id && columna.ids.includes(entrada.id),
                    );
                    const parada = linea.paradas.find(
                      (entrada) => entrada.id === control?.id,
                    );
                    if (!control) {
                      return (
                        <td
                          key={columna.clave}
                          className="px-2 py-2.5 text-center text-sm text-cream/45"
                        >
                          —
                        </td>
                      );
                    }
                    return (
                      <td
                        key={columna.clave}
                        className={cn(
                          "px-2 py-2 text-center align-middle",
                          parada?.estado === "pasando" && "bg-gold-400/15",
                          parada?.estado === "siguiente" && "bg-gold-400/[0.07]",
                        )}
                      >
                        <span
                          className={cn(
                            "mx-auto flex w-fit items-baseline gap-1 font-sans text-[0.9375rem] font-semibold tabular-nums",
                            parada?.estado === "pasando"
                              ? "text-gold-200"
                              : parada?.estado === "pasado"
                                ? "text-cream/65"
                                : "text-cream",
                          )}
                        >
                          {parada?.estado === "siguiente" && (
                            <span className="text-[0.625rem] text-gold-300" aria-hidden>
                              ●
                            </span>
                          )}
                          {control.horaCabeza}
                        </span>
                        <span className="block font-sans text-[0.6875rem] tabular-nums text-cream/70">
                          {control.horaCola ?? parada?.horaCola ?? ""}
                        </span>
                        {parada?.estado === "siguiente" && (
                          <span className="sr-only">
                            Próximo control, en {Math.max(0, parada.minutosParaCabeza)} minutos
                          </span>
                        )}
                        {parada?.estado === "pasando" && (
                          <span className="sr-only">Pasando ahora</span>
                        )}
                        {parada?.estado === "pasado" && <span className="sr-only">Ya pasó</span>}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <ul className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[0.6875rem] text-cream/75">
        <li className="inline-flex items-baseline gap-1.5">
          <span className="font-sans text-[0.9375rem] font-semibold tabular-nums text-cream" aria-hidden>
            19:49
          </span>
          Cruz de guía
        </li>
        <li className="inline-flex items-baseline gap-1.5">
          <span className="font-sans text-[0.6875rem] tabular-nums text-cream/70" aria-hidden>
            20:12
          </span>
          Último paso
        </li>
        <li className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-gold-400/30" aria-hidden />
          Próximo control
        </li>
        <li className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-gold-400/25 ring-1 ring-gold-400/50" aria-hidden />
          Pasando ahora
        </li>
      </ul>
    </div>
  );
}
