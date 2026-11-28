import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/ui/PageHeader";

export const metadata: Metadata = {
  title: "Términos de uso de la API",
  description: "Límites, atribución y descargo de responsabilidad de la API pública.",
};

export default function TerminosApiPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Datos abiertos"
        title="Términos de uso de la API"
        description="Condiciones para reutilizar los datos públicos de Carrera Oficial."
      />

      <section className="surface p-6 text-body">
        <h2 className="section-title mb-3">Uso permitido</h2>
        <p>
          Puedes consultar los endpoints públicos de forma anónima dentro del límite por IP y minuto, o solicitar un token para límites superiores. Se permite la reutilización siempre que se atribuya la fuente y se indique que los datos son estimaciones calculadas a partir del programa de 2026.
        </p>
      </section>

      <section className="surface p-6 text-body">
        <h2 className="section-title mb-3">Límites y responsabilidad</h2>
        <ul className="list-disc space-y-2 pl-5">
          <li>Las posiciones son simuladas: no sustituyen a un servicio GPS en tiempo real.</li>
          <li>Los cortes son estimaciones: sigue siempre la señalización municipal.</li>
          <li>La API no es un canal de emergencia ni una fuente oficial.</li>
          <li>El abuso o la sobrecarga puede dar lugar a un bloqueo temporal por IP o a la revocación del token.</li>
        </ul>
      </section>

      <section className="surface p-6 text-body">
        <h2 className="section-title mb-3">Atribución</h2>
        <p>
          Indica «Carrera Oficial · Semana Santa de Jerez» y enlaza a{" "}
          <Link className="text-gold-300 underline" href="/api">la documentación de la API</Link>. La geometría viaria procede de OpenStreetMap (ODbL) y las teselas de OpenFreeMap.
        </p>
      </section>
    </div>
  );
}
