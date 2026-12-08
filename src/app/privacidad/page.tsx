import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/ui/PageHeader";
import {
  datosLegales,
  datosLegalesCompletos,
  esPendiente,
  variablesLegalesPendientes,
} from "@/lib/legal";

export const metadata: Metadata = {
  title: "Privacidad",
  description: "Qué datos trata Carrera Oficial, con qué finalidad y durante cuánto tiempo.",
  robots: { index: false, follow: true },
};

export default function PrivacidadPage() {
  const datos = datosLegales();
  const completo = datosLegalesCompletos(datos);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Transparencia"
        title="Privacidad"
        description="La guía funciona sin cuentas ni registro. Esta página explica los únicos datos que se tratan."
      />

      {!completo && process.env.NODE_ENV !== "production" && (
        <div className="surface p-6 text-body">
          <p className="font-semibold text-amber-200">
            Configuración pendiente: faltan {variablesLegalesPendientes(datos).join(", ")}.
          </p>
          <p className="mt-2 text-cream/85">
            Completa la identidad del responsable y el plazo de conservación en
            las variables de entorno antes de publicar.
          </p>
        </div>
      )}

      <div className="surface p-6 text-body">
        <p>
          <strong className="text-cream">Responsable del tratamiento:</strong>{" "}
          {datos.responsable} · NIF {datos.nif} · {datos.domicilio}.
        </p>
        <p className="mt-2">
          <strong className="text-cream">Contacto:</strong>{" "}
          {esPendiente(datos.email) ? (
            datos.email
          ) : (
            <a className="text-gold-300 underline" href={`mailto:${datos.email}`}>
              {datos.email}
            </a>
          )}
        </p>
      </div>

      <section className="surface p-6 text-body">
        <h2 className="section-title mb-3">Datos que no se envían</h2>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            No hay cuentas de usuario: «Mi Semana» vive solo en tu dispositivo
            (localStorage). Puedes borrarlo desde los ajustes del navegador.
          </li>
          <li>
            La geolocalización se calcula en el navegador para ordenar cofradías
            por cercanía. No se almacena ni se envía a nuestro servidor.
          </li>
          <li>No se usan cookies de publicidad ni servicios de analítica de terceros.</li>
          <li>
            Las fuentes tipográficas se autoalojan en el build: no se piden a
            Google ni a otro proveedor en tiempo de ejecución.
          </li>
        </ul>
      </section>

      <section className="surface p-6 text-body">
        <h2 className="section-title mb-3">Datos que se tratan</h2>

        <h3 className="mt-4 font-semibold text-cream">Avisos push</h3>
        <p className="mt-1">
          Si activas los avisos, el navegador envía a nuestro servidor el endpoint
          del servicio push, las claves técnicas de cifrado, las hermandades
          seleccionadas, la antelación y la franja de no molestar. La base
          jurídica es tu consentimiento, que puedes retirar en cualquier momento
          desde «Mis avisos»; al darte de baja se elimina la suscripción. Los
          datos se conservan mientras la suscripción esté activa y, como máximo,{" "}
          {datos.conservacion}.
        </p>

        <h3 className="mt-5 font-semibold text-cream">Avisos ciudadanos (API)</h3>
        <p className="mt-1">
          Si se envía un aviso a través de la API (corte, incidencia, aglomeración o paso), se
          guarda el tipo, el texto, las coordenadas y el punto o cofradía asociados. No se guarda
          tu dirección IP. El aviso se publica solo después de moderación; puedes pedir su retirada
          por el correo de contacto.
        </p>

        <h3 className="mt-5 font-semibold text-cream">Rutas a pie</h3>
        <p className="mt-1">
          Al planificar una ruta, el origen y el destino se envían a nuestro
          servidor y este los reenvía al motor de rutas (OpenRouteService o
          Valhalla sobre datos de OpenStreetMap) para calcular el trayecto. No
          registramos esas coordenadas en logs. Si prefieres no compartirlas, usa
          el planificador solo con puntos públicos del mapa.
        </p>

        <h3 className="mt-5 font-semibold text-cream">Panel de administración</h3>
        <p className="mt-1">
          El panel usa una cookie de sesión técnica (`carrera_admin_session`,
          httpOnly y Secure en producción). No se emplea para seguimiento de
          visitantes.
        </p>

        <h3 className="mt-5 font-semibold text-cream">Proveedores externos</h3>
        <p className="mt-1">
          El mapa base y la meteo se piden a OpenFreeMap/OpenStreetMap y
          Open-Meteo; esos proveedores pueden recibir tu dirección IP y datos
          técnicos de conexión según sus propias políticas. Las imágenes del
          radar se descargan de AEMET a través de nuestro servidor, así que es el
          servidor de la app —no tu navegador— quien se conecta a AEMET. Los
          avisos push los entrega el servicio del navegador (Google, Mozilla o
          Apple).
        </p>
      </section>

      <section className="surface p-6 text-body">
        <h2 className="section-title mb-3">Tus derechos</h2>
        <p>
          Puedes solicitar acceso, rectificación, supresión, limitación o
          portabilidad de tus datos, y oponerte a su tratamiento, escribiendo a{" "}
          {esPendiente(datos.email) ? (
            datos.email
          ) : (
            <a className="text-gold-300 underline" href={`mailto:${datos.email}`}>
              {datos.email}
            </a>
          )}
          . Si la respuesta no te satisface, puedes acudir a la Agencia Española
          de Protección de Datos. Consulta también la{" "}
          <Link className="text-gold-300 underline" href="/cookies">
            política de cookies y almacenamiento
          </Link>
          .
        </p>
      </section>
    </div>
  );
}
