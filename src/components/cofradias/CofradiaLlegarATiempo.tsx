import Link from "next/link";
import { ArrowRight, CalendarClock, Footprints } from "lucide-react";
import type { Cofradia } from "@/lib/types";
import { Badge } from "@/components/ui";

/**
 * Puente entre la ficha y el planificador: muestra los controles horarios
 * oficiales y ofrece calcular la ruta hasta un punto recomendado. La ETA con
 * la duración a pie se calcula en `/rutas`, donde está el motor real.
 */
export function CofradiaLlegarATiempo({
  cofradia,
  puntoId,
}: {
  cofradia: Cofradia;
  puntoId: string;
}) {
  const controles = cofradia.controles
    .filter((control) => control.tipo === "carrera" || control.tipo === "estacion")
    .slice(0, 3);
  if (controles.length === 0) return null;

  return (
    <section className="card p-5" aria-label="Llegar a tiempo">
      <p className="eyebrow flex items-center gap-2">
        <CalendarClock className="h-3.5 w-3.5" aria-hidden />
        Llegar a tiempo
      </p>
      <h2 className="display mt-2 text-2xl text-cream">¿Cuándo pasa?</h2>
      <p className="text-body mt-1">
        Hora estimada en la que pasa la cruz de guía por los controles oficiales.
      </p>

      <ul className="mt-4 space-y-2">
        {controles.map((control) => (
          <li key={control.id} className="surface flex items-center justify-between gap-3 px-3 py-2">
            <span className="min-w-0 truncate text-sm text-cream/90">{control.nombre}</span>
            <span className="shrink-0 font-sans text-lg font-semibold tabular-nums text-gold-200">
              {control.horaCabeza}
            </span>
          </li>
        ))}
      </ul>

      <Link
        href={`/rutas?to=${puntoId}&modo=peatonal`}
        className="focus-ring btn-outline mt-4 w-full"
      >
        <Footprints className="h-4 w-4" aria-hidden />
        Calcular cuándo salir desde donde estés
        <ArrowRight className="h-4 w-4" aria-hidden />
      </Link>
      <p className="text-small mt-3 flex items-start gap-2">
        <Badge tone="wine" className="shrink-0 py-0.5">
          Estimación
        </Badge>
        <span>El cortejo puede retrasarse: consulta los avisos de la hermandad y de la Policía Local.</span>
      </p>
    </section>
  );
}
