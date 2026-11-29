import Link from "next/link";
import {
  ArrowLeft,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Filter,
  History,
  ScrollText,
  ShieldCheck,
} from "lucide-react";
import { Badge, Card, EmptyState } from "@/components/ui";
import {
  AdminField,
  AdminNotice,
  AdminPageHeader,
  AdminStat,
  AdminTableScroll,
} from "@/components/admin/AdminUI";
import {
  etiquetaAccion,
  etiquetaEntidad,
  resumenEntrada,
} from "@/lib/auditoria";
import { listarAuditoria, opcionesAuditoria } from "@/lib/db/auditoria";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Auditoría · Panel",
  robots: { index: false, follow: false },
};

interface PageProps {
  searchParams: Promise<{ accion?: string; entidad?: string; pagina?: string }>;
}

const FILTRO_MAX = 40;

function limpiar(valor: string | undefined): string | undefined {
  const texto = valor?.trim().slice(0, FILTRO_MAX);
  return texto ? texto : undefined;
}

function tonoAccion(accion: string): "gold" | "green" | "wine" | "neutral" | "plum" {
  if (accion === "aprobar") return "green";
  if (accion === "rechazar") return "wine";
  if (accion === "publicar" || accion === "restaurar") return "gold";
  if (accion === "restaurar-borrador") return "plum";
  return "neutral";
}

