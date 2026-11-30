import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { PageHeader } from "@/components/ui/PageHeader";
import { PrintButton } from "@/components/programa/PrintButton";
import { PlanoImprimible } from "@/components/plano/PlanoImprimible";

export const metadata: Metadata = {
  title: "Plano imprimible del centro",
  description:
    "Plano esquemático para imprimir con la carrera oficial, servicios, zonas PMR y pasos de peatones del centro de Jerez. Funciona sin conexión.",
};

const LEYENDA = [
  { color: "#8a5b00", forma: "línea discontinua", texto: "Carrera oficial (Plaza Aladro → Catedral)" },
  { color: "#0891b2", forma: "punto", texto: "Servicios sanitarios y desfibriladores" },
  { color: "#15803d", forma: "punto", texto: "Zonas reservadas PMR" },
  { color: "#2563eb", forma: "cuadrado", texto: "Aparcamientos PMR" },
  { color: "#111827", forma: "círculo", texto: "Pasos de peatones para cruzar la carrera" },
];

export default function PlanoPage() {
  return (
    <div className="space-y-6">
      <div className="no-print">
        <PageHeader
          eyebrow="Para llevar"
          title="Plano imprimible del centro"
          description="Una hoja con la carrera oficial, los servicios y los pasos de peatones. Se imprime en blanco y negro y no necesita conexión. Es orientativo: sigue siempre la señalización municipal."
          actions={<PrintButton etiqueta="Imprimir plano" />}
        />
      </div>

      <article className="programa mx-auto max-w-5xl rounded-3xl bg-white p-5 text-night-950 shadow-2xl shadow-black/30 sm:p-8">
        <header className="mb-4 flex flex-wrap items-start justify-between gap-4 border-b border-night-950/15 pb-4">
          <div>
            <p className="text-[0.7rem] font-semibold uppercase tracking-[0.2em]">
              Carrera Oficial · Semana Santa de Jerez
            </p>
            <h2 className="mt-1 font-display text-2xl font-semibold">Plano del centro</h2>
            <p className="mt-1 text-[0.75rem]">
              Borrador · datos municipales 2026 aplicados a 2027 · no oficial
            </p>
          </div>
          <div className="text-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/api/qr?url=%2Fmapa&tema=claro&size=220"
              alt="Código QR al mapa interactivo"
              width={88}
              height={88}
              className="h-22 w-22"
            />
            <p className="mt-1 text-[0.7rem]">Mapa interactivo</p>
          </div>
        </header>

        <PlanoImprimible />

        <section className="mt-4 grid gap-4 border-t border-night-950/15 pt-4 text-[0.75rem] sm:grid-cols-2">
          <ul className="space-y-1.5">
            {LEYENDA.map((item) => (
              <li key={item.texto} className="flex items-center gap-2">
                <span
                  aria-hidden
                  className="inline-block h-3 w-3 shrink-0 rounded-full"
                  style={{ backgroundColor: item.color }}
                />
                <span>
                  <strong>{item.forma}:</strong> {item.texto}
                </span>
              </li>
            ))}
          </ul>
          <div className="space-y-2">
            <p className="font-semibold">Cómo usarlo</p>
            <p>
              La carrera oficial está cortada toda la jornada. Para cruzar, usa solo los pasos de
              peatones señalizados. Las zonas PMR y los aparcamientos son de referencia: confirma
              con el Ayuntamiento.
            </p>
            <div className="no-print flex flex-wrap gap-2">
              <Link className="focus-ring inline-flex min-h-11 items-center rounded-full border border-night-950/25 px-3 text-[0.8125rem] font-semibold" href="/accesible">
                Información accesible
              </Link>
              <Link className="focus-ring inline-flex min-h-11 items-center rounded-full border border-night-950/25 px-3 text-[0.8125rem] font-semibold" href="/guia">
                Guía práctica
              </Link>
            </div>
          </div>
        </section>
      </article>
    </div>
  );
}
