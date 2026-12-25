import Link from "next/link";
import {
  ArrowRight,
  CalendarClock,
  Church,
  Footprints,
  MapPinned,
} from "lucide-react";
import { getWeather } from "@/lib/weather";
import { getCofradiasRuntime, getResumenSemanaRuntime } from "@/lib/data/runtime";
import { getPoint, PUNTOS_RECOMENDADOS } from "@/lib/data/places";
import { resumirAgenda } from "@/lib/data/resumen";
import { getDay } from "@/lib/demo-clock";
import { Card, DemoNotice, SectionTitle } from "@/components/ui";
import { EstadoTiempo } from "@/components/live/EstadoTiempo";
import { AhoraPanel } from "@/components/home/AhoraPanel";
import { AvisoLluvia } from "@/components/weather/AvisoLluvia";
import { Countdown } from "@/components/home/Countdown";
import { WeatherCard } from "@/components/home/WeatherCard";
import { Bienvenida } from "@/components/home/Bienvenida";

export const metadata = {
  title: "Semana Santa de Jerez, en vivo",
  description:
    "Dónde está cada cofradía ahora y a qué hora pasa por la Plaza Aladro, la Asunción y la Catedral. Horarios de paso, mapa en vivo y programa de la Semana Santa de Jerez.",
};

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const weather = await getWeather();
  const cofradias = await getCofradiasRuntime();
  const resumen = await getResumenSemanaRuntime();
  const totalNazarenos = cofradias.reduce((acc, c) => acc + c.nazarenos, 0);
  const agenda = cofradias.map(resumirAgenda);
  const recomendados = PUNTOS_RECOMENDADOS.slice(0, 3).map((rec) => ({
    rec,
    punto: getPoint(rec.pointId),
  }));

  return (
    <div className="flex flex-col gap-10 sm:gap-14 lg:gap-16">
      {/* ---------------------------------------------------------------- */}
      {/* Cabecera de la herramienta: el momento, la procedencia y el mapa  */}
      {/* ---------------------------------------------------------------- */}
      <header className="order-1">
        <p className="eyebrow">Semana Santa · Jerez de la Frontera · 2027</p>
        <h1 className="display mt-2 text-balance text-3xl leading-[1.05] text-cream sm:text-4xl lg:text-5xl">
          Ahora en la calle
        </h1>
        <p className="text-lead mt-2 max-w-2xl">
          Dónde está cada cofradía y cuándo pasa por Aladro, la Asunción y la Catedral.
        </p>
        <EstadoTiempo className="mt-4" />
      </header>

      {/* ---------------------------------------------------------------- */}
      {/* El corazón: cortejos en la calle, próximas salidas y mi punto     */}
      {/* ---------------------------------------------------------------- */}
      <section className="order-2 space-y-4" aria-label="Estado en vivo de la Semana Santa">
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/mapa" className="btn-primary">
            <MapPinned className="h-4 w-4" aria-hidden />
            Abrir el mapa
          </Link>
          <Link href="/horarios?vista=tablon" className="btn-outline">
            <CalendarClock className="h-4 w-4" aria-hidden />
            Tablón
          </Link>
        </div>
        <AvisoLluvia />
        <AhoraPanel agenda={agenda} />
      </section>

      {/* Aviso y primera visita van después del estado en vivo: informan sin
          desplazar lo que la persona ha venido a ver. */}
      <div className="order-3 flex flex-col gap-3">
        <DemoNotice />
        <Bienvenida />
      </div>

      {/* ---------------------------------------------------------------- */}
      {/* La semana, día a día + tiempo y cuenta atrás                      */}
      {/* ---------------------------------------------------------------- */}
      <section className="order-4" aria-labelledby="titulo-semana">
        <SectionTitle
          eyebrow="Calendario"
          title={<span id="titulo-semana">La semana, día a día</span>}
          description={`${resumen.length} días y ${cofradias.length} hermandades · ≈${totalNazarenos.toLocaleString("es-ES")} nazarenos estimados. Abre un día para ver quién sale y a qué hora pasa.`}
          action={
            <Link href="/cofradias" className="btn-outline">
              Las {cofradias.length} hermandades <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          }
        />
        <div className="mt-6 grid gap-5 lg:grid-cols-[1.6fr_1fr] lg:items-start">
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3">
            {resumen.map((dia) => {
              const info = getDay(dia.day);
              return (
                <Link
                  key={dia.day}
                  href={`/horarios?dia=${dia.day}&vista=dia`}
                  className="card card-hover group flex flex-col gap-1.5 p-4"
                >
                  <span className="flex items-center gap-2">
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: info.color }}
                      aria-hidden
                    />
                    <span className="text-[0.75rem] font-medium uppercase tracking-[0.1em] text-cream/75">
                      {info.fecha.slice(8)}/{info.fecha.slice(5, 7)}
                    </span>
                  </span>
                  <span className="font-display text-[1.0625rem] leading-tight text-cream transition group-hover:text-gold-200 sm:text-lg">
                    {info.nombre}
                  </span>
                  <span className="mt-auto inline-flex items-center gap-1.5 pt-1 text-[0.8125rem] text-cream/80">
                    <Church className="h-3.5 w-3.5 text-gold-300/80" aria-hidden />
                    {dia.cofradias} {dia.cofradias === 1 ? "hermandad" : "hermandades"}
                  </span>
                </Link>
              );
            })}
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
            <Countdown />
            <WeatherCard weather={weather} compacto />
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* Dónde colocarte                                                   */}
      {/* ---------------------------------------------------------------- */}
      <section className="order-5" aria-labelledby="titulo-puntos">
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
                className="mt-auto inline-flex min-h-11 items-center gap-1 pt-4 text-[0.8125rem] font-medium text-gold-300 transition hover:text-gold-200"
              >
                Ver en el mapa <ArrowRight className="h-3.5 w-3.5" aria-hidden />
              </Link>
            </Card>
          ))}
        </div>
      </section>

    </div>
  );
}
