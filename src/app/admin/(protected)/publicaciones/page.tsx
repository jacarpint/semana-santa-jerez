import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Database,
  GitCompareArrows,
  History,
  RotateCcw,
} from "lucide-react";
import { Badge, Card } from "@/components/ui";
import { listarPublicaciones, obtenerPublicacion } from "@/lib/db/publicaciones";
import {
  compararTemporadas,
  etiquetaCampo,
  resumirDiff,
  type CofradiaCambiada,
  type DiffTemporada,
} from "@/lib/temporada-diff";
import { restaurarAction } from "./actions";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Publicaciones · Panel",
  robots: { index: false, follow: false },
};

interface PageProps {
  searchParams: Promise<{
    restaurado?: string;
    origen?: string;
    comparar?: string;
    error?: string;
  }>;
}

function fecha(iso: string): string {
  return new Date(iso).toLocaleString("es-ES", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function ListaCambios({
  titulo,
  cambios,
  tono,
}: {
  titulo: string;
  cambios: CofradiaCambiada[];
  tono: "green" | "wine" | "gold";
}) {
  if (cambios.length === 0) return null;
  return (
    <div>
      <p className="flex items-center gap-2 text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-cream/50">
        <Badge tone={tono}>{cambios.length}</Badge>
        {titulo}
      </p>
      <ul className="mt-2 space-y-1.5 text-[0.7188rem] leading-relaxed text-cream/65">
        {cambios.slice(0, 8).map((cambio) => (
          <li key={cambio.slug}>
            <span className="font-medium text-cream/85">{cambio.nombre}</span>
            {cambio.campos.length > 0 && (
              <span className="text-cream/50">
                {" · "}
                {cambio.campos.map(etiquetaCampo).join(", ")}
              </span>
            )}
          </li>
        ))}
        {cambios.length > 8 && (
          <li className="text-cream/40">y {cambios.length - 8} más…</li>
        )}
      </ul>
    </div>
  );
}

function TarjetaDiff({ diff, etiqueta }: { diff: DiffTemporada; etiqueta: string }) {
  return (
    <Card className="p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="eyebrow flex items-center gap-2">
            <GitCompareArrows className="h-3.5 w-3.5" aria-hidden />
            Cambios entre versiones
          </p>
          <h2 className="mt-1 font-display text-xl text-cream">{etiqueta}</h2>
          <p className="mt-1 text-xs text-cream/50">
            {resumirDiff(diff)} · {diff.anteriores} → {diff.nuevas} hermandades
          </p>
        </div>
        <Badge tone={diff.total === 0 ? "outline" : "gold"}>
          {diff.total === 0 ? "Idénticas" : `${diff.total} afectadas`}
        </Badge>
      </div>

      {diff.total === 0 ? (
        <p className="mt-3 text-xs leading-relaxed text-cream/50">
          No hay diferencias en las fichas de las hermandades entre estas dos versiones. Pueden
          existir cambios de formato o de hora de publicación.
        </p>
      ) : (
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <ListaCambios titulo="Añadidas" cambios={diff.anadidas} tono="green" />
          <ListaCambios titulo="Eliminadas" cambios={diff.eliminadas} tono="wine" />
          <ListaCambios titulo="Modificadas" cambios={diff.modificadas} tono="gold" />
        </div>
      )}
    </Card>
  );
}

export default async function AdminPublicacionesPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const publicaciones = await listarPublicaciones(30);
  const actual = publicaciones[0] ?? null;

  const versionComparar = Number(params.comparar);
  const comparada =
    Number.isInteger(versionComparar) && versionComparar >= 1
      ? publicaciones.find((publicacion) => publicacion.version === versionComparar)
      : undefined;

  let diff: { diff: DiffTemporada; etiqueta: string } | null = null;
  if (actual) {
    const referencia =
      comparada && comparada.version !== actual.version
        ? comparada
        : publicaciones.find((publicacion) => publicacion.version === actual.version - 1) ??
          publicaciones[1];

    if (referencia) {
      const [antes, despues] = await Promise.all([
        obtenerPublicacion(referencia.version),
        obtenerPublicacion(actual.version),
      ]);
      if (antes && despues) {
        diff = {
          diff: compararTemporadas(antes.payload, despues.payload),
          etiqueta: `v${antes.version} → v${despues.version}`,
        };
      }
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="eyebrow flex items-center gap-2">
            <History className="h-3.5 w-3.5" aria-hidden />
            Historial de publicaciones
          </p>
          <h1 className="mt-1 font-display text-3xl text-cream">Versiones de la temporada</h1>
          <p className="mt-1 max-w-2xl text-sm leading-relaxed text-cream/50">
            Cada publicación queda guardada con su fecha, autor y nota. Puedes comparar dos
            versiones y restaurar una anterior sin perder el historial: se crea una versión nueva
            a partir de la elegida y el borrador del panel vuelve a ese contenido.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin" className="btn-outline text-xs">
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
            Volver al panel
          </Link>
        </div>
      </div>

      {params.restaurado && (
        <div className="flex items-start gap-2 rounded-2xl border border-emerald-400/25 bg-emerald-400/[0.08] px-4 py-3 text-sm text-emerald-100">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          <span>
            Publicada la versión <strong>v{params.restaurado}</strong> a partir de{" "}
            <strong>v{params.origen ?? "?"}</strong>. La app pública ya la está sirviendo y la
            versión restaurada sigue en el historial.
          </span>
        </div>
      )}

      {params.error && (
        <div className="flex items-start gap-2 rounded-2xl border border-red-400/25 bg-red-400/[0.08] px-4 py-3 text-sm text-red-100">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          <span>{params.error}</span>
        </div>
      )}

      {!actual ? (
        <Card className="p-6">
          <p className="flex items-center gap-2 font-display text-xl text-cream">
            <Database className="h-5 w-5 text-gold-300" aria-hidden />
            Todavía no hay publicaciones
          </p>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-cream/50">
            La app está sirviendo el dataset de demostración. Publica la temporada desde el panel
            para crear la primera versión inmutable y empezar el historial.
          </p>
          <Link href="/admin" className="btn-primary mt-4 text-xs">
            Ir a publicar
          </Link>
        </Card>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Card className="p-4">
              <p className="eyebrow">Versión actual</p>
              <p className="mt-1 font-display text-3xl text-cream">v{actual.version}</p>
              <p className="text-[0.6875rem] text-cream/50">
                {actual.cofradias} hermandades · en vivo
              </p>
            </Card>
            <Card className="p-4">
              <p className="eyebrow">Publicada</p>
              <p className="mt-1 font-display text-lg text-cream">{fecha(actual.createdAt)}</p>
              <p className="text-[0.6875rem] text-cream/50">por {actual.createdBy}</p>
            </Card>
            <Card className="p-4">
              <p className="eyebrow">Versiones guardadas</p>
              <p className="mt-1 font-display text-3xl text-cream">{publicaciones.length}</p>
              <p className="text-[0.6875rem] text-cream/50">
                {publicaciones.length === 30 ? "últimas 30" : "en el historial"}
              </p>
            </Card>
            <Card className="p-4">
              <p className="eyebrow">Nota de la versión</p>
              <p className="mt-1 line-clamp-3 text-xs leading-relaxed text-cream/70">
                {actual.nota?.trim() || "Sin nota"}
              </p>
            </Card>
          </div>

          {diff && <TarjetaDiff diff={diff.diff} etiqueta={diff.etiqueta} />}

          <Card className="p-0">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] px-4 py-3">
              <p className="eyebrow">Todas las versiones</p>
              {comparada && comparada.version !== actual.version && (
                <Link
                  href="/admin/publicaciones"
                  className="text-[0.6875rem] font-medium text-gold-300/85 transition hover:text-gold-200"
                >
                  Ver cambios de la última versión
                </Link>
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <caption className="sr-only">
                  Historial de publicaciones de la temporada con fecha, autor, nota y acciones
                </caption>
                <thead>
                  <tr className="text-[0.625rem] uppercase tracking-[0.12em] text-cream/40">
                    <th scope="col" className="px-4 py-2 font-semibold">
                      Versión
                    </th>
                    <th scope="col" className="px-4 py-2 font-semibold">
                      Fecha
                    </th>
                    <th scope="col" className="px-4 py-2 font-semibold">
                      Autor
                    </th>
                    <th scope="col" className="px-4 py-2 font-semibold">
                      Nota
                    </th>
                    <th scope="col" className="px-4 py-2 text-right font-semibold">
                      Acciones
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {publicaciones.map((publicacion) => {
                    const esActual = publicacion.version === actual.version;
                    return (
                      <tr
                        key={publicacion.version}
                        data-version={publicacion.version}
                        className={`border-t border-white/[0.06] align-top ${
                          esActual ? "bg-gold-400/[0.04]" : ""
                        }`}
                      >
                        <td className="px-4 py-3">
                          <span className="flex flex-wrap items-center gap-2 font-semibold text-cream">
                            v{publicacion.version}
                            {esActual && <Badge tone="gold">Actual</Badge>}
                            {publicacion.nota?.startsWith("Restauración de") && (
                              <Badge tone="outline">Restaurada</Badge>
                            )}
                          </span>
                          <span className="mt-0.5 block text-[0.6563rem] text-cream/40">
                            {publicacion.cofradias} hermandades
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-cream/60">
                          {fecha(publicacion.createdAt)}
                        </td>
                        <td className="px-4 py-3 text-cream/60">{publicacion.createdBy}</td>
                        <td className="max-w-xs px-4 py-3 text-cream/55">
                          {publicacion.nota?.trim() || "—"}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap items-center justify-end gap-2">
                            {!esActual && (
                              <Link
                                href={`/admin/publicaciones?comparar=${publicacion.version}`}
                                className="btn-outline text-[0.6563rem]"
                              >
                                <GitCompareArrows className="h-3 w-3" aria-hidden />
                                Comparar
                              </Link>
                            )}
                            {!esActual && (
                              <details>
                                <summary className="btn-outline cursor-pointer list-none text-[0.6563rem] text-amber-100 [&::-webkit-details-marker]:hidden">
                                  <RotateCcw className="inline h-3 w-3" aria-hidden /> Restaurar
                                </summary>
                                <div className="mt-2 w-64 rounded-2xl border border-white/10 bg-night-900 p-3 text-left shadow-xl shadow-black/50">
                                  <p className="text-[0.6875rem] leading-relaxed text-cream/60">
                                    Se creará una versión nueva con las{" "}
                                    {publicacion.cofradias} hermandades de{" "}
                                    <strong>v{publicacion.version}</strong>. El historial no se
                                    borra.
                                  </p>
                                  <form action={restaurarAction} className="mt-2">
                                    <input
                                      type="hidden"
                                      name="version"
                                      value={publicacion.version}
                                    />
                                    <button
                                      type="submit"
                                      className="btn-primary w-full justify-center text-[0.6875rem]"
                                    >
                                      <RotateCcw className="h-3 w-3" aria-hidden />
                                      Restaurar v{publicacion.version}
                                    </button>
                                  </form>
                                </div>
                              </details>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>

          <p className="rounded-2xl border border-white/[0.07] bg-white/[0.02] px-4 py-3 text-[0.6875rem] leading-relaxed text-cream/50">
            Restaurar no modifica las versiones anteriores: copia su contenido a una versión nueva,
            la publica en <code>latest.json</code>, devuelve el borrador del panel a ese contenido y
            lo deja registrado en la auditoría. Si algo sale mal, siempre puedes restaurar otra
            versión del historial.
          </p>
        </>
      )}
    </div>
  );
}
