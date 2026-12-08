import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/ui/PageHeader";

export const metadata: Metadata = {
  title: "Cookies y almacenamiento local",
  description: "Cookies técnicas y datos guardados en el dispositivo por Carrera Oficial.",
  robots: { index: false, follow: true },
};

export default function CookiesPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Transparencia"
        title="Cookies y almacenamiento local"
        description="Esta guía no usa cookies de publicidad ni de seguimiento. Solo almacena lo necesario para funcionar."
      />

      <section className="surface p-6 text-body">
        <h2 className="section-title mb-3">Cookies técnicas</h2>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <code>carrera_admin_session</code>: mantiene la sesión del único administrador del panel. Es httpOnly, SameSite=Lax y Secure en producción. No se usa para visitantes.
          </li>
        </ul>
      </section>

      <section className="surface p-6 text-body">
        <h2 className="section-title mb-3">Almacenamiento en tu dispositivo</h2>
        <ul className="list-disc space-y-2 pl-5">
          <li>«Mi Semana»: lista de hermandades guardadas.</li>
          <li>«Mi punto»: el control de la carrera que has elegido seguir.</li>
          <li>
            Preferencias: lectura, tema, ahorro de batería, modo calle, vista 3D y reloj o
            vista previa.
          </li>
          <li>Avisos leídos y preferencias de cercanía.</li>
          <li>Caché de la aplicación: páginas y fichas para consultarlas sin conexión.</li>
        </ul>
        <p className="mt-3">
          Son datos estrictamente necesarios para las funciones que tú activas; no requieren consentimiento de cookies y puedes borrarlos desde la configuración de tu navegador. Más detalles en{" "}
          <Link className="text-gold-300 underline" href="/privacidad">Privacidad</Link>.
        </p>
      </section>
    </div>
  );
}
