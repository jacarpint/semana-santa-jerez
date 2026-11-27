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
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="eyebrow flex items-center gap-2">
            <MessageSquareWarning className="h-3.5 w-3.5" aria-hidden />
            Moderación
          </p>
          <h1 className="mt-1 font-display text-3xl text-cream">Avisos ciudadanos</h1>
          <p className="mt-1 max-w-2xl text-sm leading-relaxed text-cream/50">
            Revisa los avisos antes de publicarlos. Nada aparece en la web sin aprobación. Los
            aprobados caducan a las 6 horas.
          </p>
        </div>
        <Link href="/admin" className="btn-outline text-xs">
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
          Volver al panel
        </Link>
        <Link href="/admin/analitica" className="btn-outline text-xs">
          <BarChart3 className="h-3.5 w-3.5" aria-hidden />
          Analítica
        </Link>
      </div>

      {ok && (
        <div className="rounded-2xl border border-emerald-400/25 bg-emerald-400/[0.08] px-4 py-3 text-sm text-emerald-100">
          Aviso moderado. La lista pública se ha actualizado.
        </div>
      )}
      {error && (
        <div className="rounded-2xl border border-red-400/30 bg-red-400/[0.08] px-4 py-3 text-sm text-red-100">
          {error}
        </div>
      )}

      <section aria-labelledby="pendientes" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 id="pendientes" className="font-display text-xl text-cream">
            Pendientes
          </h2>
          <Badge tone={pendientes.length > 0 ? "gold" : "outline"}>
            {pendientes.length} {pendientes.length === 1 ? "aviso" : "avisos"}
          </Badge>
        </div>

        {pendientes.length === 0 ? (
          <p className="rounded-2xl border border-white/[0.07] bg-white/[0.02] px-4 py-3 text-sm text-cream/55">
            No hay avisos pendientes.
          </p>
        ) : (
          <ul className="space-y-3">
            {pendientes.map((reporte) => (
              <li key={reporte.id}>
                <Card className="p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Badge tone={reporte.tipo === "incidencia" ? "wine" : "gold"}>
                      {TIPOS_REPORTE[reporte.tipo].nombre}
                    </Badge>
                    <span className="text-[0.625rem] tabular-nums text-cream/45">
                      {new Date(reporte.creadoEn).toLocaleString("es-ES")}
                    </span>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-cream/80">
                    {reporte.descripcion}
                  </p>
                  <p className="mt-1 text-[0.6875rem] text-cream/55">
                    {lugar(reporte.puntoId, reporte.lat, reporte.lon)}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <form action={moderarReporteAction}>
                      <input type="hidden" name="id" value={reporte.id} />
                      <input type="hidden" name="estado" value="aprobado" />
                      <button type="submit" className="btn-primary text-xs">
                        <Check className="h-3.5 w-3.5" aria-hidden />
                        Aprobar y publicar
                      </button>
                    </form>
                    <form action={moderarReporteAction}>
                      <input type="hidden" name="id" value={reporte.id} />
                      <input type="hidden" name="estado" value="rechazado" />
                      <button type="submit" className="btn-outline text-xs">
                        <X className="h-3.5 w-3.5" aria-hidden />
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

      <section aria-labelledby="aprobados" className="space-y-3">
        <h2 id="aprobados" className="font-display text-xl text-cream">
          Aprobados recientes
        </h2>
        {aprobados.length === 0 ? (
          <p className="text-sm text-cream/50">No hay avisos aprobados en las últimas 24 horas.</p>
        ) : (
          <ul className="space-y-2">
            {aprobados.map((reporte) => (
              <li
                key={reporte.id}
                className="rounded-2xl border border-emerald-400/15 bg-emerald-400/[0.03] px-4 py-3 text-xs text-cream/65"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <span className="font-medium text-cream/80">
                      {TIPOS_REPORTE[reporte.tipo].nombre}:
                    </span>{" "}
                    {reporte.descripcion}
                    <span className="mt-1 block text-[0.625rem] text-cream/40">
                      {lugar(reporte.puntoId, reporte.lat, reporte.lon)} ·{" "}
                      {new Date(reporte.creadoEn).toLocaleString("es-ES")}
                    </span>
                  </div>
                  <form action={moderarReporteAction}>
                    <input type="hidden" name="id" value={reporte.id} />
                    <input type="hidden" name="estado" value="rechazado" />
                    <button type="submit" className="btn-ghost text-[0.6875rem]">
                      <X className="h-3 w-3" aria-hidden />
                      Retirar
                    </button>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="rechazados" className="space-y-3">
        <h2 id="rechazados" className="font-display text-xl text-cream">
          Rechazados recientemente
        </h2>
        {rechazados.length === 0 ? (
          <p className="text-sm text-cream/50">Todavía no has rechazado ningún aviso.</p>
        ) : (
          <ul className="space-y-2">
            {rechazados.map((reporte) => (
              <li
                key={reporte.id}
                className="rounded-2xl border border-white/[0.06] bg-white/[0.02] px-4 py-2.5 text-xs text-cream/55"
              >
                <span className="font-medium text-cream/75">
                  {TIPOS_REPORTE[reporte.tipo].nombre}:
                </span>{" "}
                {reporte.descripcion}
                <span className="mt-1 block text-[0.625rem] text-cream/35">
                  {reporte.moderadoPor ?? "—"} ·{" "}
                  {reporte.moderadoEn
                    ? new Date(reporte.moderadoEn).toLocaleString("es-ES")
                    : "sin fecha"}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="flex items-start gap-2 rounded-2xl border border-amber-400/25 bg-amber-400/[0.06] px-4 py-3 text-xs leading-relaxed text-amber-100">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
        <span>
          Rechaza avisos con datos personales, insultos, publicidad o emergencias. Para una
          emergencia real, la vía es el 112, no este panel.
        </span>
      </div>
    </div>
  );
}
