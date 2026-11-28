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
  onReintentar,
}: {
  plan: RutaPlan | null;
  cargando: boolean;
  modo: ModoRuta;
  horaSalida: string;
  error?: string | null;
  onReintentar?: () => void;
}) {
  if (cargando) {
    return (
      <section className="card space-y-4 p-5 sm:p-6" aria-busy="true" aria-label="Calculando la ruta">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-9 w-2/3" />
        <div className="grid grid-cols-3 gap-3 pt-2">
          <Skeleton className="h-20" />
          <Skeleton className="h-20" />
          <Skeleton className="h-20" />
        </div>
        <Skeleton className="h-28 w-full" />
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
        action={
          onReintentar ? (
            <button type="button" onClick={onReintentar} className="btn-outline min-h-11 px-4">
              Reintentar
            </button>
          ) : undefined
        }
      />
    );
  }

  return (
    <section className="card overflow-hidden p-0" aria-label="Resultado de la ruta">
      <div className="hairline flex flex-wrap items-start justify-between gap-4 px-5 py-5 sm:px-6">
        <div>
          <p className="eyebrow">Ruta calculada</p>
          <p className="display mt-1 flex flex-wrap items-center gap-2 text-2xl leading-tight text-cream sm:text-3xl">
            <span className="capitalize">Salida {horaSalida}</span>
            <ArrowRight className="h-5 w-5 text-gold-300" aria-hidden />
            <span>{modo === "silla-ruedas" ? "Ruta accesible" : "A pie"}</span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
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

      <dl className="grid gap-3 px-5 pt-5 sm:grid-cols-3 sm:px-6">
        {[
          { label: "Distancia", valor: fmtDistancia(plan.distanciaM), icono: Footprints },
          { label: "Duración", valor: fmtMinutos(plan.minutos), icono: Timer },
          { label: "Modo", valor: modo === "silla-ruedas" ? "Silla" : "Peatón", icono: modo === "silla-ruedas" ? Accessibility : PersonStanding },
        ].map((dato, indice) => {
          const Icono = dato.icono;
          return (
            <div key={dato.label} className={cn("stat-tile p-5", indice === 2 && "flex flex-col justify-center")}>
              <dt className="label flex items-center gap-2">
                <Icono className="h-4 w-4 text-gold-300" aria-hidden />
                {dato.label}
              </dt>
              <dd className={cn("mt-2 font-sans font-semibold tabular-nums text-gold-200", indice === 2 ? "text-xl" : "text-3xl sm:text-4xl")}>{dato.valor}</dd>
            </div>
          );
        })}
      </dl>

      {plan.cruzaCortes && (
        <div className="mx-5 mt-5 flex items-start gap-3 rounded-2xl border border-red-400/30 bg-red-400/[0.08] px-4 py-3.5 sm:mx-6">
          <CircleX className="mt-0.5 h-5 w-5 shrink-0 text-red-300" aria-hidden />
          <p className="text-body">
            <span className="font-semibold text-red-200">Sin alternativa limpia.</span> La ruta cruza una
            calle cortada en el momento de salida: extrema la precaución y sigue las indicaciones de la
            Policía Local.
          </p>
        </div>
      )}

      {plan.avisos.length > 0 && (
        <ul className="mx-5 mt-4 space-y-2 sm:mx-6">
          {plan.avisos
            .filter((aviso) => !(plan.cruzaCortes && aviso.includes("No hay alternativa")))
            .map((aviso) => {
              const esAvisoFuerte = aviso.toLowerCase().includes("escalones");
              return (
                <li
                  key={aviso}
                  className={cn(
                    "flex items-start gap-3 rounded-xl px-4 py-3 text-body",
                    esAvisoFuerte
                      ? "border border-orange-400/25 bg-orange-400/[0.07]"
                      : "border border-white/[0.07] bg-white/[0.03]",
                  )}
                >
                  {esAvisoFuerte ? (
                    <Construction className="mt-0.5 h-4 w-4 shrink-0 text-orange-300" aria-hidden />
                  ) : (
                    <Info className="mt-0.5 h-4 w-4 shrink-0 text-gold-300" aria-hidden />
                  )}
                  {aviso}
                </li>
              );
            })}
        </ul>
      )}

      {plan.pasos && plan.pasos.length > 0 && (
        <div className="px-5 pt-6 sm:px-6">
          <p className="label">Indicaciones</p>
          <ol className="mt-3 space-y-2">
            {plan.pasos.slice(0, 8).map((paso, indice) => (
              <li
                key={`${paso.instruccion}-${indice}`}
                className="flex items-start gap-3 rounded-xl bg-white/[0.03] px-4 py-3 text-body"
              >
                <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-gold-400/15 text-xs font-semibold text-gold-200">
                  {indice + 1}
                </span>
                <span className="min-w-0 flex-1">
                  {paso.instruccion}
                  {paso.calle ? <span className="text-cream/90"> · {paso.calle}</span> : null}
                </span>
                <span className="shrink-0 tabular-nums text-cream/90">
                  {fmtDistancia(paso.distanciaM)}
                </span>
              </li>
            ))}
          </ol>
        </div>
      )}

      <div className="px-5 pb-6 pt-6 sm:px-6">
        <p className="label">Pasa por {plan.calles.length} {plan.calles.length === 1 ? "calle" : "calles"}</p>
        <ol className="mt-3 flex flex-wrap gap-2">
          {plan.calles.map((calle, indice) => (
            <li key={`${calle}-${indice}`}>
              <span className="chip max-w-full bg-white/[0.04] px-3 py-1.5 text-sm font-normal text-cream/85">
                <span className="tabular-nums text-cream/90">{indice + 1}.</span>
                <span className="truncate">{calle}</span>
              </span>
            </li>
          ))}
        </ol>

        <p className="text-small mt-5 flex items-start gap-2">
          <RouteIcon className="mt-0.5 h-4 w-4 shrink-0 text-gold-300" aria-hidden />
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
    <section className={cn("card p-5 sm:p-6", className)} aria-label="Cómo se calculan los cortes">
      <p className="eyebrow">Cómo se calcula</p>
      <h2 className="display mt-2 text-2xl text-cream">Dos tipos de corte, una sola ruta segura</h2>
      <ul className="mt-5 space-y-4 text-body">
        <li className="flex items-start gap-3">
          <Construction className="mt-0.5 h-5 w-5 shrink-0 text-red-300" aria-hidden />
          <span>
            <span className="font-medium text-cream/85">Cortes fijos.</span> La carrera oficial (Plaza
            Aladro–Catedral) queda cortada toda la jornada, pero se puede cruzar por los pasos de
            peatones habilitados.
          </span>
        </li>
        <li className="flex items-start gap-3">
          <Siren className="mt-0.5 h-5 w-5 shrink-0 text-orange-300" aria-hidden />
          <span>
            <span className="font-medium text-cream/85">Cortes dinámicos.</span> Cada cortejo corta
            solo el tramo que ocupa: desde {margenCorteMin} min antes de que llegue su cabeza hasta{" "}
            {margenCorteMin} min después de que pase su cola. Al mover la hora de salida, el tramo
            se desplaza.
          </span>
        </li>
        <li className="flex items-start gap-3">
          <Accessibility className="mt-0.5 h-5 w-5 shrink-0 text-emerald-300" aria-hidden />
          <span>
            <span className="font-medium text-cream/85">Silla de ruedas.</span> ORS usa su perfil
            <em> wheelchair</em> y Valhalla el modo silla: ambos evitan escalones, bordillos altos y
            pendientes fuertes. Si no hay alternativa, se avisa en el resultado.
          </span>
        </li>
        <li className="flex items-start gap-3">
          <RouteIcon className="mt-0.5 h-5 w-5 shrink-0 text-gold-300" aria-hidden />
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
