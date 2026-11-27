import type { Metadata } from "next";
import Link from "next/link";
import {
  Accessibility,
  AlertTriangle,
  Footprints,
  MapPinned,
  Route as RouteIcon,
  SquareParking,
  Toilet,
} from "lucide-react";
import { Badge, Card } from "@/components/ui";
import { PageHeader } from "@/components/ui/PageHeader";
import { AjustesLectura } from "@/components/shell/AjustesLectura";
import {
  ASEOS_ADAPTADOS,
  ESTACIONAMIENTOS_PMR,
  PASOS_PEATONES,
  TOTAL_PLAZAS_ESTACIONAMIENTO,
  ZONAS_PMR,
  plazasDe,
} from "@/lib/data/accesibilidad";
import type { Punto } from "@/lib/types";

export const metadata: Metadata = {
  title: "Semana Santa accesible",
  description:
    "Zonas reservadas PMR, aparcamientos adaptados, aseos con cabina PMR y pasos de peatones de la Semana Santa de Jerez, según el mapa municipal de 2026.",
};

function EnlaceMapa({ punto }: { punto: Punto }) {
  return (
    <Link
      href={`/mapa?point=${punto.id}`}
      className="inline-flex items-center gap-1 text-[0.6875rem] font-medium text-gold-300 transition hover:text-gold-200"
    >
      <MapPinned className="h-3 w-3" aria-hidden />
      Ver en el mapa
    </Link>
  );
}

function TarjetaPunto({
  punto,
  icono: Icono,
  detalle,
}: {
  punto: Punto;
  icono: typeof Accessibility;
  detalle?: string;
}) {
  return (
    <Card className="flex flex-col p-4">
      <div className="flex items-start gap-3">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gold-400/10 text-gold-200 ring-1 ring-gold-400/20">
          <Icono className="h-4 w-4" aria-hidden />
        </span>
        <div className="min-w-0">
          <p className="font-display text-lg leading-snug text-cream">{punto.nombre}</p>
          <p className="mt-0.5 text-[0.6875rem] leading-relaxed text-cream/55">
            {detalle ?? punto.descripcion.replace(/^[^·]+·\s*/, "")}
          </p>
        </div>
      </div>
      <div className="mt-auto pt-3">
        <EnlaceMapa punto={punto} />
      </div>
    </Card>
  );
}

