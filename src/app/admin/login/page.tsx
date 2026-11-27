import { LockKeyhole } from "lucide-react";
import { Card } from "@/components/ui";
import { loginAction } from "./actions";

export const metadata = {
  title: "Acceso al panel",
  robots: { index: false, follow: false },
};

interface PageProps {
  searchParams: Promise<{ error?: string }>;
}

export default async function AdminLoginPage({ searchParams }: PageProps) {
  const { error } = await searchParams;
  const devHint =
    process.env.NODE_ENV !== "production" && !process.env.ADMIN_PASSWORD_HASH
      ? process.env.ADMIN_PASSWORD ?? "admin"
      : null;

  return (
    <div className="mx-auto max-w-md py-8">
      <Card className="p-6">
        <p className="eyebrow flex items-center gap-2">
          <LockKeyhole className="h-3.5 w-3.5" aria-hidden />
          Administración
        </p>
        <h1 className="mt-2 font-display text-3xl text-cream">Acceso al panel</h1>
        <p className="mt-2 text-sm leading-relaxed text-cream/55">
          Un único administrador puede editar horarios, controles, cortejo e itinerario y publicar
          una nueva versión.
        </p>

        <form action={loginAction} className="mt-6 space-y-4">
          <label className="block">
            <span className="mb-1.5 block text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-cream/45">
              Email
            </span>
            <input
              type="email"
              name="email"
              autoComplete="username"
              defaultValue={process.env.ADMIN_EMAIL ?? "admin@carrera-oficial.local"}
              required
              className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-sm text-cream outline-none focus:border-gold-400/50"
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-cream/45">
              Contraseña
            </span>
            <input
              type="password"
              name="password"
              autoComplete="current-password"
              required
              className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-sm text-cream outline-none focus:border-gold-400/50"
            />
          </label>

          {error && (
            <p className="rounded-xl border border-red-400/30 bg-red-400/10 px-3 py-2 text-xs text-red-200">
              Email o contraseña incorrectos.
            </p>
          )}

          <button type="submit" className="btn-primary w-full justify-center">
            Entrar
          </button>
        </form>

        {devHint && (
          <p className="mt-4 rounded-xl border border-gold-400/20 bg-gold-400/[0.06] px-3 py-2 text-[0.6875rem] leading-relaxed text-cream/55">
            Modo desarrollo: no hay <code>ADMIN_PASSWORD_HASH</code>. La contraseña por defecto es{" "}
            <strong className="text-gold-200">{devHint}</strong>. Configura las variables antes de
            desplegar.
          </p>
        )}
      </Card>
    </div>
  );
}
