import Link from "next/link";
import {
  BarChart3,
  ExternalLink,
  History,
  KeyRound,
  LayoutDashboard,
  LogOut,
  MessageSquareWarning,
  ScrollText,
  Settings2,
  Upload,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { requireSession } from "@/lib/auth/session";
import { logoutAction } from "@/app/admin/login/actions";

export const metadata = {
  title: "Panel de administración",
  robots: { index: false, follow: false },
};

const SECCIONES: { titulo: string; enlaces: { href: string; label: string; icon: LucideIcon }[] }[] = [
  {
    titulo: "Datos",
    enlaces: [
      { href: "/admin", label: "Cofradías", icon: LayoutDashboard },
      { href: "/admin/importar", label: "Importar", icon: Upload },
      { href: "/admin/ajustes", label: "Ajustes", icon: Settings2 },
    ],
  },
  {
    titulo: "Operación",
    enlaces: [
      { href: "/admin/publicaciones", label: "Versiones", icon: History },
      { href: "/admin/auditoria", label: "Auditoría", icon: ScrollText },
    ],
  },
  {
    titulo: "Comunidad",
    enlaces: [
      { href: "/admin/reportes", label: "Avisos", icon: MessageSquareWarning },
      { href: "/admin/analitica", label: "Analítica", icon: BarChart3 },
    ],
  },
  {
    titulo: "Accesos",
    enlaces: [{ href: "/admin/tokens", label: "Tokens", icon: KeyRound }],
  },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await requireSession();

  return (
    <div className="space-y-6 lg:grid lg:grid-cols-[13rem_1fr] lg:items-start lg:gap-6 lg:space-y-0">
      <header className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 lg:sticky lg:top-24">
        <p className="eyebrow">Administración</p>
        <p className="mt-0.5 font-display text-xl text-cream">Panel de la Semana Santa</p>
        <p className="mb-4 text-[0.6875rem] text-cream/40">{session.email}</p>

        <nav aria-label="Navegación del panel" className="space-y-4">
          {SECCIONES.map((seccion) => (
            <div key={seccion.titulo}>
              <p className="mb-1 text-[0.5625rem] font-semibold uppercase tracking-[0.16em] text-gold-300/70">
                {seccion.titulo}
              </p>
              <ul className="space-y-0.5">
                {seccion.enlaces.map(({ href, label, icon: Icon }) => (
                  <li key={href}>
                    <Link
                      href={href}
                      className="focus-ring flex items-center gap-2 rounded-xl px-2 py-2 text-xs text-cream/65 transition hover:bg-white/5 hover:text-cream"
                    >
                      <Icon className="h-4 w-4 shrink-0 text-gold-300/70" aria-hidden />
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        <div className="mt-5 space-y-1 border-t border-white/10 pt-3">
          <Link href="/" className="focus-ring flex items-center gap-2 rounded-xl px-2 py-2 text-xs text-cream/55 transition hover:text-cream">
            <ExternalLink className="h-4 w-4" aria-hidden />
            Ver app
          </Link>
          <form action={logoutAction}>
            <button type="submit" className="focus-ring flex w-full items-center gap-2 rounded-xl px-2 py-2 text-left text-xs text-cream/55 transition hover:text-cream">
              <LogOut className="h-4 w-4" aria-hidden />
              Salir
            </button>
          </form>
        </div>
      </header>

      <div className="min-w-0 space-y-6">
        {!process.env.ADMIN_PASSWORD_HASH && (
          <p className="rounded-2xl border border-gold-400/25 bg-gold-400/[0.06] px-4 py-3 text-xs leading-relaxed text-cream/60">
            <strong className="text-gold-200">Modo desarrollo.</strong> No hay{" "}
            <code>ADMIN_PASSWORD_HASH</code>. Genera uno con{" "}
            <code>npm run auth:hash -- &quot;tu contraseña&quot;</code> y configúralo antes de
            desplegar.
          </p>
        )}

        {children}
      </div>
    </div>
  );
}
