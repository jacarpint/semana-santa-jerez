import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Database,
  MessageSquareWarning,
  Send,
  Settings2,
} from "lucide-react";
import { Badge, Card } from "@/components/ui";
import {
  AdminNotice,
  AdminPageHeader,
  AdminSectionTitle,
  AdminStat,
} from "@/components/admin/AdminUI";
import { COFRADIA_DAYS } from "@/lib/data/cofradias";
import { getDay } from "@/lib/demo-clock";
import { getUltimaPublicacion, listCofradias } from "@/lib/db/cofradias";
import { getAjustes } from "@/lib/db/ajustes";
import { getRuntimeInfo } from "@/lib/data/runtime";
import { contarReportesPendientes } from "@/lib/db/reportes";
import { publicarAction } from "@/app/admin/actions";

export const dynamic = "force-dynamic";

interface PageProps {
  searchParams: Promise<{ publicado?: string }>;
}

export default async function AdminHomePage({ searchParams }: PageProps) {
  const { publicado } = await searchParams;
  const cofradias = await listCofradias();
  const ultima = await getUltimaPublicacion();
  const ajustes = await getAjustes();
  const runtime = await getRuntimeInfo();
  const pendientes = await contarReportesPendientes();
  const porDia = COFRADIA_DAYS.map((day) => ({
    day,
    cofradias: cofradias.filter((cofradia) => cofradia.dia === day),
  })).filter((grupo) => grupo.cofradias.length > 0);

  return (
    <div className="space-y-9">
      <AdminPageHeader
        eyebrow="Resumen"
        title="Panel de la Semana Santa"
        description="Un vistazo al estado de los datos, la última publicación y los avisos que necesitan tu revisión."
        breadcrumb={[{ label: "Panel" }]}
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <AdminStat
          label="Base de datos"
          value={cofradias.length}
          hint="cofradías en PGlite"
          icon={<Database className="h-4 w-4" />}
          tone="plum"
        />
        <AdminStat
          label="Última publicación"
          value={ultima ? `v${ultima.version}` : "—"}
          hint={
            ultima
              ? `${new Date(ultima.createdAt).toLocaleString("es-ES")} · ${ultima.createdBy}`
              : "Todavía no has publicado"
          }
          icon={<Send className="h-4 w-4" />}
        />
        <AdminStat
          label="Estado"
          value={runtime.source === "published" ? `En vivo · v${runtime.version}` : "Demo"}
          hint={
            runtime.source === "published"
              ? `Sirviendo ${cofradias.length} fichas publicadas. Los cambios nuevos aparecen al publicar.`
              : "Sirviendo el dataset de demostración. Publica para activar los datos del panel."
          }
          icon={<CheckCircle2 className="h-4 w-4" />}
          tone={runtime.source === "published" ? "green" : "amber"}
        />
        <AdminStat
          label="Ajustes"
          value={`${ajustes.margenCorteMin} min`}
          hint="margen de los cortes"
          icon={<Settings2 className="h-4 w-4" />}
          tone="gold"
        />
      </div>

      <div className="space-y-5">
        {publicado && (
          <AdminNotice tone="success" title="Versión publicada">
            Publicada la versión <strong>v{publicado}</strong>. La app pública ya la está sirviendo
            desde <code>latest.json</code>, sin reconstruir.
          </AdminNotice>
        )}

        {pendientes > 0 && (
          <AdminNotice tone="warning" title="Avisos pendientes de moderación">
            Hay <strong>{pendientes}</strong>{" "}
            {pendientes === 1 ? "aviso ciudadano" : "avisos ciudadanos"} pendiente
            {pendientes === 1 ? "" : "s"} de revisar.{" "}
            <Link
              href="/admin/reportes"
              className="focus-ring min-h-7 rounded-md font-semibold text-gold-200 underline underline-offset-4 transition hover:text-gold-300"
            >
              Revisar avisos
            </Link>
          </AdminNotice>
        )}
      </div>

      <Card className="overflow-hidden border-gold-400/25 p-0">
        <div className="border-b border-white/[0.08] bg-gradient-to-r from-gold-400/[0.10] via-plum-500/[0.06] to-transparent px-5 py-5 sm:px-6">
          <p className="eyebrow flex items-center gap-2">
            <Send className="h-3.5 w-3.5" aria-hidden />
            Publicar temporada
          </p>
          <p className="mt-3 max-w-2xl text-sm leading-[1.7] text-cream/85">
            Genera una versión inmutable y actualiza <code>latest.json</code>. Los cambios se
            aplican en la siguiente petición, sin reconstruir ni desplegar.
          </p>
        </div>
        <div className="px-5 py-5 sm:px-6">
          <form action={publicarAction} className="flex flex-col gap-3 sm:flex-row">
            <input
              name="nota"
              aria-label="Nota de la versión (opcional)"
              placeholder="Nota de la versión (opcional)"
              className="field sm:w-72"
            />
            <button type="submit" className="btn-primary justify-center sm:min-w-40">
              <Send className="h-4 w-4" aria-hidden />
              Publicar
            </button>
          </form>
        </div>
      </Card>

      <section aria-labelledby="cofradias-titulo" className="space-y-6">
        <AdminSectionTitle
          eyebrow="Datos"
          title={<span id="cofradias-titulo">Cofradías</span>}
          description="Edita horarios, controles, cortejo, itinerario oficial y trazado georreferenciado."
          action={<Badge tone="outline">{cofradias.length} fichas</Badge>}
        />
        <div className="space-y-7">
          {porDia.map((grupo) => (
            <div key={grupo.day}>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h3 className="label flex items-center gap-2">
                  <span className="h-px w-4 bg-gold-400/50" aria-hidden />
                  {getDay(grupo.day).nombre}
                </h3>
                <Badge tone="outline">{grupo.cofradias.length}</Badge>
              </div>
              <div className="card overflow-hidden p-0">
                {grupo.cofradias.map((cofradia) => (
                  <Link
                    key={cofradia.id}
                    href={`/admin/cofradias/${cofradia.slug}`}
                    className="focus-ring group flex min-h-16 items-center gap-4 border-b border-white/[0.06] px-4 py-3 transition last:border-b-0 hover:bg-white/[0.05]"
                  >
                    <span
                      className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-lg"
                      style={{
                        backgroundColor: `${cofradia.colores.tunica}22`,
                        border: `1px solid ${cofradia.colores.acento}55`,
                      }}
                      aria-hidden
                    >
                      {cofradia.emblema}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-display text-lg text-cream">
                        {cofradia.nombreCorto}
                      </span>
                      <span className="mt-0.5 block truncate text-sm text-cream/75">
                        {cofradia.templo}
                      </span>
                    </span>
                    <span className="hidden text-right text-sm tabular-nums text-cream/75 sm:block">
                      Cruz {cofradia.horario.salida} · Último paso{" "}
                      {cofradia.horario.salidaUltimoPaso}
                    </span>
                    <ArrowRight
                      className="h-4 w-4 shrink-0 text-gold-300/80 transition group-hover:translate-x-0.5"
                      aria-hidden
                    />
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
