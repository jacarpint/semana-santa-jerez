import Link from "next/link";
import { Clock3, Info, Map, Route } from "lucide-react";
import { Badge, Card } from "@/components/ui";
import { AdminField, AdminNotice, AdminPageHeader } from "@/components/admin/AdminUI";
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
      <AdminPageHeader
        eyebrow="Ajustes de la app"
        icon={<Clock3 className="h-3.5 w-3.5" aria-hidden />}
        title="Cortes de tráfico"
        description="Controla cuánto tiempo antes y después del paso de un cortejo se cierra su tramo de calle. El valor se guarda en la base de datos y se aplica al mapa y al planificador."
        breadcrumb={[
          { label: "Panel", href: "/admin" },
          { label: "Ajustes" },
        ]}
        actions={
          <Link href="/admin" className="btn-outline">
            Volver al panel
          </Link>
        }
      />

      {guardado && (
        <AdminNotice tone="success" title="Cambios guardados">
          Ajustes guardados. El mapa y el planificador ya usan el nuevo margen.
        </AdminNotice>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
        <Card className="p-5 sm:p-6">
          <div className="flex items-start gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gold-400/15 text-gold-300 ring-1 ring-inset ring-gold-400/25">
              <Clock3 className="h-5 w-5" aria-hidden />
            </span>
            <div>
              <p className="eyebrow">Parámetro principal</p>
              <h2 className="display mt-1 text-2xl text-cream">Margen de seguridad</h2>
            </div>
          </div>

          <form action={guardarAjustesAction} className="mt-6 space-y-6">
            <AdminField
              id="margenCorteMin"
              label="Margen de los cortes"
              help="Minutos que se mantiene cortado el tramo antes de que llegue la cabeza del cortejo y después de que pase su cola. Con 0 solo se corta mientras pasa; con 10 se cierra 10 minutos antes y después."
            >
              <div className="flex flex-wrap items-center gap-3">
                <input
                  id="margenCorteMin"
                  name="margenCorteMin"
                  type="number"
                  min={0}
                  max={MARGEN_CORTE_MAX_MIN}
                  step={1}
                  defaultValue={ajustes.margenCorteMin}
                  aria-describedby="margenCorteMin-help"
                  required
                  className="field w-28 font-sans text-xl tabular-nums"
                />
                <span className="text-sm text-cream/80">minutos</span>
                <Badge tone="outline">0–{MARGEN_CORTE_MAX_MIN}</Badge>
              </div>
            </AdminField>

            <div className="surface px-4 py-3.5 text-sm leading-[1.7] text-cream/80">
              <span className="font-semibold text-cream">Valor actual: {ajustes.margenCorteMin} min.</span>{" "}
              Si todavía no has guardado nada, se usa el valor de entorno{" "}
              <code>NEXT_PUBLIC_CORTE_MARGEN_MIN</code> ({MARGEN_CORTE_MIN} min, por defecto{" "}
              {MARGEN_CORTE_DEFECTO_MIN}). Se aplica en la siguiente petición al mapa o al
              planificador.
            </div>

            <div className="hairline flex flex-wrap items-center gap-2 pt-5">
              <button type="submit" className="btn-primary">
                Guardar ajustes
              </button>
              <Link href="/mapa" className="btn-outline">
                <Map className="h-4 w-4" aria-hidden />
                Ver el mapa
              </Link>
              <Link href="/rutas" className="btn-outline">
                <Route className="h-4 w-4" aria-hidden />
                Ver el planificador
              </Link>
            </div>
          </form>
        </Card>

        <Card className="p-5 sm:p-6">
          <p className="eyebrow flex items-center gap-2">
            <Info className="h-3.5 w-3.5" aria-hidden />
            Cómo se aplica
          </p>
          <ul className="mt-4 space-y-4 text-sm leading-[1.7] text-cream/80">
            <li>
              <span className="font-semibold text-cream">Mapa en vivo:</span> recibe el margen en la
              misma respuesta de <code>/api/mapa</code> que los recorridos, así usa el mismo valor
              que el planificador sin peticiones adicionales.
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
    </div>
  );
}
