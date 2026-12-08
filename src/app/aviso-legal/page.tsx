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
  title: "Aviso legal",
  description: "Identificación del responsable, condiciones de uso y límites de la guía ciudadana.",
  robots: { index: false, follow: true },
};

export default function AvisoLegalPage() {
  const datos = datosLegales();
  const completo = datosLegalesCompletos(datos);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Transparencia"
        title="Aviso legal"
        description="Información sobre el responsable de esta guía ciudadana y las condiciones de uso del sitio."
      />

      {!completo && process.env.NODE_ENV !== "production" && (
        <div className="surface p-6 text-body">
          <p className="font-semibold text-amber-200">
            Configuración pendiente: faltan {variablesLegalesPendientes(datos).join(", ")}.
          </p>
          <p className="mt-2 text-cream/85">
            El sitio no debe abrirse al público hasta completar la identidad del
            responsable y el plazo de conservación. Los valores se leen de las
            variables de entorno indicadas en <code>.env.production.example</code>.
          </p>
        </div>
      )}

      <div className="surface p-6 text-body">
        <dl className="space-y-3">
          <div>
            <dt className="label">Responsable del sitio</dt>
            <dd>{datos.responsable}</dd>
          </div>
          <div>
            <dt className="label">NIF/CIF</dt>
            <dd>{datos.nif}</dd>
          </div>
          <div>
            <dt className="label">Domicilio</dt>
            <dd>{datos.domicilio}</dd>
          </div>
          <div>
            <dt className="label">Contacto</dt>
            <dd>
              {esPendiente(datos.email) ? (
                datos.email
              ) : (
                <a className="text-gold-300 underline" href={`mailto:${datos.email}`}>
                  {datos.email}
                </a>
              )}
            </dd>
          </div>
          <div>
            <dt className="label">Alojamiento</dt>
            <dd>
              {datos.hosting}. Las teselas del mapa se sirven mediante OpenFreeMap
              y OpenStreetMap.
            </dd>
          </div>
        </dl>
      </div>

      <section className="surface p-6 text-body">
        <h2 className="section-title mb-3">Condiciones de uso</h2>
        <p>
          Esta aplicación es una guía ciudadana sin ánimo de lucro. Los horarios y
          recorridos se basan en el programa de 2026 aplicado al calendario de
          2027; las posiciones y los cortes son estimaciones calculadas, no datos
          oficiales ni un servicio de emergencia. Consulta siempre las fuentes
          oficiales del Consejo Local de Hermandades y del Ayuntamiento de Jerez.
          Ante una incidencia, llama al 112.
        </p>
        <p className="mt-3">
          Los nombres y escudos de las hermandades se muestran con fines
          informativos y no implican relación ni autorización. Si eres titular de
          alguno de estos derechos, puedes solicitar su retirada a través de la
          dirección de contacto.
        </p>
      </section>

      <section className="surface p-6 text-body">
        <h2 className="section-title mb-3">Propiedad intelectual</h2>
        <p>
          El código se publica bajo la licencia indicada en el repositorio. Las
          fotografías están acreditadas en{" "}
          <Link className="text-gold-300 underline" href="/creditos">
            Créditos y licencias
          </Link>
          ; la geometría viaria procede de OpenStreetMap (ODbL). Las marcas y
          nombres de terceros pertenecen a sus respectivos titulares.
        </p>
      </section>
    </div>
  );
}
