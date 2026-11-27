import type { Metadata } from "next";
import Link from "next/link";
import {
  Accessibility,
  CalendarClock,
  Ear,
  HandHeart,
  MapPinned,
  Megaphone,
  Route as RouteIcon,
  ShieldCheck,
  Users,
  Volume2,
} from "lucide-react";
import { Badge, Card } from "@/components/ui";
import { PageHeader } from "@/components/ui/PageHeader";
import { EscucharPagina } from "@/components/accesibilidad/EscucharPagina";

export const metadata: Metadata = {
  title: "La Semana Santa en lectura fácil",
  description:
    "Explicación breve y clara de la Semana Santa de Jerez: qué es, qué se puede ver, cómo verla sin agobios, palabras difíciles y qué hacer si te pierdes.",
};

const PALABRAS = [
  {
    palabra: "Cofradía",
    explicacion: "Un grupo de personas que organiza una procesión durante la Semana Santa.",
  },
  {
    palabra: "Cortejo",
    explicacion: "Todas las personas y pasos que van juntos en una procesión.",
  },
  {
    palabra: "Paso",
    explicacion: "La imagen religiosa que se lleva en andas por la calle.",
  },
  {
    palabra: "Nazareno",
    explicacion: "Persona que va en el cortejo con túnica y capirote.",
  },
  {
    palabra: "Palio",
    explicacion: "Tejido bordado que cubre el paso de la Virgen.",
  },
  {
    palabra: "Carrera oficial",
    explicacion: "El recorrido obligatorio por Plaza Aladro, Asunción y la Catedral.",
  },
  {
    palabra: "Encierro",
    explicacion: "Momento en el que el paso vuelve a su templo y termina la procesión.",
  },
  {
    palabra: "Saeta",
    explicacion: "Canción corta que alguien canta desde un balcón o la calle.",
  },
];

const PASOS = [
  "Mira el mapa o la app para saber qué cofradía pasa cerca de ti.",
  "Llega con tiempo. Las calles se llenan y los cortes cambian.",
  "Quédate en la acera. No cruces delante de un paso ni de una banda.",
  "Si hay mucha gente, busca una calle paralela y camina despacio.",
  "Si vas con niños o con alguien que se agobia, acuerda un punto de encuentro.",
];

