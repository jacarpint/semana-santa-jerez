import { toHHMM } from "@/lib/demo-clock";
import { duracionCortejoMin } from "@/lib/horario";
import { getHitosCofradia } from "@/lib/simulator";
import { fmtMinutos } from "@/lib/format";
import type { Cofradia, ControlHorario } from "@/lib/types";
import { Badge } from "@/components/ui";

function minutosEntre(desde: Date, hasta: Date): number {
  return Math.max(0, Math.round((hasta.getTime() - desde.getTime()) / 60_000));
}

/**
 * Horario de la cofradía como línea temporal vertical.
 *
 * Distingue siempre la cabeza (cruz de guía) del cierre (último paso): la
 * salida y la recogida oficiales son las de la cruz, pero el cortejo completo
 * no termina hasta que entra el último paso.
 */
export function CofradiaTimeline({ cofradia }: { cofradia: Cofradia }) {
  const { carrera, salida, salidaUltimoPaso, recogidaCruz, recogida } = getHitosCofradia(cofradia);
  const duracionCortejo = duracionCortejoMin(cofradia);
  const controles = cofradia.controles;

  const porId = (id: string): ControlHorario | undefined => controles.find((c) => c.id === id);
  const estacion = controles.find((c) => c.tipo === "estacion");
  const salidaCarrera =
    porId("fueraCatedral") ??
    porId("fueraSanMarcos") ??
    [...controles].reverse().find((c) => c.tipo === "carrera");

  const total = minutosEntre(salida, recogida);
  const ida = minutosEntre(salida, carrera.inicio);
  const enCarrera = minutosEntre(carrera.inicio, carrera.fin);
  const vuelta = minutosEntre(carrera.fin, recogida);

  const horaCola = (control?: ControlHorario) => control?.horaCola ?? null;

  const hitos = [
    {
      id: "salida",
      hora: toHHMM(salida),
      titulo: "Salida de la cruz de guía",
      detalle: `Abre el cortejo desde ${cofradia.templo}. El último paso sale a las ${toHHMM(salidaUltimoPaso)}.`,
      color: cofradia.colores.acento,
    },
    {
      id: "carrera-inicio",
      hora: toHHMM(carrera.inicio),
      titulo: "Entrada en la carrera oficial",
      detalle: `Plaza Aladro. La cruz llega a las ${toHHMM(carrera.inicio)}${
        horaCola(porId("aladro")) ? ` y el último paso, a las ${horaCola(porId("aladro"))}` : ""
      }. ${fmtMinutos(ida)} después de la salida.`,
      color: cofradia.colores.acento,
    },
    {
      id: "estacion",
      hora: toHHMM(carrera.estacion),
      titulo: "Estación de penitencia",
      detalle: `La cruz llega a las ${toHHMM(carrera.estacion)}${
        horaCola(estacion) ? ` y el último paso, a las ${horaCola(estacion)}` : ""
      }.`,
      color: "#c9a227",
    },
    {
      id: "carrera-fin",
      hora: toHHMM(carrera.fin),
      titulo: "Salida de la carrera oficial",
      detalle: `La cabeza sale a las ${toHHMM(carrera.fin)}${
        horaCola(salidaCarrera) ? `; el último paso lo hace a las ${horaCola(salidaCarrera)}` : ""
      }.`,
      color: "#c9a227",
    },
    {
      id: "recogida-cruz",
      hora: toHHMM(recogidaCruz),
      titulo: "Recogida de la cruz",
      detalle: `La cruz de guía entra en ${cofradia.templo}. El cortejo aún no ha terminado.`,
      color: cofradia.colores.acento,
    },
    {
      id: "recogida",
      hora: toHHMM(recogida),
      titulo: "Recogida del último paso",
      detalle: `El cortejo completo termina cuando entra el último paso. ${fmtMinutos(vuelta)} desde la salida de la carrera.`,
      color: cofradia.colores.acento,
    },
  ];

  return (
    <div className="space-y-5">
      {cofradia.horario.estimado && (
        <Badge tone="gold" className="text-[0.75rem]">
          Carrera oficial estimada: el programa no publica estos controles
        </Badge>
      )}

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
              <p className="font-sans text-2xl font-semibold leading-none tabular-nums text-gold-200">
                {hito.hora}
              </p>
              <h3 className="text-sm font-semibold text-cream">{hito.titulo}</h3>
            </div>
            <p className="mt-1 text-[0.8125rem] leading-relaxed text-cream/80">{hito.detalle}</p>
          </li>
        ))}
      </ol>

      <div className="rounded-2xl border border-white/[0.07] bg-white/[0.03] p-4">
        <p className="text-[0.8125rem] leading-relaxed text-cream/80">
          El cortejo completo tarda alrededor de{" "}
          <span className="font-semibold text-gold-200">{fmtMinutos(duracionCortejo)}</span> en
          pasar de la cruz de guía al último paso por un mismo punto. La salida y la recogida
          oficiales son las de la cruz; el cortejo no se completa hasta que entra el último paso.
        </p>
        <dl className="mt-3 grid grid-cols-3 gap-2 text-center">
          {[
            { label: "Templo → carrera", valor: fmtMinutos(ida) },
            { label: "Carrera oficial", valor: fmtMinutos(enCarrera) },
            { label: "Vuelta al templo", valor: fmtMinutos(vuelta) },
          ].map((tramo) => (
            <div key={tramo.label} className="rounded-xl bg-night-950/50 px-2 py-2">
              <dt className="text-[0.75rem] uppercase tracking-[0.14em] text-cream/90">
                {tramo.label}
              </dt>
              <dd className="mt-0.5 text-[0.8125rem] font-medium tabular-nums text-cream/80">
                {tramo.valor}
              </dd>
            </div>
          ))}
        </dl>
        <p className="mt-3 text-[0.75rem] leading-relaxed text-cream/85">
          Duración total en la calle: {fmtMinutos(total)}.
        </p>
      </div>
    </div>
  );
}
