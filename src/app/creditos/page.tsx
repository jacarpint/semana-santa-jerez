import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { FOTOS } from "@/lib/data/fotos";

export const metadata: Metadata = {
  title: "Créditos de fotografía",
  description:
    "Autoría y licencias de las fotografías de la Semana Santa de Jerez usadas en Carrera Oficial.",
};

const limpiar = (texto: string) => texto.replace(/\s+/g, " ").trim();

export default function CreditosPage() {
  return (
    <div className="space-y-10">
      <PageHeader
        eyebrow="Transparencia"
        title="Créditos de fotografía"
        description="Las imágenes de esta guía son ilustraciones de ambiente de la Semana Santa de Jerez. No documentan horarios ni recorridos de 2027. Todas proceden de Wikimedia Commons y conservan la licencia y la autoría originales."
      />

      <div className="surface p-6 text-body">
        <p>
          Las fotografías se han reducido y convertido a WebP para que la aplicación funcione sin conexión y cargue rápido en el móvil. Esa conversión técnica no cambia su licencia. Pulsa en el nombre del autor para ver la ficha original en Wikimedia Commons, y en la licencia para leer sus términos.
        </p>
        <p className="mt-3">
          Si eres autor de alguna imagen y prefieres que no se use, escríbenos a{" "}
          {process.env.CONTACT_EMAIL ? (
            <a className="text-gold-300 underline" href={`mailto:${process.env.CONTACT_EMAIL}`}>
              {process.env.CONTACT_EMAIL}
            </a>
          ) : (
            "la dirección de contacto indicada en el aviso legal"
          )}{" "}
          y la retiramos. Los escudos son blasones generados y los nombres de las hermandades se muestran con fines informativos, sin implicar relación ni autorización.
        </p>
      </div>

      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {FOTOS.map((foto) => (
          <li key={foto.id} className="card overflow-hidden">
            <div className="relative aspect-[4/3] bg-night-800">
              <Image
                src={foto.src}
                alt={foto.alt}
                fill
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                className="object-cover"
              />
            </div>
            <div className="space-y-2 p-5">
              <p className="label">{foto.id.replace(/-/g, " ")}</p>
              <p className="text-body">{limpiar(foto.descripcion) || foto.alt}</p>
              <p className="text-small">
                Autor:{" "}
                <a href={foto.pagina} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-medium text-gold-300 underline underline-offset-2 hover:text-gold-200">
                  {foto.autor} <ExternalLink className="h-3 w-3" aria-hidden />
                </a>
              </p>
              <p className="text-small">
                Licencia:{" "}
                <a href={foto.licenciaUrl} target="_blank" rel="noopener noreferrer" className="font-medium text-gold-300 underline underline-offset-2 hover:text-gold-200">
                  {foto.licencia}
                </a>
              </p>
            </div>
          </li>
        ))}
      </ul>

      <Link href="/" className="btn-outline">
        Volver al inicio
      </Link>
    </div>
  );
}
