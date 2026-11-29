import { StatusPill } from "@/components/ui/StatusPill";
import type { StatusCofradia } from "@/lib/status";

/**
 * Chip del estado en vivo de una cofradía. Se mantiene como alias de
 * `StatusPill` para no romper las fichas y tarjetas existentes.
 */
export function StatusChip({
  status,
  conPunto = true,
  className,
}: {
  status: StatusCofradia;
  conPunto?: boolean;
  className?: string;
}) {
  return <StatusPill status={status} conPunto={conPunto} className={className} />;
}
