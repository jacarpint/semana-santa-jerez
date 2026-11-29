import Link from "next/link";
import {
  BarChart3,
  Check,
  CheckCircle2,
  Clock3,
  MapPin,
  MessageSquareWarning,
  ShieldX,
  X,
} from "lucide-react";
import { Badge, Card, EmptyState } from "@/components/ui";
import { AdminNotice, AdminPageHeader, AdminSectionTitle } from "@/components/admin/AdminUI";
import { moderarReporteAction } from "@/app/admin/actions";
import {
  listarReportesAprobados,
  listarReportesModerados,
  listarReportesPendientes,
} from "@/lib/db/reportes";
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
    <div className="space-y-9">
      <AdminPageHeader
        eyebrow="Moderación"
        icon={<MessageSquareWarning className="h-3.5 w-3.5" aria-hidden />}
        title="Avisos ciudadanos"
        description="Revisa los avisos antes de publicarlos. Nada aparece en la web sin aprobación. Los aprobados caducan a las 6 horas."
        breadcrumb={[
          { label: "Panel", href: "/admin" },
          { label: "Avisos" },
        ]}
        actions={
          <>
            <Link href="/admin/analitica" className="btn-outline">
              <BarChart3 className="h-4 w-4" aria-hidden />
              Analítica
            </Link>
            <Link href="/admin" className="btn-ghost">
              Volver al panel
            </Link>
          </>
        }
      />

      <div className="space-y-4">
        {ok && (
          <AdminNotice tone="success" title="Aviso moderado">
            La lista pública se ha actualizado.
          </AdminNotice>
        )}
        {error && (
          <AdminNotice tone="danger" title="No se pudo moderar">
            {error}
          </AdminNotice>
        )}
      </div>

      <section aria-labelledby="pendientes" className="space-y-5">
        <AdminSectionTitle
          eyebrow="Cola de revisión"
          title={<span id="pendientes">Pendientes</span>}
          description="Decide qué avisos se publican. Nada se muestra en la web sin tu aprobación."
          action={
            <Badge tone={pendientes.length > 0 ? "gold" : "outline"}>
              {pendientes.length} {pendientes.length === 1 ? "aviso" : "avisos"}
            </Badge>
          }
        />

        {pendientes.length === 0 ? (
          <EmptyState
            icon={<CheckCircle2 className="h-6 w-6" aria-hidden />}
            title="Todo al día"
            description="No hay avisos pendientes de moderación."
          />
        ) : (
          <ul className="grid gap-4 lg:grid-cols-2">
            {pendientes.map((reporte) => (
              <li key={reporte.id}>
                <Card className="flex h-full flex-col gap-4 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <Badge tone={reporte.tipo === "incidencia" ? "wine" : "gold"}>
                      <MessageSquareWarning className="mr-1 h-3 w-3" aria-hidden />
                      {TIPOS_REPORTE[reporte.tipo].nombre}
                    </Badge>
                    <span className="flex items-center gap-1.5 text-xs tabular-nums text-cream/75">
                      <Clock3 className="h-3.5 w-3.5" aria-hidden />
                      {new Date(reporte.creadoEn).toLocaleString("es-ES")}
                    </span>
                  </div>

                  <p className="text-body">{reporte.descripcion}</p>

                  <p className="flex items-center gap-2 text-sm text-cream/80">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-gold-300" aria-hidden />
                    {lugar(reporte.puntoId, reporte.lat, reporte.lon)}
                  </p>

                  <div className="hairline mt-auto flex flex-wrap gap-2 pt-4">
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
        <AdminSectionTitle
          eyebrow="Últimas 24 horas"
          title={<span id="aprobados">Aprobados recientes</span>}
          action={<Badge tone="green">Publicados</Badge>}
        />
        {aprobados.length === 0 ? (
          <p className="surface px-5 py-4 text-sm text-cream/80">
            No hay avisos aprobados en las últimas 24 horas.
          </p>
        ) : (
          <ul className="space-y-2">
            {aprobados.map((reporte) => (
              <li
                key={reporte.id}
                className="surface border-emerald-400/20 bg-emerald-400/[0.04] px-5 py-4 text-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-cream/85">
                      <span className="font-semibold text-cream">
                        {TIPOS_REPORTE[reporte.tipo].nombre}:
                      </span>{" "}
                      {reporte.descripcion}
                    </p>
                    <p className="mt-1 text-xs text-cream/75">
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
        <AdminSectionTitle
          eyebrow="Historial"
          title={<span id="rechazados">Rechazados recientemente</span>}
          action={<Badge tone="wine">No publicados</Badge>}
        />
        {rechazados.length === 0 ? (
          <p className="surface px-5 py-4 text-sm text-cream/80">
            Todavía no has rechazado ningún aviso.
          </p>
        ) : (
          <ul className="space-y-2">
            {rechazados.map((reporte) => (
              <li key={reporte.id} className="surface px-5 py-3.5 text-sm text-cream/85">
                <p>
                  <span className="font-semibold text-cream">
                    {TIPOS_REPORTE[reporte.tipo].nombre}:
                  </span>{" "}
                  {reporte.descripcion}
                </p>
                <p className="mt-1 flex items-center gap-1.5 text-xs text-cream/75">
                  <ShieldX className="h-3.5 w-3.5" aria-hidden />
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

      <AdminNotice tone="warning" title="Criterios de moderación">
        Rechaza avisos con datos personales, insultos, publicidad o emergencias. Para una emergencia
        real, la vía es el 112, no este panel.
      </AdminNotice>
    </div>
  );
}
