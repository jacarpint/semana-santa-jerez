import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Backpack,
  Bell,
  Droplets,
  MapPinned,
  Music,
  Route as RouteIcon,
  ShieldAlert,
  Smile,
  Users,
} from "lucide-react";
import { Badge, Card } from "@/components/ui";
import { PageHeader } from "@/components/ui/PageHeader";
import { PuntoEncuentro } from "@/components/familia/PuntoEncuentro";
import { QuizCortejo } from "@/components/familia/QuizCortejo";
import { getPoint, getPuntoRecomendado } from "@/lib/data/places";

export const metadata: Metadata = {
  title: "La Semana Santa para peques",
  description:
    "Guía familiar de la Semana Santa de Jerez: quién es quién en un cortejo, un juego de verdadero o falso, puntos tranquilos y consejos para ir con niños.",
};

const CORTEJO = [
  {
    emoji: "✝️",
    nombre: "Cruz de guía",
    texto: "Abre el cortejo. Detrás empiezan los nazarenos y, más atrás, los pasos.",
  },
  {
    emoji: "🕯️",
    nombre: "Nazarenos",
    texto: "Llevan cirios, capirote y túnica con los colores de su hermandad.",
  },
  {
    emoji: "💪",
    nombre: "Costaleros",
    texto: "Van debajo del paso, en la trabajadera, y lo llevan a hombros.",
  },
  {
    emoji: "🗣️",
    nombre: "Capataz",
    texto: "Guía a los costaleros con la voz y la campana para que el paso camine al mismo ritmo.",
  },
  {
    emoji: "🎺",
    nombre: "Banda",
    texto: "Acompaña al paso con marchas. Suele ir detrás de él, no delante de la cruz.",
  },
  {
    emoji: "🌸",
    nombre: "Paso",
    texto: "Es la imagen religiosa con flores, candelería y respiraderos. No se toca.",
  },
  {
    emoji: "🎶",
    nombre: "Saeta",
    texto: "Un cante que alguien lanza desde un balcón o la calle. Todos se callan para escucharlo.",
  },
];

const PUNTOS_TRANQUILOS = ["r-arroyo", "r-belen", "r-porvera"].map((id) => {
  const recomendado = getPuntoRecomendado(id);
  return { recomendado, punto: getPoint(recomendado.pointId) };
});

/**
 * Sitios céntricos y fáciles de explicar para quedar en familia. Son ids de
 * `POINTS` porque el mapa los entiende tal cual (`/mapa?point=<id>`).
 */
const PUNTOS_ENCUENTRO = [
  "p-arenal",
  "p-yerba",
  "p-catedral",
  "p-alameda",
  "p-mamelon",
  "p-larga",
].map((id) => {
  const punto = getPoint(id);
  return { id: punto.id, nombre: punto.nombre };
});

const CONSEJOS = [
  {
    icono: Droplets,
    titulo: "Agua y calzado",
    texto: "Lleva agua, gorra y calzado cómodo. Las aceras del centro son estrechas y se camina mucho.",
  },
  {
    icono: Users,
    titulo: "Punto de encuentro",
    texto: "Acuerda una plaza, una fuente o una esquina concreta por si os separáis entre la gente.",
  },
  {
    icono: Bell,
    titulo: "Oídos sensibles",
    texto: "Las bandas y los cohetes pueden asustar. Busca un lateral con algo de distancia y avisa antes.",
  },
  {
    icono: ShieldAlert,
    titulo: "Si os separáis",
    texto: "Busca a un agente de la Policía Local o a un nazareno y llama al 112. Lleva el móvil cargado.",
  },
  {
    icono: MapPinned,
    titulo: "Mejor de día",
    texto: "Los tramos de barrio y las primeras horas de la tarde suelen ser más tranquilos que la carrera oficial.",
  },
  {
    icono: Backpack,
    titulo: "Un plan corto",
    texto: "No hace falta verlo todo. Una hora, un paso y una merienda puede ser el mejor recuerdo.",
  },
];

