import Link from "next/link";
import {
  BarChart3,
  CheckCircle2,
  Clock3,
  MapPin,
  MessageSquareWarning,
  ShieldCheck,
} from "lucide-react";
import { Badge, Card } from "@/components/ui";
import { AdminNotice, AdminPageHeader, AdminStat } from "@/components/admin/AdminUI";
import { listarReportesDesde } from "@/lib/db/reportes";
import { getPoint } from "@/lib/data/places";
import { ESTADOS_REPORTE, TIPOS_REPORTE } from "@/lib/reportes";
import { resumirReportes } from "@/lib/reportes-analitica";
import type { EstadoReporte, TipoReporte } from "@/lib/types";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Analítica de avisos · Panel",
  robots: { index: false, follow: false },
};

const DIAS = 7;

function Barra({
  etiqueta,
  valor,
  maximo,
  tono = "bg-gold-400",
}: {
  etiqueta: string;
  valor: number;
  maximo: number;
  tono?: string;
}) {
  const ancho = maximo > 0 ? Math.max(2, Math.round((valor / maximo) * 100)) : 0;
  return (
    <li
      className="space-y-2"
      role="img"
      aria-label={`${etiqueta}: ${valor} ${valor === 1 ? "aviso" : "avisos"}`}
    >
      <div className="flex items-center justify-between gap-3 text-sm">
        <span className="text-cream/85">{etiqueta}</span>
        <span className="kpi text-base text-cream">{valor}</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-white/[0.10]">
        <div className={tono} style={{ width: `${ancho}%`, height: "100%" }} />
      </div>
    </li>
  );
}

function nombrePunto(id: string): string {
  try {
    return getPoint(id).nombre;
  } catch {
    return id;
  }
}

