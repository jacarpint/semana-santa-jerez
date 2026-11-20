import Link from "next/link";
import {
  ArrowRight,
  Boxes,
  Building2,
  Camera,
  Cross,
  KeyRound,
  Layers,
  MapPinned,
  Rocket,
  Satellite,
  Timer,
  Users,
} from "lucide-react";
import { ThreeDShell } from "@/components/three-d/ThreeDShell";
import { Badge, Card, DemoNotice, SectionTitle } from "@/components/ui";
import { TOTAL_COFRADIAS } from "@/lib/data/cofradias";

export const metadata = {
  title: "Jerez en 3D",
  description:
    "Experiencia 3D de la Semana Santa de Jerez: nazarenos y pasos procedurales sobre las Photorealistic 3D Tiles de Google, con recorridos reales y fallback estilizado sin clave.",
};

const CAPACIDADES = [
  {
    icon: Satellite,
    title: "Google 3D Tiles (opcional)",
    text: "Con una clave de Map Tiles API se carga el Jerez fotorrealista y encima desfilan los cortejos. Sin clave, la escena sigue funcionando en modo estilizado.",
    href: "/guia#api-key",
    link: "Cómo conseguir la clave",
  },
  {
    icon: Boxes,
    title: "Nazarenos y pasos procedurales",
    text: "Túnicas, capirotes, cirios, varales, palios e imágenes se generan con primitivas de Cesium, con los colores de cada hermandad. Son representaciones esquemáticas, no imágenes reales.",
    href: "/cofradias",
    link: "Ver las hermandades",
  },
  {
    icon: Cross,
    title: "Recorridos reales",
    text: "Los cortejos avanzan por los hitos de su itinerario real de Jerez (Arenal, Consistorio, Encarnación y Catedral en la carrera oficial) sincronizados con el reloj de la app.",
    href: "/mapa",
    link: "Seguirlos en el mapa",
  },
  {
    icon: Timer,
    title: "Rendimiento cuidado",
    text: "Tope de nazarenos en escena, primitivas agrupadas por forma y la escena se pausa al bajar a leer. En móvil se reduce la resolución de render para ahorrar batería.",
  },
];

const PASOS = [
  {
    icon: KeyRound,
    title: "Elige día y hermandad",
    text: "Datos del programa oficial 2026 aplicados a 2027. Al elegir un día, el reloj salta a una hora con cofradías en la calle.",
  },
  {
    icon: Camera,
    title: "Acompaña al paso",
    text: "Cambia entre cámara libre, seguir al paso o vista aérea del itinerario. El botón de restablecer vista vuelve al encuadre cinematográfico.",
  },
  {
    icon: Layers,
    title: "Ajusta las capas",
    text: "Puedes ocultar el trazado, los nazarenos, los pasos o los edificios. En modo Google, la capa de edificios enciende o apaga las 3D Tiles reales.",
  },
  {
    icon: Users,
    title: "Muévete en el tiempo",
    text: "La barra inferior recorre la salida, la carrera oficial y el encierro; los botones ±5 y ±15 minutos avanzan o retroceden el reloj simulado.",
  },
];

