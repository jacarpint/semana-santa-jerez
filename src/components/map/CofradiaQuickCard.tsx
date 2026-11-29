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
import { getCuentaAtras } from "@/lib/status";
import { Progress } from "@/components/ui";
import { EscudoCofradia } from "@/components/cofradias/EscudoCofradia";
import { cn } from "@/lib/cn";
import { StatusDot } from "./StatusDot";

/** Ficha compacta de la cofradía seleccionada dentro del panel del mapa. */
export function CofradiaQuickCard({
  vivo,
  siguiendo,
  onSeguir,
  onVerRecorrido,
  onCerrar,
  className,
}: {
  vivo: CofradiaEnVivo;
  siguiendo: boolean;
  onSeguir: () => void;
  onVerRecorrido: () => void;
  onCerrar: () => void;
  className?: string;
}) {
  const { cofradia, estado } = vivo;
  const enLaCalle = estado !== "antes" && estado !== "recogida";
  const accion = "focus-ring inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.05] px-2 text-sm text-cream/90 transition hover:border-gold-400/45";

  return (
    <article
      className={cn(
        "surface-strong shrink-0 overflow-hidden rounded-2xl bg-gradient-to-br from-white/[0.07] via-white/[0.03] to-transparent",
        className,
      )}
    >
      <header className="flex items-center gap-3 p-4 pb-3">
        <EscudoCofradia cofradia={cofradia} tamano="md" className="rounded-xl" />
        <div className="min-w-0 flex-1">
          <h2 className="truncate font-display text-xl leading-tight text-cream">{cofradia.nombreCorto}</h2>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-cream/90">
            <StatusDot estado={estado} />
            <span className="tabular-nums">{getCuentaAtras(vivo)}</span>
          </div>
        </div>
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
        <Progress
          value={vivo.progreso}
          label={`Progreso de ${cofradia.nombreCorto}`}
          tone={estado === "en-carrera" ? "gold" : "plum"}
        />
        <p className="text-small mt-2">
          {Math.round(vivo.progreso * 100)} % del recorrido
          {vivo.posicion ? " · posición simulada" : ""}
        </p>
      </div>

      <dl className="mt-4 grid grid-cols-4 gap-1.5 px-4">
        {[
          { label: "Cruz", valor: cofradia.horario.salida },
          { label: "Último", valor: cofradia.horario.salidaUltimoPaso },
          { label: "Recogida cruz", valor: cofradia.horario.recogidaCruz },
          { label: "Recogida final", valor: cofradia.horario.recogida },
        ].map((dato) => (
          <div key={dato.label} className="stat-tile px-2 py-2">
            <dt className="label truncate text-[0.65rem]">{dato.label}</dt>
            <dd className="mt-1 font-sans text-base tabular-nums leading-none text-cream">{dato.valor}</dd>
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
            {vivo.hitoSiguiente
              ? `Hacia ${vivo.hitoSiguiente}`
              : vivo.hitoActual
                ? `En ${vivo.hitoActual}`
                : "Esperando la salida"}
            {enLaCalle && vivo.minutosParaRecogida > 0 ? ` · se recoge en ${fmtMinutos(vivo.minutosParaRecogida)}` : ""}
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
