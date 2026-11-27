"use client";

import {
  Accessibility,
  ArrowRight,
  CircleX,
  Construction,
  Footprints,
  Info,
  RouteOff,
  Siren,
  Timer,
  PersonStanding,
  Route as RouteIcon,
} from "lucide-react";
import type { ModoRuta, RutaPlan } from "@/lib/types";
import { fmtDistancia, fmtMinutos } from "@/lib/format";
import { MARGEN_CORTE_MIN } from "@/lib/config/cortes";
import { Badge, EmptyState, Skeleton } from "@/components/ui";
import { cn } from "@/lib/cn";

/** Resultado del planificador: distancia, tiempo, calles y avisos. */
export function RouteResult({
  plan,
  cargando,
  modo,
  horaSalida,
  error,
}: {
  plan: RutaPlan | null;
  cargando: boolean;
  modo: ModoRuta;
  horaSalida: string;
  error?: string | null;
}) {
  if (cargando) {
    return (
      <section className="card space-y-3 p-5" aria-busy="true" aria-label="Calculando la ruta">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-8 w-2/3" />
        <div className="grid grid-cols-3 gap-2 pt-1">
          <Skeleton className="h-16" />
          <Skeleton className="h-16" />
          <Skeleton className="h-16" />
        </div>
        <Skeleton className="h-24 w-full" />
      </section>
    );
  }

  if (!plan) {
    return (
      <EmptyState
        icon={<RouteOff className="h-5 w-5" aria-hidden />}
        title={error ? "Sin conexión con el planificador" : "No hay una ruta disponible"}
        description={
          error ??
          "No hemos encontrado un camino practicable con los puntos elegidos. Prueba otro origen, otro destino o el modo peatonal."
        }
      />
    );
  }

  return (
    <section className="card overflow-hidden p-0" aria-label="Resultado de la ruta">
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-white/[0.07] px-5 py-4">
        <div>
          <p className="eyebrow">Ruta calculada</p>
          <p className="mt-1 flex flex-wrap items-center gap-1.5 font-display text-xl leading-tight text-cream">
            <span className="capitalize">Salida {horaSalida}</span>
            <ArrowRight className="h-4 w-4 text-gold-300" aria-hidden />
            <span>{modo === "silla-ruedas" ? "Ruta accesible" : "A pie"}</span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge tone={plan.proveedor === "local" ? "outline" : "green"}>
            {plan.proveedor === "ors"
              ? "ORS · callejero real"
              : plan.proveedor === "valhalla"
                ? "Valhalla · callejero real"
                : "Ruta simplificada"}
          </Badge>
          {plan.cortesEvitados > 0 && (
            <Badge tone="green">Evita {plan.cortesEvitados} cortes</Badge>
          )}
          {plan.cruzaCortes && <Badge tone="wine">Cruza un corte</Badge>}
        </div>
      </div>

      <dl className="grid grid-cols-3 gap-2 px-5 pt-4">
        {[
          { label: "Distancia", valor: fmtDistancia(plan.distanciaM), icono: Footprints },
          { label: "Duración", valor: fmtMinutos(plan.minutos), icono: Timer },
          { label: "Modo", valor: modo === "silla-ruedas" ? "Silla" : "Peatón", icono: modo === "silla-ruedas" ? Accessibility : PersonStanding },
        ].map((dato) => {
          const Icono = dato.icono;
          return (
            <div key={dato.label} className="rounded-2xl border border-white/[0.07] bg-white/[0.03] px-3 py-2.5">
              <dt className="flex items-center gap-1 text-[0.5625rem] font-semibold uppercase tracking-[0.14em] text-cream/40">
                <Icono className="h-3 w-3" aria-hidden />
                {dato.label}
              </dt>
              <dd className="mt-1 font-display text-xl tabular-nums text-cream">{dato.valor}</dd>
            </div>
          );
        })}
      </dl>

      {plan.cruzaCortes && (
        <div className="mx-5 mt-4 flex items-start gap-2.5 rounded-xl border border-red-400/25 bg-red-400/[0.07] px-3 py-2.5">
          <CircleX className="mt-0.5 h-4 w-4 shrink-0 text-red-300" aria-hidden />
          <p className="text-xs leading-relaxed text-cream/70">
            <span className="font-semibold text-red-200">Sin alternativa limpia.</span> La ruta cruza una
            calle cortada en el momento de salida: extrema la precaución y sigue las indicaciones de la
            Policía Local.
          </p>
        </div>
      )}

      {plan.avisos.length > 0 && (
        <ul className="mx-5 mt-3 space-y-1.5">
          {plan.avisos
            .filter((aviso) => !(plan.cruzaCortes && aviso.includes("No hay alternativa")))
            .map((aviso) => {
              const esAvisoFuerte = aviso.toLowerCase().includes("escalones");
              return (
                <li
                  key={aviso}
                  className={cn(
                    "flex items-start gap-2 rounded-xl px-2.5 py-1.5 text-[0.6875rem] leading-relaxed",
                    esAvisoFuerte ? "bg-orange-400/[0.07] text-cream/60" : "bg-white/[0.03] text-cream/55",
                  )}
                >
                  {esAvisoFuerte ? (
                    <Construction className="mt-0.5 h-3.5 w-3.5 shrink-0 text-orange-300" aria-hidden />
                  ) : (
                    <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold-300" aria-hidden />
                  )}
                  {aviso}
                </li>
              );
            })}
        </ul>
      )}

      {plan.pasos && plan.pasos.length > 0 && (
        <div className="px-5 pt-4">
          <p className="text-[0.625rem] font-semibold uppercase tracking-[0.16em] text-cream/40">
            Indicaciones
          </p>
          <ol className="mt-2 space-y-1.5">
            {plan.pasos.slice(0, 8).map((paso, indice) => (
              <li
                key={`${paso.instruccion}-${indice}`}
                className="flex items-start gap-2 rounded-xl bg-white/[0.03] px-2.5 py-1.5 text-[0.6875rem] leading-relaxed text-cream/60"
              >
                <span className="grid h-4 w-4 shrink-0 place-items-center rounded-full bg-gold-400/15 text-[0.5625rem] font-semibold text-gold-200">
                  {indice + 1}
                </span>
                <span className="min-w-0 flex-1">
                  {paso.instruccion}
                  {paso.calle ? <span className="text-cream/35"> · {paso.calle}</span> : null}
                </span>
                <span className="shrink-0 tabular-nums text-cream/35">
                  {fmtDistancia(paso.distanciaM)}
                </span>
              </li>
            ))}
          </ol>
        </div>
      )}

      <div className="px-5 pb-5 pt-4">
        <p className="text-[0.625rem] font-semibold uppercase tracking-[0.16em] text-cream/40">
          Pasa por {plan.calles.length} {plan.calles.length === 1 ? "calle" : "calles"}
        </p>
        <ol className="mt-2 flex flex-wrap gap-1.5">
          {plan.calles.map((calle, indice) => (
            <li key={`${calle}-${indice}`}>
              <span className="chip max-w-full bg-white/[0.04] px-2.5 py-1 text-[0.6875rem] font-normal text-cream/65">
                <span className="tabular-nums text-cream/35">{indice + 1}.</span>
                <span className="truncate">{calle}</span>
              </span>
            </li>
          ))}
        </ol>

        <p className="mt-4 flex items-center gap-1.5 text-[0.625rem] leading-relaxed text-cream/30">
          <RouteIcon className="h-3 w-3 shrink-0" aria-hidden />
          Calculado a las {horaSalida} con los cortes previstos. Tiempos estimados a paso normal entre la
          multitud; los horarios base son del programa oficial 2026.
        </p>
      </div>
    </section>
  );
}

