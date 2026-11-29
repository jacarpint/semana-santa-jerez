import Link from "next/link";
import { ExternalLink, LogOut, ShieldCheck } from "lucide-react";
import { requireSession } from "@/lib/auth/session";
import { logoutAction } from "@/app/admin/login/actions";
import { AdminNav } from "./AdminNav";

export const metadata = {
  title: "Panel de administración",
  robots: { index: false, follow: false },
};

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await requireSession();
  const inicial = session.email.charAt(0).toUpperCase() || "A";

  return (
    <div className="space-y-6 lg:grid lg:grid-cols-[16rem_1fr] lg:items-start lg:gap-8 lg:space-y-0">
      <a
        href="#admin-contenido"
        className="focus-ring sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-xl focus:bg-night-900 focus:px-4 focus:py-2.5 focus:text-sm focus:font-medium focus:text-cream"
      >
        Saltar al contenido del panel
      </a>

      <aside aria-label="Barra lateral del panel" className="lg:sticky lg:top-24">
        <div className="card overflow-hidden p-0">
          <div className="border-b border-white/[0.08] bg-gradient-to-br from-gold-400/[0.13] via-plum-500/[0.12] to-transparent px-5 py-6">
            <div className="flex items-center gap-3">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl border border-gold-400/30 bg-night-950/70 text-gold-300">
                <ShieldCheck className="h-5 w-5" aria-hidden />
              </span>
              <div className="min-w-0">
                <p className="eyebrow">Administración</p>
                <p className="font-display text-2xl leading-tight text-cream">
                  Panel de la Semana Santa
                </p>
              </div>
            </div>

            <div className="mt-5 flex items-center gap-3 rounded-2xl border border-white/10 bg-night-950/50 px-3 py-3">
              <span
                className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-gold-400/25 bg-gold-400/15 text-sm font-semibold text-gold-200"
                aria-hidden
              >
                {inicial}
              </span>
              <span className="min-w-0">
                <span className="block text-xs font-medium uppercase tracking-[0.14em] text-cream/70">
                  Sesión iniciada
                </span>
                <span className="block truncate text-sm text-cream" title={session.email}>
                  {session.email}
                </span>
              </span>
            </div>
          </div>

          <div className="px-3 pb-2 pt-5">
            <AdminNav />
          </div>

          <div className="hairline mt-2 space-y-1 px-3 py-4">
            <Link
              href="/"
              className="focus-ring flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm text-cream/80 transition hover:bg-white/[0.06] hover:text-cream"
            >
              <ExternalLink className="h-4 w-4 shrink-0 text-gold-300/90" aria-hidden />
              Ver app
            </Link>
            <form action={logoutAction}>
              <button
                type="submit"
                className="focus-ring flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-sm text-cream/80 transition hover:bg-white/[0.06] hover:text-cream"
              >
                <LogOut className="h-4 w-4 shrink-0 text-gold-300/90" aria-hidden />
                Salir
              </button>
            </form>
          </div>
        </div>
      </aside>

      <div id="admin-contenido" tabIndex={-1} className="min-w-0 space-y-8 focus:outline-none">
        {!process.env.ADMIN_PASSWORD_HASH && (
          <div
            role="status"
            className="surface flex items-start gap-3 border-gold-400/25 bg-gold-400/[0.06] px-5 py-4 text-sm leading-relaxed text-cream/85"
          >
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-gold-300" aria-hidden />
            <div>
              <strong className="font-semibold text-gold-200">Modo desarrollo.</strong> No hay{" "}
              <code>ADMIN_PASSWORD_HASH</code>. Genera uno con{" "}
              <code>npm run auth:hash -- &quot;tu contraseña&quot;</code> y configúralo antes de
              desplegar.
            </div>
          </div>
        )}

        {children}
      </div>
    </div>
  );
}
