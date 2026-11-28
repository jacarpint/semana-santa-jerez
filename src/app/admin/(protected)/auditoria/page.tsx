import Link from "next/link";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Filter,
  History,
  ScrollText,
  ShieldCheck,
} from "lucide-react";
import { Badge, Card, EmptyState } from "@/components/ui";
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

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <p className="eyebrow flex items-center gap-2">
            <ScrollText className="h-3.5 w-3.5" aria-hidden />
            Auditoría
          </p>
          <h1 className="display mt-3 text-4xl text-cream sm:text-5xl">Registro de cambios</h1>
          <p className="text-lead mt-4 max-w-2xl">
            Todo lo que se edita, publica o modera en el panel queda registrado con su autor y
            fecha. El registro no se puede modificar ni borrar desde la app.
          </p>
        </div>
        <Link href="/admin" className="btn-outline">
          <ArrowLeft className="h-4 w-4" aria-hidden />
          Volver al panel
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="p-5">
          <p className="eyebrow">Entradas con este filtro</p>
          <p className="mt-4 font-sans text-4xl font-semibold tabular-nums leading-none text-cream">{resultado.total}</p>
          <p className="mt-2 text-sm text-cream/70">
            página {resultado.pagina} de {resultado.totalPaginas}
          </p>
        </Card>
        <Card className="p-5">
          <p className="eyebrow">Última actividad</p>
          <p className="mt-4 font-display text-xl text-cream">
            {resultado.entradas[0] ? fechaHora(resultado.entradas[0].createdAt) : "—"}
          </p>
          <p className="mt-2 text-sm text-cream/70">
            {resultado.entradas[0]
              ? etiquetaAccion(resultado.entradas[0].accion)
              : "Sin registros todavía"}
          </p>
        </Card>
        <Card className="p-5">
          <p className="eyebrow flex items-center gap-2">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden />
            Integridad
          </p>
          <p className="mt-4 font-display text-xl text-cream">Solo lectura</p>
          <p className="mt-2 text-sm text-cream/70">sin borrado desde la interfaz</p>
        </Card>
      </div>

      <Card className="p-5 sm:p-6">
        <form method="get" className="flex flex-wrap items-end gap-4">
          <div className="min-w-[11rem] flex-1">
            <label htmlFor="accion" className="label">Acción</label>
            <select
              id="accion"
              name="accion"
              defaultValue={accion ?? ""}
              className="field mt-2"
            >
              <option value="">Todas</option>
              {opciones.acciones.map((valor) => (
                <option key={valor} value={valor}>
                  {etiquetaAccion(valor)}
                </option>
              ))}
            </select>
          </div>

          <div className="min-w-[11rem] flex-1">
            <label htmlFor="entidad" className="label">Entidad</label>
            <select
              id="entidad"
              name="entidad"
              defaultValue={entidad ?? ""}
              className="field mt-2"
            >
              <option value="">Todas</option>
              {opciones.entidades.map((valor) => (
                <option key={valor} value={valor}>
                  {etiquetaEntidad(valor)}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <button type="submit" className="btn-primary">
              <Filter className="h-4 w-4" aria-hidden />
              Filtrar
            </button>
            {(accion || entidad) && (
              <Link href="/admin/auditoria" className="btn-ghost">Limpiar</Link>
            )}
          </div>
        </form>
      </Card>

      {resultado.entradas.length === 0 ? (
        <EmptyState
          icon={<History className="h-6 w-6" aria-hidden />}
          title="No hay entradas para este filtro"
          description="Cuando se edite una ficha, se cambien los ajustes o se publique una versión, aparecerá aquí."
        />
      ) : (
        <Card className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <caption className="sr-only">
                Registro de auditoría con fecha, autor, acción, entidad y detalle del cambio
              </caption>
              <thead className="bg-white/[0.02]">
                <tr className="label">
                  <th scope="col" className="border-b border-white/[0.08] px-5 py-3 font-semibold">
                    Fecha
                  </th>
                  <th scope="col" className="border-b border-white/[0.08] px-5 py-3 font-semibold">
                    Autor
                  </th>
                  <th scope="col" className="border-b border-white/[0.08] px-5 py-3 font-semibold">
                    Acción
                  </th>
                  <th scope="col" className="border-b border-white/[0.08] px-5 py-3 font-semibold">
                    Entidad
                  </th>
                  <th scope="col" className="border-b border-white/[0.08] px-5 py-3 font-semibold">
                    Detalle
                  </th>
                </tr>
              </thead>
              <tbody>
                {resultado.entradas.map((entrada) => (
                  <tr
                    key={entrada.id}
                    data-accion={entrada.accion}
                    className="border-b border-white/[0.06] align-top transition last:border-b-0 hover:bg-white/[0.03]"
                  >
                    <td className="whitespace-nowrap px-5 py-4 text-cream/75">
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
                        <span className="mt-1 block font-mono text-xs text-cream/60">
                          {entrada.entidadId}
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      <p className="text-cream/85">{resumenEntrada(entrada)}</p>
                      {(entrada.antes !== null || entrada.despues !== null) && (
                        <details className="mt-2">
                          <summary className="focus-ring cursor-pointer list-none text-xs font-semibold text-gold-200 transition hover:text-gold-300 [&::-webkit-details-marker]:hidden">
                            Ver datos
                          </summary>
                          <pre className="mt-2 max-h-56 max-w-[28rem] overflow-auto whitespace-pre-wrap break-words rounded-xl border border-white/[0.08] bg-night-950/70 p-3 text-xs leading-relaxed text-cream/75">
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
          </div>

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
              <p className="text-sm text-cream/70">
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
