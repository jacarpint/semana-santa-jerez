import { toHHMM } from "@/lib/demo-clock";
import { duracionCortejoMin } from "@/lib/horario";
import { getHitosCofradia } from "@/lib/simulator";
import { fmtMinutos } from "@/lib/format";
import type { Cofradia } from "@/lib/types";

function minutosEntre(desde: Date, hasta: Date): number {
  return Math.max(0, Math.round((hasta.getTime() - desde.getTime()) / 60_000));
}

/**
 * Horario de la cofradía como línea temporal vertical:
 * salida → entrada en carrera oficial → salida de la Catedral → encierro.
 */
export function CofradiaTimeline({ cofradia }: { cofradia: Cofradia }) {
  const { carrera, salida, encierro } = getHitosCofradia(cofradia);
  const duracionCortejo = duracionCortejoMin(cofradia);

  const total = minutosEntre(salida, encierro);
  const ida = minutosEntre(salida, carrera.inicio);
  const enCarrera = minutosEntre(carrera.inicio, carrera.fin);
  const vuelta = minutosEntre(carrera.fin, encierro);

  const hitos = [
    {
      id: "salida",
      hora: toHHMM(salida),
      titulo: "Salida del templo",
      detalle: `Primer nazareno en la calle desde ${cofradia.templo}. La cruz de guía abre el cortejo.`,
      color: cofradia.colores.acento,
    },
    {
      id: "carrera-inicio",
      hora: toHHMM(carrera.inicio),
      titulo: "Entrada en la carrera oficial",
      detalle: `Recogida del cortejo en el Arco del Arenal, ${fmtMinutos(ida)} después de la salida.`,
      color: cofradia.colores.acento,
    },
    {
      id: "carrera-fin",
      hora: toHHMM(carrera.fin),
      titulo: "Estación de penitencia en la Catedral",
      detalle: `Sale de la Catedral tras ${fmtMinutos(enCarrera)} en la carrera oficial.`,
      color: "#c9a227",
    },
    {
      id: "encierro",
      hora: toHHMM(encierro),
      titulo: "Encierro en el templo",
      detalle: `Vuelta al templo: ${fmtMinutos(vuelta)} desde la Catedral. Duración total del cortejo: ${fmtMinutos(total)}.`,
      color: cofradia.colores.acento,
    },
  ];

  return (
    <div className="space-y-5">
      <ol className="relative space-y-5 border-l border-white/10 pl-6">
        {hitos.map((hito) => (
          <li key={hito.id} className="relative">
            <span
              className="absolute -left-[31px] top-1.5 grid h-4 w-4 place-items-center rounded-full border bg-night-900"
              style={{
                borderColor: `color-mix(in srgb, ${hito.color} 70%, transparent)`,
              }}
              aria-hidden
            >
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: hito.color }}
              />
            </span>
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
              <p className="font-display text-2xl font-semibold leading-none tabular-nums text-gold-200">
                {hito.hora}
              </p>
              <h3 className="text-sm font-semibold text-cream">{hito.titulo}</h3>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-cream/50">{hito.detalle}</p>
          </li>
        ))}
      </ol>

      <div className="rounded-2xl border border-white/[0.07] bg-white/[0.03] p-4">
        <p className="text-xs leading-relaxed text-cream/55">
          El cortejo completo tarda alrededor de{" "}
          <span className="font-semibold text-gold-200">{fmtMinutos(duracionCortejo)}</span> en
          pasar de la cabeza a la cola por un mismo punto. Por eso, si quieres verlo entero,
          conviene colocarse con antelación.
        </p>
        <dl className="mt-3 grid grid-cols-3 gap-2 text-center">
          {[
            { label: "Templo → carrera", valor: fmtMinutos(ida) },
            { label: "Carrera oficial", valor: fmtMinutos(enCarrera) },
            { label: "Vuelta al templo", valor: fmtMinutos(vuelta) },
          ].map((tramo) => (
            <div key={tramo.label} className="rounded-xl bg-night-950/50 px-2 py-2">
              <dt className="text-[9px] uppercase tracking-[0.14em] text-cream/35">
                {tramo.label}
              </dt>
              <dd className="mt-0.5 text-xs font-medium tabular-nums text-cream/80">
                {tramo.valor}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}
