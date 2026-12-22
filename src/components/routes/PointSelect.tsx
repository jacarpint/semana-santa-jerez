"use client";

import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { MapPin, Search, X } from "lucide-react";
import type { Punto, TipoPunto } from "@/lib/types";
import type { ExtremoRuta } from "@/lib/live/endpoints";
import { cn } from "@/lib/cn";

const TIPO_ETIQUETA: Record<TipoPunto, string> = {
  plaza: "Plaza",
  templo: "Templo",
  mirador: "Mirador",
  servicio: "Servicio",
  barrio: "Barrio",
  gastronomia: "Gastronomía",
};

/**
 * Selector de origen/destino con buscador: filtra los puntos del catálogo y
 * permite fijar el extremo con un clic en el mapa.
 */
export function PointSelect({
  etiqueta,
  icono,
  valor,
  puntos,
  onSeleccionar,
  onLimpiar,
  onElegirEnMapa,
  eligiendoEnMapa,
}: {
  etiqueta: string;
  icono?: ReactNode;
  valor: ExtremoRuta | null;
  puntos: Punto[];
  onSeleccionar: (punto: Punto) => void;
  onLimpiar: () => void;
  onElegirEnMapa: () => void;
  eligiendoEnMapa: boolean;
}) {
  const idLista = useId();
  const [consulta, setConsulta] = useState("");
  const [abierto, setAbierto] = useState(false);
  const contenedorRef = useRef<HTMLDivElement | null>(null);
  const blurTimeoutRef = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (blurTimeoutRef.current !== null) window.clearTimeout(blurTimeoutRef.current);
    },
    [],
  );

  const filtrados = useMemo(() => {
    const texto = consulta.trim().toLowerCase();
    const base = texto
      ? puntos.filter(
          (punto) =>
            punto.nombre.toLowerCase().includes(texto) ||
            TIPO_ETIQUETA[punto.tipo].toLowerCase().includes(texto) ||
            punto.descripcion.toLowerCase().includes(texto),
        )
      : puntos;
    return base.slice(0, 8);
  }, [consulta, puntos]);

  const cerrar = () => setAbierto(false);

  return (
    <div className="relative" ref={contenedorRef}>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <label htmlFor={`${idLista}-buscador`} className="label flex items-center gap-2">
          {icono}
          {etiqueta}
        </label>
        <button
          type="button"
          onClick={onElegirEnMapa}
          aria-pressed={eligiendoEnMapa}
          className={cn(
            "focus-ring inline-flex min-h-11 items-center gap-1.5 rounded-full border px-3 text-sm font-medium transition",
            eligiendoEnMapa
              ? "border-gold-400/50 bg-gold-400/15 text-gold-200"
              : "border-white/15 bg-white/[0.04] text-cream/90 hover:text-cream",
          )}
        >
          <MapPin className="h-4 w-4" aria-hidden />
          {eligiendoEnMapa ? "Toca el mapa…" : "Elegir en el mapa"}
        </button>
      </div>

      {valor ? (
        <div className="mb-2 flex items-center gap-3 rounded-xl border border-gold-400/25 bg-gold-400/[0.07] px-3 py-2.5">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-gold-400/20 text-gold-200">
            <MapPin className="h-4 w-4" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-base font-medium leading-snug text-cream">{valor.nombre}</p>
            {valor.tipo === "mapa" && (
              <p className="text-small mt-0.5">
                {valor.referencia ? `Junto a ${valor.referencia}` : "Punto elegido en el mapa"}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onLimpiar}
            className="focus-ring grid h-11 w-11 shrink-0 place-items-center rounded-full text-cream/90 transition hover:bg-white/10 hover:text-cream"
            aria-label={`Quitar el ${etiqueta.toLowerCase()}`}
          >
            <X className="h-4 w-4" aria-hidden />
          </button>
        </div>
      ) : null}

      <div className="relative mt-1.5">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-gold-300" aria-hidden />
        <input
          id={`${idLista}-buscador`}
          type="text"
          value={consulta}
          onChange={(event) => {
            setConsulta(event.target.value);
            setAbierto(true);
          }}
          onFocus={() => setAbierto(true)}
          onBlur={() => {
            if (blurTimeoutRef.current !== null) window.clearTimeout(blurTimeoutRef.current);
            blurTimeoutRef.current = window.setTimeout(cerrar, 140);
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter" && filtrados[0]) {
              event.preventDefault();
              onSeleccionar(filtrados[0]);
              setConsulta("");
              setAbierto(false);
            }
            if (event.key === "Escape") setAbierto(false);
          }}
          placeholder={valor ? "Cambiar por otro punto…" : "Buscar plaza, templo, servicio…"}
          className="field pl-11 text-base"
          role="combobox"
          aria-expanded={abierto}
          aria-controls={idLista}
          aria-autocomplete="list"
          autoComplete="off"
        />

        {abierto &&
          (filtrados.length === 0 ? (
            <div
              id={idLista}
              className="surface-strong absolute inset-x-0 top-[calc(100%+6px)] z-30 rounded-xl p-2 shadow-2xl shadow-black/60"
            >
              <p className="text-small px-3 py-3">No hay puntos que coincidan. Prueba con otra palabra.</p>
            </div>
          ) : (
            <div
              id={idLista}
              role="listbox"
              aria-label={`Resultados de ${etiqueta.toLowerCase()}`}
              className="surface-strong absolute inset-x-0 top-[calc(100%+6px)] z-30 max-h-72 overflow-y-auto p-2 shadow-2xl shadow-black/60"
            >
              {filtrados.map((punto) => (
                <button
                  key={punto.id}
                  type="button"
                  role="option"
                  aria-selected={false}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => {
                    onSeleccionar(punto);
                    setConsulta("");
                    setAbierto(false);
                  }}
                  className="focus-ring block w-full rounded-xl px-3 py-2.5 text-left transition hover:bg-white/[0.06]"
                >
                  <span className="flex items-center justify-between gap-2">
                    <span className="truncate text-base text-cream/90">{punto.nombre}</span>
                    <span className="chip shrink-0 text-xs uppercase tracking-wide text-cream/90">
                      {TIPO_ETIQUETA[punto.tipo]}
                    </span>
                  </span>
                  <span className="text-small mt-0.5 block truncate">{punto.descripcion}</span>
                </button>
              ))}
            </div>
          ))}
      </div>
    </div>
  );
}
