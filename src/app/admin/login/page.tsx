import { ArrowLeft, LockKeyhole, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { Card } from "@/components/ui";
import { AdminField, AdminNotice } from "@/components/admin/AdminUI";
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
    <div className="mx-auto max-w-xl py-6 sm:py-10">
      <Link
        href="/"
        className="focus-ring mb-6 inline-flex min-h-11 items-center gap-2 rounded-full pr-4 text-sm text-cream/80 transition hover:text-gold-200"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden />
        Volver a la web
      </Link>

      <Card className="overflow-hidden p-0">
        <div className="border-b border-white/[0.08] bg-gradient-to-br from-gold-400/[0.13] via-plum-500/[0.12] to-transparent px-6 py-7 sm:px-8">
          <span className="grid h-12 w-12 place-items-center rounded-2xl border border-gold-400/30 bg-night-950/70 text-gold-300">
            <LockKeyhole className="h-5 w-5" aria-hidden />
          </span>
          <p className="eyebrow mt-5">Administración</p>
          <h1 className="display mt-2 text-4xl leading-tight text-cream">Acceso al panel</h1>
          <p className="text-body mt-4">
            Un único administrador puede editar horarios, controles, cortejo e itinerario y publicar
            una nueva versión.
          </p>
        </div>

        <div className="px-6 py-7 sm:px-8">
          <form action={loginAction} className="space-y-6">
            <AdminField
              id="admin-email"
              label="Email"
              help="Cuenta de administrador configurada en este despliegue."
            >
              <input
                id="admin-email"
                type="email"
                name="email"
                autoComplete="username"
                defaultValue={process.env.ADMIN_EMAIL ?? "admin@carrera-oficial.local"}
                aria-describedby="admin-email-help"
                required
                className="field"
              />
            </AdminField>
            <AdminField
              id="admin-password"
              label="Contraseña"
              help="Se comprueba en el servidor; nunca se guarda en el navegador."
            >
              <input
                id="admin-password"
                type="password"
                name="password"
                autoComplete="current-password"
                aria-describedby="admin-password-help"
                required
                className="field"
              />
            </AdminField>

            {error && (
              <AdminNotice tone="danger" title="No se pudo iniciar sesión">
                {error === "rate"
                  ? "Demasiados intentos fallidos. Espera 15 minutos antes de volver a probar."
                  : "Email o contraseña incorrectos."}
              </AdminNotice>
            )}

            <button type="submit" className="btn-primary w-full justify-center">
              <LockKeyhole className="h-4 w-4" aria-hidden />
              Entrar
            </button>
          </form>

          {devHint && (
            <AdminNotice tone="info" className="mt-6" title="Modo desarrollo">
              No hay <code>ADMIN_PASSWORD_HASH</code>. La contraseña por defecto es{" "}
              <strong className="font-semibold text-gold-200">{devHint}</strong>. Configura las
              variables antes de desplegar.
            </AdminNotice>
          )}
        </div>

        <div className="hairline flex items-center gap-2 px-6 py-4 text-sm text-cream/75 sm:px-8">
          <ShieldCheck className="h-4 w-4 shrink-0 text-gold-300" aria-hidden />
          El acceso queda registrado en la auditoría del panel.
        </div>
      </Card>
    </div>
  );
}
