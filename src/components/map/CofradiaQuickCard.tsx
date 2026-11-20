"use client";

import Link from "next/link";
import {
  ArrowRight,
  Church,
  Clock3,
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

/** Ficha rápida de la cofradía seleccionada, con acceso a su ficha completa. */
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

  return (
    <article
      className={cn(
        "overflow-hidden rounded-2xl border border-white/12 bg-gradient-to-br from-white/[0.06] via-white/[0.03] to-transparent",
        className,
      )}
    >
      <div className="flex items-start gap-3 p-4">
        <span
          className="grid h-11 w-11 shrink-0 place-items-center rounded-xl text-xl"
          style={{
            backgroundColor: `${cofradia.colores.tunica}22`,
            border: `1px solid ${cofradia.colores.acento}66`,
          }}
          aria-hidden
        >
          {cofradia.emblema}
        </span>
        <div className="min-w-0 flex-1">
          <p className="eyebrow">Cofradía seleccionada</p>
          <h2 className="mt-0.5 font-display text-xl leading-tight text-cream">{cofradia.nombreCorto}</h2>
          <p className="mt-0.5 line-clamp-2 text-[11px] leading-relaxed text-cream/45">{cofradia.nombre}</p>
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            <StatusDot estado={estado} />
            <span className="text-[11px] text-cream/40">· {getCuentaAtras(vivo)}</span>
          </div>
        </div>
        <button
          type="button"
          onClick={onCerrar}
          className="focus-ring -mr-1 -mt-1 rounded-full p-1.5 text-cream/40 transition hover:bg-white/5 hover:text-cream"
          aria-label="Quitar la selección de la cofradía"
        >
          <X className="h-4 w-4" aria-hidden />
        </button>
      </div>

      <div className="px-4">
        <Progress value={vivo.progreso} tone={estado === "en-carrera" ? "gold" : "plum"} />
        <div className="mt-1 flex items-center justify-between text-[10px] text-cream/35">
          <span>{Math.round(vivo.progreso * 100)} % del recorrido</span>
          <span>{vivo.posicion ? "Posición simulada" : "Sin posición todavía"}</span>
        </div>
      </div>

      <dl className="mt-3 grid grid-cols-3 gap-1.5 px-4">
        {[
          { label: "Salida", valor: cofradia.horario.salida },
          { label: "Catedral", valor: cofradia.horario.carreraFin },
          { label: "Encierro", valor: cofradia.horario.encierro },
        ].map((dato) => (
          <div key={dato.label} className="rounded-xl border border-white/[0.07] bg-white/[0.03] px-2 py-1.5">
            <dt className="text-[9px] font-semibold uppercase tracking-[0.14em] text-cream/35">{dato.label}</dt>
            <dd className="mt-0.5 font-display text-base tabular-nums text-cream">{dato.valor}</dd>
          </div>
        ))}
      </dl>

      <ul className="mt-3 space-y-1.5 px-4 text-[11.5px] text-cream/55">
        <li className="flex items-start gap-2">
          <Church className="mt-0.5 h-3.5 w-3.5 shrink-0 text-plum-300" aria-hidden />
          <span>
            Sale de <span className="text-cream/80">{cofradia.templo}</span>
          </span>
        </li>
        <li className="flex items-start gap-2">
          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold-300" aria-hidden />
          <span>
            {vivo.hitoSiguiente ? (
              <>
                Próximo hito: <span className="text-cream/80">{vivo.hitoSiguiente}</span>
              </>
            ) : vivo.hitoActual ? (
              <>
                Último hito: <span className="text-cream/80">{vivo.hitoActual}</span>
              </>
            ) : (
              "Esperando la salida del cortejo"
            )}
            {enLaCalle && vivo.minutosParaEncierro > 0 ? (
              <span className="text-cream/40"> · encierra en {fmtMinutos(vivo.minutosParaEncierro)}</span>
            ) : null}
          </span>
        </li>
        <li className="flex items-start gap-2">
          <Clock3 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cream/40" aria-hidden />
          <span>
            {vivo.estado === "antes"
              ? `Salida a las ${cofradia.horario.salida} (en ${fmtMinutos(vivo.minutosParaSalida)})`
              : vivo.estado === "recogida"
                ? `Encierro completado a las ${cofradia.horario.encierro}`
                : `En la calle desde las ${cofradia.horario.salida}`}
          </span>
        </li>
      </ul>

      <div className="mt-3 flex flex-wrap gap-1.5 border-t border-white/[0.06] p-3">
        <button
          type="button"
          onClick={onSeguir}
          aria-pressed={siguiendo}
          disabled={!vivo.posicion}
          className={cn(
            "focus-ring inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-medium transition disabled:cursor-not-allowed disabled:opacity-40",
            siguiendo
              ? "bg-gold-400 text-night-950 hover:bg-gold-300"
              : "border border-white/15 bg-white/[0.04] text-cream/80 hover:border-gold-400/40",
          )}
        >
          <Compass className="h-3.5 w-3.5" aria-hidden />
          {siguiendo ? "Siguiendo la cabeza" : "Seguir la cabeza"}
        </button>
        <button
          type="button"
          onClick={onVerRecorrido}
          className="focus-ring inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-3 py-1.5 text-[11px] font-medium text-cream/80 transition hover:border-gold-400/40"
        >
          <Route className="h-3.5 w-3.5" aria-hidden />
          Ver recorrido
        </button>
        <Link
          href={`/cofradias/${cofradia.slug}`}
          className="focus-ring ml-auto inline-flex items-center gap-1 rounded-full px-2 py-1.5 text-[11px] font-medium text-gold-300 transition hover:text-gold-200"
        >
          Ficha completa <ArrowRight className="h-3.5 w-3.5" aria-hidden />
        </Link>
      </div>
    </article>
  );
}
