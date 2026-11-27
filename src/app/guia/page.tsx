import type { Metadata } from "next";
import Link from "next/link";
import {
  Accessibility,
  ArrowRight,
  Backpack,
  Boxes,
  Bus,
  Car,
  CarTaxiFront,
  Church,
  ChevronDown,
  Clock3,
  CloudRain,
  Cross,
  Footprints,
  HeartHandshake,
  Home,
  Info,
  KeyRound,
  Landmark,
  MapPin,
  Phone,
  ShieldAlert,
  Sparkles,
  SquareParking,
  Thermometer,
  TrainFront,
  Users,
  VolumeX,
  Wind,
  type LucideIcon,
} from "lucide-react";
import { getWeather } from "@/lib/weather";
import { getCofradiasRuntime } from "@/lib/data/runtime";
import { getPoint, getPointsByTipo, PUNTOS_RECOMENDADOS } from "@/lib/data/places";
import { PageHeader } from "@/components/ui/PageHeader";
import { Badge, Card, DemoNotice, Disclosure, SectionTitle } from "@/components/ui";
import { PuntosGrid, type PuntoGuia } from "@/components/guia/PuntosGrid";
import { WeatherPanel } from "@/components/guia/WeatherPanel";
import { cofradiasDePunto } from "@/components/cofradias/puntos";

export const metadata: Metadata = {
  title: "Guía práctica de la Semana Santa",
  description:
    "Cómo llegar, dónde aparcar, puntos recomendados para ver las cofradías, consejos de calle, glosario cofrade, el tiempo en Jerez, accesibilidad y cómo usar la vista 3D del mapa.",
};

export const dynamic = "force-dynamic";

const SECCIONES = [
  { id: "llegar", label: "Cómo llegar" },
  { id: "puntos", label: "Puntos recomendados" },
  { id: "consejos", label: "Consejos" },
  { id: "glosario", label: "Glosario" },
  { id: "tiempo", label: "El tiempo" },
  { id: "accesibilidad", label: "Accesibilidad" },
  { id: "vista-3d", label: "Vista 3D" },
] as const;

const ICONO_SERVICIO: Record<string, LucideIcon> = {
  SquareParking,
  CarTaxiFront,
  Cross,
};

