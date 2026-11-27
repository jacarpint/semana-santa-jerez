"use client";

import { useId, useMemo, useRef, useState, type ReactNode } from "react";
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
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <label htmlFor={`${idLista}-buscador`} className="flex items-center gap-1.5 text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-cream/45">
          {icono}
          {etiqueta}
        </label>
        <button
          type="button"
          onClick={onElegirEnMapa}
          aria-pressed={eligiendoEnMapa}
          className={cn(
            "focus-ring inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[0.625rem] font-medium transition",
            eligiendoEnMapa
              ? "border-gold-400/50 bg-gold-400/15 text-gold-200"
              : "border-white/10 bg-white/[0.03] text-cream/50 hover:text-cream",
          )}
        >
          <MapPin className="h-3 w-3" aria-hidden />
          {eligiendoEnMapa ? "Toca el mapa…" : "Elegir en el mapa"}
        </button>
      </div>

      {valor ? (
        <div className="flex items-center gap-2 rounded-xl border border-gold-400/25 bg-gold-400/[0.07] px-3 py-2">
          <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-gold-400/20 text-gold-200">
            <MapPin className="h-3.5 w-3.5" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-cream">{valor.nombre}</p>
            <p className="text-[0.625rem] text-cream/40">
              {valor.tipo === "catalogo" ? "Punto del catálogo" : valor.referencia ? `Junto a ${valor.referencia}` : "Punto elegido en el mapa"}
            </p>
          </div>
          <button
            type="button"
            onClick={onLimpiar}
            className="focus-ring rounded-full p-1 text-cream/40 transition hover:bg-white/10 hover:text-cream"
            aria-label={`Quitar el ${etiqueta.toLowerCase()}`}
          >
            <X className="h-3.5 w-3.5" aria-hidden />
          </button>
        </div>
      ) : null}

      <div className="relative mt-1.5">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-cream/35" aria-hidden />
        <input
          id={`${idLista}-buscador`}
          type="text"
          value={consulta}
          onChange={(event) => {
            setConsulta(event.target.value);
            setAbierto(true);
          }}
          onFocus={() => setAbierto(true)}
          onBlur={() => window.setTimeout(cerrar, 140)}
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
          className="field pl-9 text-sm"
          role="combobox"
          aria-expanded={abierto}
          aria-controls={idLista}
          aria-autocomplete="list"
          autoComplete="off"
        />

        {abierto && (
          <ul
            id={idLista}
            role="listbox"
            aria-label={`Resultados de ${etiqueta.toLowerCase()}`}
            className="absolute inset-x-0 top-[calc(100%+6px)] z-30 max-h-64 overflow-y-auto rounded-2xl border border-white/12 bg-night-900/98 p-1.5 shadow-2xl shadow-black/60 backdrop-blur-xl"
          >
            {filtrados.length === 0 ? (
              <li className="px-3 py-3 text-xs text-cream/45">No hay puntos que coincidan. Prueba con otra palabra.</li>
            ) : (
              filtrados.map((punto) => (
                <li key={punto.id} role="option" aria-selected={false}>
                  <button
                    type="button"
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => {
                      onSeleccionar(punto);
                      setConsulta("");
                      setAbierto(false);
                    }}
                    className="focus-ring block w-full rounded-xl px-2.5 py-2 text-left transition hover:bg-white/[0.06]"
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm text-cream/90">{punto.nombre}</span>
                      <span className="shrink-0 rounded-full border border-white/10 px-1.5 py-0.5 text-[0.5625rem] uppercase tracking-wide text-cream/40">
                        {TIPO_ETIQUETA[punto.tipo]}
                      </span>
                    </span>
                    <span className="mt-0.5 block truncate text-[0.6875rem] text-cream/40">{punto.descripcion}</span>
                  </button>
                </li>
              ))
            )}
          </ul>
        )}
      </div>
    </div>
  );
}
