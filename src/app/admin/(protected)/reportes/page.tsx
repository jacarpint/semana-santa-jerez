import Link from "next/link";
import { AlertTriangle, ArrowLeft, BarChart3, Check, MessageSquareWarning, X } from "lucide-react";
import { Badge, Card } from "@/components/ui";
import { moderarReporteAction } from "@/app/admin/actions";
import { listarReportesAprobados, listarReportesModerados, listarReportesPendientes } from "@/lib/db/reportes";
import { getPoint } from "@/lib/data/places";
import { TIPOS_REPORTE } from "@/lib/reportes";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Avisos ciudadanos · Panel",
  robots: { index: false, follow: false },
};

interface PageProps {
  searchParams: Promise<{ ok?: string; error?: string }>;
}

function lugar(puntoId: string | null, lat: number | null, lon: number | null): string {
  if (puntoId) {
    try {
      return getPoint(puntoId).nombre;
    } catch {
      return "Punto del mapa";
    }
  }
  if (lat !== null && lon !== null) return `${lat.toFixed(5)}, ${lon.toFixed(5)}`;
  return "Sin ubicación";
}

export default async function AdminReportesPage({ searchParams }: PageProps) {
  const { ok, error } = await searchParams;
  const [pendientes, rechazados] = await Promise.all([
    listarReportesPendientes(),
    listarReportesModerados(20),
  ]);
  const aprobados = await listarReportesAprobados(
    new Date(Date.now() - 24 * 60 * 60 * 1000),
    20,
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <p className="eyebrow flex items-center gap-2">
            <MessageSquareWarning className="h-3.5 w-3.5" aria-hidden />
            Moderación
          </p>
          <h1 className="display mt-3 text-4xl text-cream sm:text-5xl">Avisos ciudadanos</h1>
          <p className="text-lead mt-4 max-w-2xl">
            Revisa los avisos antes de publicarlos. Nada aparece en la web sin aprobación. Los
            aprobados caducan a las 6 horas.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin" className="btn-outline">
            <ArrowLeft className="h-4 w-4" aria-hidden />
            Volver al panel
          </Link>
          <Link href="/admin/analitica" className="btn-outline">
            <BarChart3 className="h-4 w-4" aria-hidden />
            Analítica
          </Link>
        </div>
      </div>

      {ok && (
        <div className="surface border-emerald-400/25 bg-emerald-400/[0.07] px-5 py-4 text-sm text-emerald-100">
          Aviso moderado. La lista pública se ha actualizado.
        </div>
      )}
      {error && (
        <div className="surface border-red-400/30 bg-red-400/[0.08] px-5 py-4 text-sm text-red-100">
          {error}
        </div>
      )}

      <section aria-labelledby="pendientes" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="pendientes" className="section-title">Pendientes</h2>
          <Badge tone={pendientes.length > 0 ? "gold" : "outline"}>
            {pendientes.length} {pendientes.length === 1 ? "aviso" : "avisos"}
          </Badge>
        </div>

        {pendientes.length === 0 ? (
          <div className="surface px-5 py-4 text-sm text-cream/75">No hay avisos pendientes.</div>
        ) : (
          <ul className="grid gap-3 lg:grid-cols-2">
            {pendientes.map((reporte) => (
              <li key={reporte.id}>
                <Card className="h-full p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <Badge tone={reporte.tipo === "incidencia" ? "wine" : "gold"}>
                      {TIPOS_REPORTE[reporte.tipo].nombre}
                    </Badge>
                    <span className="text-xs tabular-nums text-cream/65">
                      {new Date(reporte.creadoEn).toLocaleString("es-ES")}
                    </span>
                  </div>
                  <p className="mt-4 text-body">{reporte.descripcion}</p>
                  <p className="mt-3 flex items-center gap-1.5 text-sm text-cream/75">
                    <MessageSquareWarning className="h-3.5 w-3.5 shrink-0 text-gold-300/80" aria-hidden />
                    {lugar(reporte.puntoId, reporte.lat, reporte.lon)}
                  </p>
                  <div className="hairline mt-5 flex flex-wrap gap-2 pt-4">
                    <form action={moderarReporteAction}>
                      <input type="hidden" name="id" value={reporte.id} />
                      <input type="hidden" name="estado" value="aprobado" />
                      <button type="submit" className="btn-primary">
                        <Check className="h-4 w-4" aria-hidden />
                        Aprobar y publicar
                      </button>
                    </form>
                    <form action={moderarReporteAction}>
                      <input type="hidden" name="id" value={reporte.id} />
                      <input type="hidden" name="estado" value="rechazado" />
                      <button type="submit" className="btn-outline">
                        <X className="h-4 w-4" aria-hidden />
                        Rechazar
                      </button>
                    </form>
                  </div>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="aprobados" className="space-y-4">
        <h2 id="aprobados" className="section-title">Aprobados recientes</h2>
        {aprobados.length === 0 ? (
          <p className="text-sm text-cream/75">No hay avisos aprobados en las últimas 24 horas.</p>
        ) : (
          <ul className="space-y-2">
            {aprobados.map((reporte) => (
              <li
                key={reporte.id}
                className="surface border-emerald-400/15 bg-emerald-400/[0.03] px-5 py-4 text-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-cream/85">
                      <span className="font-semibold text-cream">
                        {TIPOS_REPORTE[reporte.tipo].nombre}:
                      </span>{" "}
                      {reporte.descripcion}
                    </p>
                    <p className="mt-1 text-xs text-cream/65">
                      {lugar(reporte.puntoId, reporte.lat, reporte.lon)} ·{" "}
                      {new Date(reporte.creadoEn).toLocaleString("es-ES")}
                    </p>
                  </div>
                  <form action={moderarReporteAction}>
                    <input type="hidden" name="id" value={reporte.id} />
                    <input type="hidden" name="estado" value="rechazado" />
                    <button type="submit" className="btn-ghost">
                      <X className="h-3.5 w-3.5" aria-hidden />
                      Retirar
                    </button>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="rechazados" className="space-y-4">
        <h2 id="rechazados" className="section-title">Rechazados recientemente</h2>
        {rechazados.length === 0 ? (
          <p className="text-sm text-cream/75">Todavía no has rechazado ningún aviso.</p>
        ) : (
          <ul className="space-y-2">
            {rechazados.map((reporte) => (
              <li
                key={reporte.id}
                className="surface px-5 py-3.5 text-sm text-cream/80"
              >
                <p>
                  <span className="font-semibold text-cream/90">
                    {TIPOS_REPORTE[reporte.tipo].nombre}:
                  </span>{" "}
                  {reporte.descripcion}
                </p>
                <p className="mt-1 text-xs text-cream/65">
                  {reporte.moderadoPor ?? "—"} ·{" "}
                  {reporte.moderadoEn
                    ? new Date(reporte.moderadoEn).toLocaleString("es-ES")
                    : "sin fecha"}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="surface flex items-start gap-3 border-amber-400/25 bg-amber-400/[0.06] px-5 py-4 text-sm leading-[1.7] text-amber-100">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
        <p>
          Rechaza avisos con datos personales, insultos, publicidad o emergencias. Para una
          emergencia real, la vía es el 112, no este panel.
        </p>
      </div>
    </div>
  );
}