/** Explicación del modelo de cortes: fijos de carrera oficial y dinámicos. */
export function RouteModelCard({
  className,
  margenCorteMin = MARGEN_CORTE_MIN,
}: {
  className?: string;
  margenCorteMin?: number;
}) {
  return (
    <section className={cn("card p-5", className)} aria-label="Cómo se calculan los cortes">
      <p className="eyebrow">Cómo se calcula</p>
      <h2 className="mt-1 font-display text-lg text-cream">Dos tipos de corte, una sola ruta segura</h2>
      <ul className="mt-3 space-y-2.5 text-[0.7188rem] leading-relaxed text-cream/55">
        <li className="flex items-start gap-2.5">
          <Construction className="mt-0.5 h-4 w-4 shrink-0 text-red-300" aria-hidden />
          <span>
            <span className="font-medium text-cream/85">Cortes fijos.</span> La carrera oficial (Plaza
            Aladro–Catedral) queda cortada toda la jornada, pero se puede cruzar por los pasos de
            peatones habilitados.
          </span>
        </li>
        <li className="flex items-start gap-2.5">
          <Siren className="mt-0.5 h-4 w-4 shrink-0 text-orange-300" aria-hidden />
          <span>
            <span className="font-medium text-cream/85">Cortes dinámicos.</span> Cada cortejo corta
            solo el tramo que ocupa: desde {margenCorteMin} min antes de que llegue su cabeza hasta{" "}
            {margenCorteMin} min después de que pase su cola. Al mover la hora de salida, el tramo
            se desplaza.
          </span>
        </li>
        <li className="flex items-start gap-2.5">
          <Accessibility className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" aria-hidden />
          <span>
            <span className="font-medium text-cream/85">Silla de ruedas.</span> ORS usa su perfil
            <em> wheelchair</em> y Valhalla el modo silla: ambos evitan escalones, bordillos altos y
            pendientes fuertes. Si no hay alternativa, se avisa en el resultado.
          </span>
        </li>
        <li className="flex items-start gap-2.5">
          <RouteIcon className="mt-0.5 h-4 w-4 shrink-0 text-gold-300" aria-hidden />
          <span>
            <span className="font-medium text-cream/85">Motor real.</span> Con <code>ORS_API_KEY</code> se
            usa ORS; sin clave se usa el servicio público de <strong>Valhalla</strong>. Ambos siguen el
            callejero de OpenStreetMap y excluyen los cortes. El grafo local solo aparece si ambos fallan.
          </span>
        </li>
      </ul>
    </section>
  );
}