export default function AccesiblePage() {
  return (
    <div className="space-y-10">
      <PageHeader
        eyebrow="Accesibilidad · Semana Santa de Jerez"
        title="Semana Santa accesible"
        description="Zonas reservadas para personas con movilidad reducida, aparcamientos adaptados, aseos con cabina PMR y pasos de peatones para cruzar la carrera oficial. Datos del mapa municipal de 2026: confirma siempre la ubicación y disponibilidad con el Ayuntamiento."
        actions={
          <>
            <Badge tone="gold">Datos municipales 2026</Badge>
            <Link href="/rutas?modo=silla-ruedas" className="btn-outline">
              <RouteIcon className="h-4 w-4" aria-hidden />
              Planificador en silla
            </Link>
          </>
        }
      />

      {/* Un solo punto de entrada para las cuatro formas de hacer la semana más cómoda. */}
      <nav aria-label="Opciones de accesibilidad" className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { href: "#ajustes-lectura", label: "Ajustes de lectura", texto: "Texto grande y alto contraste." },
          { href: "/facil", label: "Lectura fácil", texto: "Explicación con frases cortas y voz." },
          { href: "/familia", label: "Guía para peques", texto: "Consejos y juego para ir con niños." },
          { href: "/rutas?modo=silla-ruedas", label: "Ruta en silla", texto: "Itinerarios sin escalones." },
        ].map((opcion) => (
          <Link key={opcion.href} href={opcion.href} className="card card-hover p-4">
            <span className="block font-display text-lg text-cream">{opcion.label}</span>
            <span className="mt-1 block text-xs leading-relaxed text-cream/50">{opcion.texto}</span>
          </Link>
        ))}
      </nav>

      <div className="flex items-start gap-2 rounded-2xl border border-amber-400/25 bg-amber-400/[0.06] px-4 py-3 text-xs leading-relaxed text-amber-100">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
        <span>
          Son puntos de referencia del mapa municipal de 2026, no una reserva ni una plaza
          garantizada. Las zonas y plazas pueden cambiar cada año; comprueba la señalización en la
          calle y las indicaciones del Ayuntamiento.
        </span>
      </div>

      <section aria-labelledby="ajustes-lectura" className="space-y-3">
        <div>
          <h2 id="ajustes-lectura" className="font-display text-2xl text-cream">
            Ajustes de lectura
          </h2>
          <p className="mt-1 max-w-3xl text-sm leading-relaxed text-cream/60">
            Aumenta el texto o sube el contraste en toda la app. Se guarda en este dispositivo y
            también está disponible desde «Herramientas».
          </p>
        </div>
        <div className="max-w-2xl">
          <AjustesLectura />
          <p className="mt-3 text-sm text-cream/65">
            Si prefieres una explicación con frases cortas, entra en{" "}
            <Link href="/facil" className="font-medium text-gold-300 underline underline-offset-2">
              la guía en lectura fácil
            </Link>
            .
          </p>
        </div>
      </section>

      <section aria-labelledby="zonas-pmr" className="space-y-4">
        <div>
          <h2 id="zonas-pmr" className="font-display text-2xl text-cream">
            Zonas reservadas PMR
          </h2>
          <p className="mt-1 max-w-3xl text-sm leading-relaxed text-cream/55">
            Espacios reservados para personas con movilidad reducida. Si vas a usarlos, lleva tu
            tarjeta y respeta la señalización; no son plazas de uso general.
          </p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {ZONAS_PMR.map((punto) => (
            <TarjetaPunto key={punto.id} punto={punto} icono={Accessibility} />
          ))}
        </div>
      </section>

      <section aria-labelledby="aparcamientos" className="space-y-4">
        <div>
          <h2 id="aparcamientos" className="font-display text-2xl text-cream">
            Aparcamientos adaptados
          </h2>
          <p className="mt-1 max-w-3xl text-sm leading-relaxed text-cream/55">
            Plazas de estacionamiento reservadas en el entorno del centro. El mapa municipal de 2026
            recoge <strong className="text-cream/80">{TOTAL_PLAZAS_ESTACIONAMIENTO} plazas</strong>{" "}
            repartidas en varias calles y plazas, además de una zona para vehículos colectivos.
          </p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {ESTACIONAMIENTOS_PMR.map((punto) => {
            const plazas = plazasDe(punto);
            return (
              <TarjetaPunto
                key={punto.id}
                punto={punto}
                icono={SquareParking}
                detalle={plazas ? `${plazas} plazas reservadas` : "Vehículos colectivos PMR"}
              />
            );
          })}
        </div>
      </section>

      <section aria-labelledby="aseos" className="space-y-4">
        <div>
          <h2 id="aseos" className="font-display text-2xl text-cream">
            Aseos con cabina adaptada
          </h2>
          <p className="mt-1 max-w-3xl text-sm leading-relaxed text-cream/55">
            Aseos públicos del dispositivo municipal que incluyen cabina PMR. No son baños
            permanentes: pueden retirarse o cambiar de sitio según el día.
          </p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {ASEOS_ADAPTADOS.map((punto) => (
            <TarjetaPunto key={punto.id} punto={punto} icono={Toilet} />
          ))}
        </div>
      </section>

      <section aria-labelledby="pasos" className="space-y-4">
        <div>
          <h2 id="pasos" className="font-display text-2xl text-cream">
            Pasos de peatones para cruzar la carrera oficial
          </h2>
          <p className="mt-1 max-w-3xl text-sm leading-relaxed text-cream/55">
            La carrera oficial permanece cortada durante toda la jornada. Cruza solo por estos
            pasos habilitados y espera la indicación de los agentes o del personal de la
            hermandad.
          </p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {PASOS_PEATONES.map((punto) => (
            <Card key={punto.id} className="flex flex-col p-4">
              <div className="flex items-start gap-3">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-emerald-400/10 text-emerald-200 ring-1 ring-emerald-400/20">
                  <Footprints className="h-4 w-4" aria-hidden />
                </span>
                <div>
                  <p className="font-display text-lg leading-snug text-cream">{punto.nombre}</p>
                  <p className="mt-0.5 text-[0.6875rem] leading-relaxed text-cream/55">
                    {punto.descripcion.replace(/^paso de peatones\s*·?\s*/i, "")}
                  </p>
                </div>
              </div>
              <div className="mt-auto pt-3">
                <EnlaceMapa punto={punto} />
              </div>
            </Card>
          ))}
        </div>
      </section>

      <Card className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gold-400/10 text-gold-200 ring-1 ring-gold-400/20">
            <Accessibility className="h-5 w-5" aria-hidden />
          </span>
          <div>
            <p className="font-display text-lg text-cream">Rutas sin escalones</p>
            <p className="mt-1 max-w-xl text-xs leading-relaxed text-cream/60">
              El planificador usa el perfil de silla de ruedas de ORS o Valhalla y evita
              escalones, bordillos altos y pendientes fuertes cuando hay alternativa.
            </p>
          </div>
        </div>
        <Link href="/rutas?modo=silla-ruedas" className="btn-primary text-xs">
          <RouteIcon className="h-3.5 w-3.5" aria-hidden />
          Calcular ruta accesible
        </Link>
      </Card>
    </div>
  );
}
