import Link from "next/link";
import {
  ArrowRight,
  Boxes,
  Compass,
  MapPinned,
  Route,
  Sparkles,
  Users,
  CalendarDays,
  Footprints,
} from "lucide-react";
import { getWeather } from "@/lib/weather";
import { COFRADIAS, TOTAL_COFRADIAS, TOTAL_NAZARENOS, getResumenSemana } from "@/lib/data/cofradias";
import { getPoint, PUNTOS_RECOMENDADOS } from "@/lib/data/places";
import { getDay } from "@/lib/demo-clock";
import { SectionTitle, Card, Badge, DemoNotice } from "@/components/ui";
import { NowPanel } from "@/components/home/NowPanel";
import { Countdown } from "@/components/home/Countdown";
import { WeatherCard } from "@/components/home/WeatherCard";

export const metadata = {
  title: "Semana Santa de Jerez en vivo",
  description:
    "Sigue la Semana Santa de Jerez: cofradías en la calle, horarios, rutas sin cortes y una representación 3D del centro.",
};

const FEATURES = [
  {
    href: "/mapa",
    icon: MapPinned,
    title: "Sigue a las cofradías",
    text: "Posición de cada cortejo minuto a minuto, cortes de calle y puntos recomendados sobre el mapa.",
    tone: "gold" as const,
  },
  {
    href: "/rutas",
    icon: Route,
    title: "Rutas sin cortes",
    text: "Cómo moverte por el centro esquivando las calles cortadas, también en silla de ruedas.",
    tone: "plum" as const,
  },
  {
    href: "/3d",
    icon: Boxes,
    title: "Jerez en 3D",
    text: "Nazarenos y pasos modelados en 3D sobre las Photorealistic 3D Tiles de Google.",
    tone: "gold" as const,
  },
  {
    href: "/cofradias",
    icon: Compass,
    title: "Guía de hermandades",
    text: "Fichas completas: titulares, horarios, recorridos, historia y curiosidades.",
    tone: "plum" as const,
  },
];

