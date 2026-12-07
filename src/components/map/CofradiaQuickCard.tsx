"use client";

import Link from "next/link";
import {
  ArrowRight,
  Boxes,
  Church,
  Compass,
  MapPin,
  Route,
  X,
} from "lucide-react";
import type { CofradiaEnVivo } from "@/lib/types";
import { fmtMinutos } from "@/lib/format";
import { CofradiaTitulo } from "@/components/cofradias/CofradiaTitulo";
import { ControlStepper } from "@/components/live/ControlStepper";
import {
  getLineaControl,
  etiquetaPasoActual,
  posicionEnPalabras,
} from "@/lib/live/linea-control";
import { StatusPill } from "@/components/ui/StatusPill";
import { cn } from "@/lib/cn";

/** Ficha compacta de la cofradía seleccionada dentro del panel del mapa. */
export function CofradiaQuickCard({
  vivo,
  now,
  siguiendo,
  onSeguir,
  onVerRecorrido,
  onCerrar,
  className,
}: {
  vivo: CofradiaEnVivo;
  now: Date;
  siguiendo: boolean;
  onSeguir: () => void;
  onVerRecorrido: () => void;
  onCerrar: () => void;
  className?: string;
}) {
  const { cofradia } = vivo;
  const linea = getLineaControl(cofradia, now);
  const proxima = linea.pasandoAhora ?? linea.siguiente;
  const focoActual = linea.pasandoAhora;
  const focoEnTemplo = focoActual?.tipo === "recogida" || focoActual?.tipo === "salida";
  const accion =
    "focus-ring inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.05] px-2 text-sm text-cream/90 transition hover:border-gold-400/45";

  return (
    <article
      className={cn(
        "surface-strong shrink-0 overflow-hidden rounded-2xl bg-gradient-to-br from-white/[0.07] via-white/[0.03] to-transparent",
        className,
      )}
    >
      <header className="flex items-center gap-3 p-4 pb-3">
        <CofradiaTitulo
          cofradia={cofradia}
          tituloClassName="truncate font-display text-xl leading-tight text-cream"
          escudoClassName="rounded-xl"
          className="flex-1"
        >
          <div className="mt-1">
            <StatusPill status={linea.estado} className="px-2 py-0.5 text-[0.6875rem]" />
          </div>
        </CofradiaTitulo>
        <button
          type="button"
          onClick={onCerrar}
          className="focus-ring grid h-11 w-11 shrink-0 place-items-center rounded-full text-cream/90 transition hover:bg-white/5 hover:text-cream"
          aria-label="Quitar la selección de la cofradía"
        >
          <X className="h-4 w-4" aria-hidden />
        </button>
      </header>

      <div className="px-4">
        <p className="text-sm font-medium leading-snug text-cream">
          {posicionEnPalabras(linea)}
        </p>

        <div className="mt-3 flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.05] px-3 py-2.5">
          <span className="min-w-0 flex-1">
            <span className="block text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-gold-200/95">
              {focoActual
                ? etiquetaPasoActual(focoActual)
                : linea.estado === "antes"
                  ? "Sale de la iglesia"
                  : linea.estado === "recogida"
                    ? "Recogida"
                    : "Próximo control"}
            </span>
            <span className="mt-0.5 block truncate text-sm font-semibold text-cream">
              {focoActual
                ? focoEnTemplo
                  ? cofradia.templo
                  : focoActual.nombreCorto
                : linea.estado === "antes"
                  ? cofradia.templo
                  : (proxima?.nombreCorto ?? "Sin más controles")}
            </span>
          </span>
          <span className="shrink-0 text-right">
            <span className="block font-sans text-xl font-semibold tabular-nums leading-none text-gold-200">
              {focoActual
                ? focoActual.horaCola
                : linea.estado === "antes"
                  ? cofradia.horario.salida
                  : (proxima?.horaCabeza ?? "—")}
            </span>
            <span className="mt-1 block text-[0.6875rem] leading-none text-cream/80">
              {focoActual
                ? "último paso"
                : linea.estado === "antes"
                  ? linea.paradas[0]
                    ? `en ${fmtMinutos(Math.max(0, linea.paradas[0].minutosParaCabeza))}`
                    : ""
                  : linea.estado === "recogida"
                    ? "completada"
                    : linea.minutosParaSiguiente !== null
                      ? `en ${fmtMinutos(Math.max(0, linea.minutosParaSiguiente))}`
                      : ""}
            </span>
          </span>
        </div>

        <ControlStepper linea={linea} className="mt-3" />
      </div>

      <dl className="mt-4 grid grid-cols-4 gap-1.5 px-4">
        {[
          { label: "Cruz", valor: cofradia.horario.salida },
          { label: "Último", valor: cofradia.horario.salidaUltimoPaso },
          { label: "Recogida cruz", valor: cofradia.horario.recogidaCruz },
          { label: "Recogida final", valor: cofradia.horario.recogida },
        ].map((dato) => (
          <div key={dato.label} className="stat-tile px-2 py-2">
            <dt className="label truncate text-[0.6875rem]">{dato.label}</dt>
            <dd className="mt-1 font-sans text-base tabular-nums leading-none text-cream">
              {dato.valor}
            </dd>
          </div>
        ))}
      </dl>

      <ul className="text-body mt-4 space-y-2 px-4">
        <li className="flex items-center gap-1.5">
          <Church className="h-3.5 w-3.5 shrink-0 text-plum-300" aria-hidden />
          <span className="truncate">{cofradia.templo}</span>
        </li>
        <li className="flex items-center gap-1.5">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-gold-300" aria-hidden />
          <span className="truncate">
            Tarda {fmtMinutos(linea.duracionPasoMin)} en pasar ·{" "}
            {Math.round(linea.progreso * 100)} % del recorrido
          </span>
        </li>
      </ul>

      <div className="hairline mt-4 p-4">
        <button
          type="button"
          onClick={onSeguir}
          aria-pressed={siguiendo}
          disabled={!vivo.posicion}
          className={cn(
            "focus-ring inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-40",
            siguiendo
              ? "bg-gold-400 text-night-950 hover:bg-gold-300"
              : "border border-gold-400/40 bg-gold-400/10 text-gold-100 hover:bg-gold-400/20",
          )}
        >
          <Compass className="h-3.5 w-3.5" aria-hidden />
          {siguiendo ? "Siguiendo la cruz de guía" : "Seguir la cruz de guía"}
        </button>
        <Link
          href={`/cofradias/${cofradia.slug}`}
          className="focus-ring mt-2 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-white/[0.09] text-sm font-semibold text-cream transition hover:bg-white/[0.15]"
        >
          Ver ficha completa <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <button type="button" onClick={onVerRecorrido} className={accion}>
            <Route className="h-4 w-4 shrink-0 text-gold-300" aria-hidden /> Recorrido
          </button>
          <Link href={`/mapa?vista=3d&cofradia=${cofradia.slug}`} className={accion}>
            <Boxes className="h-4 w-4 shrink-0 text-gold-300" aria-hidden /> Ver en 3D
          </Link>
        </div>
      </div>
    </article>
  );
}
