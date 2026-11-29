import Link from "next/link";
import { Download, FileJson, FileSpreadsheet, ListChecks, Upload } from "lucide-react";
import { Badge, Card } from "@/components/ui";
import { AdminField, AdminNotice, AdminPageHeader } from "@/components/admin/AdminUI";
import { importarCofradiasAction } from "@/app/admin/actions";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Importar datos · Panel",
  robots: { index: false, follow: false },
};

interface PageProps {
  searchParams: Promise<{ importadas?: string; actualizadas?: string; error?: string }>;
}

export default async function AdminImportarPage({ searchParams }: PageProps) {
  const { importadas, actualizadas, error } = await searchParams;

  return (
    <div className="space-y-8">
      <AdminPageHeader
        eyebrow="Datos"
        icon={<FileJson className="h-3.5 w-3.5" aria-hidden />}
        title="Importar cofradías"
        description="Sube un JSON completo de la temporada o un CSV para corregir censos y nombres en bloque. Todo se valida con zod antes de escribir en PGlite y es todo o nada."
        breadcrumb={[
          { label: "Panel", href: "/admin" },
          { label: "Importar" },
        ]}
        actions={
          <>
            <a href="/api/admin/exportar" className="btn-outline">
              <Download className="h-4 w-4" aria-hidden />
              Descargar CSV
            </a>
            <Link href="/admin" className="btn-ghost">
              Volver al panel
            </Link>
          </>
        }
      />

      <div className="space-y-4">
        {importadas && (
          <AdminNotice tone="success" title="Importación completada">
            Importadas <strong>{importadas}</strong> cofradías. Publícalas para actualizar la app
            pública.
          </AdminNotice>
        )}
        {actualizadas && (
          <AdminNotice tone="success" title="CSV aplicado">
            Actualizadas <strong>{actualizadas}</strong> cofradías desde el CSV. Publícalas para
            actualizar la app pública.
          </AdminNotice>
        )}
        {error && (
          <AdminNotice tone="danger" title="No se pudo importar">
            <span className="break-words">{error}</span>
          </AdminNotice>
        )}
      </div>

      <Card className="overflow-hidden p-0">
        <div className="border-b border-white/[0.08] bg-gradient-to-r from-gold-400/[0.10] via-plum-500/[0.06] to-transparent px-5 py-5 sm:px-6">
          <p className="eyebrow flex items-center gap-2">
            <Upload className="h-3.5 w-3.5" aria-hidden />
            Nueva importación
          </p>
          <p className="mt-2 text-sm leading-relaxed text-cream/80">
            Elige un archivo o pega su contenido. Si alguna fila no es válida, no se guarda nada.
          </p>
        </div>
        <div className="px-5 py-6 sm:px-6">
          <form
            action={importarCofradiasAction}
            className="space-y-6"
          >
            <AdminField
              id="archivo-importar"
              label="Archivo JSON o CSV"
              help="Máximo 5 MB. Se acepta un JSON completo o un CSV parcial por slug."
            >
              <input
                id="archivo-importar"
                type="file"
                name="archivo"
                accept="application/json,.json,text/csv,.csv"
                aria-describedby="archivo-importar-help"
                className="field cursor-pointer file:mr-3 file:min-h-11 file:rounded-lg file:border-0 file:bg-gold-400/15 file:px-3 file:py-2 file:text-sm file:font-semibold file:text-gold-200"
              />
            </AdminField>

            <AdminField
              id="contenido"
              label="O pega el JSON/CSV"
              help="Úsalo como alternativa al archivo. Un separador por línea, con ; o , como delimitador."
            >
              <textarea
                id="contenido"
                name="contenido"
                rows={12}
                spellCheck={false}
                placeholder={`slug;nazarenos;hermanos\nla-entrega;90;200`}
                aria-describedby="contenido-help"
                className="field font-mono text-sm leading-relaxed"
              />
            </AdminField>

            <div className="hairline flex flex-wrap items-center gap-3 pt-5">
              <button type="submit" className="btn-primary">
                <Upload className="h-4 w-4" aria-hidden />
                Validar e importar
              </button>
              <span className="text-sm text-cream/80">
                JSON: array o <code>{`{ "cofradias": [...] }`}</code>.
              </span>
            </div>
          </form>
        </div>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card className="p-5 sm:p-6">
          <p className="eyebrow flex items-center gap-2">
            <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden />
            CSV parcial
          </p>
          <p className="mt-4 text-sm leading-[1.7] text-cream/80">
            Actualiza por <code>slug</code> solo las columnas presentes. El resto de la ficha
            (recorrido, controles, pasos e historia) se conserva.
          </p>
          <p className="mt-3 text-sm leading-[1.7] text-cream/80">
            Columnas: <code>slug</code>, <code>nombre</code>, <code>nombreCorto</code>,{" "}
            <code>hermanos</code>, <code>nazarenos</code>, <code>tiempoPasoMin</code>,{" "}
            <code>salidaUltimoPaso</code> y <code>emblema</code>. Acepta <code>;</code> o{" "}
            <code>,</code> y comillas.
          </p>
          <p className="mt-3 text-sm leading-[1.7] text-cream/80">
            Las horas de salida, carrera y recogida se editan en la ficha para que los controles se
            ajusten a la vez.
          </p>
        </Card>

        <Card className="p-5 sm:p-6">
          <p className="eyebrow flex items-center gap-2">
            <ListChecks className="h-3.5 w-3.5" aria-hidden />
            Qué se comprueba
          </p>
          <ul className="mt-4 space-y-3 text-sm leading-[1.7] text-cream/80">
            <li>Horas `HH:MM`, días y tipos de paso conocidos.</li>
            <li>Coordenadas, minutos no negativos y slugs en minúsculas.</li>
            <li>Al menos un paso, dos controles y dos hitos por recorrido.</li>
            <li>En CSV, que el slug exista y que salida + tiempo de paso cuadre.</li>
            <li>Si una sola fila falla, no se guarda ninguna.</li>
          </ul>
          <Badge tone="outline" className="mt-5">
            Validación todo o nada
          </Badge>
        </Card>
      </div>
    </div>
  );
}
