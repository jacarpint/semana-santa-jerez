import Link from "next/link";
import { ArrowRight, CheckCircle2, Database, MessageSquareWarning, Send, Settings2 } from "lucide-react";
import { Badge, Card, SectionTitle } from "@/components/ui";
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
    <div className="space-y-8">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-5">
          <p className="eyebrow flex items-center gap-2">
            <Database className="h-3.5 w-3.5" aria-hidden />
            Base de datos
          </p>
          <p className="mt-4 font-sans text-4xl font-semibold tabular-nums leading-none text-cream">
            {cofradias.length}
          </p>
          <p className="mt-2 text-sm text-cream/70">cofradías en PGlite</p>
        </Card>
        <Card className="p-5">
          <p className="eyebrow">Última publicación</p>
          <p className="mt-4 font-sans text-4xl font-semibold tabular-nums leading-none text-cream">
            {ultima ? `v${ultima.version}` : "—"}
          </p>
          <p className="mt-2 text-sm leading-relaxed text-cream/70">
            {ultima
              ? `${new Date(ultima.createdAt).toLocaleString("es-ES")} · ${ultima.createdBy}`
              : "Todavía no has publicado"}
          </p>
        </Card>
        <Card className="p-5">
          <p className="eyebrow">Estado</p>
          <p className="mt-4 flex items-center gap-2 font-display text-2xl text-cream">
            <CheckCircle2 className="h-5 w-5 text-emerald-300" aria-hidden />
            {runtime.source === "published" ? `En vivo · v${runtime.version}` : "Demo"}
          </p>
          <p className="mt-2 text-sm leading-relaxed text-cream/70">
            {runtime.source === "published"
              ? `Sirviendo ${cofradias.length} fichas publicadas. Los cambios nuevos aparecen al publicar.`
              : "Sirviendo el dataset de demostración. Publica para activar los datos del panel."}
          </p>
        </Card>
        <Card className="p-5">
          <p className="eyebrow flex items-center gap-2">
            <Settings2 className="h-3.5 w-3.5" aria-hidden />
            Ajustes
          </p>
          <p className="mt-4 font-sans text-4xl font-semibold tabular-nums leading-none text-cream">
            {ajustes.margenCorteMin} min
          </p>
          <p className="mt-2 text-sm text-cream/70">margen de los cortes</p>
          <Link
            href="/admin/ajustes"
            className="focus-ring mt-3 inline-flex min-h-7 items-center gap-1 text-sm font-semibold text-gold-200 transition hover:text-gold-300"
          >
            Cambiar <ArrowRight className="h-3.5 w-3.5" aria-hidden />
          </Link>
        </Card>
      </div>

      {publicado && (
        <div className="surface flex items-start gap-3 border-emerald-400/25 bg-emerald-400/[0.07] px-5 py-4 text-sm leading-relaxed text-emerald-100">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
          <p>
            Publicada la versión <strong>v{publicado}</strong>. La app pública ya la está sirviendo
            desde <code>latest.json</code>, sin reconstruir.
          </p>
        </div>
      )}

      {pendientes > 0 && (
        <div className="surface flex flex-wrap items-center gap-2 border-amber-400/25 bg-amber-400/[0.06] px-5 py-4 text-sm text-amber-100">
          <MessageSquareWarning className="h-5 w-5 shrink-0" aria-hidden />
          Hay <strong>{pendientes}</strong> {pendientes === 1 ? "aviso ciudadano" : "avisos ciudadanos"} pendiente{pendientes === 1 ? "" : "s"} de moderación.
          <Link href="/admin/reportes" className="font-semibold text-gold-200 underline underline-offset-4">
            Revisar
          </Link>
        </div>
      )}

      <Card className="p-5 sm:p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="eyebrow flex items-center gap-2">
              <Send className="h-3.5 w-3.5" aria-hidden />
              Publicar temporada
            </p>
            <p className="mt-3 max-w-xl text-sm leading-[1.7] text-cream/75">
              Genera una versión inmutable y actualiza <code>latest.json</code>. Los cambios se
              aplican en la siguiente petición, sin reconstruir ni desplegar.
            </p>
          </div>
          <form action={publicarAction} className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
            <input
              name="nota"
              placeholder="Nota de la versión (opcional)"
              className="field sm:w-64"
            />
            <button type="submit" className="btn-primary justify-center">
              <Send className="h-4 w-4" aria-hidden />
              Publicar
            </button>
          </form>
        </div>
      </Card>

      <section>
        <SectionTitle
          eyebrow="Datos"
          title="Cofradías"
          description="Edita horarios, controles, cortejo, itinerario oficial y trazado georreferenciado."
          action={<Badge tone="outline">{cofradias.length} fichas</Badge>}
        />
        <div className="mt-6 space-y-7">
          {porDia.map((grupo) => (
            <div key={grupo.day}>
              <h3 className="label">{getDay(grupo.day).nombre}</h3>
              <div className="card mt-3 overflow-hidden p-0">
                {grupo.cofradias.map((cofradia) => (
                  <Link
                    key={cofradia.id}
                    href={`/admin/cofradias/${cofradia.slug}`}
                    className="focus-ring flex min-h-16 items-center gap-4 border-b border-white/[0.06] px-4 py-3 transition last:border-b-0 hover:bg-white/[0.04]"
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
                      <span className="block truncate font-display text-lg text-cream">{cofradia.nombreCorto}</span>
                      <span className="mt-0.5 block truncate text-sm text-cream/70">
                        {cofradia.templo}
                      </span>
                    </span>
                    <span className="hidden text-right text-sm tabular-nums text-cream/70 sm:block">
                      Cruz {cofradia.horario.salida} · Último paso {cofradia.horario.salidaUltimoPaso}
                    </span>
                    <ArrowRight className="h-4 w-4 shrink-0 text-gold-300/80" aria-hidden />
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