export default function FamiliaPage() {
  return (
    <div className="space-y-10">
      <PageHeader
        eyebrow="Guía familiar · Semana Santa de Jerez"
        title="La Semana Santa para peques"
        description="Quién va en un cortejo, por qué la gente se calla cuando suena una saeta y cómo disfrutar con niños sin agobios. Con un juego para aprender y puntos tranquilos para ver pasar los pasos."
        actions={
          <>
            <Badge tone="gold">Para familias</Badge>
            <Link href="/rutas/tematicas" className="btn-outline">
              <RouteIcon className="h-4 w-4" aria-hidden />
              Rutas tranquilas
            </Link>
          </>
        }
      />

      <section aria-labelledby="quien-es-quien" className="space-y-4">
        <div>
          <h2 id="quien-es-quien" className="font-display text-2xl text-cream">
            ¿Quién es quién en el cortejo?
          </h2>
          <p className="mt-1 max-w-3xl text-sm leading-relaxed text-cream/55">
            Un cortejo es como una fila muy larga que va de la cruz de guía al último paso. Estos
            son los nombres que más vas a escuchar.
          </p>
        </div>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {CORTEJO.map((item) => (
            <li key={item.nombre} className="card flex gap-3 p-4">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/[0.05] text-xl ring-1 ring-white/10" aria-hidden>
                {item.emoji}
              </span>
              <div>
                <p className="font-display text-lg text-cream">{item.nombre}</p>
                <p className="mt-0.5 text-xs leading-relaxed text-cream/60">{item.texto}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="juego" className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,28rem)] lg:items-start">
        <div>
          <h2 id="juego" className="font-display text-2xl text-cream">
            Juego: ¿verdadero o falso?
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-cream/55">
            Seis preguntas para aprender cómo funciona un cortejo. Cada respuesta se explica, así
            que también sirve para jugar en familia o en clase.
          </p>
          <ul className="mt-3 space-y-2 text-xs leading-relaxed text-cream/60">
            <li>· La cruz de guía abre el cortejo.</li>
            <li>· Los costaleros van debajo del paso.</li>
            <li>· La banda suele ir detrás del paso.</li>
            <li>· Las saetas se cantan desde balcones y la calle.</li>
          </ul>
          <Link href="/guia" className="btn-ghost mt-4 text-xs">
            Ver el glosario completo
            <ArrowRight className="h-3.5 w-3.5" aria-hidden />
          </Link>
        </div>
        <QuizCortejo />
      </section>

      <section aria-labelledby="puntos-tranquilos" className="space-y-4">
        <div>
          <h2 id="puntos-tranquilos" className="font-display text-2xl text-cream">
            Puntos tranquilos para ver pasar el paso
          </h2>
          <p className="mt-1 max-w-3xl text-sm leading-relaxed text-cream/55">
            Sitios con menos aglomeración según el catálogo editorial. No son plazas reservadas ni
            están garantizados: comprueba el corte y la hora antes de ir.
          </p>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          {PUNTOS_TRANQUILOS.map(({ recomendado, punto }) => (
            <Card key={punto.id} className="flex flex-col p-4">
              <p className="font-display text-lg text-cream">{punto.nombre}</p>
              <p className="mt-1 text-xs leading-relaxed text-cream/60">{recomendado.porque}</p>
              <p className="mt-2 text-[0.6875rem] leading-relaxed text-cream/50">
                {recomendado.consejo}
              </p>
              <Link
                href={`/mapa?point=${punto.id}`}
                className="mt-auto inline-flex items-center gap-1 pt-3 text-[0.6875rem] font-medium text-gold-300 hover:text-gold-200"
              >
                <MapPinned className="h-3 w-3" aria-hidden />
                Ver en el mapa
              </Link>
            </Card>
          ))}
        </div>
      </section>

      <section aria-labelledby="punto-encuentro" className="space-y-4">
        <div>
          <h2 id="punto-encuentro" className="font-display text-2xl text-cream">
            Punto de encuentro
          </h2>
          <p className="mt-1 max-w-3xl text-sm leading-relaxed text-cream/60">
            Acordad un sitio concreto y una hora antes de salir y compartid el enlace: si os
            separáis entre la gente, los dos llevaréis el mismo punto y la misma hora en el móvil.
          </p>
        </div>
        <PuntoEncuentro puntos={PUNTOS_ENCUENTRO} />
      </section>

      <section aria-labelledby="consejos" className="space-y-4">
        <div>
          <h2 id="consejos" className="font-display text-2xl text-cream">
            Consejos para ir con niños
          </h2>
          <p className="mt-1 max-w-3xl text-sm leading-relaxed text-cream/55">
            La Semana Santa es una fiesta de calle: con un poco de plan se disfruta mucho más.
          </p>
        </div>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {CONSEJOS.map((consejo) => (
            <li key={consejo.titulo} className="card p-4">
              <consejo.icono className="h-5 w-5 text-gold-300" aria-hidden />
              <p className="mt-2 font-display text-lg text-cream">{consejo.titulo}</p>
              <p className="mt-1 text-xs leading-relaxed text-cream/60">{consejo.texto}</p>
            </li>
          ))}
        </ul>
      </section>

      <Card className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gold-400/10 text-gold-200 ring-1 ring-gold-400/20">
            <Smile className="h-5 w-5" aria-hidden />
          </span>
          <div>
            <p className="font-display text-lg text-cream">¿Preparando la salida?</p>
            <p className="mt-1 text-xs leading-relaxed text-cream/60">
              Abre el mapa en vivo para ver qué cofradía está en la calle y calcula una ruta sin
              cortes hasta un punto tranquilo.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/mapa" className="btn-outline text-xs">
            <MapPinned className="h-3.5 w-3.5" aria-hidden />
            Mapa en vivo
          </Link>
          <Link href="/rutas" className="btn-outline text-xs">
            <Music className="h-3.5 w-3.5" aria-hidden />
            Planificador
          </Link>
        </div>
      </Card>
    </div>
  );
}
