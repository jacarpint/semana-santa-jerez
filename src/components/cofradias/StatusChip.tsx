import { cn } from "@/lib/cn";
import { TONO_STYLES, type StatusCofradia } from "@/lib/status";

/** Chip del estado en vivo de una cofradía (presentacional). */
export function StatusChip({
  status,
  conPunto = true,
  className,
}: {
  status: StatusCofradia;
  conPunto?: boolean;
  className?: string;
}) {
  const tono = TONO_STYLES[status.tono];
  return (
    <span className={cn("chip", tono.chip, className)} title={status.descripcion}>
      {conPunto && (
        <span className={cn("h-1.5 w-1.5 rounded-full", tono.dot)} aria-hidden />
      )}
      {status.corto}
      <span className="sr-only">: {status.descripcion}</span>
    </span>
  );
}
