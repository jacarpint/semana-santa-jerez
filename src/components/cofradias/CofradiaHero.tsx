import Link from "next/link";
import { ChevronRight, Church } from "lucide-react";
import { getDay } from "@/lib/demo-clock";
import type { Cofradia } from "@/lib/types";
import { Badge } from "@/components/ui";
import { CofradiaActions } from "./CofradiaActions";
import { EscudoCofradia } from "./EscudoCofradia";
import { fechaCorta } from "./utils";

const HORAS_CLAVE = (cofradia: Cofradia) => [
  { etiqueta: "Salida de cruz", hora: cofradia.horario.salida },
  { etiqueta: "Último paso", hora: cofradia.horario.salidaUltimoPaso },
  { etiqueta: "Recogida de cruz", hora: cofradia.horario.recogidaCruz },
  { etiqueta: "Recogida final", hora: cofradia.horario.recogida },
];

/**
 * Cabecera de la ficha: identidad, acción principal y horas clave. El estado
 * en vivo se muestra justo debajo, en su propio panel, para que la acción de
 * guardar o abrir el mapa quede visible sin atravesar una foto grande.
 */
export function CofradiaHero({ cofradia }: { cofradia: Cofradia }) {
  const dia = getDay(cofradia.dia);
  const { tunica, capirote, acento } = cofradia.colores;

  return (
    <header>
      <Link
        href="/cofradias"
        className="mb-3 inline-flex min-h-11 items-center gap-1 text-[0.8125rem] text-cream/90 transition hover:text-gold-300"
      >
        <ChevronRight className="h-3.5 w-3.5 rotate-180" aria-hidden />
        Todas las hermandades
      </Link>

      <div
        className="relative overflow-hidden rounded-3xl border border-white/10 p-4 sm:p-6"
        style={{
          backgroundImage: [
            `radial-gradient(120% 140% at 12% 0%, color-mix(in srgb, ${tunica} 34%, transparent) 0%, transparent 58%)`,
            `radial-gradient(90% 90% at 100% 8%, color-mix(in srgb, ${acento} 16%, transparent) 0%, transparent 62%)`,
            "linear-gradient(160deg, rgba(18, 12, 29, 0.95) 0%, rgba(9, 6, 16, 0.97) 100%)",
          ].join(", "),
        }}
      >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex min-w-0 items-start gap-3">
            <EscudoCofradia cofradia={cofradia} tamano="sm" className="mt-1 shrink-0" />
            <div className="min-w-0">
              <p className="eyebrow">
                {dia.nombre} · {fechaCorta(dia.fecha)}
              </p>
              <h1 className="display mt-1.5 text-balance text-3xl leading-[1.04] text-cream sm:text-4xl">
                {cofradia.nombreCorto}
              </h1>
              <p className="mt-2 flex items-center gap-1.5 text-sm text-cream/90">
                <Church className="h-4 w-4 shrink-0" aria-hidden />
                {cofradia.templo}
              </p>
              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                <Badge tone="gold">{dia.nombreCorto}</Badge>
                {cofradia.horario.estimado && <Badge tone="wine">Horarios estimados</Badge>}
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.05] px-2.5 py-1 text-xs text-cream/85">
                  <span className="flex gap-1" aria-hidden>
                    <span
                      className="h-2.5 w-2.5 rounded-full border border-white/20"
                      style={{ backgroundColor: tunica }}
                    />
                    <span
                      className="h-2.5 w-2.5 rounded-full border border-white/20"
                      style={{ backgroundColor: capirote }}
                    />
                    <span
                      className="h-2.5 w-2.5 rounded-full border border-white/20"
                      style={{ backgroundColor: acento }}
                    />
                  </span>
                  Colores de la corporación
                </span>
              </div>
            </div>
          </div>

          <CofradiaActions cofradia={cofradia} />
        </div>

        <ol
          className="mt-4 hidden grid-cols-4 gap-2 sm:grid"
          aria-label="Horas clave de la cofradía"
        >
          {HORAS_CLAVE(cofradia).map((hito, indice) => (
            <li
              key={hito.etiqueta}
              className="rounded-xl border border-white/[0.12] bg-night-950/50 px-2.5 py-2"
            >
              <span className="flex items-center gap-1.5 text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-gold-200/95">
                <span className="sr-only">{indice + 1}. </span>
                {hito.etiqueta}
              </span>
              <span className="mt-1 block font-sans text-lg font-semibold tabular-nums text-cream">
                {hito.hora}
              </span>
            </li>
          ))}
        </ol>
      </div>
    </header>
  );
}