export default async function HomePage() {
  const weather = await getWeather();
  const resumen = getResumenSemana();
  const horasCortejo = Math.round(
    COFRADIAS.reduce((acc, c) => acc + c.recorrido.duracionTotalMin, 0) / 60,
  );
  const recomendados = PUNTOS_RECOMENDADOS.slice(0, 3).map((rec) => ({
    rec,
    punto: getPoint(rec.pointId),
  }));

  return (
    <div className="space-y-16">
      {/* ---------------------------------------------------------------- */}
      {/* Hero                                                             */}
      {/* ---------------------------------------------------------------- */}
      <section className="relative pt-2">
        <div className="pointer-events-none absolute inset-x-0 -top-24 h-96 bg-aurora opacity-70 blur-3xl" aria-hidden />
        <div className="relative grid gap-8 lg:grid-cols-[1.35fr_1fr] lg:items-end">
          <div>
            <p className="eyebrow">Jerez de la Frontera · Semana Santa 2027</p>
            <h1 className="display mt-3 text-balance text-5xl leading-[1.02] text-cream sm:text-6xl lg:text-7xl">
              La Semana Santa de Jerez,{" "}
              <span className="text-gold-300 text-shadow-glow">en tu mano</span>.
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-cream/60 sm:text-base">
              Cofradías, horarios y recorridos; seguimiento en vivo de cada cortejo; rutas que
              esquivan las calles cortadas y una experiencia 3D para ver el centro como nunca.
              Una guía ciudadana hecha para llevarla en el bolsillo.
            </p>

            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/mapa" className="btn-primary">
                <MapPinned className="h-4 w-4" aria-hidden /> Ver en vivo
              </Link>
              <Link href="/3d" className="btn-outline">
                <Sparkles className="h-4 w-4" aria-hidden /> Probar la vista 3D
              </Link>
              <Link href="/cofradias" className="btn-ghost">
                Explorar hermandades <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </div>

            <dl className="mt-8 grid max-w-xl grid-cols-3 gap-3">
              {[
                { label: "Hermandades", value: TOTAL_COFRADIAS, hint: "en 9 días" },
                { label: "Nazarenos", value: `~${TOTAL_NAZARENOS.toLocaleString("es-ES")}`, hint: "en los cortejos" },
                { label: "Horas de cortejo", value: `${horasCortejo} h`, hint: "acumuladas" },
              ].map((item) => (
                <div key={item.label} className="rounded-2xl border border-white/[0.07] bg-white/[0.03] px-4 py-3">
                  <dt className="text-[10px] font-semibold uppercase tracking-[0.18em] text-cream/40">
                    {item.label}
                  </dt>
                  <dd className="mt-1 font-display text-2xl font-semibold text-cream">{item.value}</dd>
                  <dd className="text-[11px] text-cream/35">{item.hint}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="space-y-4">
            <Countdown />
            <NowPanel />
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* Funciones                                                        */}
      {/* ---------------------------------------------------------------- */}
      <section>
        <SectionTitle
          eyebrow="Qué puedes hacer"
          title="Todo lo que necesitas en la calle"
          description="Cuatro herramientas pensadas para el día a día de la Semana Santa, desde el móvil y sin instalar nada."
        />
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((feature) => (
            <Link
              key={feature.href}
              href={feature.href}
              className="card card-hover group flex flex-col gap-3 p-5"
            >
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/[0.05] text-gold-300 ring-1 ring-white/10">
                <feature.icon className="h-5 w-5" aria-hidden />
              </span>
              <span className="font-display text-lg font-semibold text-cream">{feature.title}</span>
              <span className="text-sm leading-relaxed text-cream/50">{feature.text}</span>
              <span className="mt-auto inline-flex items-center gap-1 text-xs font-medium text-gold-300/80 transition group-hover:text-gold-200">
                Abrir <ArrowRight className="h-3.5 w-3.5" aria-hidden />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* Semana + tiempo                                                  */}
      {/* ---------------------------------------------------------------- */}
      <section className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <div>
          <SectionTitle
            eyebrow="Calendario"
            title={`${resumen.length} días · ${TOTAL_COFRADIAS} cofradías`}
            description="Cada jornada tiene su carácter. Consulta cuántas hermandades salen y a qué hora."
            action={
              <Link href="/cofradias" className="btn-outline">
                Ver todas <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            }
          />
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            {resumen.map((dia) => {
              const info = getDay(dia.day);
              return (
                <Link
                  key={dia.day}
                  href={`/cofradias#${dia.day}`}
                  className="card card-hover flex items-center gap-4 p-4"
                >
                  <span
                    className="h-10 w-1.5 shrink-0 rounded-full"
                    style={{ backgroundColor: info.color }}
                    aria-hidden
                  />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      <span className="font-display text-lg text-cream">{info.nombre}</span>
                      <Badge tone="outline" className="shrink-0">{dia.cofradias}</Badge>
                    </span>
                    <span className="mt-0.5 block truncate text-xs text-cream/45">
                      {info.descripcion}
                    </span>
                  </span>
                  <span className="hidden shrink-0 text-right text-[11px] text-cream/40 sm:block">
                    <CalendarDays className="ml-auto h-4 w-4" aria-hidden />
                    {info.fecha.slice(8)}/{info.fecha.slice(5, 7)}
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
        <div className="space-y-4">
          <WeatherCard weather={weather} />
          <Card className="p-5">
            <p className="eyebrow">Recomendado hoy</p>
            <ul className="mt-3 space-y-3">
              {recomendados.map(({ rec, punto }) => (
                <li key={rec.id} className="flex items-start gap-3">
                  <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-gold-400/10 text-gold-300">
                    <Footprints className="h-4 w-4" aria-hidden />
                  </span>
                  <div>
                    <p className="text-sm font-medium text-cream">{punto.nombre}</p>
                    <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-cream/45">
                      {rec.porque}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
            <Link
              href="/guia#puntos"
              className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-gold-300 transition hover:text-gold-200"
            >
              Ver todos los puntos recomendados <ArrowRight className="h-3.5 w-3.5" aria-hidden />
            </Link>
          </Card>
        </div>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* Próximamente / propuesta                                         */}
      {/* ---------------------------------------------------------------- */}
      <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-plum-600/20 via-night-850 to-night-900 p-6 sm:p-8">
        <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr] lg:items-center">
          <div>
            <p className="eyebrow">En el horizonte</p>
            <h2 className="display mt-2 text-3xl text-cream sm:text-4xl">
              Más que una guía: una forma de vivir la semana
            </h2>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-cream/60">
              El proyecto está pensado para crecer con la ciudad: avisos push cuando sale tu
              cofradía, pasaporte cofrade para sellar cada paso visto, reportes ciudadanos de
              incidencias, aforo en tiempo real y una API pública para medios y hostelería.
            </p>
          </div>
          <div className="grid gap-2 text-sm">
            {[
              { icon: Users, text: "Pasaporte cofrade y logros" },
              { icon: CalendarDays, text: "Avisos de salidas y encierros" },
              { icon: MapPinned, text: "Aforo y aglomeraciones" },
              { icon: Sparkles, text: "Realidad aumentada del paso" },
            ].map((item) => (
              <div key={item.text} className="flex items-center gap-2 rounded-xl bg-white/[0.04] px-3 py-2 text-cream/70">
                <item.icon className="h-4 w-4 text-gold-300" aria-hidden />
                {item.text}
              </div>
            ))}
          </div>
        </div>
      </section>

      <DemoNotice />

      <p className="text-center text-xs text-cream/30">
        Hecho para Jerez · Programa oficial 2026 aplicado a 2027
      </p>
    </div>
  );
}
