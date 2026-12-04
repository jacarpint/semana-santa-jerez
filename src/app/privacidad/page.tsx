import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/ui/PageHeader";

export const metadata: Metadata = {
  title: "Privacidad",
  description: "Qué datos trata Carrera Oficial, con qué finalidad y durante cuánto tiempo.",
  robots: { index: false, follow: true },
};

export default function PrivacidadPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Transparencia"
        title="Privacidad"
        description="La guía funciona sin cuentas ni registro. Esta página explica los únicos datos que se tratan."
      />

      <div className="surface p-6 text-body">
        <p className="font-semibold text-amber-200">
          Antes de publicar: completa [RESPONSABLE], [EMAIL] y el plazo de conservación real de los avisos.
        </p>
        <p className="mt-4">
          <strong className="text-cream">Responsable del tratamiento:</strong> [RESPONSABLE] ·{" "}
          {process.env.CONTACT_EMAIL ?? "[EMAIL]"}.
        </p>
      </div>

      <section className="surface p-6 text-body">
        <h2 className="section-title mb-3">Datos que no se envían</h2>
        <ul className="list-disc space-y-2 pl-5">
          <li>No hay cuentas de usuario: «Mi Semana» y el pasaporte cofrade viven solo en tu dispositivo (localStorage).</li>
          <li>La geolocalización se calcula en el navegador. No se almacena ni se envía a nuestro servidor.</li>
          <li>No se usan cookies de publicidad ni servicios de analítica de terceros.</li>
        </ul>
      </section>

      <section className="surface p-6 text-body">
        <h2 className="section-title mb-3">Datos que se tratan con tu consentimiento</h2>
        <p>
          Si actías los avisos push, el navegador envía a nuestro servidor el endpoint VAPID, las hermandades seleccionadas, la antelación y la franja de no molestar. La base jurídica es tu consentimiento, que puedes retirar en cualquier momento desde «Mis avisos»; al darte de baja se eliminan los datos asociados. Consulta la{" "}
          <Link className="text-gold-300 underline" href="/cookies">política de cookies y almacenamiento</Link>.
        </p>
        <p className="mt-3">
          El panel de administración usa una cookie de sesión técnica (`carrera_admin_session`, httpOnly y Secure en producción). No se emplea para seguimiento de visitantes.
        </p>
        <p className="mt-3">
          Al cargar el sitio se solicitan fuentes tipográficas de Google y teselas de OpenFreeMap/OpenStreetMap. Esos proveedores pueden recibir tu dirección IP y datos técnicos de conexión según sus propias políticas.
        </p>
      </section>

      <section className="surface p-6 text-body">
        <h2 className="section-title mb-3">Tus derechos</h2>
        <p>
          Puedes solicitar acceso, rectificación, supresión, limitación o portabilidad de tus datos, y oponerte a su tratamiento, escribiendo a {process.env.CONTACT_EMAIL ?? "[EMAIL]"}. Si la respuesta no te satisface, puedes acudir a la Agencia Española de Protección de Datos.
        </p>
      </section>
    </div>
  );
}
