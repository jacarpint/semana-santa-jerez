"use client";

import { useEffect, useMemo, useState } from "react";
import { CalendarDays, Footprints, Radio, RotateCcw, Search, Star, X } from "lucide-react";
import { useSimClockMinute } from "@/lib/sim-clock";
import { usePlanIds } from "@/lib/plan-store";
import { getCofradiaStatus } from "@/lib/status";
import { estaEnLaCalle, getEstadoResumen } from "@/lib/simulator";
import { getDay } from "@/lib/demo-clock";
import { fmtNumero } from "@/lib/format";
import { cn } from "@/lib/cn";
import { Badge, EmptyState } from "@/components/ui";
import { BotonAbrirReloj } from "@/components/ui/BotonAbrirReloj";
import type { CofradiaResumen, DayId } from "@/lib/types";
import { CofradiaCard } from "./CofradiaCard";
import { fechaCorta, normalizar } from "./utils";

type FiltroDia = DayId | "todos";

/**
 * Listado de hermandades con filtros de cliente: búsqueda libre, día y
 * "solo en la calle ahora" (según el reloj de la aplicación).
 */
export function CofradiasExplorer({
  cofradias,
  dias,
}: {
  cofradias: CofradiaResumen[];
  /** Días con carrera oficial, en orden. */
  dias: DayId[];
}) {
  const { now, label, isDemo } = useSimClockMinute();
  const planIds = usePlanIds();
  const [query, setQuery] = useState("");
  const [dia, setDia] = useState<FiltroDia>("todos");
  const [soloCalle, setSoloCalle] = useState(false);
  const [soloPlan, setSoloPlan] = useState(false);
  const [urlLista, setUrlLista] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const q = params.get("q")?.slice(0, 80) ?? "";
    const diaParam = params.get("dia");
    setQuery(q);
    if (diaParam && dias.includes(diaParam as DayId)) setDia(diaParam as DayId);
    setSoloCalle(params.get("calle") === "1");
    setSoloPlan(params.get("plan") === "1");
    setUrlLista(true);
  }, [dias]);

  useEffect(() => {
    if (!urlLista) return;
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (dia !== "todos") params.set("dia", dia);
    if (soloCalle) params.set("calle", "1");
    if (soloPlan) params.set("plan", "1");
    const busqueda = params.toString();
    const destino = `${window.location.pathname}${busqueda ? `?${busqueda}` : ""}`;
    if (`${window.location.pathname}${window.location.search}` !== destino) {
      window.history.replaceState(null, "", destino);
    }
  }, [urlLista, query, dia, soloCalle, soloPlan]);

  const enLaCalle = useMemo(() => {
    const activos = new Set<string>();
    for (const cofradia of cofradias) {
      const estado = getEstadoResumen(cofradia, now).estado;
      if (estaEnLaCalle(estado)) {
        activos.add(cofradia.id);
      }
    }
    return activos;
  }, [cofradias, now]);

  const filtradas = useMemo(() => {
    const q = normalizar(query.trim());
    return cofradias.filter((cofradia) => {
      if (dia !== "todos" && cofradia.dia !== dia) return false;
      if (soloCalle && !enLaCalle.has(cofradia.id)) return false;
      if (soloPlan && !planIds.includes(cofradia.slug)) return false;
      if (!q) return true;
      const buscable = normalizar(
        [
          cofradia.nombre,
          cofradia.nombreCorto,
          cofradia.templo,
          ...cofradia.pasosNombres,
        ].join(" "),
      );
      return buscable.includes(q);
    });
  }, [cofradias, dia, enLaCalle, planIds, query, soloCalle, soloPlan]);

  const grupos = useMemo(
    () =>
      dias.map((dayId) => ({
        dayId,
        info: getDay(dayId),
        cofradias: filtradas.filter((cofradia) => cofradia.dia === dayId),
      })).filter((grupo) => grupo.cofradias.length > 0),
    [filtradas],
  );

  const hayFiltros = query.trim() !== "" || dia !== "todos" || soloCalle || soloPlan;

  const limpiarFiltros = () => {
    setQuery("");
    setDia("todos");
    setSoloCalle(false);
    setSoloPlan(false);
  };

  return (
    <div className="space-y-6">
      {/* Filtros */}
      {/* En móvil la barra se va con el scroll: si se queda fija tapa la
          parte alta de las tarjetas y sus clics. En escritorio sí es útil. */}
      <div className="relative z-20 -mx-4 border-y border-white/[0.07] bg-night-950/90 px-4 py-2.5 backdrop-blur-xl sm:-mx-6 sm:px-6 lg:sticky lg:top-[4.5rem] lg:-mx-8 lg:px-8">
        <div className="flex flex-col gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-full sm:w-auto sm:flex-1">
              <label htmlFor="buscar-cofradia" className="sr-only">
                Buscar hermandad por nombre, templo o paso
              </label>
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-cream/60"
                aria-hidden
              />
              <input
                id="buscar-cofradia"
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Buscar por nombre, templo o paso…"
                className="field pl-9 pr-12 [&::-webkit-search-cancel-button]:hidden"
                autoComplete="off"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  className="focus-ring absolute right-0 top-1/2 grid min-h-11 min-w-11 -translate-y-1/2 place-items-center rounded-full text-cream/70 transition hover:text-cream"
                  aria-label="Borrar la búsqueda"
                >
                  <X className="h-4 w-4" aria-hidden />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setSoloCalle((valor) => !valor)}
              aria-pressed={soloCalle}
              className={cn(
                "focus-ring inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl border px-3 text-[0.8125rem] font-medium transition",
                soloCalle
                  ? "border-gold-400/50 bg-gold-400/15 text-gold-200"
                  : "border-white/10 bg-white/[0.04] text-cream/80 hover:border-gold-400/30 hover:text-cream",
              )}
            >
              <Radio className={cn("h-3.5 w-3.5", soloCalle && "animate-pulse")} aria-hidden />
              <span className="hidden sm:inline">Solo en la calle</span>
              <span className="sm:hidden">En la calle</span>
              <Badge tone={soloCalle ? "gold" : "outline"} className="px-1.5 py-0 text-[0.6875rem]">
                {enLaCalle.size}
              </Badge>
            </button>

            <button
              type="button"
              onClick={() => setSoloPlan((valor) => !valor)}
              aria-pressed={soloPlan}
              className={cn(
                "focus-ring inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl border px-3 text-[0.8125rem] font-medium transition",
                soloPlan
                  ? "border-gold-400/50 bg-gold-400/15 text-gold-200"
                  : "border-white/10 bg-white/[0.04] text-cream/80 hover:border-gold-400/30 hover:text-cream",
              )}
            >
              <Star className={cn("h-3.5 w-3.5", soloPlan && "fill-current")} aria-hidden />
              <span className="hidden sm:inline">En Mi Semana</span>
              <span className="sm:hidden">Mi Semana</span>
              <Badge tone={soloPlan ? "gold" : "outline"} className="px-1.5 py-0 text-[0.6875rem]">
                {planIds.length}
              </Badge>
            </button>
          </div>

          <div className="scroll-fade-x scroll-x items-center gap-1.5">
            <button
              type="button"
              onClick={() => setDia("todos")}
              aria-pressed={dia === "todos"}
              className={cn(
                "shrink-0 rounded-full border px-3 py-1.5 text-[0.8125rem] transition",
                dia === "todos"
                  ? "border-gold-400/50 bg-gold-400/15 text-gold-200"
                  : "border-white/10 bg-white/[0.03] text-cream/80 hover:text-cream",
              )}
            >
              Todos
            </button>
            {dias.map((dayId) => {
              const info = getDay(dayId);
              const total = cofradias.filter((cofradia) => cofradia.dia === dayId).length;
              return (
                <button
                  key={dayId}
                  type="button"
                  onClick={() => setDia(dayId)}
                  aria-pressed={dia === dayId}
                  aria-label={`${info.nombreCorto} ${total}: ${info.nombre}, ${total} ${total === 1 ? "hermandad" : "hermandades"}`}
                  title={info.nombre}
                  className={cn(
                    "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[0.8125rem] transition",
                    dia === dayId
                      ? "border-gold-400/50 bg-gold-400/15 text-gold-200"
                      : "border-white/10 bg-white/[0.03] text-cream/80 hover:text-cream",
                  )}
                >
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: info.color }}
                    aria-hidden
                  />
                  {info.nombreCorto}{" "}
                  <span className="text-[0.6875rem] opacity-55" aria-hidden>
                    {total}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[0.75rem] text-cream/60">
            <p aria-live="polite">
              {filtradas.length === 1 ? "1 hermandad" : `${filtradas.length} hermandades`}
              {hayFiltros ? " con los filtros aplicados" : ""}
            </p>
            <div className="flex items-center gap-3">
              <span className="hidden sm:inline">
                {isDemo ? "Vista previa" : "Ahora"} · {label}
              </span>
              {hayFiltros && (
                <button
                  type="button"
                  onClick={limpiarFiltros}
                  className="focus-ring inline-flex items-center gap-1 rounded-full px-2 py-1 text-gold-300/95 transition hover:text-gold-200"
                >
                  <RotateCcw className="h-3 w-3" aria-hidden />
                  Limpiar filtros
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Resultados agrupados por día */}
      {grupos.length > 0 ? (
        <div className="space-y-10">
          {grupos.map((grupo) => (
            <section
              key={grupo.dayId}
              id={grupo.dayId}
              className="scroll-mt-44"
              aria-labelledby={`${grupo.dayId}-titulo`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <span
                    className="mt-1 h-10 w-1.5 shrink-0 rounded-full"
                    style={{ backgroundColor: grupo.info.color }}
                    aria-hidden
                  />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2
                        id={`${grupo.dayId}-titulo`}
                        className="display text-2xl text-cream sm:text-3xl"
                      >
                        {grupo.info.nombre}
                      </h2>
                      <Badge tone="outline">
                        {grupo.cofradias.length}{" "}
                        {grupo.cofradias.length === 1 ? "hermandad" : "hermandades"}
                      </Badge>
                    </div>
                    <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.8125rem] text-cream/90">
                      <span className="inline-flex items-center gap-1">
                        <CalendarDays className="h-3.5 w-3.5" aria-hidden />
                        {fechaCorta(grupo.info.fecha)}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Footprints className="h-3.5 w-3.5" aria-hidden />
                        {fmtNumero(
                          grupo.cofradias.reduce(
                            (total, cofradia) => total + cofradia.nazarenos,
                            0,
                          ),
                        )}{" "}
                        nazarenos estimados
                      </span>
                    </p>
                    <p className="mt-1 max-w-2xl text-[0.8125rem] leading-relaxed text-cream/90">
                      {grupo.info.descripcion}
                    </p>
                  </div>
                </div>
                <a
                  href={`/api/calendario?dia=${grupo.dayId}`}
                  download={`semana-santa-jerez-${grupo.dayId}.ics`}
                  className="focus-ring inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-3 text-[0.8125rem] text-cream/85 transition hover:border-gold-400/30 hover:text-cream"
                  aria-label={`Añadir el día: ${grupo.info.nombre} al calendario`}
                >
                  <CalendarDays className="h-3.5 w-3.5" aria-hidden />
                  Añadir el día
                </a>
              </div>

              <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {grupo.cofradias.map((cofradia) => (
                  <CofradiaCard
                    key={cofradia.id}
                    cofradia={cofradia}
                    status={getCofradiaStatus(cofradia, now)}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={<Search className="h-5 w-5" aria-hidden />}
          title="Ninguna hermandad coincide"
          description={
            soloCalle
              ? "Según el reloj de la aplicación, ahora mismo no hay ninguna cofradía en la calle con estos filtros. Abre el reloj (arriba a la derecha) o quita el filtro."
              : soloPlan
                ? "Todavía no hay hermandades guardadas en Mi Semana, o ninguna coincide con los demás filtros. Añádelas desde el botón «Añadir a Mi Semana» de cada ficha."
                : "Prueba con otro nombre, templo, paso o día. También puedes limpiar los filtros para volver a ver todas las hermandades."
          }
          action={
            <div className="mt-2 flex flex-wrap justify-center gap-2">
              {soloCalle && <BotonAbrirReloj />}
              <button type="button" onClick={limpiarFiltros} className="btn-outline">
                <RotateCcw className="h-4 w-4" aria-hidden />
                Ver todas las hermandades
              </button>
            </div>
          }
        />
      )}
    </div>
  );
}
