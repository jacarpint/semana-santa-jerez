import Link from "next/link";
import { ArrowLeft, CheckCircle2, Clock3 } from "lucide-react";
import { Badge, Card } from "@/components/ui";
import {
  MARGEN_CORTE_DEFECTO_MIN,
  MARGEN_CORTE_MAX_MIN,
  MARGEN_CORTE_MIN,
} from "@/lib/config/cortes";
import { getAjustes } from "@/lib/db/ajustes";
import { guardarAjustesAction } from "./actions";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Ajustes · Panel",
  robots: { index: false, follow: false },
};

interface PageProps {
  searchParams: Promise<{ guardado?: string }>;
}

export default async function AdminAjustesPage({ searchParams }: PageProps) {
  const { guardado } = await searchParams;
  const ajustes = await getAjustes();

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <p className="eyebrow flex items-center gap-2">
            <Clock3 className="h-3.5 w-3.5" aria-hidden />
            Ajustes de la app
          </p>
          <h1 className="display mt-3 text-4xl text-cream sm:text-5xl">Cortes de tráfico</h1>
          <p className="text-lead mt-4 max-w-2xl">
            Controla cuánto tiempo antes y después del paso de un cortejo se cierra su tramo de
            calle. El valor se guarda en la base de datos y se aplica al mapa y al planificador.
          </p>
        </div>
        <Link href="/admin" className="btn-outline">
          <ArrowLeft className="h-4 w-4" aria-hidden />
          Volver al panel
        </Link>
      </div>

      {guardado && (
        <div className="surface flex items-start gap-3 border-emerald-400/25 bg-emerald-400/[0.07] px-5 py-4 text-sm text-emerald-100">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
          <p>Ajustes guardados. El mapa y el planificador ya usan el nuevo margen.</p>
        </div>
      )}

      <Card className="max-w-2xl p-5 sm:p-6">
        <form action={guardarAjustesAction} className="space-y-6">
          <div>
            <label htmlFor="margenCorteMin" className="label">Margen de los cortes</label>
            <p className="mt-2 text-sm leading-[1.7] text-cream/75">
              Minutos que se mantiene cortado el tramo antes de que llegue la cabeza del cortejo y
              después de que pase su cola. Con <strong>0</strong> solo se corta mientras pasa; con{" "}
              <strong>10</strong> se cierra 10 minutos antes y después.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <input
                id="margenCorteMin"
                name="margenCorteMin"
                type="number"
                min={0}
                max={MARGEN_CORTE_MAX_MIN}
                step={1}
                defaultValue={ajustes.margenCorteMin}
                required
                className="field w-28 font-sans text-xl tabular-nums"
              />
              <span className="text-sm text-cream/75">minutos</span>
              <Badge tone="outline">0–{MARGEN_CORTE_MAX_MIN}</Badge>
            </div>
          </div>

          <div className="surface px-4 py-3.5 text-sm leading-[1.7] text-cream/75">
            Valor actual: <strong className="text-cream">{ajustes.margenCorteMin} min</strong>.
            Si todavía no has guardado nada, se usa el valor de entorno{" "}
            <code>NEXT_PUBLIC_CORTE_MARGEN_MIN</code> ({MARGEN_CORTE_MIN} min, por defecto{" "}
            {MARGEN_CORTE_DEFECTO_MIN}). Se aplica en la siguiente petición al mapa o al
            planificador.
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button type="submit" className="btn-primary">Guardar ajustes</button>
            <Link href="/mapa" className="btn-outline">Ver el mapa</Link>
            <Link href="/rutas" className="btn-outline">Ver el planificador</Link>
          </div>
        </form>
      </Card>

      <Card className="max-w-2xl p-5 sm:p-6">
        <p className="eyebrow">Cómo se aplica</p>
        <ul className="mt-4 space-y-3 text-sm leading-[1.7] text-cream/75">
          <li>
            <span className="font-semibold text-cream">Mapa en vivo:</span> consulta{" "}
            <code>/api/configuracion</code> al cargar y recalcula los cortes con el margen
            guardado.
          </li>
          <li>
            <span className="font-semibold text-cream">Planificador:</span> el servidor aplica el
            margen al calcular los polígonos que evita y devuelve el valor usado en la respuesta.
          </li>
          <li>
            <span className="font-semibold text-cream">Carrera oficial:</span> sigue cerrada toda
            la jornada; este ajuste solo afecta a los cortes dinámicos de cada cortejo.
          </li>
        </ul>
      </Card>
    </div>
  );
}
