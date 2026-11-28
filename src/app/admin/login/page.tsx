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
    <div className="mx-auto max-w-md py-10">
      <Card className="p-6 sm:p-8">
        <p className="eyebrow flex items-center gap-2">
          <LockKeyhole className="h-3.5 w-3.5" aria-hidden />
          Administración
        </p>
        <h1 className="mt-3 font-display text-4xl leading-tight text-cream">Acceso al panel</h1>
        <p className="mt-3 text-body">
          Un único administrador puede editar horarios, controles, cortejo e itinerario y publicar
          una nueva versión.
        </p>

        <form action={loginAction} className="mt-8 space-y-5">
          <label className="block">
            <span className="label mb-2 block">Email</span>
            <input
              type="email"
              name="email"
              autoComplete="username"
              defaultValue={process.env.ADMIN_EMAIL ?? "admin@carrera-oficial.local"}
              required
              className="field"
            />
          </label>
          <label className="block">
            <span className="label mb-2 block">Contraseña</span>
            <input
              type="password"
              name="password"
              autoComplete="current-password"
              required
              className="field"
            />
          </label>

          {error && (
            <p role="alert" className="surface border-red-400/30 bg-red-400/[0.08] px-4 py-3 text-sm text-red-200">
              {error === "rate"
                ? "Demasiados intentos fallidos. Espera 15 minutos antes de volver a probar."
                : "Email o contraseña incorrectos."}
            </p>
          )}

          <button type="submit" className="btn-primary w-full justify-center">
            Entrar
          </button>
        </form>

        {devHint && (
          <p className="surface mt-6 border-gold-400/20 bg-gold-400/[0.06] px-4 py-3 text-sm leading-relaxed text-cream/75">
            Modo desarrollo: no hay <code>ADMIN_PASSWORD_HASH</code>. La contraseña por defecto es{" "}
            <strong className="font-semibold text-gold-200">{devHint}</strong>. Configura las variables antes de
            desplegar.
          </p>
        )}
      </Card>
    </div>
  );
}
