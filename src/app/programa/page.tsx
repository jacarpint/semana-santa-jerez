// biome-ignore-all lint/a11y/noNoninteractiveTabindex: regiones con scroll horizontal (tabla de horarios) deben poder enfocarse para desplazarse con teclado
import type { Metadata } from "next";
import Link from "next/link";
import { MapPinned } from "lucide-react";
import { HeroFoto } from "@/components/ui";
import { PrintButton } from "@/components/programa/PrintButton";
import { COFRADIA_DAYS } from "@/lib/data/cofradias";
import { getCofradiasRuntime } from "@/lib/data/runtime";
import { resumirCofradias } from "@/lib/data/resumen";
import { getDay } from "@/lib/demo-clock";

export const metadata: Metadata = {
  title: "Programa imprimible",
  description:
    "Programa de la Semana Santa de Jerez 2027 para imprimir: horarios de salida, carrera oficial y recogida de las 46 hermandades, día a día.",
};

function fechaLarga(iso: string): string {
  const texto = new Date(`${iso}T00:00:00`).toLocaleDateString("es-ES", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
  // En castellano solo va en mayúscula la inicial del día: «Sábado, 20 de marzo».
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

/** «20 de marzo», para usarlo dentro de una frase. */
function fechaDiaMes(iso: string): string {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("es-ES", {
    day: "numeric",
    month: "long",
  });
}

export default async function ProgramaPage() {
  const cofradias = resumirCofradias(await getCofradiasRuntime());
  const porDia = COFRADIA_DAYS.map((day) => ({
    day,
    info: getDay(day),
    cofradias: cofradias
      .filter((c) => c.dia === day)
      .sort((a, b) => a.horario.salida.localeCompare(b.horario.salida)),
  })).filter((grupo) => grupo.cofradias.length > 0);

  return (
    <div className="space-y-6">
      <div className="no-print">
        <HeroFoto
          fotoId="venera"
        compacta
          className="no-print"
          eyebrow="Para imprimir · bares, hoteles y hermandades"
          titulo="Programa de mano"
          descripcion="Una hoja por día con la salida, la carrera oficial y la recogida de cada hermandad. Imprímelo o guárdalo en PDF; el QR abre el mapa para elegir el día."
          acciones={
            <>
              <PrintButton className="btn-primary" />
              <Link href="/mapa" className="btn-outline">
                <MapPinned className="h-4 w-4" aria-hidden />
                Mapa en vivo
              </Link>
            </>
          }
        />
      </div>

      <article className="programa mx-auto max-w-4xl rounded-3xl bg-white p-6 text-night-950 shadow-2xl shadow-black/30 sm:p-10">
        <header className="flex flex-wrap items-start justify-between gap-4 border-b border-night-950/15 pb-5">
          <div>
            <p className="text-[0.75rem] font-semibold uppercase tracking-[0.2em] text-night-950">
              Carrera Oficial · Semana Santa de Jerez
            </p>
            <h2 className="mt-1 font-display text-3xl font-semibold text-night-950">
              Programa 2027
            </h2>
            <p className="mt-2 inline-block rounded border border-night-950/40 px-2 py-1 text-[0.7rem] font-bold uppercase tracking-wider text-night-950 print:border-2">
              Versión no oficial · datos 2026 aplicados a 2027
            </p>
            <p className="mt-2 text-[0.8125rem] text-night-950">
              Base del programa oficial de 2026 aplicada al calendario de 2027. Consulta el
              programa oficial antes de usarlo en la calle.
            </p>
          </div>
          <div className="text-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/api/qr?url=%2Fmapa&tema=claro&size=220"
              alt="Código QR al mapa en vivo"
              width={96}
              height={96}
              className="h-24 w-24"
            />
            <p className="mt-1 text-[0.75rem] text-night-950">Mapa (elige el día)</p>
            <Link className="mt-1 block text-[0.7rem] underline" href="/plano">
              Plano para imprimir
            </Link>
          </div>
        </header>

        <div className="mt-5 space-y-7">
          {porDia.map(({ day, info, cofradias: delDia }, indice) => (
            <section
              key={day}
              className={indice > 0 ? "break-before-page" : undefined}
              aria-labelledby={`programa-${day}`}
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-night-950/10 pb-1">
                <h3
                  id={`programa-${day}`}
                  className="font-display text-xl font-semibold text-night-950"
                >
                  {info.nombre}
                </h3>
                <p className="text-[0.8125rem] text-night-950">
                  {fechaLarga(info.fecha)}
                </p>
              </div>

              {/* En pantalla estrecha, tarjetas: la tabla de seis columnas
                  obligaba a desplazarse en horizontal justo para leer las horas. */}
              <ul className="mt-3 space-y-2 sm:hidden print:hidden">
                {delDia.map((cofradia) => (
                  <li
                    key={cofradia.slug}
                    className="rounded-xl border border-night-950/15 px-3 py-2.5"
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="font-semibold text-night-950">{cofradia.nombreCorto}</p>
                      <p className="shrink-0 text-[0.75rem] text-night-950/80">
                        {cofradia.numeroPasos}{" "}
                        {cofradia.numeroPasos === 1 ? "paso" : "pasos"}
                      </p>
                    </div>
                    <p className="mt-0.5 text-[0.8125rem] leading-snug text-night-950/90">
                      {cofradia.templo}
                    </p>
                    <dl className="mt-2 grid grid-cols-3 gap-2 text-[0.75rem]">
                      <div>
                        <dt className="uppercase tracking-[0.08em] text-night-950/70">Salida</dt>
                        <dd className="mt-0.5 font-semibold tabular-nums text-night-950">
                          {cofradia.horario.salida}
                        </dd>
                      </div>
                      <div>
                        <dt className="uppercase tracking-[0.08em] text-night-950/70">Carrera</dt>
                        <dd className="mt-0.5 font-semibold tabular-nums text-night-950">
                          {cofradia.horario.carreraInicio}
                        </dd>
                      </div>
                      <div>
                        <dt className="uppercase tracking-[0.08em] text-night-950/70">Recogida</dt>
                        <dd className="mt-0.5 font-semibold tabular-nums text-night-950">
                          {cofradia.horario.recogida}
                        </dd>
                      </div>
                    </dl>
                  </li>
                ))}
              </ul>

              <div
                className="mt-2 hidden overflow-x-auto sm:block print:block"
                role="region"
                tabIndex={0}
                aria-label={`Horarios del ${info.nombre}, desplazables horizontalmente`}
              >
              <table className="w-full min-w-[38rem] border-collapse text-left text-[0.8125rem]">
                <caption className="sr-only">
                  Programa del {info.nombre}, {fechaDiaMes(info.fecha)}
                </caption>
                <thead>
                  <tr className="text-[0.75rem] uppercase tracking-[0.12em] text-night-950">
                    <th scope="col" className="py-1 pr-2 font-semibold">
                      Hermandad
                    </th>
                    <th scope="col" className="py-1 pr-2 font-semibold">
                      Templo
                    </th>
                    <th scope="col" className="py-1 pr-2 text-right font-semibold">
                      Salida
                    </th>
                    <th scope="col" className="py-1 pr-2 text-right font-semibold">
                      Carrera
                    </th>
                    <th scope="col" className="py-1 pr-2 text-right font-semibold">
                      Recogida
                    </th>
                    <th scope="col" className="py-1 text-right font-semibold">
                      Pasos
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {delDia.map((cofradia) => (
                    <tr key={cofradia.slug} className="border-t border-night-950/10">
                      <td className="py-1.5 pr-2 font-medium text-night-950">
                        {cofradia.nombreCorto}
                      </td>
                      <td className="py-1.5 pr-2 text-night-950">{cofradia.templo}</td>
                      <td className="py-1.5 pr-2 text-right tabular-nums">
                        {cofradia.horario.salida}
                      </td>
                      <td className="py-1.5 pr-2 text-right tabular-nums">
                        {cofradia.horario.carreraInicio}
                      </td>
                      <td className="py-1.5 pr-2 text-right tabular-nums">
                        {cofradia.horario.recogida}
                      </td>
                      <td className="py-1.5 text-right tabular-nums">{cofradia.numeroPasos}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </div>
            </section>
          ))}
        </div>

        <footer className="mt-6 border-t border-night-950/15 pt-3 text-[0.75rem] leading-relaxed text-night-950">
          Horarios de salida, entrada en carrera oficial (Plaza Aladro) y recogida. Los tiempos
          intermedios y la información artística están pendientes de validar. Programa base 2026
          aplicado a 2027.
        </footer>
      </article>

      <p className="no-print text-center text-[0.8125rem] text-cream/90">
        Al imprimir se ocultan la cabecera, el pie y los botones. Para guardar en PDF, elige
        «Guardar como PDF» en el diálogo de impresión.
      </p>
    </div>
  );
}
