import type { Metadata } from "next";
import Link from "next/link";
import {
  Accessibility,
  ArrowRight,
  Backpack,
  Bus,
  Car,
  CarTaxiFront,
  CloudRain,
  Cross,
  Footprints,
  HeartHandshake,
  Home,
  Info,
  Landmark,
  MapPin,
  Phone,
  ShieldAlert,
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
import { Card, DemoNotice, Disclosure, HeroFoto, SectionTitle } from "@/components/ui";
import { PuntosGrid, type PuntoGuia } from "@/components/guia/PuntosGrid";
import { WeatherCard } from "@/components/home/WeatherCard";
import { cofradiasDePunto } from "@/components/cofradias/puntos";

export const metadata: Metadata = {
  title: "Guía práctica de la Semana Santa",
  description:
    "Cómo llegar, dónde aparcar, puntos recomendados para ver las cofradías, consejos de calle, glosario cofrade, el tiempo en Jerez y accesibilidad.",
};

export const dynamic = "force-dynamic";

const SECCIONES = [
  { id: "puntos", label: "Dónde ver" },
  { id: "llegar", label: "Cómo llegar" },
  { id: "consejos", label: "Consejos" },
  { id: "glosario", label: "Glosario" },
  { id: "tiempo", label: "El tiempo" },
  { id: "accesibilidad", label: "Accesibilidad" },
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
      "Entrada del cortejo en la carrera oficial y visita a la Catedral. Es el momento culminante y el más solemne de la jornada.",
  },
  {
    termino: "Salida y recogida",
    definicion:
      "Los dos extremos del recorrido: cuando la cruz de guía abandona el templo y cuando el último paso vuelve a él.",
  },
  {
    termino: "Saeta",
    definicion:
      "Cante flamenco de devoción que se entona desde un balcón o la calle al paso de una imagen. Se escucha en silencio y se aplaude al terminar.",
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
];

const CONSEJOS: { icono: LucideIcon; titulo: string; texto: string }[] = [
  {
    icono: VolumeX,
    titulo: "Respeta el silencio",
    texto:
      "Durante la saeta y la estación de penitencia, el silencio forma parte del acto. Baja el volumen del móvil y no grabes con flash.",
  },
  {
    icono: Footprints,
    titulo: "No cruces el cortejo",
    texto:
      "Nunca cruces entre el paso y la banda ni entre dos tramos de nazarenos. Espera a que pase la cola.",
  },
  {
    icono: Users,
    titulo: "Con niños, mejor en calles amplias",
    texto:
      "Plazas como el Mamelón, la Alameda o el Arroyo tienen espacio para ver de cerca y retirarse si el pequeño se cansa.",
  },
  {
    icono: Home,
    titulo: "Cuida las aceras y los portales",
    texto:
      "Las aceras son para el público, pero los portales son casas particulares. No los uses como baño ni dejes basura.",
  },
  {
    icono: ShieldAlert,
    titulo: "Aglomeraciones y seguridad",
    texto:
      "Si la gente empuja, no camines a contracorriente: busca una salida lateral y sigue las indicaciones de Protección Civil. Emergencias: 112.",
  },
  {
    icono: Backpack,
    titulo: "Qué llevar en la mochila",
    texto:
      "Calzado cómodo, agua, una capa de abrigo para la madrugada, batería externa y algo de efectivo para los bares pequeños.",
  },
  {
    icono: HeartHandshake,
    titulo: "Respeta el trabajo de la hermandad",
    texto:
      "No toques el paso, la trabajadera ni el exorno floral. Los costaleros llevan horas de pie y el cortejo necesita espacio.",
  },
  {
    icono: Car,
    titulo: "Aparca lejos y camina",
    texto:
      "El centro se cierra al tráfico durante las horas punta. Los aparcamientos de la Alameda y los Casinos son la opción más cómoda.",
  },
];

const ACCESIBILIDAD: { icono: LucideIcon; titulo: string; texto: string }[] = [
  {
    icono: Accessibility,
    titulo: "Rutas sin escalones",
    texto:
      "El planificador usa el perfil de silla de ruedas y evita escalones, bordillos altos y pendientes fuertes cuando hay alternativa.",
  },
  {
    icono: MapPin,
    titulo: "Puntos con espacio",
    texto:
      "Las plazas del Mamelón, la Alameda y el Arroyo permiten colocarse con margen y retirarse sin atravesar aglomeraciones.",
  },
  {
    icono: Phone,
    titulo: "Acompañamiento y emergencias",
    texto:
      "Si necesitas ayuda, el teléfono de emergencias es el 112. Las zonas PMR y los aparcamientos adaptados están en el mapa.",
  },
];

const FAQS: { pregunta: string; respuesta: string }[] = [
  {
    pregunta: "¿Los horarios y recorridos son oficiales?",
    respuesta:
      "No: es una guía ciudadana no oficial. Los horarios y recorridos parten del programa oficial de 2026 aplicado al calendario de 2027, y las posiciones y los cortes son estimaciones calculadas. Antes de usarlos en la calle, consulta al Consejo Local de Hermandades y Cofradías y el programa de 2027.",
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
    pregunta: "¿Cómo activo la vista 3D del mapa?",
    respuesta:
      "Abre el mapa en vivo, entra en «Capas» y pulsa «Ver la ciudad en 3D». Verás los edificios reales de Jerez con nazarenos y pasos en tres dimensiones. No hace falta clave ni cuenta.",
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
      <HeroFoto
        fotoId="madrugada"
        eyebrow="Guía práctica · Semana Santa de Jerez"
        titulo="La guía para vivir la Semana Santa en la calle"
        descripcion="Cómo moverte, dónde colocarte, qué significa cada palabra y cómo prepararte para una noche larga."
        compacta
        acciones={
          <>
            <Link href="/rutas" className="btn-primary">
              <Footprints className="h-4 w-4" aria-hidden />
              Rutas sin cortes
            </Link>
            <Link href="/plan" className="btn-ghost">
              Mi Semana <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </>
        }
      />

      <nav
        aria-label="Secciones de la guía"
        className="sticky top-[calc(4.25rem+env(safe-area-inset-top))] z-20 -mx-4 border-y border-white/[0.07] bg-night-950/90 px-4 py-2.5 backdrop-blur-xl sm:-mx-6 sm:px-6 lg:top-[calc(4.5rem+env(safe-area-inset-top))] lg:-mx-8 lg:px-8"
      >
        <ul className="scroll-fade-x scroll-x gap-1.5">
          {SECCIONES.map((seccion) => (
            <li key={seccion.id} className="shrink-0">
              <Link
                href={`#${seccion.id}`}
                className="inline-flex items-center rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-[0.8125rem] text-cream/80 transition hover:border-gold-400/40 hover:text-gold-200"
              >
                {seccion.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {/* ---------------------------------------------------------------- */}
      {/* Puntos recomendados                                              */}
      {/* ---------------------------------------------------------------- */}
      <section id="puntos" className="scroll-mt-36">
        <SectionTitle
          eyebrow="Dónde colocarte"
          title="Puntos recomendados para ver el paso"
          description="Cada sitio tiene su carácter: la solemnidad de la Catedral, el bullicio del Arenal o el silencio de una plaza de barrio."
        />
        <div className="mt-5">
          <PuntosGrid puntos={puntos} />
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4">
          <Landmark className="h-4 w-4 shrink-0 text-gold-300" aria-hidden />
          <p className="flex-1 text-[0.8125rem] leading-relaxed text-cream/75">
            En la carrera oficial, las sillas y palcos se compran al Consejo Local; las aceras son
            de acceso libre hasta que el cortejo llega.
          </p>
          <Link href="/mapa" className="btn-outline shrink-0 px-4 text-[0.8125rem]">
            Abrir el mapa <ArrowRight className="h-3.5 w-3.5" aria-hidden />
          </Link>
        </div>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* Llegar y moverte                                                  */}
      {/* ---------------------------------------------------------------- */}
      <section id="llegar" className="scroll-mt-36">
        <SectionTitle
          eyebrow="Cómo llegar"
          title="Llegar al centro sin sorpresas"
          description="El casco histórico se recorre a pie y durante la carrera oficial se corta al tráfico."
        />

        <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[
            {
              icono: Footprints,
              titulo: "A pie",
              texto:
                "La carrera oficial va de Plaza Aladro a la Catedral y se recorre en unos 15 minutos.",
            },
            {
              icono: Car,
              titulo: "En coche",
              texto:
                "La Alameda Cristina y la rotonda de los Casinos son las entradas naturales al centro.",
            },
            {
              icono: Bus,
              titulo: "Bus y taxi",
              texto:
                "No publicamos líneas ni horarios verificados para 2027: consúltalos en el Ayuntamiento de Jerez. Los taxis suelen dejar en el perímetro de la carrera oficial.",
            },
            {
              icono: TrainFront,
              titulo: "En tren",
              texto: "La estación de Jerez queda a unos 20 minutos andando del Arenal.",
            },
          ].map((opcion) => (
            <article key={opcion.titulo} className="card p-4">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-gold-400/10 text-gold-300 ring-1 ring-inset ring-gold-400/15">
                <opcion.icono className="h-4 w-4" aria-hidden />
              </span>
              <h3 className="mt-2.5 font-display text-lg leading-tight text-cream">{opcion.titulo}</h3>
              <p className="mt-1 text-[0.8125rem] leading-relaxed text-cream/70">{opcion.texto}</p>
            </article>
          ))}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4">
          <SquareParking className="h-4 w-4 shrink-0 text-gold-300" aria-hidden />
          <p className="flex-1 text-[0.8125rem] leading-relaxed text-cream/75">
            Los {servicios.length} aparcamientos y servicios municipales están marcados en el mapa.
            Las ubicaciones son orientativas: confirma cada año con el Ayuntamiento.
          </p>
          <Link href="/mapa" className="btn-outline shrink-0 px-4 text-[0.8125rem]">
            Ver en el mapa <ArrowRight className="h-3.5 w-3.5" aria-hidden />
          </Link>
        </div>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* Consejos                                                          */}
      {/* ---------------------------------------------------------------- */}
      <section id="consejos" className="scroll-mt-36">
        <SectionTitle
          eyebrow="En la calle"
          title="Consejos para disfrutar sin molestar"
          description="Ocho normas no escritas que hacen la Semana Santa más fácil para quien la vive y para quien la trabaja."
        />
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {CONSEJOS.map((consejo) => (
            <Card as="article" key={consejo.titulo} className="p-4">
              <span className="grid h-9 w-9 place-items-center rounded-lg bg-white/[0.05] text-gold-300 ring-1 ring-inset ring-white/10">
                <consejo.icono className="h-4 w-4" aria-hidden />
              </span>
              <h3 className="mt-2.5 font-display text-base leading-tight text-cream">
                {consejo.titulo}
              </h3>
              <p className="mt-1 text-[0.8125rem] leading-relaxed text-cream/70">{consejo.texto}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* Glosario                                                         */}
      {/* ---------------------------------------------------------------- */}
      <section id="glosario" className="scroll-mt-36">
        <SectionTitle
          eyebrow="Vocabulario"
          title="Glosario cofrade"
          description="Las palabras que oirás en la calle, explicadas para quien llega por primera vez."
        />
        <div className="mt-5">
          <Disclosure title={`Ver las ${GLOSARIO.length} palabras del glosario`}>
            <dl className="grid gap-x-8 gap-y-3 md:grid-cols-2">
              {GLOSARIO.map((entrada) => (
                <div key={entrada.termino}>
                  <dt className="font-display text-base text-gold-200/90">{entrada.termino}</dt>
                  <dd className="mt-0.5 text-[0.8125rem] leading-relaxed text-cream/75">
                    {entrada.definicion}
                  </dd>
                </div>
              ))}
            </dl>
          </Disclosure>
        </div>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* Tiempo                                                           */}
      {/* ---------------------------------------------------------------- */}
      <section id="tiempo" className="scroll-mt-36">
        <SectionTitle
          eyebrow="Meteorología"
          title="El tiempo en Jerez"
          description="La lluvia puede cambiar por completo la tarde. Consulta la previsión antes de salir y lleva capa de abrigo para la madrugada."
        />

        <div className="mt-5 grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
          <WeatherCard weather={weather} />

          <div className="space-y-3">
            <article className={lluvia >= 40 ? "card border-red-400/25 bg-red-400/[0.06] p-4" : "card p-4"}>
              <p className="flex items-center gap-2 font-display text-base text-cream">
                <CloudRain className="h-4 w-4 text-gold-300" aria-hidden />
                Lluvia
              </p>
              <p className="mt-1.5 text-[0.8125rem] leading-relaxed text-cream/75">
                {lluvia >= 40
                  ? `Probabilidad alta (${lluvia} %). Si llueve, las hermandades pueden recortar o suspender la salida; sigue los avisos oficiales.`
                  : lluvia >= 15
                    ? `Hay posibilidad de llovizna (${lluvia} %). Lleva una capa impermeable ligera.`
                    : `Sin lluvia prevista (${lluvia} %). Aun así, en abril el tiempo cambia rápido.`}
              </p>
            </article>

            <article className="card p-4">
              <p className="flex items-center gap-2 font-display text-base text-cream">
                <Thermometer className="h-4 w-4 text-gold-300" aria-hidden />
                Temperatura
              </p>
              <p className="mt-1.5 text-[0.8125rem] leading-relaxed text-cream/75">
                {frio
                  ? `Hace frío (${weather.temperatura}°). La madrugada se queda húmeda en las plazas: abrigo y calzado cerrado.`
                  : calor
                    ? `Hace calor (${weather.temperatura}°). Hidrátate y evita las aglomeraciones al sol.`
                    : `Temperatura suave (${weather.temperatura}°). Lleva una capa de abrigo para cuando caiga la noche.`}
              </p>
            </article>

            <article className="card p-4">
              <p className="flex items-center gap-2 font-display text-base text-cream">
                <Wind className="h-4 w-4 text-gold-300" aria-hidden />
                Viento
              </p>
              <p className="mt-1.5 text-[0.8125rem] leading-relaxed text-cream/75">
                {vientoFuerte
                  ? `Viento fuerte (${weather.viento} km/h). Ten cuidado con los objetos sueltos y el exorno floral.`
                  : `Viento moderado (${weather.viento} km/h). Sin complicaciones previstas para los cortejos.`}
              </p>
            </article>

            <p className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-3 text-[0.8125rem] leading-relaxed text-cream/70">
              <Info className="mr-1 inline h-3.5 w-3.5 text-gold-300/80" aria-hidden />
              La última palabra sobre una salida la tiene la hermandad. Esta previsión es orientativa.
            </p>
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* Accesibilidad                                                    */}
      {/* ---------------------------------------------------------------- */}
      <section id="accesibilidad" className="scroll-mt-36">
        <SectionTitle
          eyebrow="Para todos"
          title="Accesibilidad y movilidad"
          description="La Semana Santa es multitudinaria, pero hay formas de verla con más comodidad."
        />
        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          {ACCESIBILIDAD.map((item) => (
            <article key={item.titulo} className="card p-4">
              <span className="grid h-9 w-9 place-items-center rounded-lg bg-white/[0.05] text-gold-300 ring-1 ring-inset ring-white/10">
                <item.icono className="h-4 w-4" aria-hidden />
              </span>
              <h3 className="mt-2.5 font-display text-base leading-tight text-cream">{item.titulo}</h3>
              <p className="mt-1 text-[0.8125rem] leading-relaxed text-cream/70">{item.texto}</p>
            </article>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Link href="/rutas?modo=silla-ruedas" className="btn-primary">
            <Accessibility className="h-4 w-4" aria-hidden />
            Planificar ruta accesible
          </Link>
          <Link href="/accesible" className="btn-outline">
            Zonas PMR y aseos
          </Link>
        </div>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* FAQ                                                              */}
      {/* ---------------------------------------------------------------- */}
      <section>
        <SectionTitle
          eyebrow="Preguntas frecuentes"
          title="Dudas de última hora"
          description="Lo que más se pregunta antes de salir a la calle."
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
