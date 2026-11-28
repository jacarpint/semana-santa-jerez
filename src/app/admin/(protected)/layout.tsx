import Link from "next/link";
import { ExternalLink, LogOut } from "lucide-react";
import { requireSession } from "@/lib/auth/session";
import { logoutAction } from "@/app/admin/login/actions";
import { AdminNav } from "./AdminNav";

export const metadata = {
  title: "Panel de administración",
  robots: { index: false, follow: false },
};

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await requireSession();

  return (
    <div className="space-y-6 lg:grid lg:grid-cols-[15rem_1fr] lg:items-start lg:gap-8 lg:space-y-0">
      <header className="card p-5 lg:sticky lg:top-24">
        <p className="eyebrow">Administración</p>
        <p className="mt-2 font-display text-2xl leading-tight text-cream">Panel de la Semana Santa</p>
        <p className="mt-2 break-all text-[0.8125rem] text-cream/70">{session.email}</p>

        <div className="divider my-5" />

        <AdminNav />

        <div className="hairline mt-5 space-y-1 pt-4">
          <Link href="/" className="focus-ring flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm text-cream/75 transition hover:bg-white/[0.06] hover:text-cream">
            <ExternalLink className="h-4 w-4 text-gold-300/90" aria-hidden />
            Ver app
          </Link>
          <form action={logoutAction}>
            <button type="submit" className="focus-ring flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-sm text-cream/75 transition hover:bg-white/[0.06] hover:text-cream">
              <LogOut className="h-4 w-4 text-gold-300/90" aria-hidden />
              Salir
            </button>
          </form>
        </div>
      </header>

      <div className="min-w-0 space-y-6">
        {!process.env.ADMIN_PASSWORD_HASH && (
          <div className="surface border-gold-400/25 bg-gold-400/[0.06] px-5 py-4 text-sm leading-relaxed text-cream/80">
            <strong className="font-semibold text-gold-200">Modo desarrollo.</strong> No hay{" "}
            <code>ADMIN_PASSWORD_HASH</code>. Genera uno con{" "}
            <code>npm run auth:hash -- &quot;tu contraseña&quot;</code> y configúralo antes de
            desplegar.
          </div>
        )}

        {children}
      </div>
    </div>
  );
}
