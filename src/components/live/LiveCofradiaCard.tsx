"use client";

import Link from "next/link";
import { ChevronRight, Clock3, MapPinned, Timer } from "lucide-react";
import type { CofradiaAgenda, CofradiaResumen } from "@/lib/types";
import type { LineaControl } from "@/lib/live/linea-control";
import { etiquetaPasoActual, posicionEnPalabras } from "@/lib/live/linea-control";
import { fmtDistancia, fmtHora, fmtMinutos } from "@/lib/format";
import { cn } from "@/lib/cn";
import { StatusPill } from "@/components/ui/StatusPill";
import { EscudoCofradia, FranjaColores } from "@/components/cofradias/EscudoCofradia";
import { ControlStepper } from "@/components/live/ControlStepper";

type DatosTarjeta = Pick<
  CofradiaAgenda | CofradiaResumen,
  "slug" | "nombreCorto" | "emblema" | "colores" | "dia" | "templo"
> & {
  horario: Pick<CofradiaAgenda["horario"], "salida" | "recogida">;
};

/**
 * Tarjeta en vivo de una cofradía: dónde va, cuál es el próximo control y
 * cuánto falta. Tres lecturas en el orden en que se preguntan en la calle.
 *
 * `modo="seleccion"` convierte toda la tarjeta en un botón para la hoja del
 * mapa, donde el toque selecciona el cortejo en lugar de navegar.
 */
export function LiveCofradiaCard({
  cofradia,
  linea,
  hrefMapa,
  distanciaM = null,
  modo = "libre",
  compacta = false,
  onSeleccionar,
  className,
}: {
  cofradia: DatosTarjeta;
  linea: LineaControl;
  /** Destino del mapa; en modo selección no se usa. */
  hrefMapa?: string;
  distanciaM?: number | null;
  modo?: "libre" | "seleccion";
  compacta?: boolean;
  onSeleccionar?: () => void;
  className?: string;
}) {
  const proxima = linea.pasandoAhora ?? linea.siguiente ?? linea.paradas[0] ?? null;
  const esSalida = linea.estado === "antes";
  const recogida = linea.estado === "recogida";
  const focoActual = linea.pasandoAhora;
  const focoEnTemplo = focoActual?.tipo === "recogida" || focoActual?.tipo === "salida";

  const etiquetaFoco = focoActual
    ? etiquetaPasoActual(focoActual)
    : esSalida
      ? "Salida del templo"
      : recogida
        ? "Recogida"
        : "Próximo control";

  const nombreFoco = focoActual
    ? focoEnTemplo
      ? cofradia.templo
      : focoActual.nombreCorto
    : esSalida
      ? cofradia.templo
      : (proxima?.nombreCorto ?? "Sin más controles");

  const horaFoco = focoActual
    ? focoActual.horaCola
    : esSalida
      ? cofradia.horario.salida
      : (proxima?.horaCabeza ?? "—");

  const detalleFoco = focoActual
    ? "último paso"
    : esSalida
      ? linea.paradas[0]
        ? `en ${fmtMinutos(Math.max(0, linea.paradas[0].minutosParaCabeza))}`
        : ""
      : recogida
        ? "completada"
        : linea.minutosParaSiguiente !== null
          ? `en ${fmtMinutos(Math.max(0, linea.minutosParaSiguiente))}`
          : "";

  const contenido = (
    <>
      <FranjaColores cofradia={cofradia} className="rounded-none" />
      <div className={cn("p-4", compacta && "p-3.5")}>
        <div className="flex items-start gap-3">
          <EscudoCofradia cofradia={cofradia} tamano={compacta ? "sm" : "md"} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              {modo === "libre" ? (
                <Link
                  href={`/cofradias/${cofradia.slug}`}
                  className="focus-ring rounded font-display text-lg leading-tight text-cream transition hover:text-gold-200 sm:text-xl"
                >
                  {cofradia.nombreCorto}
                </Link>
              ) : (
                <span className="truncate font-display text-lg leading-tight text-cream">
                  {cofradia.nombreCorto}
                </span>
              )}
              <StatusPill status={linea.estado} className="px-2 py-0.5 text-[0.6875rem]" />
            </div>
            <p className="mt-1 text-sm leading-snug text-cream/90">
              {posicionEnPalabras(linea)}
              {distanciaM !== null && (
                <span className="text-cream/75"> · a {fmtDistancia(distanciaM)} de ti</span>
              )}
            </p>
          </div>
          {modo === "seleccion" && (
            <ChevronRight className="mt-1 h-4 w-4 shrink-0 text-cream/55" aria-hidden />
          )}
        </div>

        {/* El dato que se viene a buscar: el siguiente control y su hora. */}
        <div
          className={cn(
            "mt-3 flex items-center gap-3 rounded-xl border px-3 py-2.5",
            linea.pasandoAhora
              ? "border-gold-400/45 bg-gold-400/[0.12]"
              : "border-white/10 bg-white/[0.04]",
          )}
        >
          <span className="min-w-0 flex-1">
            <span className="block text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-cream/75">
              {etiquetaFoco}
            </span>
            <span className="mt-0.5 block line-clamp-2 text-sm font-semibold text-cream">
              {nombreFoco}
            </span>
          </span>
          <span className="shrink-0 text-right">
            <span className="block font-sans text-xl font-semibold tabular-nums leading-none text-gold-200">
              {horaFoco}
            </span>
            <span className="mt-1 block text-[0.6875rem] leading-none text-cream/80">
              {detalleFoco}
            </span>
          </span>
        </div>

        <ControlStepper linea={linea} className="mt-3" />

        {!compacta && (
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[0.75rem] text-cream/80">
            <span className="inline-flex items-center gap-1">
              <Clock3 className="h-3.5 w-3.5 text-gold-300/90" aria-hidden />
              Sale a las {cofradia.horario.salida} · recoge a las {cofradia.horario.recogida}
            </span>
            <span className="inline-flex items-center gap-1">
              <Timer className="h-3.5 w-3.5 text-gold-300/90" aria-hidden />
              Paso de {fmtMinutos(linea.duracionPasoMin)}
            </span>
          </div>
        )}
      </div>
    </>
  );

  if (modo === "seleccion") {
    return (
      <button
        type="button"
        onClick={onSeleccionar}
        className={cn(
          "focus-ring card w-full overflow-hidden text-left transition hover:border-gold-400/45 hover:bg-white/[0.06]",
          className,
        )}
      >
        {contenido}
      </button>
    );
  }

  return (
    <article className={cn("card overflow-hidden", className)}>
      {contenido}
      <div className="hairline flex flex-wrap items-center justify-between gap-2 px-4 py-3">
        <span className="text-[0.75rem] text-cream/80">
          {linea.pasandoAhora
            ? `Desfila hasta las ${linea.pasandoAhora.horaCola}`
            : linea.siguiente
              ? `${linea.siguiente.nombreCorto} a las ${linea.siguiente.horaCabeza}`
              : `Recogida a las ${cofradia.horario.recogida}`}
        </span>
        <Link
          href={hrefMapa ?? `/mapa?cofradia=${cofradia.slug}`}
          className="focus-ring inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-gold-300 transition hover:text-gold-200"
        >
          <MapPinned className="h-4 w-4" aria-hidden />
          Ver en el mapa
        </Link>
      </div>
    </article>
  );
}
