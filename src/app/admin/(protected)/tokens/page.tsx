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
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <p className="eyebrow flex items-center gap-2">
            <KeyRound className="h-3.5 w-3.5" aria-hidden />
            API pública
          </p>
          <h1 className="display mt-3 text-4xl text-cream sm:text-5xl">Tokens para medios y hostelería</h1>
          <p className="text-lead mt-4 max-w-2xl">
            Los tokens identifican a cada integración y le dan un límite propio. La API sigue
            abierta sin token con {LIMITE_ANONIMO_POR_MINUTO} peticiones por minuto e IP; con token,
            el límite lo eliges tú.
          </p>
        </div>
        <Link href="/admin" className="btn-outline">
          <ArrowLeft className="h-4 w-4" aria-hidden />
          Volver al panel
        </Link>
      </div>

      {params.revocado && (
        <div className="surface flex items-start gap-3 border-emerald-400/25 bg-emerald-400/[0.07] px-5 py-4 text-sm leading-relaxed text-emerald-100">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
          <p>Token revocado. Las peticiones que lo usen recibirán un 401 desde ahora mismo.</p>
        </div>
      )}

      {params.error && (
        <div className="surface flex items-start gap-3 border-red-400/25 bg-red-400/[0.08] px-5 py-4 text-sm leading-relaxed text-red-100">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
          <p>{params.error}</p>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="p-5">
          <p className="eyebrow">Tokens activos</p>
          <p className="mt-4 font-sans text-4xl font-semibold tabular-nums leading-none text-cream">{resumen.activos}</p>
          <p className="mt-2 text-sm text-cream/70">de {tokens.length} guardados</p>
        </Card>
        <Card className="p-5">
          <p className="eyebrow flex items-center gap-2">
            <Activity className="h-3.5 w-3.5" aria-hidden />
            Peticiones con token
          </p>
          <p className="mt-4 font-sans text-4xl font-semibold tabular-nums leading-none text-cream">
            {resumen.peticiones.toLocaleString("es-ES")}
          </p>
          <p className="mt-2 text-sm text-cream/70">desde que se crearon</p>
        </Card>
        <Card className="p-5">
          <p className="eyebrow">Último uso</p>
          <p className="mt-4 font-display text-xl text-cream">{fecha(resumen.ultimoUso)}</p>
          <p className="mt-2 text-sm text-cream/70">se actualiza con cada petición</p>
        </Card>
      </div>

      <Card className="space-y-4 p-5 sm:p-6">
        <div>
          <p className="eyebrow">Nuevo token</p>
          <p className="mt-2 text-sm leading-[1.7] text-cream/75">
            Se muestra una sola vez. Solo guardamos su hash y un prefijo para identificarlo.
          </p>
        </div>
        <NuevoTokenForm />
      </Card>

      <Card className="p-0">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] px-5 py-4">
          <p className="eyebrow">Tokens emitidos</p>
          <Badge tone="outline">
            <ShieldCheck className="mr-1 inline h-3 w-3" aria-hidden />
            Solo lectura
          </Badge>
        </div>

        {tokens.length === 0 ? (
          <p className="px-5 py-8 text-sm text-cream/75">
            Todavía no hay tokens. Crea el primero con el formulario de arriba.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <caption className="sr-only">
                Tokens de API con nombre, prefijo, límite, usos, fecha de creación y estado
              </caption>
              <thead className="bg-white/[0.02]">
                <tr className="label">
                  <th scope="col" className="border-b border-white/[0.08] px-5 py-3 font-semibold">
                    Nombre
                  </th>
                  <th scope="col" className="border-b border-white/[0.08] px-5 py-3 font-semibold">
                    Prefijo
                  </th>
                  <th scope="col" className="border-b border-white/[0.08] px-5 py-3 text-right font-semibold">
                    Límite
                  </th>
                  <th scope="col" className="border-b border-white/[0.08] px-5 py-3 text-right font-semibold">
                    Usos
                  </th>
                  <th scope="col" className="border-b border-white/[0.08] px-5 py-3 font-semibold">
                    Último uso
                  </th>
                  <th scope="col" className="border-b border-white/[0.08] px-5 py-3 font-semibold">
                    Estado
                  </th>
                  <th scope="col" className="border-b border-white/[0.08] px-5 py-3 text-right font-semibold">
                    Acción
                  </th>
                </tr>
              </thead>
              <tbody>
                {tokens.map((token) => (
                  <tr
                    key={token.id}
                    data-token-row={token.prefijo}
                    className="border-b border-white/[0.06] align-top transition last:border-b-0 hover:bg-white/[0.03]"
                  >
                    <td className="px-5 py-4">
                      <p className="font-semibold text-cream">{token.nombre}</p>
                      <p className="mt-1 text-xs text-cream/60">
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
                    <td className="whitespace-nowrap px-5 py-4 text-cream/75">
                      {fecha(token.ultimoUso)}
                    </td>
                    <td className="px-5 py-4">
                      <Badge tone={token.activo ? "green" : "outline"}>
                        {token.activo ? "Activo" : "Revocado"}
                      </Badge>
                    </td>
                    <td className="px-5 py-4 text-right">
                      {token.activo ? (
                        <details>
                          <summary className="btn-outline cursor-pointer list-none text-amber-100 [&::-webkit-details-marker]:hidden">
                            Revocar
                          </summary>
                          <div className="mt-2 w-56 rounded-2xl border border-white/10 bg-night-900 p-4 text-left shadow-xl shadow-black/50">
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
                        <span className="text-xs text-cream/60">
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

      <Card className="space-y-3 p-5 sm:p-6">
        <p className="eyebrow">Cómo usarlo</p>
        <pre className="overflow-x-auto rounded-xl border border-white/[0.08] bg-night-950/70 p-4 text-sm leading-relaxed text-cream/80">
{`curl "https://tu-dominio/api/positions?day=sabado-santo&time=21:10" \\
   -H "Authorization: Bearer coj_…"`}
        </pre>
        <p className="text-sm leading-[1.7] text-cream/75">
          Los tokens solo dan acceso de lectura a los endpoints públicos. No permiten publicar,
          moderar ni cambiar datos. Cada petición queda contada aquí y el límite se aplica por
          minuto y por endpoint.
        </p>
      </Card>
    </div>
  );
}
