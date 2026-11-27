import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  KeyRound,
  ShieldCheck,
} from "lucide-react";
import { Badge, Card } from "@/components/ui";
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

export default async function AdminTokensPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const [tokens, resumen] = await Promise.all([listarTokens(50), resumenTokens()]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="eyebrow flex items-center gap-2">
            <KeyRound className="h-3.5 w-3.5" aria-hidden />
            API pública
          </p>
          <h1 className="mt-1 font-display text-3xl text-cream">Tokens para medios y hostelería</h1>
          <p className="mt-1 max-w-2xl text-sm leading-relaxed text-cream/50">
            Los tokens identifican a cada integración y le dan un límite propio. La API sigue
            abierta sin token con {LIMITE_ANONIMO_POR_MINUTO} peticiones por minuto e IP; con token,
            el límite lo eliges tú.
          </p>
        </div>
        <Link href="/admin" className="btn-outline text-xs">
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
          Volver al panel
        </Link>
      </div>

      {params.revocado && (
        <div className="flex items-start gap-2 rounded-2xl border border-emerald-400/25 bg-emerald-400/[0.08] px-4 py-3 text-sm text-emerald-100">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          Token revocado. Las peticiones que lo usen recibirán un 401 desde ahora mismo.
        </div>
      )}

      {params.error && (
        <div className="flex items-start gap-2 rounded-2xl border border-red-400/25 bg-red-400/[0.08] px-4 py-3 text-sm text-red-100">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          {params.error}
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-3">
        <Card className="p-4">
          <p className="eyebrow">Tokens activos</p>
          <p className="mt-1 font-display text-3xl text-cream">{resumen.activos}</p>
          <p className="text-[0.6875rem] text-cream/50">de {tokens.length} guardados</p>
        </Card>
        <Card className="p-4">
          <p className="eyebrow flex items-center gap-2">
            <Activity className="h-3.5 w-3.5" aria-hidden />
            Peticiones con token
          </p>
          <p className="mt-1 font-display text-3xl text-cream">
            {resumen.peticiones.toLocaleString("es-ES")}
          </p>
          <p className="text-[0.6875rem] text-cream/50">desde que se crearon</p>
        </Card>
        <Card className="p-4">
          <p className="eyebrow">Último uso</p>
          <p className="mt-1 font-display text-lg text-cream">{fecha(resumen.ultimoUso)}</p>
          <p className="text-[0.6875rem] text-cream/50">se actualiza con cada petición</p>
        </Card>
      </div>

      <Card className="space-y-4">
        <div>
          <p className="eyebrow">Nuevo token</p>
          <p className="mt-1 text-xs leading-relaxed text-cream/50">
            Se muestra una sola vez. Solo guardamos su hash y un prefijo para identificarlo.
          </p>
        </div>
        <NuevoTokenForm />
      </Card>

      <Card className="p-0">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] px-4 py-3">
          <p className="eyebrow">Tokens emitidos</p>
          <Badge tone="outline">
            <ShieldCheck className="mr-1 inline h-3 w-3" aria-hidden />
            Solo lectura
          </Badge>
        </div>

        {tokens.length === 0 ? (
          <p className="px-4 py-6 text-sm text-cream/50">
            Todavía no hay tokens. Crea el primero con el formulario de arriba.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <caption className="sr-only">
                Tokens de API con nombre, prefijo, límite, usos, fecha de creación y estado
              </caption>
              <thead>
                <tr className="text-[0.625rem] uppercase tracking-[0.12em] text-cream/40">
                  <th scope="col" className="px-4 py-2 font-semibold">
                    Nombre
                  </th>
                  <th scope="col" className="px-4 py-2 font-semibold">
                    Prefijo
                  </th>
                  <th scope="col" className="px-4 py-2 text-right font-semibold">
                    Límite
                  </th>
                  <th scope="col" className="px-4 py-2 text-right font-semibold">
                    Usos
                  </th>
                  <th scope="col" className="px-4 py-2 font-semibold">
                    Último uso
                  </th>
                  <th scope="col" className="px-4 py-2 font-semibold">
                    Estado
                  </th>
                  <th scope="col" className="px-4 py-2 text-right font-semibold">
                    Acción
                  </th>
                </tr>
              </thead>
              <tbody>
                {tokens.map((token) => (
                  <tr
                    key={token.id}
                    data-token-row={token.prefijo}
                    className="border-t border-white/[0.06] align-top"
                  >
                    <td className="px-4 py-3">
                      <p className="font-medium text-cream">{token.nombre}</p>
                      <p className="mt-0.5 text-[0.6563rem] text-cream/35">
                        {fecha(token.creadoEn)} · {token.creadoPor}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <code className="text-[0.6875rem] text-gold-100">{token.prefijo}</code>
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-cream/60">
                      {token.limitePorMinuto}/min
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-cream/60">
                      {token.usos.toLocaleString("es-ES")}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-cream/50">
                      {fecha(token.ultimoUso)}
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={token.activo ? "green" : "outline"}>
                        {token.activo ? "Activo" : "Revocado"}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {token.activo ? (
                        <details>
                          <summary className="btn-outline cursor-pointer list-none text-[0.6563rem] text-amber-100 [&::-webkit-details-marker]:hidden">
                            Revocar
                          </summary>
                          <div className="mt-2 w-56 rounded-2xl border border-white/10 bg-night-900 p-3 text-left shadow-xl shadow-black/50">
                            <p className="text-[0.6875rem] leading-relaxed text-cream/60">
                              El token dejará de funcionar de inmediato. No se puede deshacer.
                            </p>
                            <form action={revocarTokenAction} className="mt-2">
                              <input type="hidden" name="id" value={token.id} />
                              <button
                                type="submit"
                                className="w-full rounded-full border border-red-400/40 bg-red-400/10 px-3 py-1.5 text-[0.6875rem] font-medium text-red-200 transition hover:bg-red-400/20"
                              >
                                Confirmar revocación
                              </button>
                            </form>
                          </div>
                        </details>
                      ) : (
                        <span className="text-[0.6563rem] text-cream/35">
                          {fecha(token.revocadoEn)}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card className="space-y-3">
        <p className="eyebrow">Cómo usarlo</p>
        <pre className="overflow-x-auto rounded-xl border border-white/[0.07] bg-night-950/60 p-3 text-[0.6875rem] leading-relaxed text-cream/70">
{`curl "https://tu-dominio/api/positions?day=sabado-santo&time=21:10" \\
  -H "Authorization: Bearer coj_…"`}
        </pre>
        <p className="text-[0.6875rem] leading-relaxed text-cream/45">
          Los tokens solo dan acceso de lectura a los endpoints públicos. No permiten publicar,
          moderar ni cambiar datos. Cada petición queda contada aquí y el límite se aplica por
          minuto y por endpoint.
        </p>
      </Card>
    </div>
  );
}