export default function FacilPage() {
  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Lectura fácil · Lenguaje claro"
        title="La Semana Santa, explicada fácil"
        description="Frases cortas para entender qué pasa en Jerez durante la Semana Santa, cómo verla con tranquilidad y qué hacer si te pierdes o te agobias."
        actions={
          <div className="flex flex-wrap items-start gap-2">
            <EscucharPagina />
            <Link href="/accesible#ajustes-lectura" className="btn-outline text-xs">
              <Accessibility className="h-3.5 w-3.5" aria-hidden />
              Texto grande y contraste
            </Link>
          </div>
        }
      />

      <div id="lectura-facil" className="space-y-8">
        <Card className="border-gold-400/25 bg-gold-400/[0.05] p-5">
          <p className="eyebrow">En cinco pasos</p>
          <h2 className="mt-1 font-display text-2xl text-cream">Para ver la Semana Santa</h2>
          <ol className="mt-3 space-y-2.5">
            {PASOS.map((paso, indice) => (
              <li key={paso} className="flex items-start gap-3 text-base leading-relaxed text-cream/85">
                <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-gold-400/20 text-xs font-bold text-gold-200">
                  {indice + 1}
                </span>
                <span>{paso}</span>
              </li>
            ))}
          </ol>
        </Card>

        <section aria-labelledby="que-es" className="space-y-3">
          <h2 id="que-es" className="font-display text-2xl text-cream">
            ¿Qué es la Semana Santa?
          </h2>
          <div className="space-y-3 text-base leading-relaxed text-cream/75">
            <p>
              Es una semana muy importante en Jerez. Muchas personas salen a la calle para ver
              procesiones.
            </p>
            <p>
              En Jerez hay <strong className="text-cream">46 cofradías</strong>. Cada cofradía sale
              de su templo un día concreto. Camina por las calles y vuelve a su templo.
            </p>
            <p>
              Algunas procesiones son por la tarde. Otras son de noche o de madrugada. La más
              conocida es la madrugada del Jueves al Viernes Santo.
            </p>
          </div>
        </section>

        <section aria-labelledby="que-ver" className="space-y-3">
          <h2 id="que-ver" className="font-display text-2xl text-cream">
            ¿Qué puedes ver?
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <Card className="p-4">
              <p className="flex items-center gap-2 font-semibold text-cream">
                <Users className="h-4 w-4 text-gold-300" aria-hidden />
                Nazarenos
              </p>
              <p className="mt-1 text-sm leading-relaxed text-cream/65">
                Van en fila, con túnica y capirote. Algunos llevan velas o cruces.
              </p>
            </Card>
            <Card className="p-4">
              <p className="flex items-center gap-2 font-semibold text-cream">
                <CalendarClock className="h-4 w-4 text-gold-300" aria-hidden />
                Pasos
              </p>
              <p className="mt-1 text-sm leading-relaxed text-cream/65">
                Son las imágenes religiosas. Unos representan a Jesús y otros a la Virgen.
              </p>
            </Card>
            <Card className="p-4">
              <p className="flex items-center gap-2 font-semibold text-cream">
                <Volume2 className="h-4 w-4 text-gold-300" aria-hidden />
                Bandas y saetas
              </p>
              <p className="mt-1 text-sm leading-relaxed text-cream/65">
                Las bandas tocan música. A veces alguien canta una saeta desde un balcón. Cuando
                pasa, la calle se queda en silencio.
              </p>
            </Card>
            <Card className="p-4">
              <p className="flex items-center gap-2 font-semibold text-cream">
                <HandHeart className="h-4 w-4 text-gold-300" aria-hidden />
                Devoción
              </p>
              <p className="mt-1 text-sm leading-relaxed text-cream/65">
                Muchas personas acompañan a su cofradía por fe, por tradición o por familia.
                Respeta su momento.
              </p>
            </Card>
          </div>
        </section>

        <section aria-labelledby="sin-agobios" className="space-y-3">
          <h2 id="sin-agobios" className="font-display text-2xl text-cream">
            Cómo verla sin agobios
          </h2>
          <ul className="space-y-2.5 text-base leading-relaxed text-cream/75">
            <li className="flex gap-2">
              <ShieldCheck className="mt-1 h-4 w-4 shrink-0 text-emerald-300" aria-hidden />
              <span>Haz caso a la Policía Local y a los voluntarios.</span>
            </li>
            <li className="flex gap-2">
              <ShieldCheck className="mt-1 h-4 w-4 shrink-0 text-emerald-300" aria-hidden />
              <span>No cruces la calle cuando viene un paso o una banda.</span>
            </li>
            <li className="flex gap-2">
              <ShieldCheck className="mt-1 h-4 w-4 shrink-0 text-emerald-300" aria-hidden />
              <span>Lleva agua, calzado cómodo y, si te molesta el ruido, tapones.</span>
            </li>
            <li className="flex gap-2">
              <ShieldCheck className="mt-1 h-4 w-4 shrink-0 text-emerald-300" aria-hidden />
              <span>Si vas con niños, escríbeles tu teléfono en la mano o llévales una pulsera.</span>
            </li>
            <li className="flex gap-2">
              <ShieldCheck className="mt-1 h-4 w-4 shrink-0 text-emerald-300" aria-hidden />
              <span>Si te agobias, sal de la zona principal y busca una calle más tranquila.</span>
            </li>
          </ul>
        </section>

        <section aria-labelledby="palabras" className="space-y-3">
          <h2 id="palabras" className="font-display text-2xl text-cream">
            Palabras difíciles
          </h2>
          <dl className="grid gap-3 sm:grid-cols-2">
            {PALABRAS.map((entrada) => (
              <Card key={entrada.palabra} className="p-4">
                <dt className="font-semibold text-cream">{entrada.palabra}</dt>
                <dd className="mt-1 text-sm leading-relaxed text-cream/65">
                  {entrada.explicacion}
                </dd>
              </Card>
            ))}
          </dl>
        </section>

        <section aria-labelledby="perdido" className="space-y-3">
          <h2 id="perdido" className="font-display text-2xl text-cream">
            Si te pierdes o te agobias
          </h2>
          <div className="space-y-3 text-base leading-relaxed text-cream/75">
            <p>
              <strong className="text-cream">No te muevas del sitio.</strong> Es más fácil que te
              encuentren si te quedas quieto en un lugar conocido.
            </p>
            <p>
              Busca a un agente de la Policía Local, a Protección Civil o a una persona que esté
              atendiendo una puerta. Diles tu nombre y a quién buscas.
            </p>
            <p>
              Si te agobias, respira despacio. Camina hacia una calle con menos gente. Puedes usar
              el mapa de la app para salir de la zona más llena.
            </p>
          </div>
        </section>

        <section aria-labelledby="accesibilidad" className="space-y-3">
          <h2 id="accesibilidad" className="font-display text-2xl text-cream">
            Si tienes dificultades para moverte
          </h2>
          <div className="space-y-3 text-base leading-relaxed text-cream/75">
            <p>
              Hay zonas reservadas para personas con movilidad reducida, plazas de aparcamiento
              adaptadas y aseos con cabina PMR. También hay rutas para silla de ruedas.
            </p>
            <div className="flex flex-wrap gap-2">
              <Link href="/accesible" className="btn-outline text-xs">
                <Accessibility className="h-3.5 w-3.5" aria-hidden />
                Zonas y plazas PMR
              </Link>
              <Link href="/rutas?modo=silla-ruedas" className="btn-outline text-xs">
                <RouteIcon className="h-3.5 w-3.5" aria-hidden />
                Ruta en silla de ruedas
              </Link>
            </div>
          </div>
        </section>

        <section aria-labelledby="app" className="space-y-3">
          <h2 id="app" className="font-display text-2xl text-cream">
            La app te ayuda
          </h2>
          <div className="grid gap-3 sm:grid-cols-3">
            <Card className="p-4">
              <p className="flex items-center gap-2 font-semibold text-cream">
                <MapPinned className="h-4 w-4 text-gold-300" aria-hidden />
                Mapa en vivo
              </p>
              <p className="mt-1 text-sm leading-relaxed text-cream/65">
                Mira dónde está cada cofradía y qué calles están cortadas.
              </p>
              <Link href="/mapa" className="mt-2 inline-block text-xs font-medium text-gold-300">
                Abrir el mapa
              </Link>
            </Card>
            <Card className="p-4">
              <p className="flex items-center gap-2 font-semibold text-cream">
                <Megaphone className="h-4 w-4 text-gold-300" aria-hidden />
                Cerca de ti
              </p>
              <p className="mt-1 text-sm leading-relaxed text-cream/65">
                Ordena las cofradías por distancia sin enviar tu ubicación.
              </p>
              <Link href="/cerca" className="mt-2 inline-block text-xs font-medium text-gold-300">
                Ver qué tengo cerca
              </Link>
            </Card>
            <Card className="p-4">
              <p className="flex items-center gap-2 font-semibold text-cream">
                <Ear className="h-4 w-4 text-gold-300" aria-hidden />
                Avisos
              </p>
              <p className="mt-1 text-sm leading-relaxed text-cream/65">
                Guarda tus cofradías y recibe avisos antes de que salgan.
              </p>
              <Link href="/plan" className="mt-2 inline-block text-xs font-medium text-gold-300">
                Crear mi plan
              </Link>
            </Card>
          </div>
        </section>
      </div>

      <p className="flex items-center gap-2 text-xs text-cream/45">
        <Badge tone="outline">Lectura fácil</Badge>
        Texto pensado para ser claro. Si algo no se entiende, puedes escucharlo o pedir ayuda en la
        calle.
      </p>
    </div>
  );
}
