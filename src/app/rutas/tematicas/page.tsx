import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Camera,
  Church,
  Clock3,
  Footprints,
  MapPinned,
  Moon,
  Route as RouteIcon,
  Utensils,
} from "lucide-react";
import { Badge, Card } from "@/components/ui";
import { PageHeader } from "@/components/ui/PageHeader";
import { getPoint, getPuntoRecomendado } from "@/lib/data/places";
import {
  MOMENTOS,
  RUTAS_TEMATICAS,
  TEMAS,
  type TemaRuta,
} from "@/lib/data/rutas-tematicas";
import { fmtMinutos } from "@/lib/format";

export const metadata: Metadata = {
  title: "Rutas temáticas",
  description:
    "Cinco rutas a pie por la Semana Santa de Jerez: carrera oficial, barrios, tapeo, fotografía y madrugada. Con paradas, consejos y enlace al planificador sin cortes.",
};

const ICONOS: Record<TemaRuta, typeof RouteIcon> = {
  carrera: Church,
  barrios: MapPinned,
  gastronomia: Utensils,
  fotografia: Camera,
  madrugada: Moon,
};

const TONOS: Record<TemaRuta, "gold" | "plum" | "green" | "neutral" | "wine"> = {
  carrera: "gold",
  barrios: "green",
  gastronomia: "wine",
  fotografia: "plum",
  madrugada: "neutral",
};

