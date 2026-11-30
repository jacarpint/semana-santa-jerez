import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowRight,
  BookOpen,
  Compass,
  Lightbulb,
  MapPinned,
  MapPin,
  Printer,
  Sparkles,
} from "lucide-react";
import { Badge, Card, DemoNotice, SectionTitle, type BadgeTone } from "@/components/ui";
import { CofradiaHero } from "@/components/cofradias/CofradiaHero";
import { CofradiaRecorrido } from "@/components/cofradias/CofradiaRecorrido";
import { CofradiaTimeline } from "@/components/cofradias/CofradiaTimeline";
import { CofradiaWeatherRisk } from "@/components/cofradias/CofradiaWeatherRisk";
import { EscudoCofradia } from "@/components/cofradias/EscudoCofradia";
import { CofradiaLlegarATiempo } from "@/components/cofradias/CofradiaLlegarATiempo";
import { PasoVisual } from "@/components/cofradias/PasoVisual";
import { TIPO_PASO } from "@/components/cofradias/utils";
import { recomendadosDeCofradia } from "@/components/cofradias/puntos";
import { getCofradiaRuntime, getCofradiasByDayRuntime } from "@/lib/data/runtime";
import { getPoint } from "@/lib/data/places";
import { getDay } from "@/lib/demo-clock";
import type { Aforo, TipoPaso } from "@/lib/types";

interface PageProps {
  params: Promise<{ slug: string }>;
}

const TONO_PASO: Record<TipoPaso, BadgeTone> = {
  cristo: "gold",
  misterio: "wine",
  palio: "plum",
  virgen: "plum",
};

const AFORO_INFO: Record<Aforo, { label: string; tone: BadgeTone }> = {
  alto: { label: "Aforo alto", tone: "wine" },
  medio: { label: "Aforo medio", tone: "gold" },
  bajo: { label: "Aforo bajo", tone: "green" },
};

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const cofradia = await getCofradiaRuntime(slug);
  if (!cofradia) return { title: "Hermandad no encontrada" };
  const dia = getDay(cofradia.dia);
  const descripcion = `${cofradia.nombre}. La cruz de guía sale de ${cofradia.templo} el ${dia.nombre} a las ${cofradia.horario.salida} y el último paso lo hace a las ${cofradia.horario.salidaUltimoPaso}. La cruz se recoge a las ${cofradia.horario.recogidaCruz} y el cortejo completo se recoge a las ${cofradia.horario.recogida}. Horario, recorrido oficial 2026, titulares y puntos recomendados para verla.`;
  return {
    title: `${cofradia.nombreCorto} · ${dia.nombre}`,
    description: descripcion,
    openGraph: {
      title: `${cofradia.nombreCorto} · Semana Santa de Jerez`,
      description: descripcion,
      type: "article",
    },
  };
}

