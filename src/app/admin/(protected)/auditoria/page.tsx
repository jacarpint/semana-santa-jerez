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
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="eyebrow flex items-center gap-2">
            <ScrollText className="h-3.5 w-3.5" aria-hidden />
            Auditoría
          </p>
          <h1 className="mt-1 font-display text-3xl text-cream">Registro de cambios</h1>
          <p className="mt-1 max-w-2xl text-sm leading-relaxed text-cream/50">
            Todo lo que se edita, publica o modera en el panel queda registrado con su autor y
            fecha. El registro no se puede modificar ni borrar desde la app.
          </p>
        </div>
        <Link href="/admin" className="btn-outline text-xs">
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
          Volver al panel
        </Link>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <Card className="p-4">
          <p className="eyebrow">Entradas con este filtro</p>
          <p className="mt-1 font-display text-3xl text-cream">{resultado.total}</p>
          <p className="text-[0.6875rem] text-cream/50">
            página {resultado.pagina} de {resultado.totalPaginas}
          </p>
        </Card>
        <Card className="p-4">
          <p className="eyebrow">Última actividad</p>
          <p className="mt-1 font-display text-lg text-cream">
            {resultado.entradas[0] ? fechaHora(resultado.entradas[0].createdAt) : "—"}
          </p>
          <p className="text-[0.6875rem] text-cream/50">
            {resultado.entradas[0]
              ? etiquetaAccion(resultado.entradas[0].accion)
              : "Sin registros todavía"}
          </p>
        </Card>
        <Card className="p-4">
          <p className="eyebrow flex items-center gap-2">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden />
            Integridad
          </p>
          <p className="mt-1 font-display text-lg text-cream">Solo lectura</p>
          <p className="text-[0.6875rem] text-cream/50">sin borrado desde la interfaz</p>
        </Card>
      </div>

      <Card className="p-4">
        <form method="get" className="flex flex-wrap items-end gap-3">
          <div className="min-w-[11rem] flex-1">
            <label htmlFor="accion" className="block text-[0.6875rem] font-medium text-cream/60">
              Acción
            </label>
            <select
              id="accion"
              name="accion"
              defaultValue={accion ?? ""}
              className="mt-1 w-full rounded-xl border border-white/10 bg-night-900 px-3 py-2 text-xs text-cream outline-none focus:border-gold-400/50"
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
            <label htmlFor="entidad" className="block text-[0.6875rem] font-medium text-cream/60">
              Entidad
            </label>
            <select
              id="entidad"
              name="entidad"
              defaultValue={entidad ?? ""}
              className="mt-1 w-full rounded-xl border border-white/10 bg-night-900 px-3 py-2 text-xs text-cream outline-none focus:border-gold-400/50"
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
            <button type="submit" className="btn-primary text-xs">
              <Filter className="h-3.5 w-3.5" aria-hidden />
              Filtrar
            </button>
            {(accion || entidad) && (
              <Link href="/admin/auditoria" className="btn-ghost text-xs">
                Limpiar
              </Link>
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
            <table className="w-full border-collapse text-left text-xs">
              <caption className="sr-only">
                Registro de auditoría con fecha, autor, acción, entidad y detalle del cambio
              </caption>
              <thead>
                <tr className="text-[0.625rem] uppercase tracking-[0.12em] text-cream/40">
                  <th scope="col" className="px-4 py-2 font-semibold">
                    Fecha
                  </th>
                  <th scope="col" className="px-4 py-2 font-semibold">
                    Autor
                  </th>
                  <th scope="col" className="px-4 py-2 font-semibold">
                    Acción
                  </th>
                  <th scope="col" className="px-4 py-2 font-semibold">
                    Entidad
                  </th>
                  <th scope="col" className="px-4 py-2 font-semibold">
                    Detalle
                  </th>
                </tr>
              </thead>
              <tbody>
                {resultado.entradas.map((entrada) => (
                  <tr
                    key={entrada.id}
                    data-accion={entrada.accion}
                    className="border-t border-white/[0.06] align-top"
                  >
                    <td className="whitespace-nowrap px-4 py-3 text-cream/55">
                      {fechaHora(entrada.createdAt)}
                    </td>
                    <td className="max-w-[14rem] truncate px-4 py-3 text-cream/60">
                      {entrada.actor}
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={tonoAccion(entrada.accion)}>
                        {etiquetaAccion(entrada.accion)}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-cream/60">
                      {etiquetaEntidad(entrada.entidad)}
                      {entrada.entidadId && (
                        <span className="mt-0.5 block text-[0.6563rem] text-cream/35">
                          {entrada.entidadId}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-cream/65">{resumenEntrada(entrada)}</p>
                      {(entrada.antes !== null || entrada.despues !== null) && (
                        <details className="mt-1">
                          <summary className="cursor-pointer list-none text-[0.6563rem] font-medium text-gold-300/80 transition hover:text-gold-200 [&::-webkit-details-marker]:hidden">
                            Ver datos
                          </summary>
                          <pre className="mt-1.5 max-h-56 max-w-[28rem] overflow-auto whitespace-pre-wrap break-words rounded-xl border border-white/[0.07] bg-night-950/60 p-2 text-[0.625rem] leading-relaxed text-cream/55">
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
              className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.07] px-4 py-3"
              aria-label="Paginación de auditoría"
            >
              {resultado.pagina > 1 ? (
                <Link
                  href={urlPagina(resultado.pagina - 1, accion, entidad)}
                  className="btn-outline text-[0.6875rem]"
                  rel="prev"
                >
                  <ChevronLeft className="h-3.5 w-3.5" aria-hidden />
                  Anterior
                </Link>
              ) : (
                <span aria-hidden />
              )}
              <p className="text-[0.6875rem] text-cream/45">
                Página {resultado.pagina} de {resultado.totalPaginas} · {resultado.total} entradas
              </p>
              {resultado.pagina < resultado.totalPaginas ? (
                <Link
                  href={urlPagina(resultado.pagina + 1, accion, entidad)}
                  className="btn-outline text-[0.6875rem]"
                  rel="next"
                >
                  Siguiente
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden />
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
