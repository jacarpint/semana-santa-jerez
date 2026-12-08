import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { FOTOS } from "@/lib/data/fotos";

export const metadata: Metadata = {
  title: "Créditos y licencias",
  description:
    "Autoría y licencias de las fotografías, el mapa, los datos y los modelos 3D usados en Carrera Oficial.",
};

const limpiar = (texto: string) => texto.replace(/\s+/g, " ").trim();

export default function CreditosPage() {
  return (
    <div className="space-y-10">
      <PageHeader
        eyebrow="Transparencia"
        title="Créditos y licencias"
        description="Las fotografías de esta guía son ilustraciones de ambiente de la Semana Santa de Jerez. No documentan horarios ni recorridos de 2027. Cada recurso conserva la licencia y la autoría originales."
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

      <section className="space-y-4">
        <h2 className="display text-2xl text-cream">Mapa, datos y servicios</h2>
        <p className="text-body">
          El mapa base y los datos geográficos no son de este proyecto: se usan
          bajo sus licencias y con atribución visible en el propio mapa.
        </p>
        <ul className="grid gap-4 sm:grid-cols-2">
          <li className="surface p-5 text-small">
            <p className="font-semibold text-cream">Mapa base · OpenFreeMap</p>
            <p className="mt-1 text-cream/80">
              Estilos vectoriales y teselas servidos por{" "}
              <a
                href="https://openfreemap.org/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-gold-300 underline underline-offset-2"
              >
                OpenFreeMap
              </a>
              , con datos de{" "}
              <a
                href="https://www.openstreetmap.org/copyright"
                target="_blank"
                rel="noopener noreferrer"
                className="text-gold-300 underline underline-offset-2"
              >
                © colaboradores de OpenStreetMap
              </a>{" "}
              (ODbL).
            </p>
          </li>
          <li className="surface p-5 text-small">
            <p className="font-semibold text-cream">Meteorología · Open-Meteo</p>
            <p className="mt-1 text-cream/80">
              Previsión y observación por hora desde{" "}
              <a
                href="https://open-meteo.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-gold-300 underline underline-offset-2"
              >
                Open-Meteo
              </a>{" "}
              (CC BY 4.0). El radar observado lo publica la Agencia Estatal de
              Meteorología (
              <a
                href="https://www.aemet.es/es/eltiempo/observacion/radar"
                target="_blank"
                rel="noopener noreferrer"
                className="text-gold-300 underline underline-offset-2"
              >
                © AEMET
              </a>
              ), también con licencia CC BY 4.0.
            </p>
          </li>
          <li className="surface p-5 text-small">
            <p className="font-semibold text-cream">Rutas a pie · Valhalla / ORS</p>
            <p className="mt-1 text-cream/80">
              El cálculo de rutas usa Valhalla sobre datos de OpenStreetMap y,
              si se configura, OpenRouteService. Los recorridos son orientativos
              y pueden no reflejar cortes en tiempo real.
            </p>
          </li>
          <li className="surface p-5 text-small">
            <p className="font-semibold text-cream">Código y datos del proyecto</p>
            <p className="mt-1 text-cream/80">
              Código bajo licencia MIT. Datos elaborados por el proyecto bajo
              CC BY-SA 4.0, con las exclusiones indicadas en la documentación de
              licencias. Las fichas de las hermandades no son documentación
              oficial.
            </p>
          </li>
        </ul>
      </section>

      <section className="space-y-4">
        <h2 className="display text-2xl text-cream">Modelos 3D</h2>
        <p className="text-body">
          Los nazarenos y pasos que aparecen en la vista 3D son maquetas
          esquemáticas creadas por el equipo del proyecto y publicadas como
          CC0-1.0. No representan fielmente ningún paso ni imagen real, y se
          sustituirán cuando existan modelos escaneados con permiso de cada
          hermandad.
        </p>
      </section>

      <Link href="/" className="btn-outline">
        Volver al inicio
      </Link>
    </div>
  );
}
