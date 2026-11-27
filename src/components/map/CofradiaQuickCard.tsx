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
  const accion = "focus-ring inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.04] px-2 text-[0.6875rem] text-cream/80 transition hover:border-gold-400/40";

  return (
    <article
      className={cn(
        "shrink-0 overflow-hidden rounded-xl border border-white/12 bg-gradient-to-br from-white/[0.06] via-white/[0.03] to-transparent",
        className,
      )}
    >
      <header className="flex items-center gap-2 p-2.5 pb-2">
        <span
          className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-lg"
          style={{
            backgroundColor: `${cofradia.colores.tunica}30`,
            border: `1px solid ${cofradia.colores.acento}77`,
          }}
          aria-hidden
        >
          {cofradia.emblema}
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="truncate font-display text-lg leading-tight text-cream">{cofradia.nombreCorto}</h2>
          <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[0.625rem] text-cream/70">
            <StatusDot estado={estado} />
            <span className="tabular-nums">{getCuentaAtras(vivo)}</span>
          </div>
        </div>
        <button
          type="button"
          onClick={onCerrar}
          className="focus-ring grid h-8 w-8 shrink-0 place-items-center rounded-full text-cream/50 transition hover:bg-white/5 hover:text-cream"
          aria-label="Quitar la selección de la cofradía"
        >
          <X className="h-3.5 w-3.5" aria-hidden />
        </button>
      </header>

      <div className="px-2.5">
        <Progress
          value={vivo.progreso}
          label={`Progreso de ${cofradia.nombreCorto}`}
          tone={estado === "en-carrera" ? "gold" : "plum"}
        />
        <p className="mt-1 text-[0.625rem] text-cream/60">
          {Math.round(vivo.progreso * 100)} % del recorrido
          {vivo.posicion ? " · posición simulada" : ""}
        </p>
      </div>

      <dl className="mt-2 grid grid-cols-4 gap-1 px-2.5">
        {[
          { label: "Cruz", valor: cofradia.horario.salida },
          { label: "Último", valor: cofradia.horario.salidaUltimoPaso },
          { label: "Recogida", valor: cofradia.horario.recogidaCruz },
          { label: "Encierro", valor: cofradia.horario.encierro },
        ].map((dato) => (
          <div key={dato.label} className="rounded-lg border border-white/[0.07] bg-white/[0.03] px-1.5 py-1">
            <dt className="truncate text-[0.5625rem] uppercase tracking-[0.06em] text-cream/55">{dato.label}</dt>
            <dd className="mt-0.5 font-display text-sm tabular-nums leading-none text-cream">{dato.valor}</dd>
          </div>
        ))}
      </dl>

      <ul className="mt-2 space-y-1 px-2.5 text-[0.6875rem] leading-snug text-cream/70">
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
            {enLaCalle && vivo.minutosParaEncierro > 0 ? ` · encierra en ${fmtMinutos(vivo.minutosParaEncierro)}` : ""}
          </span>
        </li>
      </ul>

      <div className="mt-2 border-t border-white/[0.06] p-2">
        <button
          type="button"
          onClick={onSeguir}
          aria-pressed={siguiendo}
          disabled={!vivo.posicion}
          className={cn(
            "focus-ring inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-lg text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-40",
            siguiendo
              ? "bg-gold-400 text-night-950 hover:bg-gold-300"
              : "border border-gold-400/40 bg-gold-400/10 text-gold-100 hover:bg-gold-400/20",
          )}
        >
          <Compass className="h-3.5 w-3.5" aria-hidden />
          {siguiendo ? "Siguiendo la cruz de guía" : "Seguir la cruz de guía"}
        </button>
        <div className="mt-1.5 grid grid-cols-3 gap-1.5">
          <button type="button" onClick={onVerRecorrido} className={accion}>
            <Route className="h-3.5 w-3.5 shrink-0 text-gold-300" aria-hidden /> Recorrido
          </button>
          <Link href={`/3d?cofradia=${cofradia.slug}`} className={accion}>
            <Boxes className="h-3.5 w-3.5 shrink-0 text-gold-300" aria-hidden /> 3D
          </Link>
          <Link href={`/cofradias/${cofradia.slug}`} className={accion}>
            Ficha <ArrowRight className="h-3.5 w-3.5" aria-hidden />
          </Link>
        </div>
      </div>
    </article>
  );
}
