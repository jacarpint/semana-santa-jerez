import Link from "next/link";
import { ChevronRight, Church, Clock3, Footprints, Route, Users } from "lucide-react";
import { getDay } from "@/lib/demo-clock";
import { fmtDistancia, fmtMinutos, fmtNumero } from "@/lib/format";
import { pathLengthM } from "@/lib/geo";
import type { Cofradia } from "@/lib/types";
import { Badge } from "@/components/ui";
import { CreditoFoto, FotoEditorial } from "@/components/ui/Foto";
import { foto } from "@/lib/data/fotos";
import { CofradiaActions } from "./CofradiaActions";
import { EscudoCofradia } from "./EscudoCofradia";
import { EstadoEnVivoPanel } from "./EstadoEnVivoPanel";
import { fechaCorta } from "./utils";

/** Foto de ambiente por hermandad; el resto comparte una imagen de cirios. */
const FOTO_POR_SLUG: Record<string, string> = {
  "la-soledad": "soledad",
  "la-mortaja": "mortaja",
  "las-almas": "almas",
  "la-borriquita": "borriquita",
  "la-paz": "paz",
  "la-yedra": "yedra",
  "el-nazareno": "nazarenos",
  "la-lanzada": "paso-dorado",
  "el-consuelo": "consuelo",
  "la-coronacion": "coronacion",
  "la-expiracion": "expiracion",
  "la-vera-cruz": "madrugada",
};

const CIFRAS = (cofradia: Cofradia, distancia: number) => [
  {
    label: "Hermanos",
    valor: fmtNumero(cofradia.hermanos),
    icono: Users,
    ayuda: "Cifra de la corporación en el programa base",
  },
  {
    label: "Nazarenos",
    valor: `≈${fmtNumero(cofradia.nazarenos)}`,
    icono: Footprints,
    ayuda: "Estimación: el programa oficial no publica el número de nazarenos",
  },
  {
    label: "Pasos",
    valor: String(cofradia.pasos.length),
    icono: Church,
    ayuda: "Imágenes y misterios que procesionan, según el programa base",
  },
  {
    label: "Duración",
    valor: fmtMinutos(cofradia.recorrido.duracionTotalMin),
    icono: Clock3,
    ayuda: "Tiempo estimado desde la salida de la cruz hasta la recogida final",
  },
  {
    label: "Recorrido",
    valor: fmtDistancia(distancia),
    icono: Route,
    ayuda: "Longitud aproximada del itinerario sobre el callejero",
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
  const imagen = foto(FOTO_POR_SLUG[cofradia.slug] ?? "cirios");

  return (
    <header className="relative">
      <Link
        href="/cofradias"
        className="mb-4 inline-flex min-h-11 items-center gap-1 text-[0.8125rem] text-cream/90 transition hover:text-gold-300"
      >
        <ChevronRight className="h-3.5 w-3.5 rotate-180" aria-hidden />
        Todas las hermandades
      </Link>

      <div
        className="foto-oscura relative overflow-hidden rounded-3xl border border-white/10 p-4 sm:p-7 lg:p-8"
        style={{
          backgroundImage: [
            `radial-gradient(120% 130% at 12% 0%, color-mix(in srgb, ${tunica} 42%, transparent) 0%, transparent 58%)`,
            `radial-gradient(90% 90% at 100% 8%, color-mix(in srgb, ${acento} 20%, transparent) 0%, transparent 62%)`,
            `radial-gradient(80% 80% at 60% 110%, color-mix(in srgb, ${capirote} 30%, transparent) 0%, transparent 60%)`,
            "linear-gradient(160deg, rgba(14, 9, 23, 0.93) 0%, rgba(9, 6, 16, 0.95) 100%)",
          ].join(", "),
        }}
      >
        <FotoEditorial
          foto={imagen}
          sizes="(max-width: 1024px) 100vw, 60vw"
          className="opacity-70"
        />
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-br from-night-950/80 via-night-950/60 to-night-950/88"
          aria-hidden
        />
        <div
          className="pointer-events-none absolute -right-10 top-0 h-44 w-44 rounded-full opacity-20 blur-3xl"
          style={{ backgroundColor: acento }}
          aria-hidden
        />

        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
            <EscudoCofradia cofradia={cofradia} tamano="xl" className="self-start" />
            <div className="min-w-0">
              <p className="eyebrow">
                {dia.nombre} · {fechaCorta(dia.fecha)} · Semana Santa de Jerez
              </p>
              <h1 className="display mt-2 text-balance text-4xl leading-[1.02] text-cream sm:text-5xl lg:text-6xl">
                {cofradia.nombreCorto}
              </h1>
              <p
                className="mt-2 hidden max-w-2xl text-[0.8125rem] leading-relaxed text-cream/80 sm:block sm:text-sm"
                title={cofradia.nombre}
              >
                {cofradia.nombre}
              </p>
              <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-cream/90">
                <span className="inline-flex items-center gap-1">
                  <Church className="h-4 w-4 text-cream/90" aria-hidden />
                  {cofradia.templo}
                </span>
              </p>

              <EstadoEnVivoPanel cofradia={cofradia} className="mt-3" />

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <Badge tone="gold">{dia.nombreCorto}</Badge>
                {cofradia.horario.estimado && (
                  <Badge tone="wine">Horarios estimados</Badge>
                )}
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.05] px-2.5 py-1 text-xs text-cream/85">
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

              {/* Las cuatro horas que importan, numeradas y en el mismo sitio. */}
              <ol
                className="mt-4 hidden grid-cols-2 gap-2 sm:grid sm:grid-cols-4"
                aria-label="Horas clave de la cofradía"
              >
                {[
                  { etiqueta: "Salida de cruz", hora: cofradia.horario.salida },
                  { etiqueta: "Último paso", hora: cofradia.horario.salidaUltimoPaso },
                  { etiqueta: "Recogida de cruz", hora: cofradia.horario.recogidaCruz },
                  { etiqueta: "Recogida final", hora: cofradia.horario.recogida },
                ].map((hito, indice) => (
                  <li
                    key={hito.etiqueta}
                    className="rounded-xl border border-white/[0.12] bg-night-950/50 px-2.5 py-2"
                  >
                    <span className="flex items-center gap-1.5 text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-gold-200/95">
                      <span
                        className="grid h-4 w-4 place-items-center rounded-full bg-gold-400/15 text-[0.625rem] text-gold-200"
                        aria-hidden
                      >
                        {indice + 1}
                      </span>
                      {hito.etiqueta}
                    </span>
                    <span className="mt-1 block font-sans text-lg font-semibold tabular-nums text-cream">
                      {hito.hora}
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          </div>

          <CofradiaActions cofradia={cofradia} />
        </div>

        <dl className="relative mt-5 hidden grid-cols-2 gap-2 sm:grid sm:grid-cols-3 lg:grid-cols-5">
          {CIFRAS(cofradia, distancia).map((cifra) => (
            <div
              key={cifra.label}
              title={cifra.ayuda}
              className="rounded-2xl border border-white/[0.12] bg-night-950/50 px-3 py-2.5 backdrop-blur-sm"
            >
              <dt className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-cream/90">
                <cifra.icono className="h-3.5 w-3.5" aria-hidden />
                {cifra.label}
                <span className="sr-only">. {cifra.ayuda}</span>
              </dt>
              <dd className="mt-1 font-sans text-xl font-semibold tabular-nums text-cream">
                {cifra.valor}
              </dd>
            </div>
          ))}
        </dl>

        <CreditoFoto foto={imagen} sobreFoto className="relative mt-4" />
      </div>
    </header>
  );
}
