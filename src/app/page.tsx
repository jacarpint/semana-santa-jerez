import Link from "next/link";
import { ArrowRight, CalendarDays, Footprints, MapPinned } from "lucide-react";
import { getWeather } from "@/lib/weather";
import { getCofradiasRuntime, getResumenSemanaRuntime } from "@/lib/data/runtime";
import { getPoint, PUNTOS_RECOMENDADOS } from "@/lib/data/places";
import { resumirAgenda } from "@/lib/data/resumen";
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

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const weather = await getWeather();
  const cofradias = await getCofradiasRuntime();
  const resumen = await getResumenSemanaRuntime();
  const totalNazarenos = cofradias.reduce((acc, c) => acc + c.nazarenos, 0);
  const horasCortejo = Math.round(
    cofradias.reduce((acc, c) => acc + c.recorrido.duracionTotalMin, 0) / 60,
  );
  const recomendados = PUNTOS_RECOMENDADOS.slice(0, 3).map((rec) => ({
    rec,
    punto: getPoint(rec.pointId),
  }));

  return (
    <div className="space-y-16">
      {/* ---------------------------------------------------------------- */}
      {/* Hero: una sola acción principal y el estado de ahora mismo        */}
      {/* ---------------------------------------------------------------- */}
      <section className="relative pt-2">
        <div className="pointer-events-none absolute inset-x-0 -top-24 h-96 bg-aurora opacity-70 blur-3xl" aria-hidden />
        <div className="relative grid gap-8 lg:grid-cols-[1.35fr_1fr] lg:items-start">
          <div className="min-w-0">
            <p className="eyebrow text-[0.625rem] tracking-[0.16em] sm:text-[11px] sm:tracking-[0.28em]">
              Jerez de la Frontera · Semana Santa 2027
            </p>
            <h1 className="display mt-3 text-balance break-words text-5xl leading-[1.02] text-cream sm:text-6xl lg:text-7xl">
              La Semana Santa de Jerez,{" "}
              <span className="text-gold-300 text-shadow-glow">en tu mano</span>.
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-cream/60 sm:text-base [overflow-wrap:anywhere]">
              Mira dónde está cada cortejo, consulta los horarios y guarda tus hermandades en tu plan.
              Todo desde el móvil, sin instalar nada.
            </p>

            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/mapa" className="btn-primary">
                <MapPinned className="h-4 w-4" aria-hidden /> Ver en vivo
              </Link>
              <Link href="/plan" className="btn-outline">
                <CalendarDays className="h-4 w-4" aria-hidden /> Mi plan
              </Link>
            </div>

            <dl className="mt-8 grid max-w-xl grid-cols-3 gap-3">
              {[
                { label: "Hermandades", value: cofradias.length, hint: "en 9 días" },
                { label: "Nazarenos", value: `~${totalNazarenos.toLocaleString("es-ES")}`, hint: "en los cortejos" },
                { label: "Horas de cortejo", value: `${horasCortejo} h`, hint: "acumuladas" },
              ].map((item) => (
                <div key={item.label} className="rounded-2xl border border-white/[0.07] bg-white/[0.03] px-4 py-3">
                  <dt className="text-[0.625rem] font-semibold uppercase tracking-[0.18em] text-cream/40">
                    {item.label}
                  </dt>
                  <dd className="mt-1 font-display text-2xl font-semibold text-cream">{item.value}</dd>
                  <dd className="text-[0.6875rem] text-cream/35">{item.hint}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="min-w-0 space-y-4">
            <Countdown />
            <NowPanel cofradias={cofradias.map(resumirAgenda)} />
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* Tu semana: calendario, tiempo y dónde colocarse                   */}
      {/* ---------------------------------------------------------------- */}
      <section className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <div>
          <SectionTitle
            eyebrow="Tu semana"
            title={`${resumen.length} días · ${cofradias.length} hermandades`}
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
                  <span className="hidden shrink-0 text-right text-[0.6875rem] text-cream/40 sm:block">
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

      <DemoNotice />

      <p className="text-center text-xs text-cream/30">
        Hecho para Jerez · Programa oficial 2026 aplicado a 2027
      </p>
    </div>
  );
}