export default async function CofradiaPage({ params }: PageProps) {
  const { slug } = await params;
  const cofradia = await getCofradiaRuntime(slug);
  if (!cofradia) notFound();

  const dia = getDay(cofradia.dia);
  const recomendados = recomendadosDeCofradia(cofradia);
  const otrasDelDia = (await getCofradiasByDayRuntime(cofradia.dia)).filter(
    (otra) => otra.id !== cofradia.id,
  );

  return (
    <div className="space-y-12">
      <CofradiaHero cofradia={cofradia} />

      {/* En móvil, lo que importa en la calle va antes que la lectura larga. */}
      <section className="card p-5 lg:hidden" aria-label="Consulta rápida de la cofradía">
        <p className="eyebrow">Cuándo pasa</p>
        <dl className="mt-3 grid grid-cols-2 gap-3">
          {[
            { etiqueta: "Salida", hora: cofradia.horario.salida },
            { etiqueta: "Carrera", hora: cofradia.horario.carreraInicio },
            { etiqueta: "Estación", hora: cofradia.horario.estacion },
            { etiqueta: "Recogida", hora: cofradia.horario.recogida },
          ].map(({ etiqueta, hora }) => (
            <div key={etiqueta} className="surface px-3 py-2">
              <dt className="text-xs font-semibold uppercase tracking-wide text-cream/80">{etiqueta}</dt>
              <dd className="kpi mt-1 text-xl text-gold-200">{hora}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link href={`/mapa?cofradia=${cofradia.slug}&dia=${cofradia.dia}`} className="btn-primary px-4">
            <MapPinned className="h-4 w-4" aria-hidden /> Ver en el mapa
          </Link>
          <Link href="#donde-verla" className="btn-outline px-4">
            <MapPin className="h-4 w-4" aria-hidden /> Dónde verla
          </Link>
        </div>
      </section>

      <div className="grid gap-10 lg:grid-cols-[1.2fr_0.8fr]">
        {/* Columna principal: horario, recorrido, pasos */}
        <div className="space-y-12">
          <section>
            <SectionTitle
              eyebrow="Horario"
              title="El día de la cofradía"
              description={`Del templo a la carrera oficial y de vuelta a ${cofradia.templo}. Horas de salida, estación de penitencia y recogida.`}
            />
            <div className="mt-5">
              <CofradiaTimeline cofradia={cofradia} />
            </div>
          </section>

          <section>
            <SectionTitle
              eyebrow="Recorrido"
              title="Calles y hora de paso"
              description="Horas aproximadas de paso de la cabeza del cortejo por cada punto del itinerario."
            />
            <div className="mt-5">
              <CofradiaRecorrido cofradia={cofradia} />
            </div>
          </section>

          <section>
            <SectionTitle
              eyebrow="Titulares"
              title={cofradia.pasos.length === 1 ? "El paso" : "Los pasos"}
              description="Imágenes y misterios que procesiona la hermandad, con su autoría y una descripción para reconocerlos en la calle."
            />
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              {cofradia.pasos.map((paso) => (
                <article key={paso.id} className="card overflow-hidden">
                  <PasoVisual
                    paso={paso}
                    colores={cofradia.colores}
                    className="rounded-none border-0 border-b border-white/[0.06]"
                  />
                  <div className="p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Badge tone={TONO_PASO[paso.tipo]}>
                        {TIPO_PASO[paso.tipo].label}
                      </Badge>
                      <span className="text-[0.8125rem] text-cream/90">
                        {paso.autor}{paso.año > 0 ? ` · ${paso.año}` : ""}
                      </span>
                    </div>
                    <h3 className="mt-2 font-display text-xl font-semibold leading-tight text-cream">
                      {paso.nombre}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-cream/80">
                      {paso.descripcion}
                    </p>
                    <p className="mt-3 text-[0.8125rem] leading-relaxed text-cream/90">
                      {TIPO_PASO[paso.tipo].descripcion}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </section>
        </div>

        {/* Columna lateral: historia, curiosidades, puntos */}
        <aside className="space-y-6">
          <Card as="section">
            <p className="eyebrow flex items-center gap-2">
              <BookOpen className="h-3.5 w-3.5" aria-hidden />
              Historia
            </p>
            <h2 className="mt-2 font-display text-2xl text-cream">
              {cofradia.nombreCorto}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-cream/85">{cofradia.historia}</p>
            <p className="mt-3 border-t border-white/[0.06] pt-3 text-[0.8125rem] leading-relaxed text-cream/90">
              Sede canónica: {cofradia.templo}. El templo aparece en el mapa como punto de interés.
            </p>
          </Card>

          <CofradiaWeatherRisk
            nombreCorto={cofradia.nombreCorto}
            dia={cofradia.dia}
            horario={cofradia.horario}
          />

          <section className="card p-5">
            <p className="eyebrow flex items-center gap-2">
              <Sparkles className="h-3.5 w-3.5" aria-hidden />
              Curiosidades
            </p>
            <ul className="mt-3 space-y-3">
              {cofradia.curiosidades.map((curiosidad, indice) => (
                <li key={indice} className="flex items-start gap-2.5">
                  <span
                    className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full"
                    style={{ backgroundColor: cofradia.colores.acento }}
                    aria-hidden
                  />
                  <p className="text-sm leading-relaxed text-cream/85">{curiosidad}</p>
                </li>
              ))}
            </ul>
          </section>

          <section id="donde-verla" className="card scroll-mt-24 p-5">
            <p className="eyebrow flex items-center gap-2">
              <Compass className="h-3.5 w-3.5" aria-hidden />
              Dónde verla
            </p>
            <ul className="mt-3 space-y-2.5">
              {recomendados.slice(0, 4).map((recomendado) => {
                const punto = getPoint(recomendado.pointId);
                const aforo = AFORO_INFO[recomendado.aforo];
                return (
                  <li
                    key={recomendado.id}
                    className="rounded-2xl border border-white/[0.07] bg-white/[0.03] p-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="flex items-center gap-1.5 text-sm font-medium text-cream">
                        <MapPin className="h-3.5 w-3.5 text-gold-300/90" aria-hidden />
                        {punto.nombre}
                      </p>
                      <Badge tone={aforo.tone} className="py-0 text-[0.6875rem]">
                        {aforo.label}
                      </Badge>
                    </div>
                    <p className="mt-1.5 line-clamp-2 text-[0.8125rem] leading-relaxed text-cream/70">
                      {recomendado.porque}
                    </p>
                    <Link
                      href={`/mapa?point=${punto.id}`}
                      className="mt-1.5 inline-flex items-center gap-1 text-sm font-medium text-gold-200 transition hover:text-gold-100"
                    >
                      Ver {punto.nombre} en el mapa <ArrowRight className="h-3 w-3" aria-hidden />
                    </Link>
                  </li>
                );
              })}
              {recomendados.length === 0 && (
                <li className="text-sm text-cream/70">
                  Esta hermandad aún no tiene puntos recomendados en la demostración.
                </li>
              )}
            </ul>
            <Link
              href="/guia#puntos"
              className="mt-4 inline-flex items-center gap-1 text-[0.8125rem] font-medium text-gold-300 transition hover:text-gold-200"
            >
              Ver todos los puntos recomendados <ArrowRight className="h-3.5 w-3.5" aria-hidden />
            </Link>
          </section>

          <CofradiaLlegarATiempo
            cofradia={cofradia}
            puntoId={recomendados[0]?.pointId ?? "p-catedral"}
          />

          <section className="rounded-2xl border border-gold-400/15 bg-gold-400/[0.05] p-4">
            <p className="flex items-center gap-1.5 text-[0.8125rem] font-semibold text-gold-200">
              <Lightbulb className="h-3.5 w-3.5" aria-hidden />
              Consejo de calle
            </p>
            <p className="mt-1 text-[0.8125rem] leading-relaxed text-cream/80">
              El cortejo tarda varios minutos en pasar completo. Colócate en un punto amplio y espera
              a que pase la cola: el final suele ir menos apretado y se ve mejor.
            </p>
          </section>
        </aside>
      </div>

      {otrasDelDia.length > 0 && (
        <section>
          <SectionTitle
            eyebrow="El mismo día"
            title={`También procesiona el ${dia.nombre}`}
            description={`Otras hermandades que comparten jornada con ${cofradia.nombreCorto}.`}
            action={
              <Link href={`/cofradias#${dia.id}`} className="btn-outline">
                Ver el día completo <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            }
          />
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {otrasDelDia.map((otra) => (
              <Link
                key={otra.id}
                href={`/cofradias/${otra.slug}`}
                className="card card-hover group flex items-center gap-3 p-4"
              >
                <EscudoCofradia cofradia={otra} tamano="sm" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-display text-lg text-cream group-hover:text-gold-200">
                    {otra.nombreCorto}
                  </span>
                  <span className="block truncate text-[0.8125rem] text-cream/90">
                    {otra.templo} · {otra.horario.salida}
                  </span>
                </span>
                <ArrowRight
                  className="h-4 w-4 shrink-0 text-cream/85 transition group-hover:text-gold-300"
                  aria-hidden
                />
              </Link>
            ))}
          </div>
        </section>
      )}

      <div className="space-y-4">
        <DemoNotice />
        <div className="card flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-cream/80">
            ¿Quieres seguir la procesión sobre el mapa y calcular cómo llegar sin cortes?
          </p>
          <div className="flex flex-wrap gap-2">
            <Link href={`/cofradias/${cofradia.slug}/imprimir`} className="btn-outline">
              <Printer className="h-4 w-4" aria-hidden />
              Ficha de bolsillo
            </Link>
            <Link href={`/mapa?cofradia=${cofradia.slug}`} className="btn-outline">
              <MapPinned className="h-4 w-4" aria-hidden />
              Mapa en vivo
            </Link>
            <Link href="/rutas" className="btn-primary">
              Planificar ruta <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