const GLOSARIO: { termino: string; definicion: string }[] = [
  {
    termino: "Hermandad / cofradía",
    definicion:
      "Asociación de fieles que da culto a sus titulares y organiza la salida procesional. En la calle se habla de «la cofradía» para referirse a la corporación que procesiona.",
  },
  {
    termino: "Nazareno",
    definicion:
      "Penitente que desfila en el cortejo con túnica y capirote. Su número y su orden son parte de la identidad de cada hermandad.",
  },
  {
    termino: "Capirote",
    definicion:
      "Capucha cónica de tela que cubre la cabeza y el rostro del nazareno. No es un disfraz: es una seña de anonimato penitencial.",
  },
  {
    termino: "Túnica",
    definicion:
      "Hábito del nazareno, con los colores de la hermandad. En Jerez conviven túnicas blancas, moradas, verdes, granates y negras.",
  },
  {
    termino: "Cirio",
    definicion:
      "Vela de cera que porta el nazareno. La suma de miles de cirios es la que dibuja la estética de la noche cofrade.",
  },
  {
    termino: "Costalero",
    definicion:
      "Persona que lleva el paso sobre sus hombros, bajo la trabajadera. Su trabajo se mide en pasos cortos y en silencio.",
  },
  {
    termino: "Trabajadera",
    definicion:
      "Estructura de madera que sostiene el paso y se apoya en los costaleros. Marca el ritmo y permite mecer la imagen.",
  },
  {
    termino: "Paso",
    definicion:
      "Plataforma sobre la que se procesiona una imagen. Puede ser de cristo, de misterio o de palio, según lo que represente.",
  },
  {
    termino: "Palio",
    definicion:
      "Toldo de terciopelo bordado que cubre a la Virgen en su paso, sostenido por varales y con candelería delante.",
  },
  {
    termino: "Carrera oficial",
    definicion:
      "Itinerario común que recorren las cofradías ante las autoridades y la Catedral. En Jerez transcurre entre la Plaza Aladro y la Catedral, con paso por la Plaza de la Asunción.",
  },
  {
    termino: "Estación de penitencia",
    definicion:
      "Entrada del cortejo en la carrera oficial y visita a la Catedral. Es el momento culminante y el más solemne de la jornada. La cruz de guía abre el cortejo y el último paso lo cierra.",
  },
  {
    termino: "Salida y encierro",
    definicion:
      "Los dos extremos del recorrido: cuando la cruz de guía abandona el templo y cuando el último paso vuelve a él. El encierro suele reunir a los vecinos del barrio.",
  },
  {
    termino: "Cabeza y cola del cortejo",
    definicion:
      "La cabeza es el primer tramo del desfile; la cola, el último. Entre una y otra puede haber varios minutos de diferencia.",
  },
  {
    termino: "Saeta",
    definicion:
      "Cante flamenco de devoción que se entona desde un balcón o la calle al paso de una imagen. Se escucha en silencio y se aplaude al terminar.",
  },
  {
    termino: "Levantá",
    definicion:
      "Palo de costaleros que levanta el paso del suelo para iniciar la marcha. Se anuncia con una llamada y responde toda la cuadrilla.",
  },
  {
    termino: "Revirá",
    definicion:
      "Giro del paso en una esquina, coordinado por la cuadrilla de costaleros. Los giros más cerrados son los más aplaudidos.",
  },
  {
    termino: "Cruz de guía",
    definicion:
      "Cruz que abre el cortejo y guía a los nazarenos. Detrás de ella van el estandarte y las insignias de la hermandad.",
  },
  {
    termino: "Exorno floral",
    definicion:
      "Conjunto de flores que adorna el paso. Cambia cada año y suele incluir claveles, rosas, lirios o azahar según la advocación.",
  },
  {
    termino: "Palco y abono",
    definicion:
      "Asiento de pago en la carrera oficial. Las aceras y calles laterales son de acceso libre, pero se cortan al paso de cada cortejo.",
  },
];

const CONSEJOS: { icono: LucideIcon; titulo: string; texto: string }[] = [
  {
    icono: VolumeX,
    titulo: "Respeta el silencio",
    texto:
      "Durante la saeta y la estación de penitencia, el silencio forma parte del acto. Baja el volumen del móvil, evita conversaciones altas y no grabes con flash.",
  },
  {
    icono: Footprints,
    titulo: "No cruces el cortejo",
    texto:
      "Nunca cruces entre el paso y la banda ni entre dos tramos de nazarenos: rompes la formación y puedes provocar un accidente. Espera a que pase la cola.",
  },
  {
    icono: Users,
    titulo: "Con niños, mejor en calles amplias",
    texto:
      "Plazas como el Mamelón, la Alameda o el Arroyo tienen espacio para ver de cerca y retirarse si el pequeño se cansa. Los hombros no son una grada segura.",
  },
  {
    icono: Home,
    titulo: "Cuida las aceras y los portales",
    texto:
      "Las aceras son para el público, pero los portales son casas particulares. No los uses como baño ni dejes basura: la Semana Santa también se vive con civismo.",
  },
  {
    icono: ShieldAlert,
    titulo: "Aglomeraciones y seguridad",
    texto:
      "Si la gente empuja, no camines a contracorriente: busca una salida lateral y sigue las indicaciones de Protección Civil. En caso de emergencia, llama al 112.",
  },
  {
    icono: Backpack,
    titulo: "Qué llevar en la mochila",
    texto:
      "Calzado cómodo, agua, una capa de abrigo para la madrugada, batería externa y algo de efectivo para los bares pequeños. La noche se alarga más de lo que parece.",
  },
  {
    icono: HeartHandshake,
    titulo: "Respeta el trabajo de la hermandad",
    texto:
      "No toques el paso, la trabajadera ni el exorno floral. Los costaleros y nazarenos llevan horas de pie y el cortejo necesita espacio para maniobrar.",
  },
  {
    icono: Car,
    titulo: "Aparca lejos y camina",
    texto:
      "El centro se cierra al tráfico durante las horas punta. Los aparcamientos de la Alameda y de los Casinos son la opción más cómoda para luego bajar andando.",
  },
];