export default function ThreeDPage() {
  return (
    <div className="-mt-24">
      {/* Visor a pantalla completa bajo la cabecera */}
      <ThreeDShell />

      <div className="mx-auto max-w-4xl space-y-12 py-12 sm:py-16">
        <section>
          <SectionTitle
            eyebrow="Experiencia 3D"
            title="La Semana Santa, en tres dimensiones"
            description="Un visor Cesium con el centro de Jerez como escenario: nazarenos y pasos recorriendo su itinerario al ritmo del reloj de la app. Sin clave de Google funciona igual; con clave, sobre el Jerez fotorrealista."
            action={
              <Link href="/mapa" className="btn-outline">
                <MapPinned className="h-4 w-4" aria-hidden /> Ir al mapa en vivo
              </Link>
            }
          />
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {CAPACIDADES.map((item) => (
              <Card key={item.title} className="flex flex-col gap-2.5 p-5">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/[0.05] text-gold-300 ring-1 ring-white/10">
                  <item.icon className="h-5 w-5" aria-hidden />
                </span>
                <p className="font-display text-lg text-cream">{item.title}</p>
                <p className="text-sm leading-relaxed text-cream/55">{item.text}</p>
                {item.href && (
                  <Link
                    href={item.href}
                    className="mt-auto inline-flex items-center gap-1 pt-1 text-xs font-medium text-gold-300 transition hover:text-gold-200"
                  >
                    {item.link} <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                  </Link>
                )}
              </Card>
            ))}
          </div>
        </section>

        <section>
          <SectionTitle
            eyebrow="Cómo usarlo"
            title="Cuatro gestos y ya está"
            description="La escena está pensada para usarse con una mano en la calle, pero también a pantalla completa en casa."
          />
          <ol className="mt-6 grid gap-4 sm:grid-cols-2">
            {PASOS.map((paso, index) => (
              <li key={paso.title} className="card flex gap-3 p-5">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gold-400/10 text-sm font-semibold text-gold-200 ring-1 ring-gold-400/20">
                  {index + 1}
                </span>
                <div>
                  <p className="flex items-center gap-2 font-display text-lg text-cream">
                    <paso.icon className="h-4 w-4 text-gold-300/80" aria-hidden />
                    {paso.title}
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-cream/55">{paso.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-plum-600/20 via-night-850 to-night-900 p-6 sm:p-8">
          <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr] lg:items-center">
            <div>
              <p className="eyebrow">Transparencia</p>
              <h2 className="display mt-2 text-3xl text-cream">
                Modelos esquemáticos, no fotogrametría
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-cream/60">
                Los nazarenos, pasos y edificios de esta página son representaciones generadas
                con primitivas geométricas para que la experiencia funcione sin descargar
                modelos pesados. En producción se sustituirían por glTF reales de cada paso,
                siempre con licencia y autoría verificadas. Las 3D Tiles de Google sí son
                fotogrametría real, cuando hay clave.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Badge tone="gold">Semana Santa 2027 · demo</Badge>
                <Badge tone="plum">
                  <Building2 className="h-3 w-3" aria-hidden /> Modo estilizado
                </Badge>
                <Badge tone="green">
                  <Satellite className="h-3 w-3" aria-hidden /> Google 3D Tiles
                </Badge>
              </div>
            </div>
            <div className="space-y-2 text-sm">
              <Link
                href="/guia#api-key"
                className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5 text-cream/80 transition hover:border-gold-400/30 hover:text-cream"
              >
                <KeyRound className="h-4 w-4 text-gold-300" aria-hidden />
                Activar la clave de Google
                <ArrowRight className="ml-auto h-4 w-4 text-cream/40" aria-hidden />
              </Link>
              <Link
                href="/cofradias"
                className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5 text-cream/80 transition hover:border-gold-400/30 hover:text-cream"
              >
                <Rocket className="h-4 w-4 text-gold-300" aria-hidden />
                Horarios y recorridos de las {TOTAL_COFRADIAS} hermandades
                <ArrowRight className="ml-auto h-4 w-4 text-cream/40" aria-hidden />
              </Link>
            </div>
          </div>
        </section>

        <DemoNotice />

        <p className="text-center text-[11px] leading-relaxed text-cream/35">
          ¿Quieres activar el Jerez fotorrealista? La guía técnica está en{" "}
          <a
            href="/docs/GOOGLE-3D-TILES.md"
            target="_blank"
            rel="noreferrer"
            className="text-gold-300/80 underline-offset-2 hover:underline"
          >
            docs/GOOGLE-3D-TILES.md
          </a>{" "}
          y el resumen para usuarios, en la{" "}
          <Link href="/guia#api-key" className="text-gold-300/80 underline-offset-2 hover:underline">
            guía de la app
          </Link>
          .
        </p>
      </div>
    </div>
  );
}
