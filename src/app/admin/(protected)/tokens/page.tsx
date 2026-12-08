import Link from "next/link";
import {
  Activity,
  Clock3,
  KeyRound,
  ShieldCheck,
  Terminal,
} from "lucide-react";
import { Badge, Card } from "@/components/ui";
import {
  AdminNotice,
  AdminPageHeader,
  AdminStat,
  AdminTableScroll,
} from "@/components/admin/AdminUI";
import { listarTokens, resumenTokens } from "@/lib/db/tokens";
import { LIMITE_ANONIMO_POR_MINUTO } from "@/lib/api/token-constants";
import { NuevoTokenForm } from "./NuevoTokenForm";
import { revocarTokenAction } from "./actions";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Tokens de API · Panel",
  robots: { index: false, follow: false },
};

interface PageProps {
  searchParams: Promise<{ revocado?: string; error?: string }>;
}

function fecha(iso: string | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("es-ES", {
    dateStyle: "short",
    timeStyle: "short",
  });
}

function estaCaducado(iso: string | null): boolean {
  return iso !== null && new Date(iso).getTime() <= Date.now();
}

export default async function AdminTokensPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const [tokens, resumen] = await Promise.all([listarTokens(50), resumenTokens()]);

  return (
    <div className="space-y-8">
      <AdminPageHeader
        eyebrow="API pública"
        icon={<KeyRound className="h-3.5 w-3.5" aria-hidden />}
        title="Tokens para medios y hostelería"
        description={`Los tokens identifican a cada integración y le dan un límite propio. La API sigue abierta sin token con ${LIMITE_ANONIMO_POR_MINUTO} peticiones por minuto e IP; con token, el límite lo eliges tú.`}
        breadcrumb={[
          { label: "Panel", href: "/admin" },
          { label: "Tokens" },
        ]}
        actions={
          <Link href="/admin" className="btn-outline">
            Volver al panel
          </Link>
        }
      />

      <div className="space-y-4">
        {params.revocado && (
          <AdminNotice tone="success" title="Token revocado">
            Las peticiones que lo usen recibirán un 401 desde ahora mismo.
          </AdminNotice>
        )}
        {params.error && (
          <AdminNotice tone="danger" title="No se pudo completar">
            {params.error}
          </AdminNotice>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <AdminStat
          label="Tokens activos"
          value={resumen.activos}
          hint={`de ${tokens.length} guardados`}
          icon={<KeyRound className="h-4 w-4" />}
          tone="green"
        />
        <AdminStat
          label="Peticiones con token"
          value={resumen.peticiones.toLocaleString("es-ES")}
          hint="desde que se crearon"
          icon={<Activity className="h-4 w-4" />}
          tone="plum"
        />
        <AdminStat
          label="Último uso"
          value={fecha(resumen.ultimoUso)}
          hint="se actualiza con cada petición"
          icon={<Clock3 className="h-4 w-4" />}
        />
      </div>

      <Card className="overflow-hidden p-0">
        <div className="border-b border-white/[0.08] bg-gradient-to-r from-gold-400/[0.10] via-plum-500/[0.06] to-transparent px-5 py-5 sm:px-6">
          <p className="eyebrow flex items-center gap-2">
            <KeyRound className="h-3.5 w-3.5" aria-hidden />
            Nuevo token
          </p>
          <p className="mt-2 text-sm leading-relaxed text-cream/80">
            Se muestra una sola vez. Solo guardamos su hash y un prefijo para identificarlo.
          </p>
        </div>
        <div className="px-5 py-6 sm:px-6">
          <NuevoTokenForm />
        </div>
      </Card>

      <Card className="overflow-hidden p-0">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] px-5 py-4">
          <p className="eyebrow">Tokens emitidos</p>
          <Badge tone="outline">
            <ShieldCheck className="mr-1 inline h-3 w-3" aria-hidden />
            Solo lectura
          </Badge>
        </div>

        {tokens.length === 0 ? (
          <p className="px-5 py-8 text-sm text-cream/80">
            Todavía no hay tokens. Crea el primero con el formulario de arriba.
          </p>
        ) : (
          <AdminTableScroll>
            <table className="w-full min-w-[56rem] border-collapse text-left text-sm">
              <caption className="sr-only">
                Tokens de API con nombre, prefijo, límite, usos, último uso, caducidad y estado
              </caption>
              <thead className="sticky top-0 z-10 bg-night-900/95 backdrop-blur">
                <tr className="label">
                  <th scope="col" className="border-b border-white/[0.10] px-5 py-3 font-semibold">
                    Nombre
                  </th>
                  <th scope="col" className="border-b border-white/[0.10] px-5 py-3 font-semibold">
                    Prefijo
                  </th>
                  <th
                    scope="col"
                    className="border-b border-white/[0.10] px-5 py-3 text-right font-semibold"
                  >
                    Límite
                  </th>
                  <th
                    scope="col"
                    className="border-b border-white/[0.10] px-5 py-3 text-right font-semibold"
                  >
                    Usos
                  </th>
                  <th scope="col" className="border-b border-white/[0.10] px-5 py-3 font-semibold">
                    Último uso
                  </th>
                  <th scope="col" className="border-b border-white/[0.10] px-5 py-3 font-semibold">
                    Caduca
                  </th>
                  <th scope="col" className="border-b border-white/[0.10] px-5 py-3 font-semibold">
                    Estado
                  </th>
                  <th
                    scope="col"
                    className="border-b border-white/[0.10] px-5 py-3 text-right font-semibold"
                  >
                    Acción
                  </th>
                </tr>
              </thead>
              <tbody>
                {tokens.map((token) => (
                  <tr
                    key={token.id}
                    data-token-row={token.prefijo}
                    className="border-b border-white/[0.06] align-top transition last:border-b-0 hover:bg-white/[0.04]"
                  >
                    <td className="px-5 py-4">
                      <p className="font-semibold text-cream">{token.nombre}</p>
                      <p className="mt-1 text-xs text-cream/70">
                        {fecha(token.creadoEn)} · {token.creadoPor}
                      </p>
                    </td>
                    <td className="px-5 py-4">
                      <code className="text-sm text-gold-200">{token.prefijo}</code>
                    </td>
                    <td className="px-5 py-4 text-right tabular-nums text-cream/85">
                      {token.limitePorMinuto}/min
                    </td>
                    <td className="px-5 py-4 text-right tabular-nums text-cream/85">
                      {token.usos.toLocaleString("es-ES")}
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-cream/80">
                      {fecha(token.ultimoUso)}
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-cream/80">
                      {token.expiraEn ? fecha(token.expiraEn) : "Sin caducidad"}
                    </td>
                    <td className="px-5 py-4">
                      <Badge
                        tone={
                          token.activo && !estaCaducado(token.expiraEn) ? "green" : "wine"
                        }
                      >
                        {!token.activo
                          ? "Revocado"
                          : estaCaducado(token.expiraEn)
                            ? "Caducado"
                            : "Activo"}
                      </Badge>
                    </td>
                    <td className="px-5 py-4 text-right">
                      {token.activo ? (
                        <details className="group">
                          <summary className="focus-ring btn-outline cursor-pointer list-none text-gold-200 [&::-webkit-details-marker]:hidden">
                            Revocar
                          </summary>
                          <div className="mt-2 w-56 rounded-2xl border border-white/15 bg-night-900 p-4 text-left shadow-xl shadow-black/50">
                            <p className="text-sm leading-relaxed text-cream/80">
                              El token dejará de funcionar de inmediato. No se puede deshacer.
                            </p>
                            <form action={revocarTokenAction} className="mt-3">
                              <input type="hidden" name="id" value={token.id} />
                              <button
                                type="submit"
                                className="focus-ring inline-flex min-h-11 w-full items-center justify-center rounded-full border border-red-400/40 bg-red-400/10 px-4 text-sm font-semibold text-red-200 transition hover:bg-red-400/20"
                              >
                                Confirmar revocación
                              </button>
                            </form>
                          </div>
                        </details>
                      ) : (
                        <span className="text-xs text-cream/70">{fecha(token.revocadoEn)}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </AdminTableScroll>
        )}
      </Card>

      <Card className="p-5 sm:p-6">
        <p className="eyebrow flex items-center gap-2">
          <Terminal className="h-3.5 w-3.5" aria-hidden />
          Cómo usarlo
        </p>
        <pre className="mt-4 overflow-x-auto rounded-xl border border-white/[0.10] bg-night-950/80 p-4 text-sm leading-relaxed text-cream/85">
{`curl "https://tu-dominio/api/positions?day=sabado-santo&time=21:10" \\
    -H "Authorization: Bearer coj_…"`}
        </pre>
        <p className="mt-4 text-sm leading-[1.7] text-cream/80">
          Los tokens solo dan acceso de lectura a los endpoints públicos. No permiten publicar,
          moderar ni cambiar datos. Cada petición queda contada aquí y el límite se aplica por
          minuto y por endpoint.
        </p>
      </Card>
    </div>
  );
}
