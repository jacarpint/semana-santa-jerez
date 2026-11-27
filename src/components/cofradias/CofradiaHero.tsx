import Link from "next/link";
import { ChevronRight, Church, Clock3, Footprints, Route, Sparkles, Users } from "lucide-react";
import { getDay } from "@/lib/demo-clock";
import { fmtDistancia, fmtMinutos, fmtNumero } from "@/lib/format";
import { pathLengthM } from "@/lib/geo";
import type { Cofradia } from "@/lib/types";
import { Badge } from "@/components/ui";
import { CofradiaActions } from "./CofradiaActions";
import { CofradiaEmblema } from "./CofradiaEmblema";
import { EstadoEnVivoPanel } from "./EstadoEnVivoPanel";
import { fechaCorta } from "./utils";

const CIFRAS = (cofradia: Cofradia, distancia: number) => [
  {
    label: "Hermanos",
    valor: fmtNumero(cofradia.hermanos),
    icono: Users,
  },
  {
    label: "Nazarenos",
    valor: `~${fmtNumero(cofradia.nazarenos)}`,
    icono: Footprints,
  },
  {
    label: "Pasos",
    valor: String(cofradia.pasos.length),
    icono: Church,
  },
  {
    label: "Duración",
    valor: fmtMinutos(cofradia.recorrido.duracionTotalMin),
    icono: Clock3,
  },
  {
    label: "Recorrido",
    valor: fmtDistancia(distancia),
    icono: Route,
  },
];

/**
 * Cabecera de la ficha: color de la hermandad, emblema, estado en vivo,
 * acciones de plan/compartir y las cifras principales.
 */
export function CofradiaHero({ cofradia }: { cofradia: Cofradia }) {
  const dia = getDay(cofradia.dia);
  const { tunica, capirote, acento } = cofradia.colores;
  const distancia = pathLengthM(cofradia.recorrido.hitos);

  return (
    <header className="relative">
      <Link
        href="/cofradias"
        className="mb-4 inline-flex items-center gap-1 text-xs text-cream/45 transition hover:text-gold-300"
      >
        <ChevronRight className="h-3.5 w-3.5 rotate-180" aria-hidden />
        Todas las hermandades
      </Link>

      <div
        className="relative overflow-hidden rounded-3xl border border-white/10 p-5 sm:p-7 lg:p-8"
        style={{
          backgroundImage: [
            `radial-gradient(120% 130% at 12% 0%, color-mix(in srgb, ${tunica} 42%, transparent) 0%, transparent 58%)`,
            `radial-gradient(90% 90% at 100% 8%, color-mix(in srgb, ${acento} 20%, transparent) 0%, transparent 62%)`,
            `radial-gradient(80% 80% at 60% 110%, color-mix(in srgb, ${capirote} 30%, transparent) 0%, transparent 60%)`,
            "linear-gradient(160deg, #0e0917 0%, #0a0612 100%)",
          ].join(", "),
        }}
      >
        <div
          className="pointer-events-none absolute -right-10 top-0 h-44 w-44 rounded-full opacity-20 blur-3xl"
          style={{ backgroundColor: acento }}
          aria-hidden
        />

        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
            <CofradiaEmblema cofradia={cofradia} tamano="xl" className="self-start" />
            <div className="min-w-0">
              <p className="eyebrow">
                {dia.nombre} · {fechaCorta(dia.fecha)} · Semana Santa de Jerez
              </p>
              <h1 className="display mt-2 text-balance text-4xl leading-[1.02] text-cream sm:text-5xl lg:text-6xl">
                {cofradia.nombreCorto}
              </h1>
              <p
                className="mt-2 max-w-2xl text-xs leading-relaxed text-cream/55 sm:text-sm"
                title={cofradia.nombre}
              >
                {cofradia.nombre}
              </p>
              <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-cream/70">
                <span className="inline-flex items-center gap-1">
                  <Church className="h-4 w-4 text-cream/45" aria-hidden />
                  {cofradia.templo}
                </span>
              </p>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <Badge tone="gold">{dia.nombreCorto}</Badge>
                <Badge tone="outline">Cruz {cofradia.horario.salida}</Badge>
                <Badge tone="outline">Último paso {cofradia.horario.salidaUltimoPaso}</Badge>
                <Badge tone="outline">Encierro {cofradia.horario.encierro}</Badge>
                {cofradia.horario.estimado && (
                  <Badge tone="wine">Horario estimado</Badge>
                )}
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1 text-[0.625rem] text-cream/50">
                  <span
                    className="h-2.5 w-2.5 rounded-full border border-white/20"
                    style={{ backgroundColor: tunica }}
                    aria-hidden
                  />
                  <span
                    className="h-2.5 w-2.5 rounded-full border border-white/20"
                    style={{ backgroundColor: capirote }}
                    aria-hidden
                  />
                  <span
                    className="h-2.5 w-2.5 rounded-full border border-white/20"
                    style={{ backgroundColor: acento }}
                    aria-hidden
                  />
                  Colores de la corporación
                </span>
              </div>
            </div>
          </div>

          <CofradiaActions cofradia={cofradia} />
        </div>

        <EstadoEnVivoPanel cofradia={cofradia} className="relative mt-5" />

        <dl className="relative mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
          {CIFRAS(cofradia, distancia).map((cifra) => (
            <div
              key={cifra.label}
              className="rounded-2xl border border-white/[0.07] bg-night-950/40 px-3 py-2.5 backdrop-blur-sm"
            >
              <dt className="flex items-center gap-1.5 text-[0.5625rem] font-semibold uppercase tracking-[0.18em] text-cream/40">
                <cifra.icono className="h-3 w-3" aria-hidden />
                {cifra.label}
              </dt>
              <dd className="mt-1 font-display text-xl font-semibold tabular-nums text-cream">
                {cifra.valor}
              </dd>
            </div>
          ))}
        </dl>

        <div className="relative mt-4 flex flex-wrap items-center gap-2 text-[0.6875rem] text-cream/40">
          <Sparkles className="h-3.5 w-3.5 text-gold-300/70" aria-hidden />
          Datos base del programa oficial 2026, aplicados al calendario de 2027. Los
          tiempos intermedios y la información artística están pendientes de validar.
        </div>
      </div>
    </header>
  );
}
