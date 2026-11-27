import type { Metadata } from "next";
import { Download, FileDown, MapPinned } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { Badge, Card } from "@/components/ui";
import { COFRADIA_DAYS, getCofradiasByDay } from "@/lib/data/cofradias";
import { getDay } from "@/lib/demo-clock";
import type { DayId } from "@/lib/types";

export const metadata: Metadata = {
  title: "KML de los itinerarios · Semana Santa de Jerez 2026",
  description:
    "Descarga en KML los recorridos de las cofradías de Jerez 2026: ida, carrera oficial y vuelta, con hitos horarios. Compatible con Google Earth y Google My Maps.",
};

const EXTRA: { slug: string; nombre: string; dia: DayId; nota: string }[] = [
  {
    slug: "humildad-barbadillo",
    nombre: "Humildad de Barbadillo",
    dia: "sabado-pasion",
    nota: "Agrupación parroquial",
  },
];

const KML_BASE = "/kml/jerez-2026";

export default function KmlPage() {
  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Datos abiertos"
        title="KML de los itinerarios"
        description="Recorridos de las cofradías de Jerez 2026 en formato KML: ida, carrera oficial y vuelta, con los hitos de paso. Se pueden abrir en Google Earth, Google My Maps o cualquier visor compatible."
        breadcrumb={{ href: "/guia", label: "Guía" }}
        actions={
          <a
            href={`${KML_BASE}/cofradias-jerez-2026.kml`}
            download="cofradias-jerez-2026.kml"
            className="focus-ring inline-flex items-center justify-center gap-2 rounded-full bg-gold-400 px-5 py-2.5 text-sm font-semibold text-night-950 transition hover:bg-gold-300"
          >
            <Download className="h-4 w-4" aria-hidden />
            KML conjunto
          </a>
        }
      />

      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {COFRADIA_DAYS.map((dia) => {
          const cofradias = getCofradiasByDay(dia);
          const extras = EXTRA.filter((item) => item.dia === dia);
          const total = cofradias.length + extras.length;
          return (
            <Card key={dia} className="flex h-full flex-col gap-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="eyebrow">Jornada</p>
                  <h2 className="mt-1 font-display text-xl font-semibold text-cream">
                    {getDay(dia).nombre}
                  </h2>
                </div>
                <Badge tone="outline">{total} KML</Badge>
              </div>

              <ul className="divide-y divide-white/[0.06] text-sm">
                {cofradias.map((cofradia) => (
                  <li key={cofradia.slug}>
                    <a
                      href={`${KML_BASE}/${cofradia.slug}.kml`}
                      download={`${cofradia.slug}.kml`}
                      className="group flex items-center justify-between gap-3 py-2.5 text-cream/70 transition hover:text-gold-200"
                    >
                      <span>{cofradia.nombreCorto}</span>
                      <FileDown
                        className="h-4 w-4 shrink-0 text-cream/30 transition group-hover:text-gold-300"
                        aria-hidden
                      />
                    </a>
                  </li>
                ))}
                {extras.map((extra) => (
                  <li key={extra.slug}>
                    <a
                      href={`${KML_BASE}/${extra.slug}.kml`}
                      download={`${extra.slug}.kml`}
                      className="group flex items-center justify-between gap-3 py-2.5 text-cream/70 transition hover:text-gold-200"
                    >
                      <span>
                        {extra.nombre}
                        <span className="ml-2 text-[0.625rem] uppercase tracking-wide text-cream/35">
                          {extra.nota}
                        </span>
                      </span>
                      <FileDown
                        className="h-4 w-4 shrink-0 text-cream/30 transition group-hover:text-gold-300"
                        aria-hidden
                      />
                    </a>
                  </li>
                ))}
              </ul>
            </Card>
          );
        })}
      </div>

      <Card className="flex items-start gap-3 border-gold-400/20 bg-gold-400/[0.04]">
        <MapPinned className="mt-0.5 h-5 w-5 shrink-0 text-gold-300" aria-hidden />
        <div className="space-y-1 text-xs leading-relaxed text-cream/60">
          <p>
            <span className="font-semibold text-gold-200">Fuente:</span> mapas de itinerarios
            publicados por Diario de Jerez en su guía de la Semana Santa de Jerez 2026. No es una
            traza oficial de la Unión de Hermandades.
          </p>
          <p>
            Colores: azul = ida, rojo = carrera oficial, naranja = vuelta. Las chinchetas rojas son
            los hitos con hora de cruz de guía y último paso.
          </p>
          <p>
            La Agrupación Parroquial del Cautivo de El Portal no incluye mapa en su ficha, por lo
            que no tiene KML. Para regenerar los ficheros:{" "}
            <code className="rounded bg-white/[0.06] px-1.5 py-0.5 text-cream/80">npm run datos:kml</code>.
          </p>
        </div>
      </Card>
    </div>
  );
}