const ACCESIBILIDAD: { icono: LucideIcon; titulo: string; texto: string }[] = [
  {
    icono: Accessibility,
    titulo: "Rutas sin escalones",
    texto:
      "El casco histórico tiene aceras estrechas y algunas cuestas. Calcula un itinerario peatonal o en silla de ruedas que evite escalones y calles cortadas.",
  },
  {
    icono: MapPin,
    titulo: "Puntos con espacio",
    texto:
      "Las plazas del Mamelón, la Alameda y el Arroyo permiten colocarse con margen y retirarse sin atravesar aglomeraciones. Evita la Cuesta de la Encarnación en horas punta.",
  },
  {
    icono: Clock3,
    titulo: "Llega antes de los cortes",
    texto:
      "Las calles se cortan al paso de cada cortejo. Si vas con silla de ruedas o carrito, llega antes de la hora de salida y elige una posición con salida lateral.",
  },
  {
    icono: Phone,
    titulo: "Acompañamiento y emergencias",
    texto:
      "Si necesitas ayuda, el teléfono de emergencias es el 112. Los puntos de asistencia sanitaria del dispositivo municipal se marcan en el mapa como servicios.",
  },
];

const FAQS: { pregunta: string; respuesta: string }[] = [
  {
    pregunta: "¿Los horarios y recorridos son oficiales?",
    respuesta:
      "No. Esta app es una demostración ciudadana: los horarios, los recorridos, las cifras y los textos son datos de ejemplo inspirados en la Semana Santa de Jerez. Antes de usar la información en la calle, consulta al Consejo Local de Hermandades y Cofradías.",
  },
  {
    pregunta: "¿Cómo sé si una cofradía está en la calle ahora mismo?",
    respuesta:
      "Cada ficha y cada tarjeta muestran un chip de estado que se calcula con el reloj de la aplicación. Puedes adelantar o atrasar el reloj desde el panel de tiempo para recorrer toda la semana; en modo real se usa la hora del dispositivo.",
  },
  {
    pregunta: "¿Puedo ver la carrera oficial sin entrada?",
    respuesta:
      "Las sillas y palcos de la carrera oficial se adquieren a través de los canales del Consejo Local. Las aceras y calles laterales son de acceso libre, pero se cortan al paso de cada cortejo y se llenan pronto: llega con antelación.",
  },
  {
    pregunta: "¿Qué pasa si llueve?",
    respuesta:
      "La decisión de suspender, recortar o retrasar una salida corresponde a cada hermandad. La app muestra el tiempo con Open-Meteo a modo orientativo; los avisos oficiales mandan siempre.",
  },
  {
    pregunta: "¿Hay aseos públicos durante la Semana Santa?",
    respuesta:
      "No hay una red garantizada de aseos públicos en el centro. Lo habitual es usar los servicios de bares y establecimientos consumiendo, o esperar a los puntos con más oferta hostelera.",
  },
  {
    pregunta: "¿Cómo activo la vista 3D del mapa?",
    respuesta:
      "Abre el mapa en vivo, pulsa el botón «3D» junto a «Capas» y verás los edificios reales de Jerez con nazarenos y pasos en tres dimensiones. No hace falta clave ni cuenta; los tres pasos están en la sección «Vista 3D» de esta guía.",
  },
];

