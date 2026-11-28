import Link from "next/link";
import { ArrowLeft, BarChart3, MessageSquareWarning, ShieldCheck } from "lucide-react";
import { Badge, Card } from "@/components/ui";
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
    <li className="space-y-2">
      <div className="flex items-center justify-between gap-3 text-sm">
        <span className="text-cream/80">{etiqueta}</span>
        <span className="font-semibold tabular-nums text-cream">{valor}</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-white/[0.08]">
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
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <p className="eyebrow flex items-center gap-2">
            <BarChart3 className="h-3.5 w-3.5" aria-hidden />
            Analítica anónima
          </p>
          <h1 className="display mt-3 text-4xl text-cream sm:text-5xl">Avisos ciudadanos</h1>
          <p className="text-lead mt-4 max-w-2xl">
            Agregados de los últimos {DIAS} días a partir de los avisos recibidos. No se muestran
            nombres, IP ni datos personales: solo recuentos.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/reportes" className="btn-outline">
            <MessageSquareWarning className="h-4 w-4" aria-hidden />
            Moderación
          </Link>
          <Link href="/admin" className="btn-outline">
            <ArrowLeft className="h-4 w-4" aria-hidden />
            Volver al panel
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-5">
          <p className="eyebrow">Avisos recibidos</p>
          <p className="mt-4 font-sans text-4xl font-semibold tabular-nums leading-none text-cream">{resumen.total}</p>
          <p className="mt-2 text-sm text-cream/70">en {DIAS} días</p>
        </Card>
        <Card className="p-5">
          <p className="eyebrow">Pendientes</p>
          <p className="mt-4 font-sans text-4xl font-semibold tabular-nums leading-none text-amber-100">
            {resumen.porEstado.pendiente}
          </p>
          <p className="mt-2 text-sm text-cream/70">esperando revisión</p>
        </Card>
        <Card className="p-5">
          <p className="eyebrow">Aprobados</p>
          <p className="mt-4 font-sans text-4xl font-semibold tabular-nums leading-none text-emerald-200">
            {resumen.porEstado.aprobado}
          </p>
          <p className="mt-2 text-sm text-cream/70">publicados en su momento</p>
        </Card>
        <Card className="p-5">
          <p className="eyebrow flex items-center gap-2">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden />
            Tasa de aprobación
          </p>
          <p className="mt-4 font-sans text-4xl font-semibold tabular-nums leading-none text-cream">
            {resumen.tasaAprobacion === null
              ? "—"
              : `${Math.round(resumen.tasaAprobacion * 100)} %`}
          </p>
          <p className="mt-2 text-sm text-cream/70">sobre avisos ya resueltos</p>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5 sm:p-6">
          <p className="eyebrow">Por tipo</p>
          <ul className="mt-5 space-y-4">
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
          <ul className="mt-5 space-y-4">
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
                      ? "bg-red-400"
                      : "bg-gold-400"
                }
              />
            ))}
          </ul>
        </Card>

        <Card className="p-5 sm:p-6">
          <p className="eyebrow">Por hora del día</p>
          <div className="mt-6 flex h-32 items-end gap-1" aria-hidden>
            {resumen.porHora.map((total, hora) => (
              <div
                key={hora}
                className="flex-1 rounded-t-md bg-gold-400/60 transition hover:bg-gold-400"
                style={{
                  height: `${Math.max(3, Math.round((total / maxHora) * 100))}%`,
                  opacity: total === 0 ? 0.15 : 1,
                }}
                title={`${String(hora).padStart(2, "0")}:00 · ${total}`}
              />
            ))}
          </div>
          <div className="mt-2 flex justify-between text-xs text-cream/70">
            <span>00 h</span>
            <span>06 h</span>
            <span>12 h</span>
            <span>18 h</span>
            <span>23 h</span>
          </div>
        </Card>

        <Card className="p-5 sm:p-6">
          <p className="eyebrow">Puntos con más avisos</p>
          {resumen.porPunto.length === 0 ? (
            <p className="mt-5 text-sm text-cream/75">
              Todavía no hay avisos asociados a un punto del mapa.
            </p>
          ) : (
            <ul className="mt-5 space-y-4">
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
        <ul className="mt-5 space-y-4">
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

      <div className="surface flex items-start gap-3 px-5 py-4 text-sm leading-[1.7] text-cream/75">
        <Badge tone="outline">Privacidad</Badge>
        <p>
          Los avisos son anónimos y no se guarda la IP. Esta analítica solo cuenta avisos por tipo,
          estado, punto y hora; no permite identificar a ninguna persona. Para datos de afluencia
          reales hace falta una fuente municipal o un estudio de campo.
        </p>
      </div>
    </div>
  );
}
