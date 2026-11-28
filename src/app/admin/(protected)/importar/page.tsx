import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Download,
  FileJson,
  FileSpreadsheet,
  Upload,
} from "lucide-react";
import { Card } from "@/components/ui";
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
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <p className="eyebrow flex items-center gap-2">
            <FileJson className="h-3.5 w-3.5" aria-hidden />
            Datos
          </p>
          <h1 className="display mt-3 text-4xl text-cream sm:text-5xl">Importar cofradías</h1>
          <p className="text-lead mt-4 max-w-2xl">
            Sube un <strong>JSON completo</strong> de la temporada o un <strong>CSV</strong> para
            corregir censos y nombres en bloque. Todo se valida con zod antes de escribir en PGlite
            y es todo o nada.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href="/api/admin/exportar" className="btn-outline">
            <Download className="h-4 w-4" aria-hidden />
            Descargar CSV
          </a>
          <Link href="/admin" className="btn-outline">
            <ArrowLeft className="h-4 w-4" aria-hidden />
            Volver al panel
          </Link>
        </div>
      </div>

      {importadas && (
        <div className="surface flex items-start gap-3 border-emerald-400/25 bg-emerald-400/[0.07] px-5 py-4 text-sm leading-relaxed text-emerald-100">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
          <p>
            Importadas <strong>{importadas}</strong> cofradías. Publícalas para actualizar la app
            pública.
          </p>
        </div>
      )}
      {actualizadas && (
        <div className="surface flex items-start gap-3 border-emerald-400/25 bg-emerald-400/[0.07] px-5 py-4 text-sm leading-relaxed text-emerald-100">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
          <p>
            Actualizadas <strong>{actualizadas}</strong> cofradías desde el CSV. Publícalas para
            actualizar la app pública.
          </p>
        </div>
      )}
      {error && (
        <div className="surface flex items-start gap-3 border-red-400/30 bg-red-400/[0.08] px-5 py-4 text-sm leading-relaxed text-red-100">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
          <p className="break-words">{error}</p>
        </div>
      )}

      <Card className="max-w-3xl p-5 sm:p-6">
        <form action={importarCofradiasAction} encType="multipart/form-data" className="space-y-5">
          <div>
            <span className="label mb-2 block">Archivo JSON o CSV</span>
            <input
              type="file"
              name="archivo"
              accept="application/json,.json,text/csv,.csv"
              className="field cursor-pointer file:mr-3 file:min-h-9 file:rounded-lg file:border-0 file:bg-gold-400/15 file:px-3 file:py-1.5 file:text-sm file:font-semibold file:text-gold-200"
            />
            <p className="mt-2 text-sm text-cream/70">Máximo 5 MB.</p>
          </div>

          <div>
            <label htmlFor="contenido" className="label mb-2 block">
              O pega el JSON/CSV
            </label>
            <textarea
              id="contenido"
              name="contenido"
              rows={14}
              spellCheck={false}
              placeholder={`slug;nazarenos;hermanos\nla-entrega;90;200`}
              className="field font-mono text-sm leading-relaxed"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button type="submit" className="btn-primary">
              <Upload className="h-4 w-4" aria-hidden />
              Validar e importar
            </button>
            <span className="text-sm text-cream/70">
              JSON: array o <code>{`{ "cofradias": [...] }`}</code>.
            </span>
          </div>
        </form>
      </Card>

      <div className="grid max-w-3xl gap-4 sm:grid-cols-2">
        <Card className="p-5 sm:p-6">
          <p className="eyebrow flex items-center gap-2">
            <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden />
            CSV parcial
          </p>
          <p className="mt-4 text-sm leading-[1.7] text-cream/75">
            Actualiza por <code>slug</code> solo las columnas presentes. El resto de la ficha
            (recorrido, controles, pasos e historia) se conserva.
          </p>
          <p className="mt-3 text-sm leading-[1.7] text-cream/75">
            Columnas: <code>slug</code>, <code>nombre</code>, <code>nombreCorto</code>,{" "}
            <code>hermanos</code>, <code>nazarenos</code>, <code>tiempoPasoMin</code>,{" "}
            <code>salidaUltimoPaso</code> y <code>emblema</code>. Acepta <code>;</code> o{" "}
            <code>,</code> y comillas.
          </p>
          <p className="mt-3 text-sm leading-[1.7] text-cream/75">
            Las horas de salida, carrera y encierro se editan en la ficha para que los controles se
            ajusten a la vez.
          </p>
        </Card>

        <Card className="p-5 sm:p-6">
          <p className="eyebrow">Qué se comprueba</p>
          <ul className="mt-4 space-y-3 text-sm leading-[1.7] text-cream/75">
            <li>Horas `HH:MM`, días y tipos de paso conocidos.</li>
            <li>Coordenadas, minutos no negativos y slugs en minúsculas.</li>
            <li>Al menos un paso, dos controles y dos hitos por recorrido.</li>
            <li>En CSV, que el slug exista y que salida + tiempo de paso cuadre.</li>
            <li>Si una sola fila falla, no se guarda ninguna.</li>
          </ul>
        </Card>
      </div>
    </div>
  );
}
