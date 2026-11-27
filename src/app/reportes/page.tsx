import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, MapPinned, MessageSquareWarning, Send } from "lucide-react";
import { Badge, Card, EmptyState } from "@/components/ui";
import { PageHeader } from "@/components/ui/PageHeader";
import { ReportForm } from "@/components/reportes/ReportForm";
import { getPoint, POINTS } from "@/lib/data/places";
import { VENTANA_REPORTES_MS } from "@/lib/data/reportes";
import { listarReportesAprobados } from "@/lib/db/reportes";
import { TIPOS_REPORTE } from "@/lib/reportes";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Avisos ciudadanos",
  description:
    "Avisos de la calle durante la Semana Santa de Jerez: cortes, incidencias, aglomeraciones y cofradías a la vista. Envía el tuyo; se revisa antes de publicarse.",
};

const PUNTOS = [...POINTS]
  .map(({ id, nombre, tipo }) => ({ id, nombre, tipo }))
  .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));

export default async function ReportesPage() {
  const reportes = await listarReportesAprobados(
    new Date(Date.now() - VENTANA_REPORTES_MS),
    30,
  );

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Información desde la calle · moderada"
        title="Avisos ciudadanos"
        description="¿Una calle cortada que no aparece en el mapa? ¿Una aglomeración? ¿Una cofradía que acaba de pasar? Cuéntalo. Los avisos son anónimos y se revisan antes de publicarse."
        actions={
          <>
            <Badge tone="gold">Últimas 6 horas</Badge>
            <Link href="/mapa" className="btn-outline">
              <MapPinned className="h-4 w-4" aria-hidden />
              Mapa en vivo
            </Link>
          </>
        }
      />

      <div className="flex items-start gap-2 rounded-2xl border border-amber-400/25 bg-amber-400/[0.06] px-4 py-3 text-xs leading-relaxed text-amber-100">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
        <span>
          Esto no es un canal de emergencias. Si hay peligro o alguien necesita ayuda, llama al{" "}
          <strong>112</strong>. Los avisos pueden tardar en revisarse y no sustituyen a la
          información oficial.
        </span>
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] lg:items-start">
        <Card className="p-5">
          <p className="eyebrow flex items-center gap-2">
            <Send className="h-3.5 w-3.5" aria-hidden />
            Enviar un aviso
          </p>
          <p className="mt-1 text-xs leading-relaxed text-cream/55">
            Elige el tipo, cuenta qué pasa y dinos dónde. Si no encuentras el punto, comparte tu
            ubicación.
          </p>
          <div className="mt-4">
            <ReportForm puntos={PUNTOS} />
          </div>
        </Card>

        <section aria-labelledby="recientes" className="space-y-3">
          <div>
            <h2 id="recientes" className="font-display text-2xl text-cream">
              Avisos recientes
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-cream/55">
              Solo aparecen los avisos aprobados por el equipo. Los más nuevos primero.
            </p>
          </div>

          {reportes.length === 0 ? (
            <EmptyState
              icon={<MessageSquareWarning className="h-5 w-5" aria-hidden />}
              title="Todavía no hay avisos aprobados"
              description="Cuando alguien envíe un aviso y se revise, aparecerá aquí durante seis horas."
            />
          ) : (
            <ul className="space-y-3">
              {reportes.map((reporte) => {
                let lugar = "Ubicación compartida";
                if (reporte.puntoId) {
                  try {
                    lugar = getPoint(reporte.puntoId).nombre;
                  } catch {
                    lugar = "Punto del mapa";
                  }
                } else if (reporte.lat !== null && reporte.lon !== null) {
                  lugar = `${reporte.lat.toFixed(4)}, ${reporte.lon.toFixed(4)}`;
                }
                return (
                  <li key={reporte.id}>
                    <Card className="p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <Badge tone={reporte.tipo === "incidencia" ? "wine" : "gold"}>
                          {TIPOS_REPORTE[reporte.tipo].nombre}
                        </Badge>
                        <span className="text-[0.625rem] tabular-nums text-cream/45">
                          {new Date(reporte.creadoEn).toLocaleTimeString("es-ES", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>
                      <p className="mt-2 text-sm leading-relaxed text-cream/80">
                        {reporte.descripcion}
                      </p>
                      <p className="mt-2 flex items-center gap-1 text-[0.6875rem] text-cream/50">
                        <MapPinned className="h-3 w-3" aria-hidden />
                        {lugar}
                      </p>
                    </Card>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      <Card className="p-5">
        <h2 className="font-display text-xl text-cream">Cómo funciona</h2>
        <ul className="mt-2 space-y-2 text-xs leading-relaxed text-cream/60">
          <li>Envías el aviso de forma anónima: no guardamos tu nombre ni tu IP.</li>
          <li>El equipo lo revisa y decide si se publica; nada aparece automáticamente.</li>
          <li>Los avisos aprobados se muestran durante seis horas y luego caducan.</li>
          <li>No se admiten datos personales, insultos ni avisos de emergencia.</li>
        </ul>
      </Card>
    </div>
  );
}