function fechaHora(iso: string): string {
  return new Date(iso).toLocaleString("es-ES", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function urlPagina(
  pagina: number,
  accion: string | undefined,
  entidad: string | undefined,
): string {
  const params = new URLSearchParams();
  if (accion) params.set("accion", accion);
  if (entidad) params.set("entidad", entidad);
  if (pagina > 1) params.set("pagina", String(pagina));
  const query = params.toString();
  return query ? `/admin/auditoria?${query}` : "/admin/auditoria";
}

export default async function AdminAuditoriaPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const accion = limpiar(params.accion);
  const entidad = limpiar(params.entidad);
  const pagina = Number(params.pagina);

  const [opciones, resultado] = await Promise.all([
    opcionesAuditoria(),
    listarAuditoria({ accion, entidad, pagina }),
  ]);
  const filtrado = Boolean(accion || entidad);

  return (
    <div className="space-y-8">
      <AdminPageHeader
        eyebrow="Auditoría"
        icon={<ScrollText className="h-3.5 w-3.5" aria-hidden />}
        title="Registro de cambios"
        description="Todo lo que se edita, publica o modera en el panel queda registrado con su autor y fecha. El registro no se puede modificar ni borrado desde la app."
        breadcrumb={[
          { label: "Panel", href: "/admin" },
          { label: "Auditoría" },
        ]}
        actions={
          <Link href="/admin" className="btn-outline">
            <ArrowLeft className="h-4 w-4" aria-hidden />
            Volver al panel
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <AdminStat
          label="Entradas con este filtro"
          value={resultado.total}
          hint={`página ${resultado.pagina} de ${resultado.totalPaginas}`}
          icon={<History className="h-4 w-4" />}
          tone="plum"
        />
        <AdminStat
          label="Última actividad"
          value={
            resultado.entradas[0]
              ? fechaHora(resultado.entradas[0].createdAt)
              : "—"
          }
          hint={
            resultado.entradas[0]
              ? etiquetaAccion(resultado.entradas[0].accion)
              : "Sin registros todavía"
          }
          icon={<ScrollText className="h-4 w-4" />}
          tone="gold"
        />
        <AdminStat
          label="Integridad"
          value="Solo lectura"
          hint="sin borrado desde la interfaz"
          icon={<ShieldCheck className="h-4 w-4" />}
          tone="green"
        />
      </div>

      <Card className="p-5 sm:p-6">
        <p className="eyebrow flex items-center gap-2">
          <Filter className="h-3.5 w-3.5" aria-hidden />
          Filtrar el registro
        </p>
        <form method="get" className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-end">
          <AdminField id="accion" label="Acción" className="sm:flex-1">
            <select id="accion" name="accion" defaultValue={accion ?? ""} className="field">
              <option value="">Todas las acciones</option>
              {opciones.acciones.map((valor) => (
                <option key={valor} value={valor}>
                  {etiquetaAccion(valor)}
                </option>
              ))}
            </select>
          </AdminField>

          <AdminField id="entidad" label="Entidad" className="sm:flex-1">
            <select id="entidad" name="entidad" defaultValue={entidad ?? ""} className="field">
              <option value="">Todas las entidades</option>
              {opciones.entidades.map((valor) => (
                <option key={valor} value={valor}>
                  {etiquetaEntidad(valor)}
                </option>
              ))}
            </select>
          </AdminField>

          <div className="flex flex-wrap items-center gap-2">
            <button type="submit" className="btn-primary">
              <Filter className="h-4 w-4" aria-hidden />
              Filtrar
            </button>
            {filtrado && (
              <Link href="/admin/auditoria" className="btn-ghost">
                Limpiar
              </Link>
            )}
          </div>
        </form>
      </Card>

      {filtrado && (
        <AdminNotice tone="info" title="Filtro activo">
          El registro muestra solo las entradas que coinciden con los filtros seleccionados.
        </AdminNotice>
      )}

      {resultado.entradas.length === 0 ? (
        <EmptyState
          icon={<History className="h-6 w-6" aria-hidden />}
          title="No hay entradas para este filtro"
          description="Cuando se edite una ficha, se cambien los ajustes o se publique una versión, aparecerá aquí."
        />
      ) : (
        <Card className="overflow-hidden p-0">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] px-5 py-4">
            <p className="eyebrow">Entradas registradas</p>
            <Badge tone="outline">{resultado.total} en total</Badge>
          </div>
          <AdminTableScroll>
            <table className="w-full min-w-[52rem] border-collapse text-left text-sm">
              <caption className="sr-only">
                Registro de auditoría con fecha, autor, acción, entidad y detalle del cambio
              </caption>
              <thead className="sticky top-0 z-10 bg-night-900/95 backdrop-blur">
                <tr className="label">
                  <th scope="col" className="border-b border-white/[0.10] px-5 py-3 font-semibold">
                    Fecha
                  </th>
                  <th scope="col" className="border-b border-white/[0.10] px-5 py-3 font-semibold">
                    Autor
                  </th>
                  <th scope="col" className="border-b border-white/[0.10] px-5 py-3 font-semibold">
                    Acción
                  </th>
                  <th scope="col" className="border-b border-white/[0.10] px-5 py-3 font-semibold">
                    Entidad
                  </th>
                  <th scope="col" className="border-b border-white/[0.10] px-5 py-3 font-semibold">
                    Detalle
                  </th>
                </tr>
              </thead>
              <tbody>
                {resultado.entradas.map((entrada) => (
                  <tr
                    key={entrada.id}
                    data-accion={entrada.accion}
                    className="border-b border-white/[0.06] align-top transition last:border-b-0 hover:bg-white/[0.04]"
                  >
                    <td className="whitespace-nowrap px-5 py-4 text-cream/80">
                      {fechaHora(entrada.createdAt)}
                    </td>
                    <td className="max-w-[14rem] truncate px-5 py-4 text-cream/85">
                      {entrada.actor}
                    </td>
                    <td className="px-5 py-4">
                      <Badge tone={tonoAccion(entrada.accion)}>
                        {etiquetaAccion(entrada.accion)}
                      </Badge>
                    </td>
                    <td className="px-5 py-4 text-cream/85">
                      {etiquetaEntidad(entrada.entidad)}
                      {entrada.entidadId && (
                        <span className="mt-1 block font-mono text-xs text-cream/70">
                          {entrada.entidadId}
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      <p className="text-cream/85">{resumenEntrada(entrada)}</p>
                      {(entrada.antes !== null || entrada.despues !== null) && (
                        <details className="group mt-2">
                          <summary className="focus-ring inline-flex min-h-11 cursor-pointer list-none items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-gold-200 transition hover:bg-gold-400/10 hover:text-gold-300 [&::-webkit-details-marker]:hidden">
                            Ver datos
                            <ChevronDown
                              className="h-3.5 w-3.5 transition group-open:rotate-180"
                              aria-hidden
                            />
                          </summary>
                          <pre className="mt-2 max-h-56 max-w-[28rem] overflow-auto whitespace-pre-wrap break-words rounded-xl border border-white/[0.10] bg-night-950/80 p-3 text-xs leading-relaxed text-cream/80">
                            {JSON.stringify(
                              { antes: entrada.antes, despues: entrada.despues },
                              null,
                              2,
                            )}
                          </pre>
                        </details>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </AdminTableScroll>

          {resultado.totalPaginas > 1 && (
            <nav
              className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] px-5 py-4"
              aria-label="Paginación de auditoría"
            >
              {resultado.pagina > 1 ? (
                <Link
                  href={urlPagina(resultado.pagina - 1, accion, entidad)}
                  className="btn-outline"
                  rel="prev"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden />
                  Anterior
                </Link>
              ) : (
                <span aria-hidden />
              )}
              <p className="text-sm text-cream/80">
                Página {resultado.pagina} de {resultado.totalPaginas} · {resultado.total} entradas
              </p>
              {resultado.pagina < resultado.totalPaginas ? (
                <Link
                  href={urlPagina(resultado.pagina + 1, accion, entidad)}
                  className="btn-outline"
                  rel="next"
                >
                  Siguiente
                  <ChevronRight className="h-4 w-4" aria-hidden />
                </Link>
              ) : (
                <span aria-hidden />
              )}
            </nav>
          )}
        </Card>
      )}
    </div>
  );
}
