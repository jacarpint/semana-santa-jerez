import Link from "next/link";
import { ArrowRight, CalendarDays, Church, Footprints, MapPinned } from "lucide-react";
import { getWeather } from "@/lib/weather";
import { getCofradiasRuntime, getResumenSemanaRuntime } from "@/lib/data/runtime";
import { getPoint, PUNTOS_RECOMENDADOS } from "@/lib/data/places";
import { resumirAgenda } from "@/lib/data/resumen";
import { getDay } from "@/lib/demo-clock";
import { Card, DemoNotice, HeroFoto, SectionTitle } from "@/components/ui";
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
  const recomendados = PUNTOS_RECOMENDADOS.slice(0, 3).map((rec) => ({
    rec,
    punto: getPoint(rec.pointId),
  }));

  return (
    <div className="flex flex-col gap-10 sm:gap-14 lg:gap-16">
      {/* ---------------------------------------------------------------- */}
      {/* Portada: una fotografía, una acción principal y tres datos        */}
      {/* ---------------------------------------------------------------- */}
      <div className="order-1">
        <HeroFoto
          fotoId="cirios"
          eyebrow="Jerez · Semana Santa 2027"
          titulo={
            <>
              La Semana Santa de Jerez,{" "}
              <span className="text-gold-300">en tu mano</span>.
            </>
          }
          descripcion="Mira dónde está cada cortejo, consulta los horarios y guarda tus hermandades en Mi Semana. Desde el móvil, sin instalar nada."
          acciones={
            <>
              <Link href="/mapa" className="btn-primary">
                <MapPinned className="h-4 w-4" aria-hidden /> Ver en vivo
              </Link>
              <Link href="/horarios" className="btn-outline">
                <CalendarDays className="h-4 w-4" aria-hidden />
                <span className="sm:hidden">Horarios</span>
                <span className="hidden sm:inline">Horarios de hoy</span>
              </Link>
            </>
          }
        />

        <p className="mt-3 text-[0.8125rem] text-cream/80 sm:hidden">
          <strong className="font-semibold text-cream">{cofradias.length}</strong> hermandades ·{" "}
          <strong className="font-semibold text-cream">
            ≈{totalNazarenos.toLocaleString("es-ES")}
          </strong>{" "}
          nazarenos · <strong className="font-semibold text-cream">{resumen.length}</strong> días
        </p>
        <dl className="mt-3 hidden grid-cols-3 gap-2.5 sm:grid sm:gap-3">
          {[
            { label: "Hermandades", value: cofradias.length, hint: "en 10 días" },
            {
              label: "Nazarenos",
              value: `≈${totalNazarenos.toLocaleString("es-ES")}`,
              hint: "en los cortejos",
            },
            {
              label: "Días de salida",
              value: resumen.length,
              hint: "de Ramos a Resurrección",
            },
          ].map((item) => (
            <div key={item.label} className="stat-tile">
              <dt className="text-[0.6875rem] font-semibold uppercase tracking-[0.16em] text-cream/70 sm:text-xs">
                {item.label}
              </dt>
              <dd className="kpi mt-1.5 text-2xl sm:text-3xl">{item.value}</dd>
              <dd className="mt-0.5 text-[0.75rem] leading-tight text-cream/70 sm:text-[0.8125rem]">
                {item.hint}
              </dd>
            </div>
          ))}
        </dl>
      </div>

      {/* ---------------------------------------------------------------- */}
      {/* Ahora mismo: lo que está pasando y lo que viene                   */}
      {/* ---------------------------------------------------------------- */}
      <section className="order-2 grid gap-5 lg:grid-cols-[1.55fr_1fr] lg:items-start" aria-label="Ahora mismo">
        <NowPanel cofradias={cofradias.map(resumirAgenda)} />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-1">
          <Countdown />
          <WeatherCard weather={weather} compacto />
        </div>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* La semana, día a día                                              */}
      {/* ---------------------------------------------------------------- */}
      <section className="order-3" aria-labelledby="titulo-semana">
        <SectionTitle
          eyebrow="Calendario"
          title={<span id="titulo-semana">La semana, día a día</span>}
          description={`${resumen.length} días y ${cofradias.length} hermandades: cada jornada tiene su carácter. Entra en un día para ver quién sale y a qué hora.`}
          action={
            <Link href="/cofradias" className="btn-outline">
              Ver todas <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          }
        />
        <div className="mt-6 grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 lg:grid-cols-5">
          {resumen.map((dia) => {
            const info = getDay(dia.day);
            return (
              <Link
                key={dia.day}
                href={`/cofradias#${dia.day}`}
                className="card card-hover group flex flex-col gap-1.5 p-4"
              >
                <span className="flex items-center gap-2">
                  <span
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{ backgroundColor: info.color }}
                    aria-hidden
                  />
                  <span className="text-[0.75rem] font-medium uppercase tracking-[0.1em] text-cream/65">
                    {info.fecha.slice(8)}/{info.fecha.slice(5, 7)}
                  </span>
                </span>
                <span className="font-display text-[1.0625rem] leading-tight text-cream transition group-hover:text-gold-200 sm:text-lg">
                  {info.nombre}
                </span>
                <span className="mt-auto inline-flex items-center gap-1.5 pt-1 text-[0.8125rem] text-cream/75">
                  <Church className="h-3.5 w-3.5 text-gold-300/80" aria-hidden />
                  {dia.cofradias} {dia.cofradias === 1 ? "hermandad" : "hermandades"}
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* Dónde colocarte                                                   */}
      {/* ---------------------------------------------------------------- */}
      <section className="order-4" aria-labelledby="titulo-puntos">
        <SectionTitle
          eyebrow="Dónde colocarte"
          title={<span id="titulo-puntos">Tres sitios que no fallan</span>}
          description="Puntos con espacio, buena visibilidad y salida fácil. La guía completa explica cómo llegar y qué esperar de cada uno."
          action={
            <Link href="/guia" className="btn-ghost">
              Guía práctica <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          }
        />
        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          {recomendados.map(({ rec, punto }) => (
            <Card key={rec.id} className="flex flex-col p-5">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-gold-400/10 text-gold-300 ring-1 ring-inset ring-gold-400/15">
                <Footprints className="h-4 w-4" aria-hidden />
              </span>
              <p className="mt-3 font-display text-lg leading-snug text-cream">{punto.nombre}</p>
              <p className="mt-1.5 text-body">{rec.porque}</p>
              <Link
                href={`/mapa?point=${punto.id}`}
                className="mt-auto inline-flex items-center gap-1 pt-4 text-[0.8125rem] font-medium text-gold-300 transition hover:text-gold-200"
              >
                Ver en el mapa <ArrowRight className="h-3.5 w-3.5" aria-hidden />
              </Link>
            </Card>
          ))}
        </div>
      </section>

      <DemoNotice compact className="order-5" />
    </div>
  );
}
