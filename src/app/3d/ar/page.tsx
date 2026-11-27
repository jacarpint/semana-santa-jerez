import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Boxes, ExternalLink, ShieldCheck } from "lucide-react";
import { Badge, Card } from "@/components/ui";
import { PageHeader } from "@/components/ui/PageHeader";
import { ArExperience } from "@/components/ar/ArExperience";
import { getCofradiaRuntime } from "@/lib/data/runtime";
import { MODELO_PASO_MAKERWORLD } from "@/lib/three-d/models";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Ver el paso en tu calle · AR",
  description:
    "Prototipo de realidad aumentada de la Semana Santa de Jerez: coloca un paso glTF a tamaño real con WebXR, o gira el modelo en 3D desde cualquier navegador.",
};

interface PageProps {
  searchParams: Promise<{ cofradia?: string; paso?: string }>;
}

export default async function ArPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const cofradia = params.cofradia
    ? await getCofradiaRuntime(params.cofradia)
    : undefined;
  const totalPasos = cofradia?.pasos.length ?? 0;
  const pedido = Number(params.paso ?? "1");
  const indicePaso =
    Number.isInteger(pedido) && pedido >= 1 && pedido <= totalPasos ? pedido - 1 : 0;
  const paso = cofradia?.pasos[indicePaso];
  const modelo = MODELO_PASO_MAKERWORLD;
  const titulo = cofradia
    ? `Ver ${cofradia.nombreCorto} en tu calle`
    : "Ver el paso en tu calle";
  const destinoQr = cofradia
    ? `/3d/ar?cofradia=${cofradia.slug}${totalPasos > 1 ? `&paso=${indicePaso + 1}` : ""}`
    : "/3d/ar";

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Fase 3 · Prototipo de AR WebXR"
        title={titulo}
        description={
          cofradia
            ? `Previsualiza ${paso?.nombre ?? "el paso"} de ${cofradia.nombreCorto} y colócalo a tamaño real con la cámara. El modelo sigue siendo una pieza de demostración.`
            : "Coloca el paso de demostración en el suelo, a tamaño real, y camina alrededor con la cámara del móvil. Si tu dispositivo no permite AR, la previsualización 3D funciona igual."
        }
        actions={
          <div className="flex flex-wrap gap-2">
            <Link
              href={cofradia ? `/mapa?vista=3d&cofradia=${cofradia.slug}` : "/mapa?vista=3d"}
              className="btn-outline text-xs"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
              Volver al mapa 3D
            </Link>
            <a
              href="/docs/3D-LICENCIAS.md"
              target="_blank"
              rel="noreferrer"
              className="btn-outline text-xs"
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden />
              Licencias
            </a>
          </div>
        }
      />

      {cofradia && (
        <p className="flex flex-wrap items-center gap-2 text-xs text-cream/55">
          <Badge tone="gold">{cofradia.nombreCorto}</Badge>
          <span>{paso?.nombre ?? "Paso sin nombre"}</span>
          <Link
            href={`/cofradias/${cofradia.slug}`}
            className="font-medium text-gold-300 underline-offset-2 hover:underline"
          >
            Ver ficha
          </Link>
        </p>
      )}

      {cofradia && totalPasos > 1 && (
        <nav aria-label="Pasos de la hermandad" className="flex flex-wrap gap-2">
          {cofradia.pasos.map((item, indice) => {
            const activo = indice === indicePaso;
            return (
              <Link
                key={item.id}
                href={`/3d/ar?cofradia=${cofradia.slug}&paso=${indice + 1}`}
                aria-current={activo ? "page" : undefined}
                className={
                  activo
                    ? "rounded-full border border-gold-400/45 bg-gold-400/15 px-3 py-1.5 text-[0.6875rem] font-medium text-gold-100"
                    : "rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-[0.6875rem] text-cream/60 transition hover:border-white/20 hover:text-cream"
                }
              >
                {indice + 1}. {item.nombre}
              </Link>
            );
          })}
        </nav>
      )}

      <div className="flex items-start gap-2 rounded-2xl border border-gold-400/25 bg-gold-400/[0.06] px-4 py-3 text-xs leading-relaxed text-gold-100">
        <Boxes className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
        <span>
          <strong className="font-semibold">Es un prototipo.</strong> El paso es un modelo glTF de
          demostración (CC0), no una imagen real. La colocación es una previsualización, no una
          guía de seguridad ni una recreación exacta del recorrido.
        </span>
      </div>

      <ArExperience
        modeloUrl={modelo.url}
        nombre={cofradia?.nombreCorto}
        pasoNombre={paso?.nombre}
        creditos={`${modelo.autor} · ${modelo.licencia}`}
      />

      <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
        <Card className="space-y-3">
          <p className="eyebrow flex items-center gap-2">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden />
            Privacidad y permisos
          </p>
          <ul className="space-y-2 text-sm leading-relaxed text-cream/60">
            <li>La cámara solo se usa durante la sesión de AR; no se graba ni se envía vídeo.</li>
            <li>No se guardan posiciones, superficies ni imágenes de la calle.</li>
            <li>El modelo se descarga del propio dominio; no hay servicios externos de AR.</li>
            <li>Puedes salir en cualquier momento con el botón de la sesión o el gesto de atrás.</li>
          </ul>
        </Card>

        <Card className="flex flex-col items-center gap-2 text-center">
          <p className="eyebrow">Abrir en el móvil</p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`/api/qr?url=${encodeURIComponent(destinoQr)}&tema=oscuro&size=220`}
            alt="Código QR para abrir la experiencia de AR en el móvil"
            width={132}
            height={132}
            className="h-32 w-32 rounded-xl bg-white p-2"
          />
          <p className="text-[0.6875rem] leading-relaxed text-cream/45">
            Escanéalo con el móvil y ábrelo en Chrome para probar WebXR.
          </p>
          <Badge tone="outline">HTTPS o localhost</Badge>
        </Card>
      </div>

      <p className="text-center text-[0.6875rem] leading-relaxed text-cream/35">
        Requisitos y permisos de los modelos en{" "}
        <a
          href="/docs/3D-LICENCIAS.md"
          target="_blank"
          rel="noreferrer"
          className="text-gold-300/80 underline-offset-2 hover:underline"
        >
          docs/3D-LICENCIAS.md
        </a>
        . La implementación usa three.js y WebXR; el modelo se genera con{" "}
        <code>scripts/3d/generar-paso-demo.mjs</code>.
      </p>
    </div>
  );
}
