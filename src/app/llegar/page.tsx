import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Bus,
  Car,
  Footprints,
  MapPinned,
  ParkingCircle,
  Route as RouteIcon,
  TrainFront,
} from "lucide-react";
import { Badge, Card } from "@/components/ui";
import { PageHeader } from "@/components/ui/PageHeader";
import { getPoint } from "@/lib/data/places";
import { fmtTiempoAndando, tiempoAndando } from "@/lib/data/llegar";

export const metadata: Metadata = {
  title: "Cómo llegar y aparcar",
  description:
    "Aparcamientos, taxi y llegada a pie al centro de Jerez durante la Semana Santa, con tiempos estimados y rutas que esquivan los cortes.",
};

const ARENAL = getPoint("p-arenal");
const CATEDRAL = getPoint("p-catedral");

const APARCAMIENTOS = ["p-parking-alameda", "p-parking-casinos"].map((id) => {
  const punto = getPoint(id);
  return {
    punto,
    alArenal: tiempoAndando(punto, ARENAL),
    aCatedral: tiempoAndando(punto, CATEDRAL),
  };
});

const TAXI = getPoint("p-taxi-arenal");

export default function LlegarPage() {
  return (
    <div className="space-y-10">
      <PageHeader
        eyebrow="Llegar al centro · Semana Santa de Jerez"
        title="Cómo llegar y aparcar sin sorpresas"
        description="El casco histórico se recorre a pie y la carrera oficial corta el tráfico. Estas son las entradas naturales al centro, con tiempos orientativos y rutas que esquivan los cortes. No hay ocupación de aparcamientos en tiempo real."
        actions={
          <>
            <Badge tone="gold">Datos municipales 2026</Badge>
            <Link href="/rutas" className="btn-outline">
              <RouteIcon className="h-4 w-4" aria-hidden />
              Planificador
            </Link>
          </>
        }
      />

      <div className="flex items-start gap-2 rounded-2xl border border-amber-400/25 bg-amber-400/[0.06] px-4 py-3 text-xs leading-relaxed text-amber-100">
        <Car className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
        <span>
          Los aparcamientos pueden llenarse a media tarde y las calles cambian de sentido durante
          los cortes. Los tiempos son estimaciones a pie; comprueba la señalización y las
          indicaciones de la Policía Local al llegar.
        </span>
      </div>

      <section aria-labelledby="aparcamientos" className="space-y-4">
        <div>
          <h2 id="aparcamientos" className="font-display text-2xl text-cream">
            Aparcamientos de entrada al centro
          </h2>
          <p className="mt-1 max-w-3xl text-sm leading-relaxed text-cream/55">
            Las dos entradas naturales al centro. Deja el coche aquí y termina a pie; mover el coche
            entre cortes suele ser más lento que caminar.
          </p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {APARCAMIENTOS.map(({ punto, alArenal, aCatedral }) => (
            <Card key={punto.id} className="flex flex-col p-5">
              <div className="flex items-start gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gold-400/10 text-gold-200 ring-1 ring-gold-400/20">
                  <ParkingCircle className="h-5 w-5" aria-hidden />
                </span>
                <div>
                  <p className="font-display text-xl text-cream">{punto.nombre}</p>
                  <p className="mt-0.5 text-[0.6875rem] leading-relaxed text-cream/55">
                    {punto.descripcion}
                  </p>
                </div>
              </div>
              <dl className="mt-3 grid grid-cols-2 gap-2 text-[0.6875rem]">
                <div className="rounded-lg bg-white/[0.03] px-2.5 py-2">
                  <dt className="text-cream/45">Al Arenal</dt>
                  <dd className="mt-0.5 text-cream/75">{fmtTiempoAndando(alArenal)}</dd>
                </div>
                <div className="rounded-lg bg-white/[0.03] px-2.5 py-2">
                  <dt className="text-cream/45">A la Catedral</dt>
                  <dd className="mt-0.5 text-cream/75">{fmtTiempoAndando(aCatedral)}</dd>
                </div>
              </dl>
              <div className="mt-3 flex flex-wrap gap-2">
                <Link
                  href={`/rutas?from=${punto.id}&to=${ARENAL.id}&modo=peatonal`}
                  className="btn-outline text-xs"
                >
                  <RouteIcon className="h-3.5 w-3.5" aria-hidden />
                  Ruta al Arenal
                </Link>
                <Link
                  href={`/rutas?from=${punto.id}&to=${CATEDRAL.id}&modo=peatonal`}
                  className="btn-ghost text-xs"
                >
                  A la Catedral
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                </Link>
              </div>
            </Card>
          ))}
        </div>
      </section>

      <section aria-labelledby="otros" className="space-y-4">
        <div>
          <h2 id="otros" className="font-display text-2xl text-cream">
            Taxi, tren y movilidad reducida
          </h2>
          <p className="mt-1 max-w-3xl text-sm leading-relaxed text-cream/55">
            Alternativas si no quieres buscar aparcamiento o necesitas llegar más cerca.
          </p>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <Card className="p-4">
            <Bus className="h-5 w-5 text-gold-300" aria-hidden />
            <p className="mt-2 font-display text-lg text-cream">Taxi en el Arenal</p>
            <p className="mt-1 text-xs leading-relaxed text-cream/60">
              {TAXI.nombre}. Los taxis no entran en las calles cortadas: te dejarán en el perímetro
              y harás el último tramo a pie.
            </p>
            <Link
              href={`/mapa?point=${TAXI.id}`}
              className="mt-3 inline-flex items-center gap-1 text-[0.6875rem] font-medium text-gold-300 hover:text-gold-200"
            >
              <MapPinned className="h-3 w-3" aria-hidden />
              Ver en el mapa
            </Link>
          </Card>
          <Card className="p-4">
            <TrainFront className="h-5 w-5 text-gold-300" aria-hidden />
            <p className="mt-2 font-display text-lg text-cream">En tren</p>
            <p className="mt-1 text-xs leading-relaxed text-cream/60">
              La estación de Jerez queda a unos 20 minutos andando del Arenal. Consulta horarios y
              incidencias en Renfe antes de salir.
            </p>
            <Link
              href="/rutas?to=p-arenal&modo=peatonal"
              className="mt-3 inline-flex items-center gap-1 text-[0.6875rem] font-medium text-gold-300 hover:text-gold-200"
            >
              <RouteIcon className="h-3 w-3" aria-hidden />
              Calcular desde tu origen
            </Link>
          </Card>
          <Card className="p-4">
            <Footprints className="h-5 w-5 text-gold-300" aria-hidden />
            <p className="mt-2 font-display text-lg text-cream">Aparcamiento PMR</p>
            <p className="mt-1 text-xs leading-relaxed text-cream/60">
              El mapa municipal recoge 71 plazas reservadas para personas con movilidad reducida y
              una zona para vehículos colectivos.
            </p>
            <Link
              href="/accesible"
              className="mt-3 inline-flex items-center gap-1 text-[0.6875rem] font-medium text-gold-300 hover:text-gold-200"
            >
              <ArrowRight className="h-3 w-3" aria-hidden />
              Ver plazas y aseos
            </Link>
          </Card>
        </div>
      </section>

      <Card className="p-5">
        <h2 className="font-display text-xl text-cream">Cuando ya estés en el centro</h2>
        <ul className="mt-2 space-y-2 text-xs leading-relaxed text-cream/60">
          <li>Camina por el perímetro y entra por los pasos de peatones habilitados.</li>
          <li>No cruces entre nazarenos ni por delante de un paso; espera a que pase el cortejo.</li>
          <li>Lleva agua, calzado cómodo y el móvil cargado; en la madrugada baja la temperatura.</li>
          <li>Si hay una emergencia, llama al 112: la app no es un canal de emergencias.</li>
        </ul>
      </Card>
    </div>
  );
}
