import { CalendarDays, Church, MapPin } from "lucide-react";
import { cn } from "@/lib/cn";
import { getPoint } from "@/lib/data/places";
import { getDay, minutesOfDay, timeFromMinutes } from "@/lib/demo-clock";
import { fmtMinutos } from "@/lib/format";
import { duracionCortejoMin } from "@/lib/horario";
import { SITE_URL } from "@/lib/site-url";
import type { Aforo, Cofradia, HitoRecorrido } from "@/lib/types";
import { recomendadosDeCofradia } from "./puntos";

const AFORO: Record<Aforo, string> = {
  alto: "Aforo alto",
  medio: "Aforo medio",
  bajo: "Aforo bajo",
};

/** "2027-03-21" → "21 de marzo de 2027". */
function fechaDelDia(iso: string): string {
  const [year, month, day] = iso.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString("es-ES", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

/** Minutos desde la salida de la cofradía, con la medianoche ya resuelta. */
function minutosDesdeSalida(cofradia: Cofradia, hora: string): number {
  const salida = minutesOfDay(cofradia.horario.salida);
  const minutos = minutesOfDay(hora);
  return (minutos < salida ? minutos + 1440 : minutos) - salida;
}

/**
 * Itinerario de bolsillo a partir de los hitos del recorrido.
 *
 * El KML trae decenas de puntos por calle. Para una hoja de papel se colapsan
 * los nombres repetidos consecutivos y se conservan los puntos que de verdad
 * ayudan a colocarse: salida, controles oficiales, entrada y salida de la
 * carrera oficial y el final del cortejo. El resto se reparte de forma
 * uniforme para no perder el trazado.
 */
function hitosResumidos(cofradia: Cofradia, maximo = 24): HitoRecorrido[] {
  const cambios: HitoRecorrido[] = [];
  let anterior: string | null = null;
  for (const hito of cofradia.recorrido.hitos) {
    if (hito.nombre === anterior) continue;
    cambios.push(hito);
    anterior = hito.nombre;
  }

  if (cambios.length <= maximo) return cambios;

  const inicioCarrera = minutosDesdeSalida(cofradia, cofradia.horario.carreraInicio);
  const finCarrera = minutosDesdeSalida(cofradia, cofradia.horario.carreraFin);
  const elegidos = new Set<number>([0, cambios.length - 1]);

  // Un ancla por control oficial (cruz de guía / último paso).
  for (const control of cofradia.controles) {
    const objetivo = control.minutoCabeza - minutesOfDay(cofradia.horario.salida);
    let mejor = 0;
    for (let i = 1; i < cambios.length; i += 1) {
      if (Math.abs(cambios[i].minuto - objetivo) < Math.abs(cambios[mejor].minuto - objetivo)) {
        mejor = i;
      }
    }
    elegidos.add(mejor);
  }

  const entradaCarrera = cambios.findIndex((hito) => hito.minuto >= inicioCarrera);
  if (entradaCarrera >= 0) elegidos.add(entradaCarrera);
  if (entradaCarrera > 0) elegidos.add(entradaCarrera - 1);

  for (let i = cambios.length - 1; i >= 0; i -= 1) {
    if (cambios[i].minuto <= finCarrera) {
      elegidos.add(i);
      break;
    }
  }

  const resto: number[] = [];
  for (let i = 1; i < cambios.length - 1; i += 1) {
    if (!elegidos.has(i)) resto.push(i);
  }

  const huecos = Math.max(0, maximo - elegidos.size);
  if (resto.length <= huecos) {
    for (const indice of resto) elegidos.add(indice);
  } else if (huecos > 0) {
    for (let i = 0; i < huecos; i += 1) {
      elegidos.add(resto[Math.floor((i * resto.length) / huecos)]);
    }
  }

  return [...elegidos]
    .sort((a, b) => a - b)
    .map((indice) => cambios[indice]);
}

export function FichaBolsillo({
  cofradia,
  fechaImpresion,
}: {
  cofradia: Cofradia;
  fechaImpresion: string;
}) {
  const dia = getDay(cofradia.dia);
  const salidaMin = minutesOfDay(cofradia.horario.salida);
  const inicioCarrera = minutosDesdeSalida(cofradia, cofradia.horario.carreraInicio);
  const finCarrera = minutosDesdeSalida(cofradia, cofradia.horario.carreraFin);
  const hitos = hitosResumidos(cofradia);
  const duracion = duracionCortejoMin(cofradia);
  const mapaUrl = `/mapa?cofradia=${cofradia.slug}`;
  const qrSrc = `/api/qr?url=${encodeURIComponent(mapaUrl)}&tema=claro&size=220`;

  const recomendados = recomendadosDeCofradia(cofradia)
    .flatMap((recomendado) => {
      try {
        return [{ recomendado, punto: getPoint(recomendado.pointId) }];
      } catch {
        return [];
      }
    })
    .slice(0, 3);

  return (
    <article className="programa ficha-bolsillo mx-auto max-w-4xl rounded-3xl bg-white p-6 text-[10pt] leading-snug text-night-950 shadow-2xl shadow-black/30 sm:p-10">
      <header className="break-inside-avoid border-b-2 border-night-950/80 pb-3">
        <div className="flex items-start gap-3 sm:gap-5">
          <span
            role="img"
            aria-label={`Emblema de ${cofradia.nombreCorto}`}
            className="grid h-[16mm] w-[16mm] shrink-0 place-items-center rounded-2xl border-2 border-night-950/80 bg-white text-[22pt] leading-none"
            style={{ boxShadow: `inset 0 -4px 0 ${cofradia.colores.acento}` }}
          >
            <span aria-hidden>{cofradia.emblema}</span>
          </span>

          <div className="min-w-0 flex-1">
            <p className="text-[10pt] font-semibold uppercase tracking-[0.16em] text-night-950/60">
              Carrera Oficial · Semana Santa de Jerez
            </p>
            <h2 className="mt-1 font-display text-[24pt] font-semibold leading-none text-night-950">
              {cofradia.nombreCorto}
            </h2>
            <p className="mt-1 text-[10pt] font-medium leading-snug text-night-950/90">
              {cofradia.nombre}
            </p>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10pt] text-night-950/80">
              <span className="inline-flex items-center gap-1.5">
                <Church className="h-3.5 w-3.5 shrink-0" aria-hidden />
                {cofradia.templo}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays className="h-3.5 w-3.5 shrink-0" aria-hidden />
                {dia.nombre} · {fechaDelDia(dia.fecha)}
              </span>
            </div>
          </div>

          <div className="shrink-0 text-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={qrSrc}
              alt={`Código QR al mapa en vivo de ${cofradia.nombreCorto}`}
              width={96}
              height={96}
              className="h-[26mm] w-[26mm]"
            />
            <p className="mt-1 text-[10pt] font-medium leading-tight text-night-950/80">
              Mapa en vivo
            </p>
          </div>
        </div>
      </header>

      <section className="mt-4 break-inside-avoid" aria-labelledby="ficha-horario">
        <h3
          id="ficha-horario"
          className="break-after-avoid border-b border-night-950/20 pb-1 font-display text-[13pt] font-semibold leading-none text-night-950"
        >
          Horario
        </h3>
        <dl className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {[
            { etiqueta: "Cruz de guía", hora: cofradia.horario.salida },
            { etiqueta: "Salida del último paso", hora: cofradia.horario.salidaUltimoPaso },
            { etiqueta: "Recogida de la cruz", hora: cofradia.horario.recogidaCruz },
            { etiqueta: "Recogida del último paso", hora: cofradia.horario.recogida },
          ].map((dato) => (
            <div
              key={dato.etiqueta}
              className="break-inside-avoid rounded-xl border border-night-950/20 px-2.5 py-1.5"
            >
              <dt className="text-[10pt] font-semibold uppercase tracking-[0.08em] text-night-950/65">
                {dato.etiqueta}
              </dt>
              <dd className="mt-0.5 font-sans text-[15pt] font-semibold leading-none tabular-nums text-night-950">
                {dato.hora}
              </dd>
            </div>
          ))}
        </dl>
        <p className="mt-2 text-[10pt] leading-snug text-night-950/75">
          {cofradia.horario.estimado
            ? "Carrera oficial estimada: el programa no publica esos controles. "
            : ""}
          Entrada en carrera: {cofradia.horario.carreraInicio} · Estación:{" "}
          {cofradia.horario.estacion} · Salida de la carrera: {cofradia.horario.carreraFin}. La
          recogida de la cruz es la de la cabeza; el cortejo no termina hasta el recogida del
          último paso.
        </p>
      </section>

      <section className="mt-4" aria-labelledby="ficha-itinerario">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <h3
            id="ficha-itinerario"
            className="break-after-avoid border-b border-night-950/20 pb-1 font-display text-[13pt] font-semibold leading-none text-night-950"
          >
            Itinerario
          </h3>
          <p className="text-[10pt] text-night-950/65">
            Horas aproximadas de la cruz de guía
          </p>
        </div>
        <p className="mt-1.5 text-[10pt] leading-snug text-night-950/75">
          El cortejo tarda unos {fmtMinutos(duracion)} en pasar. La barra lateral marca la carrera
          oficial ({cofradia.horario.carreraInicio} → {cofradia.horario.carreraFin}).
        </p>
        {/* biome-ignore lint/a11y/noRedundantRoles: Safari/VoiceOver elimina la semántica de lista cuando list-style es none (Tailwind Preflight) */}
        <ol role="list" className="mt-2 columns-1 gap-x-8 sm:columns-2 print:columns-2">
          {hitos.map((hito, indice) => {
            const esCarrera = hito.minuto >= inicioCarrera && hito.minuto <= finCarrera;
            return (
              <li
                key={`${hito.nombre}-${hito.minuto}-${indice}`}
                className={cn(
                  "flex items-baseline gap-2 break-inside-avoid border-b border-night-950/10 py-[1.5px]",
                  esCarrera &&
                    "border-l-4 border-l-night-950/70 bg-gold-400/10 pl-1.5 font-semibold",
                )}
              >
                <span className="w-[12mm] shrink-0 tabular-nums text-night-950/65">
                  {timeFromMinutes(salidaMin + hito.minuto)}
                </span>
                <span className="min-w-0 flex-1">
                  {hito.nombre}
                  {esCarrera && <span className="sr-only"> (carrera oficial)</span>}
                </span>
              </li>
            );
          })}
        </ol>
      </section>

      {recomendados.length > 0 && (
        <section className="mt-4 break-inside-avoid" aria-labelledby="ficha-puntos">
          <h3
            id="ficha-puntos"
            className="break-after-avoid border-b border-night-950/20 pb-1 font-display text-[13pt] font-semibold leading-none text-night-950"
          >
            Dónde verla
          </h3>
          <ul className="mt-2 grid gap-2 sm:grid-cols-3">
            {recomendados.map(({ recomendado, punto }) => (
              <li
                key={recomendado.id}
                className="break-inside-avoid rounded-xl border border-night-950/20 p-2"
              >
                <p className="flex items-start gap-1.5 font-semibold leading-snug text-night-950">
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
                  {punto.nombre}
                </p>
                <p className="mt-1 text-[10pt] leading-snug text-night-950/80">
                  {recomendado.porque}
                </p>
                <p className="mt-1 text-[10pt] font-medium text-night-950/65">
                  {AFORO[recomendado.aforo]}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <footer className="mt-4 break-inside-avoid border-t border-night-950/25 pt-2">
        <p className="text-[10pt] leading-snug text-night-950/80">
          <span className="font-semibold">Datos base de 2026.</span> Horarios, calles y controles
          horarios proceden del programa oficial de la Semana Santa de Jerez 2026 (Unión de
          Hermandades) y se aplican al calendario de 2027. Los tiempos intermedios están
          interpolados, la cartografía es de OpenStreetMap y la información artística está
          pendiente de validar: consulta el programa oficial de 2027 antes de usarla en la calle.
        </p>
        <div className="mt-1.5 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-[10pt] text-night-950/75">
          <p>
            Ficha de bolsillo ·{" "}
            <a
              href={SITE_URL}
              className="font-medium underline decoration-night-950/40 underline-offset-2"
            >
              {SITE_URL}
            </a>
          </p>
          <p>Impreso el {fechaImpresion}</p>
        </div>
      </footer>
    </article>
  );
}
