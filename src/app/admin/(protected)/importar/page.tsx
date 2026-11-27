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
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="eyebrow flex items-center gap-2">
            <FileJson className="h-3.5 w-3.5" aria-hidden />
            Datos
          </p>
          <h1 className="mt-1 font-display text-3xl text-cream">Importar cofradías</h1>
          <p className="mt-1 max-w-2xl text-sm leading-relaxed text-cream/50">
            Sube un <strong>JSON completo</strong> de la temporada o un <strong>CSV</strong> para
            corregir censos y nombres en bloque. Todo se valida con zod antes de escribir en PGlite
            y es todo o nada.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href="/api/admin/exportar" className="btn-outline text-xs">
            <Download className="h-3.5 w-3.5" aria-hidden />
            Descargar CSV
          </a>
          <Link href="/admin" className="btn-outline text-xs">
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
            Volver al panel
          </Link>
        </div>
      </div>

      {importadas && (
        <div className="flex items-start gap-2 rounded-2xl border border-emerald-400/25 bg-emerald-400/[0.08] px-4 py-3 text-sm text-emerald-100">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          <span>
            Importadas <strong>{importadas}</strong> cofradías. Publícalas para actualizar la app
            pública.
          </span>
        </div>
      )}
      {actualizadas && (
        <div className="flex items-start gap-2 rounded-2xl border border-emerald-400/25 bg-emerald-400/[0.08] px-4 py-3 text-sm text-emerald-100">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          <span>
            Actualizadas <strong>{actualizadas}</strong> cofradías desde el CSV. Publícalas para
            actualizar la app pública.
          </span>
        </div>
      )}
      {error && (
        <div className="flex items-start gap-2 rounded-2xl border border-red-400/30 bg-red-400/[0.08] px-4 py-3 text-sm text-red-100">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          <span className="break-words">{error}</span>
        </div>
      )}

      <Card className="max-w-3xl p-5">
        <form action={importarCofradiasAction} encType="multipart/form-data" className="space-y-4">
          <div>
            <span className="mb-1.5 block text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-cream/45">
              Archivo JSON o CSV
            </span>
            <input
              type="file"
              name="archivo"
              accept="application/json,.json,text/csv,.csv"
              className="block w-full cursor-pointer rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-cream/60 file:mr-3 file:rounded-lg file:border-0 file:bg-gold-400/15 file:px-2.5 file:py-1.5 file:text-xs file:font-medium file:text-gold-200"
            />
            <p className="mt-1 text-[0.625rem] text-cream/60">Máximo 5 MB.</p>
          </div>

          <div>
            <label
              htmlFor="contenido"
              className="mb-1.5 block text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-cream/45"
            >
              O pega el JSON/CSV
            </label>
            <textarea
              id="contenido"
              name="contenido"
              rows={14}
              spellCheck={false}
              placeholder={`slug;nazarenos;hermanos\nla-entrega;90;200`}
              className="w-full rounded-xl border border-white/10 bg-night-950/80 px-3 py-2 font-mono text-[0.6875rem] leading-relaxed text-cream/70 outline-none focus:border-gold-400/50"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button type="submit" className="btn-primary">
              <Upload className="h-4 w-4" aria-hidden />
              Validar e importar
            </button>
            <span className="text-[0.6875rem] text-cream/45">
              JSON: array o <code>{`{ "cofradias": [...] }`}</code>.
            </span>
          </div>
        </form>
      </Card>

      <div className="grid max-w-3xl gap-4 sm:grid-cols-2">
        <Card className="p-5">
          <p className="eyebrow flex items-center gap-2">
            <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden />
            CSV parcial
          </p>
          <p className="mt-2 text-xs leading-relaxed text-cream/55">
            Actualiza por <code>slug</code> solo las columnas presentes. El resto de la ficha
            (recorrido, controles, pasos e historia) se conserva.
          </p>
          <p className="mt-2 text-[0.6875rem] leading-relaxed text-cream/45">
            Columnas: <code>slug</code>, <code>nombre</code>, <code>nombreCorto</code>,{" "}
            <code>hermanos</code>, <code>nazarenos</code>, <code>tiempoPasoMin</code>,{" "}
            <code>salidaUltimoPaso</code> y <code>emblema</code>. Acepta <code>;</code> o{" "}
            <code>,</code> y comillas.
          </p>
          <p className="mt-2 text-[0.6875rem] leading-relaxed text-cream/45">
            Las horas de salida, carrera y encierro se editan en la ficha para que los controles se
            ajusten a la vez.
          </p>
        </Card>

        <Card className="p-5">
          <p className="eyebrow">Qué se comprueba</p>
          <ul className="mt-2 space-y-2 text-xs leading-relaxed text-cream/55">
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
