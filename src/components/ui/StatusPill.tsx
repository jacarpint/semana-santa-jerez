import { cn } from "@/lib/cn";
import {
  ETIQUETA_ESTADO,
  TONO_STYLES,
  tonoDeEstado,
  type StatusCofradia,
  type TonoEstado,
} from "@/lib/status";
import type { EstadoCofradia } from "@/lib/types";

function esStatusCofradia(
  valor: StatusCofradia | EstadoCofradia,
): valor is StatusCofradia {
  return typeof valor === "object";
}

/**
 * Chip de estado único. Acepta el estado crudo o el objeto completo de
 * `getCofradiaStatus`, pero siempre usa la etiqueta y el tono canónicos de
 * `lib/status.ts` para que no haya tres nombres para el mismo estado.
 */
export function StatusPill({
  status,
  conPunto = true,
  className,
}: {
  status: StatusCofradia | EstadoCofradia;
  conPunto?: boolean;
  className?: string;
}) {
  const tono: TonoEstado = esStatusCofradia(status) ? status.tono : tonoDeEstado(status);
  const label = esStatusCofradia(status) ? status.corto : ETIQUETA_ESTADO[status];
  const descripcion = esStatusCofradia(status) ? status.descripcion : label;
  const estilo = TONO_STYLES[tono];

  return (
    <span className={cn("chip", estilo.chip, className)} title={descripcion}>
      {conPunto && (
        <span className={cn("h-1.5 w-1.5 rounded-full", estilo.dot)} aria-hidden />
      )}
      {label}
      <span className="sr-only">: {descripcion}</span>
    </span>
  );
}