export default async function GuiaPage() {
  const weather = await getWeather();
  const cofradias = await getCofradiasRuntime();
  const servicios = getPointsByTipo("servicio");

  const puntos: PuntoGuia[] = PUNTOS_RECOMENDADOS.map((recomendado) => ({
    recomendado,
    punto: getPoint(recomendado.pointId),
    cofradias: cofradiasDePunto(recomendado, cofradias).map((cofradia) => ({
      slug: cofradia.slug,
      nombreCorto: cofradia.nombreCorto,
    })),
  }));

  const lluvia = weather.lluviaProb;
  const frio = weather.temperatura <= 12;
  const calor = weather.temperatura >= 28;
  const vientoFuerte = weather.viento >= 30;

  return (
    <div className="space-y-12">
      <PageHeader
        eyebrow="Información práctica · Semana Santa de Jerez"
        title="La guía para vivir la Semana Santa en la calle"
        description="Cómo moverte, dónde colocarte, qué significa cada palabra y cómo prepararte para una noche larga. Una guía pensada para el móvil, con datos de demostración claramente señalados."
        actions={
          <>
            <Link href="/cofradias" className="btn-outline">
              <Church className="h-4 w-4" aria-hidden />
              Hermandades
            </Link>
            <Link href="/plan" className="btn-outline">
              Mi plan <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </>
        }
      />

      <nav
        aria-label="Secciones de la guía"
        className="sticky top-16 z-20 -mx-4 border-y border-white/[0.07] bg-night-950/85 px-4 py-2.5 backdrop-blur-xl sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8"
      >
        <ul className="scroll-x">
          {SECCIONES.filter((seccion) => ["puntos", "consejos", "glosario"].includes(seccion.id)).map((seccion) => (
            <li key={seccion.id} className="shrink-0">
              <Link
                href={`#${seccion.id}`}
                className="inline-block rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs text-cream/65 transition hover:border-gold-400/40 hover:text-gold-200"
              >
                {seccion.label}
              </Link>
            </li>
          ))}
        </ul>
        <details className="group mt-2">
          <summary className="focus-ring inline-flex cursor-pointer list-none items-center gap-1 text-[0.6875rem] text-cream/50 transition hover:text-cream [&::-webkit-details-marker]:hidden">
            Todas las secciones
            <ChevronDown className="h-3 w-3 transition group-open:rotate-180" aria-hidden />
          </summary>
          <ul className="scroll-x mt-2">
            {SECCIONES.map((seccion) => (
              <li key={seccion.id} className="shrink-0">
                <Link
                  href={`#${seccion.id}`}
                  className="inline-block rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs text-cream/65 transition hover:border-gold-400/40 hover:text-gold-200"
                >
                  {seccion.label}
                </Link>
              </li>
            ))}
          </ul>
        </details>
      </nav>

      <DemoNotice />

      {/* ---------------------------------------------------------------- */}
      {/* Llegar y aparcar                                                 */}
      {/* ---------------------------------------------------------------- */}
      <section id="llegar" className="scroll-mt-32">
        <SectionTitle
          eyebrow="Cómo llegar"
          title="Llegar al centro sin sorpresas"
          description="El casco histórico se recorre a pie y durante la carrera oficial se corta al tráfico. Estas son las opciones más prácticas, con los aparcamientos y servicios marcados de demostración."
        />

        <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[
            {
              icono: Footprints,
              titulo: "A pie",
              texto:
                "La carrera oficial va de Plaza Aladro a la Catedral y se recorre en unos 15 minutos. Caminar es la forma más rápida de moverse entre puntos.",
            },
            {
              icono: Car,
              titulo: "En coche",
              texto:
                "Los aparcamientos del centro se completan a media tarde. La Alameda Cristina y la rotonda de los Casinos son las entradas naturales al centro.",
            },
            {
              icono: Bus,
              titulo: "Bus urbano y taxi",
              texto:
                "Los autobuses urbanos y la parada de taxi del Arenal acercan al centro. Los taxis no pueden entrar en las calles cortadas: dejan en el perímetro.",
            },
            {
              icono: TrainFront,
              titulo: "En tren",
              texto:
                "La estación de Jerez queda a unos 20 minutos andando del Arenal. Es una alternativa cómoda si vienes desde otra localidad.",
            },
          ].map((opcion) => (
            <article key={opcion.titulo} className="card p-5">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/[0.05] text-gold-300 ring-1 ring-white/10">
                <opcion.icono className="h-5 w-5" aria-hidden />
              </span>
              <h3 className="mt-3 font-display text-xl text-cream">{opcion.titulo}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-cream/55">{opcion.texto}</p>
            </article>
          ))}
        </div>

        <div className="mt-6">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <h3 className="font-display text-2xl text-cream">Aparcamientos y servicios</h3>
            <Badge tone="outline">Ubicaciones de demostración</Badge>
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {servicios.map((servicio) => {
              const Icono = (servicio.icono && ICONO_SERVICIO[servicio.icono]) || Info;
              return (
                <article key={servicio.id} className="card card-hover flex flex-col gap-2 p-4">
                  <div className="flex items-start gap-2.5">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-gold-400/10 text-gold-300">
                      <Icono className="h-4 w-4" aria-hidden />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-cream">{servicio.nombre}</p>
                      <p className="text-[0.625rem] uppercase tracking-[0.14em] text-cream/35">
                        Servicio
                      </p>
                    </div>
                  </div>
                  <p className="text-xs leading-relaxed text-cream/50">{servicio.descripcion}</p>
                  <Link
                    href={`/mapa?point=${servicio.id}`}
                    className="mt-auto inline-flex items-center gap-1 text-[0.6875rem] font-medium text-gold-300/85 transition hover:text-gold-200"
                  >
                    Ver en el mapa <ArrowRight className="h-3 w-3" aria-hidden />
                  </Link>
                </article>
              );
            })}
          </div>
        </div>

        <p className="mt-4 text-xs leading-relaxed text-cream/40">
          Los cortes de tráfico y las ubicaciones exactas los publica cada año el Ayuntamiento de
          Jerez. Aquí se muestran de forma orientativa para la demostración.
        </p>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* Puntos recomendados                                              */}
      {/* ---------------------------------------------------------------- */}
      <section id="puntos" className="scroll-mt-32">
        <SectionTitle
          eyebrow="Dónde colocarte"
          title="Puntos recomendados para ver el paso"
          description="Cada sitio tiene su carácter: la solemnidad de la Catedral, el bullicio del Arenal o el silencio de una plaza de barrio. Filtra por aforo y elige el tuyo."
        />
        <div className="mt-5">
          <PuntosGrid puntos={puntos} />
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4">
          <Landmark className="h-4 w-4 shrink-0 text-gold-300/70" aria-hidden />
          <p className="flex-1 text-xs leading-relaxed text-cream/50">
            En la carrera oficial, las sillas y palcos se compran al Consejo Local; las aceras son
            de acceso libre hasta que el cortejo llega. Consulta las condiciones oficiales antes de
            desplazarte.
          </p>
          <Link href="/mapa" className="btn-outline shrink-0">
            Abrir el mapa <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* Consejos                                                          */}
      {/* ---------------------------------------------------------------- */}
      <section id="consejos" className="scroll-mt-32">
        <SectionTitle
          eyebrow="En la calle"
          title="Consejos para disfrutar sin molestar"
          description="Ocho normas no escritas que hacen la Semana Santa más fácil para todos: para quien la vive y para quien la trabaja."
        />
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {CONSEJOS.map((consejo) => (
            <Card as="article" key={consejo.titulo}>
              <span className="grid h-9 w-9 place-items-center rounded-lg bg-white/[0.05] text-gold-300 ring-1 ring-white/10">
                <consejo.icono className="h-4 w-4" aria-hidden />
              </span>
              <h3 className="mt-3 font-display text-lg leading-tight text-cream">
                {consejo.titulo}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-cream/55">{consejo.texto}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* Glosario                                                         */}
      {/* ---------------------------------------------------------------- */}
      <section id="glosario" className="scroll-mt-32">
        <SectionTitle
          eyebrow="Vocabulario"
          title="Glosario cofrade"
          description="Las palabras que oirás en la calle, explicadas para quien llega por primera vez. Si es tu primera Semana Santa en Jerez, empieza por aquí."
        />
        <dl className="mt-5 grid gap-x-6 gap-y-1 md:grid-cols-2">
          {GLOSARIO.map((entrada) => (
            <div
              key={entrada.termino}
              className="border-b border-white/[0.06] py-3"
            >
              <dt className="font-display text-lg text-gold-200/90">{entrada.termino}</dt>
              <dd className="mt-1 text-sm leading-relaxed text-cream/55">
                {entrada.definicion}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* Tiempo                                                           */}
      {/* ---------------------------------------------------------------- */}
      <section id="tiempo" className="scroll-mt-32">
        <SectionTitle
          eyebrow="Meteorología"
          title="El tiempo en Jerez"
          description="La lluvia puede cambiar por completo la tarde. Consulta la previsión antes de salir y lleva capa de abrigo para la madrugada."
        />

        <div className="mt-5 grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
          <WeatherPanel weather={weather} />

          <div className="space-y-3">
            <article
              className={
                lluvia >= 40
                  ? "card border-red-400/25 bg-red-400/[0.06] p-5"
                  : "card p-5"
              }
            >
              <p className="flex items-center gap-2 font-display text-lg text-cream">
                <CloudRain className="h-4 w-4 text-gold-300" aria-hidden />
                Lluvia
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-cream/60">
                {lluvia >= 40
                  ? `Probabilidad alta (${lluvia} %). Si llueve, las hermandades pueden recortar o suspender la salida; sigue los avisos oficiales y no des por hecho el horario.`
                  : lluvia >= 15
                    ? `Hay posibilidad de llovizna (${lluvia} %). Lleva una capa impermeable ligera y revisa la previsión a lo largo del día.`
                    : `Sin lluvia prevista (${lluvia} %). Aun así, en abril el tiempo cambia rápido: consulta la previsión antes de salir.`}
              </p>
            </article>

            <article className="card p-5">
              <p className="flex items-center gap-2 font-display text-lg text-cream">
                <Thermometer className="h-4 w-4 text-gold-300" aria-hidden />
                Temperatura
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-cream/60">
                {frio
                  ? `Hace frío (${weather.temperatura}°). La madrugada se queda húmeda en las plazas: abrigo, bufanda y calzado cerrado.`
                  : calor
                    ? `Hace calor (${weather.temperatura}°). Hidrátate, busca sombra en las horas centrales y evita las aglomeraciones al sol.`
                    : `Temperatura suave (${weather.temperatura}°). Ideal para estar en la calle, pero lleva una capa de abrigo para cuando caiga la noche.`}
              </p>
            </article>

            <article className="card p-5">
              <p className="flex items-center gap-2 font-display text-lg text-cream">
                <Wind className="h-4 w-4 text-gold-300" aria-hidden />
                Viento
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-cream/60">
                {vientoFuerte
                  ? `Viento fuerte (${weather.viento} km/h). Asegura tus objetos y ten cuidado con las velas y el exorno floral de los pasos.`
                  : `Viento moderado (${weather.viento} km/h). Sin complicaciones previstas para los cortejos, aunque en las esquinas se nota.`}
              </p>
            </article>

            <p className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4 text-xs leading-relaxed text-cream/45">
              <Sparkles className="mr-1 inline h-3.5 w-3.5 text-gold-300/70" aria-hidden />
              La última palabra sobre una salida la tiene la hermandad. Esta previsión es
              orientativa y no sustituye a los avisos oficiales.
            </p>
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* Accesibilidad                                                    */}
      {/* ---------------------------------------------------------------- */}
      <section id="accesibilidad" className="scroll-mt-32">
        <SectionTitle
          eyebrow="Para todos"
          title="Accesibilidad y movilidad"
          description="La Semana Santa es multitudinaria, pero hay formas de verla con más comodidad. Rutas sin escalones, puntos amplios y consejos para moverse con silla de ruedas, carrito o acompañante."
        />
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {ACCESIBILIDAD.map((item) => (
            <article key={item.titulo} className="card p-5">
              <span className="grid h-9 w-9 place-items-center rounded-lg bg-white/[0.05] text-gold-300 ring-1 ring-white/10">
                <item.icono className="h-4 w-4" aria-hidden />
              </span>
              <h3 className="mt-3 font-display text-lg leading-tight text-cream">{item.titulo}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-cream/55">{item.texto}</p>
            </article>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Link href="/rutas?modo=silla-ruedas" className="btn-outline">
            <Accessibility className="h-4 w-4" aria-hidden />
            Planificar ruta accesible
          </Link>
          <Link href="/accesible" className="btn-outline">
            <Accessibility className="h-4 w-4" aria-hidden />
            Zonas PMR y aseos
          </Link>
          <Link href="/mapa" className="btn-ghost">
            Ver puntos en el mapa <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>
        <p className="mt-3 text-xs leading-relaxed text-cream/40">
          Los recorridos de la demostración pueden incluir escalones y pendientes. Comprueba el
          itinerario real y, si lo necesitas, pregunta a Protección Civil por las zonas reservadas.
        </p>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* Vista 3D unificada en /mapa                                      */}
      {/* ---------------------------------------------------------------- */}
      <section id="vista-3d" className="scroll-mt-32">
        {/* Ancla heredada: muchos enlaces antiguos siguen apuntando a #api-key. */}
        <span id="api-key" aria-hidden />
        <SectionTitle
          eyebrow="Vista 3D"
          title="El mapa y la ciudad 3D, en un solo sitio"
          description="El seguimiento en vivo y la vista 3D están juntos en /mapa. Los edificios son las huellas reales de OpenStreetMap servidas por OpenFreeMap: no hay caserío inventado ni hace falta ninguna clave."
        />

        <div className="mt-5 grid gap-5 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="card p-5">
            <ol className="space-y-5">
              <li className="flex gap-3">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-gold-400/15 text-sm font-semibold text-gold-200 ring-1 ring-gold-400/30">
                  1
                </span>
                <div>
                  <p className="font-medium text-cream">Abre el mapa en vivo</p>
                  <p className="mt-1 text-sm leading-relaxed text-cream/60">
                    En{" "}
                    <Link href="/mapa" className="font-medium text-gold-300 underline-offset-2 hover:underline">
                      /mapa
                    </Link>{" "}
                    ves los cortejos, los cortes y los puntos recomendados sobre el mismo mapa que
                    se usa para la vista 3D. Elige el día y la hora con la barra de tiempo.
                  </p>
                </div>
              </li>
              <li className="flex gap-3">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-gold-400/15 text-sm font-semibold text-gold-200 ring-1 ring-gold-400/30">
                  2
                </span>
                <div>
                  <p className="font-medium text-cream">Pulsa «3D»</p>
                  <p className="mt-1 text-sm leading-relaxed text-cream/60">
                    El botón «3D», junto a «Capas», levanta los edificios reales a su altura,
                    inclina la cámara y muestra nazarenos y pasos en tres dimensiones. Arrastra para
                    girar, usa el botón de orientar al norte si te pierdes y vuelve a pulsar «3D»
                    para volver al plano.
                  </p>
                </div>
              </li>
              <li className="flex gap-3">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-gold-400/15 text-sm font-semibold text-gold-200 ring-1 ring-gold-400/30">
                  3
                </span>
                <div>
                  <p className="font-medium text-cream">Elige la cartografía</p>
                  <p className="mt-1 text-sm leading-relaxed text-cream/60">
                    En «Capas» puedes cambiar entre <strong className="font-medium text-cream/85">Noche cofrade</strong>{" "}
                    (estilo propio sobre OpenFreeMap), OpenFreeMap y Carto Dark. Todos sirven
                    edificios reales; si uno no carga, la app pasa al siguiente sola.
                  </p>
                </div>
              </li>
            </ol>

            <div className="mt-5 rounded-xl border border-white/[0.07] bg-white/[0.03] px-3 py-2.5">
              <p className="text-[0.6875rem] leading-relaxed text-cream/60">
                <strong className="font-medium text-cream/85">Enlace directo:</strong>{" "}
                <Link href="/mapa?vista=3d" className="font-medium text-gold-300 underline-offset-2 hover:underline">
                  /mapa?vista=3d
                </Link>{" "}
                abre el mapa ya en 3D. Puedes compartir el momento con día, hora y cofradía desde el
                propio panel.
              </p>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-white/[0.06] pt-4">
              <Link href="/mapa?vista=3d" className="btn-primary">
                <Boxes className="h-4 w-4" aria-hidden />
                Probar la vista 3D
              </Link>
              <Link href="/3d/ar" className="btn-outline">
                <Boxes className="h-4 w-4" aria-hidden />
                Ver un paso en AR
              </Link>
            </div>
          </div>

          <div className="space-y-3">
            <article className="card p-5">
              <p className="flex items-center gap-2 font-display text-lg text-cream">
                <KeyRound className="h-4 w-4 text-gold-300" aria-hidden />
                Sin clave y sin geometría inventada
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-cream/55">
                Cofradías, horarios, mapa en vivo, rutas y la vista 3D funcionan sin claves ni
                cuentas. Los edificios que se levantan son los del callejero de OpenStreetMap; antes
                se generaban cajas a lo largo del recorrido que no se correspondían con la ciudad.
              </p>
            </article>
            <article className="card p-5">
              <p className="flex items-center gap-2 font-display text-lg text-cream">
                <ShieldAlert className="h-4 w-4 text-gold-300" aria-hidden />
                Créditos del mapa
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-cream/55">
                Cartografía © OpenStreetMap, servida por OpenFreeMap. La atribución completa está
                siempre visible en la esquina del mapa. El visor 3D histórico con Cesium y claves de
                Google queda como documento técnico en{" "}
                <a
                  href="/docs/GOOGLE-3D-TILES.md"
                  target="_blank"
                  rel="noreferrer"
                  className="font-medium text-gold-300 underline-offset-2 hover:underline"
                >
                  docs/GOOGLE-3D-TILES.md
                </a>
                .
              </p>
            </article>
            <article className="rounded-2xl border border-gold-400/15 bg-gold-400/[0.05] p-4">
              <p className="text-xs leading-relaxed text-cream/55">
                <strong className="font-semibold text-gold-200">Fuentes oficiales previstas:</strong>{" "}
                Consejo Local de Hermandades y Cofradías de Jerez y Ayuntamiento de Jerez. Esta
                aplicación es una demostración ciudadana y no está afiliada a ninguna de ellas.
              </p>
            </article>
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* FAQ                                                              */}
      {/* ---------------------------------------------------------------- */}
      <section>
        <SectionTitle
          eyebrow="Preguntas frecuentes"
          title="Dudas de última hora"
          description="Lo que más se pregunta antes de salir a la calle. Si tienes otra duda, la guía y las fichas de cada hermandad tienen la respuesta."
        />
        <div className="mt-5 space-y-2">
          {FAQS.map((faq) => (
            <Disclosure key={faq.pregunta} title={faq.pregunta}>
              <p>{faq.respuesta}</p>
            </Disclosure>
          ))}
        </div>
      </section>

      <DemoNotice />
    </div>
  );
}