export default function RutasTematicasPage() {
  const rutas = RUTAS_TEMATICAS.map((ruta) => ({
    ...ruta,
    paradas: ruta.paradas.map((parada) => {
      const recomendado = getPuntoRecomendado(parada.recomendadoId);
      return {
        ...parada,
        recomendado,
        punto: getPoint(recomendado.pointId),
      };
    }),
  }));

  return (
    <div className="space-y-10">
      <PageHeader
        eyebrow="Rutas a pie · Semana Santa de Jerez"
        title="Cinco formas de recorrer la Semana Santa"
        description="Rutas editoriales para locales y visitantes: la carrera oficial de principio a fin, los barrios con solera, el tapeo entre pasos, la fotografía y la madrugada. Cada parada enlaza con el mapa y con el planificador sin cortes."
        actions={
          <>
            <Link href="/rutas" className="btn-primary">
              <RouteIcon className="h-4 w-4" aria-hidden />
              Planificador sin cortes
            </Link>
            <Link href="/mapa" className="btn-outline">
              <MapPinned className="h-4 w-4" aria-hidden />
              Mapa en vivo
            </Link>
          </>
        }
      />

      <section aria-labelledby="rutas" className="space-y-6">
        <div>
          <h2 id="rutas" className="font-display text-2xl text-cream">
            Elige tu ruta
          </h2>
          <p className="mt-1 max-w-3xl text-sm leading-relaxed text-cream/55">
            Son recorridos orientativos, pensados para hacer a pie y sin prisa. Los tiempos y
            distancias incluyen las paradas, pero no el tiempo de espera para ver pasar un cortejo.
          </p>
        </div>

        <div className="space-y-5">
          {rutas.map((ruta) => {
            const Icono = ICONOS[ruta.tema];
            const primera = ruta.paradas[0];
            const ultima = ruta.paradas[ruta.paradas.length - 1];
            return (
              <Card key={ruta.id} className="overflow-hidden p-0">
                <div className="border-b border-white/[0.07] p-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={TONOS[ruta.tema]}>{TEMAS[ruta.tema]}</Badge>
                    <span className="inline-flex items-center gap-1 text-[0.6875rem] text-cream/60">
                      <Clock3 className="h-3.5 w-3.5" aria-hidden />
                      {fmtMinutos(ruta.duracionMin)}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[0.6875rem] text-cream/60">
                      <Footprints className="h-3.5 w-3.5" aria-hidden />
                      {ruta.distanciaKm.toLocaleString("es-ES", { maximumFractionDigits: 1 })} km
                    </span>
                    <span className="inline-flex items-center gap-1 text-[0.6875rem] text-cream/60">
                      <Moon className="h-3.5 w-3.5" aria-hidden />
                      {MOMENTOS[ruta.momento]}
                    </span>
                  </div>

                  <h3
                    id={`ruta-${ruta.id}`}
                    className="mt-3 flex items-center gap-2 font-display text-2xl text-cream"
                  >
                    <Icono className="h-5 w-5 text-gold-300" aria-hidden />
                    {ruta.nombre}
                  </h3>
                  <p className="mt-1 max-w-3xl text-sm leading-relaxed text-cream/65">
                    {ruta.resumen}
                  </p>
                  <p className="mt-2 max-w-3xl text-xs leading-relaxed text-cream/55">
                    {ruta.descripcion}
                  </p>

                  <div className="mt-4 flex flex-wrap gap-2">
                    <Link
                      href={`/rutas?from=${primera.punto.id}&to=${ultima.punto.id}&modo=peatonal`}
                      className="btn-outline text-xs"
                    >
                      <RouteIcon className="h-3.5 w-3.5" aria-hidden />
                      Calcular la ruta completa
                    </Link>
                    <Link href="/rutas" className="btn-ghost text-xs">
                      Abrir el planificador
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                    </Link>
                  </div>
                </div>

                <ol className="divide-y divide-white/[0.06]">
                  {ruta.paradas.map((parada, indice) => {
                    const siguiente = ruta.paradas[indice + 1];
                    return (
                      <li key={parada.recomendadoId} className="p-5">
                        <div className="flex gap-3">
                          <span
                            className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full border border-gold-400/30 bg-gold-400/10 text-xs font-semibold text-gold-200"
                            aria-hidden
                          >
                            {indice + 1}
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-baseline justify-between gap-2">
                              <p className="font-display text-lg text-cream">
                                {parada.punto.nombre}
                              </p>
                              <span className="text-[0.625rem] uppercase tracking-[0.12em] text-cream/50">
                                Aforo {parada.recomendado.aforo}
                              </span>
                            </div>
                            <p className="mt-1 text-xs leading-relaxed text-cream/65">
                              {parada.recomendado.porque}
                            </p>
                            <p className="mt-1 text-xs leading-relaxed text-cream/55">
                              {parada.nota}
                            </p>
                            <p className="mt-1 text-[0.6875rem] leading-relaxed text-cream/50">
                              {parada.recomendado.consejo}
                            </p>

                            <div className="mt-2 flex flex-wrap gap-2">
                              <Link
                                href={`/mapa?point=${parada.punto.id}`}
                                className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1 text-[0.6875rem] text-cream/70 transition hover:border-gold-400/30 hover:text-cream"
                              >
                                <MapPinned className="h-3 w-3" aria-hidden />
                                Ver en el mapa
                              </Link>
                              {siguiente && (
                                <Link
                                  href={`/rutas?from=${parada.punto.id}&to=${siguiente.punto.id}&modo=peatonal`}
                                  className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1 text-[0.6875rem] text-cream/70 transition hover:border-gold-400/30 hover:text-cream"
                                >
                                  <RouteIcon className="h-3 w-3" aria-hidden />
                                  Tramo hasta {siguiente.punto.nombre}
                                </Link>
                              )}
                            </div>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ol>

                <div className="border-t border-gold-400/15 bg-gold-400/[0.04] px-5 py-3">
                  <p className="text-xs leading-relaxed text-gold-100/80">
                    <span className="font-semibold text-gold-200">Consejo.</span> {ruta.consejo}
                  </p>
                </div>
              </Card>
            );
          })}
        </div>
      </section>

      <Card className="p-5">
        <h2 className="font-display text-xl text-cream">Cómo usar estas rutas</h2>
        <ul className="mt-2 space-y-2 text-xs leading-relaxed text-cream/60">
          <li>
            Las paradas están enlazadas al mapa en vivo, pero la ruta no se dibuja de una vez: cada
            tramo se calcula con el planificador para esquivar los cortes de esa hora.
          </li>
          <li>
            Si vas en silla de ruedas, cambia el modo en el planificador. El perfil accesible evita
            escalones y pendientes fuertes cuando hay alternativa.
          </li>
          <li>
            Respeta el paso de los cortejos y los huecos de los palcos. La carrera oficial está
            cortada toda la jornada salvo por los pasos de peatones habilitados.
          </li>
        </ul>
      </Card>
    </div>
  );
}