export default async function AdminAnaliticaPage() {
  const desde = new Date(Date.now() - DIAS * 24 * 60 * 60 * 1000);
  const reportes = await listarReportesDesde(desde);
  const resumen = resumirReportes(reportes);
  const maxTipo = Math.max(...Object.values(resumen.porTipo), 1);
  const maxHora = Math.max(...resumen.porHora, 1);
  const maxDia = Math.max(...resumen.porDia.map((d) => d.total), 1);

  return (
    <div className="space-y-8">
      <AdminPageHeader
        eyebrow="Analítica anónima"
        icon={<BarChart3 className="h-3.5 w-3.5" aria-hidden />}
        title="Avisos ciudadanos"
        description={`Agregados de los últimos ${DIAS} días a partir de los avisos recibidos. No se muestran nombres, IP ni datos personales: solo recuentos.`}
        breadcrumb={[
          { label: "Panel", href: "/admin" },
          { label: "Analítica" },
        ]}
        actions={
          <>
            <Link href="/admin/reportes" className="btn-primary">
              <MessageSquareWarning className="h-4 w-4" aria-hidden />
              Moderación
            </Link>
            <Link href="/admin" className="btn-outline">
              Volver al panel
            </Link>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <AdminStat
          label="Avisos recibidos"
          value={resumen.total}
          hint={`en ${DIAS} días`}
          icon={<MessageSquareWarning className="h-4 w-4" />}
          tone="plum"
        />
        <AdminStat
          label="Pendientes"
          value={resumen.porEstado.pendiente}
          hint="esperando revisión"
          icon={<Clock3 className="h-4 w-4" />}
          tone="amber"
        />
        <AdminStat
          label="Aprobados"
          value={resumen.porEstado.aprobado}
          hint="publicados en su momento"
          icon={<CheckCircle2 className="h-4 w-4" />}
          tone="green"
        />
        <AdminStat
          label="Tasa de aprobación"
          value={
            resumen.tasaAprobacion === null
              ? "—"
              : `${Math.round(resumen.tasaAprobacion * 100)} %`
          }
          hint="sobre avisos ya resueltos"
          icon={<ShieldCheck className="h-4 w-4" />}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5 sm:p-6">
          <p className="eyebrow">Por tipo</p>
          <ul className="mt-5 space-y-4" aria-label="Avisos por tipo">
            {(Object.keys(resumen.porTipo) as TipoReporte[]).map((tipo) => (
              <Barra
                key={tipo}
                etiqueta={TIPOS_REPORTE[tipo].nombre}
                valor={resumen.porTipo[tipo]}
                maximo={maxTipo}
              />
            ))}
          </ul>
        </Card>

        <Card className="p-5 sm:p-6">
          <p className="eyebrow">Por estado</p>
          <ul className="mt-5 space-y-4" aria-label="Avisos por estado">
            {(Object.keys(resumen.porEstado) as EstadoReporte[]).map((estado) => (
              <Barra
                key={estado}
                etiqueta={ESTADOS_REPORTE[estado]}
                valor={resumen.porEstado[estado]}
                maximo={resumen.total || 1}
                tono={
                  estado === "aprobado"
                    ? "bg-emerald-400"
                    : estado === "rechazado"
                      ? "bg-wine"
                      : "bg-gold-400"
                }
              />
            ))}
          </ul>
        </Card>

        <Card className="p-5 sm:p-6">
          <p className="eyebrow flex items-center gap-2">
            <Clock3 className="h-3.5 w-3.5" aria-hidden />
            Por hora del día
          </p>
          <div className="mt-6 flex h-32 items-end gap-1" aria-hidden>
            {resumen.porHora.map((total, hora) => (
              <div
                key={hora}
                className="flex-1 rounded-t-md bg-gold-400/70 transition hover:bg-gold-400"
                style={{
                  height: `${Math.max(3, Math.round((total / maxHora) * 100))}%`,
                  opacity: total === 0 ? 0.15 : 1,
                }}
                title={`${String(hora).padStart(2, "0")}:00 · ${total}`}
              />
            ))}
          </div>
          <div className="mt-2 flex justify-between text-xs text-cream/75">
            <span>00 h</span>
            <span>06 h</span>
            <span>12 h</span>
            <span>18 h</span>
            <span>23 h</span>
          </div>
          <p className="sr-only">
            Distribución por hora: {resumen.porHora.map((total, hora) => `${hora} h, ${total} avisos`).join("; ")}.
          </p>
        </Card>

        <Card className="p-5 sm:p-6">
          <p className="eyebrow flex items-center gap-2">
            <MapPin className="h-3.5 w-3.5" aria-hidden />
            Puntos con más avisos
          </p>
          {resumen.porPunto.length === 0 ? (
            <p className="mt-5 text-sm text-cream/80">
              Todavía no hay avisos asociados a un punto del mapa.
            </p>
          ) : (
            <ul className="mt-5 space-y-4" aria-label="Avisos por punto del mapa">
              {resumen.porPunto.map((punto) => (
                <Barra
                  key={punto.puntoId}
                  etiqueta={nombrePunto(punto.puntoId)}
                  valor={punto.total}
                  maximo={resumen.porPunto[0]?.total ?? 1}
                  tono="bg-plum-400"
                />
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card className="p-5 sm:p-6">
        <p className="eyebrow">Últimos {DIAS} días</p>
        <ul className="mt-5 space-y-4" aria-label="Avisos por día">
          {resumen.porDia.map((dia) => (
            <Barra
              key={dia.fecha}
              etiqueta={new Date(`${dia.fecha}T12:00:00`).toLocaleDateString("es-ES", {
                weekday: "short",
                day: "numeric",
                month: "short",
              })}
              valor={dia.total}
              maximo={maxDia}
              tono="bg-emerald-400/80"
            />
          ))}
        </ul>
      </Card>

      <AdminNotice tone="info" title="Privacidad de los datos">
        <Badge tone="outline">Anónimo</Badge>{" "}
        <span className="block pt-2">
          Los avisos son anónimos y no se guarda la IP. Esta analítica solo cuenta avisos por tipo,
          estado, punto y hora; no permite identificar a ninguna persona. Para datos de afluencia
          reales hace falta una fuente municipal o un estudio de campo.
        </span>
      </AdminNotice>
    </div>
  );
}
