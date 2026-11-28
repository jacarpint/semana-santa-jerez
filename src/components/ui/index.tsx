import type { ReactNode } from "react";
import { Info } from "lucide-react";
import { cn } from "@/lib/cn";

/* -------------------------------------------------------------------------- */
/* Card                                                                       */
/* -------------------------------------------------------------------------- */

export function Card({
  className,
  children,
  as: Tag = "div",
}: {
  className?: string;
  children: ReactNode;
  as?: "div" | "article" | "section" | "li";
}) {
  return <Tag className={cn("card p-5", className)}>{children}</Tag>;
}

export function CardTitle({ children, className }: { children: ReactNode; className?: string }) {
  return <h3 className={cn("font-display text-xl font-semibold text-cream", className)}>{children}</h3>;
}

/* -------------------------------------------------------------------------- */
/* Badge                                                                      */
/* -------------------------------------------------------------------------- */

export type BadgeTone = "neutral" | "gold" | "wine" | "green" | "plum" | "outline";

const BADGE_TONES: Record<BadgeTone, string> = {
  neutral: "bg-white/[0.06] text-cream/90 ring-white/10",
  gold: "bg-gold-400/15 text-gold-200 ring-gold-400/30",
  wine: "bg-wine/25 text-red-200 ring-red-400/25",
  green: "bg-emerald-400/10 text-emerald-200 ring-emerald-400/25",
  plum: "bg-plum-500/20 text-plum-300 ring-plum-400/30",
  outline: "bg-transparent text-cream/85 ring-white/15",
};

export function Badge({
  tone = "neutral",
  className,
  children,
}: {
  tone?: BadgeTone;
  className?: string;
  children: ReactNode;
}) {
  return <span className={cn("chip", BADGE_TONES[tone], className)}>{children}</span>;
}

/* -------------------------------------------------------------------------- */
/* SectionTitle                                                               */
/* -------------------------------------------------------------------------- */

export function SectionTitle({
  eyebrow,
  title,
  description,
  action,
  className,
}: {
  eyebrow?: string;
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-wrap items-end justify-between gap-4", className)}>
      <div className="max-w-2xl">
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h2 className="display mt-2 text-3xl text-cream sm:text-4xl">{title}</h2>
        {description && <p className="mt-2 text-sm leading-relaxed text-cream/80">{description}</p>}
      </div>
      {action}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Stat                                                                       */
/* -------------------------------------------------------------------------- */

export function Stat({
  label,
  value,
  hint,
  className,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("card px-4 py-3.5", className)}>
      <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.16em] text-cream/70 sm:text-xs">
        {label}
      </p>
      <p className="kpi mt-1.5 text-xl sm:text-2xl">{value}</p>
      {hint && <p className="mt-1 text-[0.75rem] leading-tight text-cream/70 sm:text-[0.8125rem]">{hint}</p>}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Progress                                                                   */
/* -------------------------------------------------------------------------- */

export function Progress({
  value,
  className,
  tone = "gold",
  label = "Progreso del cortejo",
}: {
  value: number;
  className?: string;
  tone?: "gold" | "plum" | "green";
  /** Nombre accesible de la barra. */
  label?: string;
}) {
  const pct = Math.max(0, Math.min(1, value)) * 100;
  const tones = {
    gold: "bg-gold-400",
    plum: "bg-plum-400",
    green: "bg-emerald-400",
  } as const;
  return (
    <div
      className={cn("h-1.5 w-full overflow-hidden rounded-full bg-white/10", className)}
      role="progressbar"
      aria-label={label}
      aria-valuenow={Math.round(pct)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div className={cn("h-full rounded-full transition-all duration-500", tones[tone])} style={{ width: `${pct}%` }} />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* DemoNotice                                                                */
/* -------------------------------------------------------------------------- */

export function DemoNotice({ className, compact }: { className?: string; compact?: boolean }) {
  return (
    <div
      className={cn(
        "flex items-start gap-3 rounded-2xl border border-gold-400/20 bg-gold-400/[0.06] px-4 py-3",
        className,
      )}
    >
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-gold-300" aria-hidden />
      <p className="text-[0.8125rem] leading-relaxed text-cream/85">
        <span className="font-semibold text-gold-200">Datos base de 2026.</span>{" "}
        {compact
          ? "Programa oficial 2026 aplicado a 2027; tiempos intermedios interpolados."
          : "Horarios, calles y controles horarios proceden del programa oficial de la Semana Santa de Jerez 2026 (Unión de Hermandades) y se aplican al calendario de 2027. Los tiempos intermedios están interpolados, la cartografía es de OpenStreetMap y la información artística está pendiente de validar: consulta el programa oficial de 2027 antes de usarla en la calle."}
      </p>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Disclosure                                                                 */
/* -------------------------------------------------------------------------- */

export function Disclosure({
  title,
  children,
  defaultOpen = false,
  className,
}: {
  title: ReactNode;
  children: ReactNode;
  defaultOpen?: boolean;
  className?: string;
}) {
  return (
    <details className={cn("group card overflow-hidden p-0", className)} open={defaultOpen}>
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-sm font-medium text-cream/85 transition hover:bg-white/[0.03]">
        {title}
        <span className="text-cream/90 transition group-open:rotate-45" aria-hidden>
          +
        </span>
      </summary>
      <div className="border-t border-white/[0.06] px-5 py-4 text-sm leading-relaxed text-cream/85">
        {children}
      </div>
    </details>
  );
}

/* -------------------------------------------------------------------------- */
/* EmptyState                                                                 */
/* -------------------------------------------------------------------------- */

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="card flex flex-col items-center gap-3 px-6 py-10 text-center">
      {icon && <div className="grid h-11 w-11 place-items-center rounded-full bg-white/[0.04] text-cream/80">{icon}</div>}
      <p className="font-display text-xl text-cream">{title}</p>
      {description && <p className="max-w-sm text-sm text-cream/80">{description}</p>}
      {action}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Skeleton                                                                   */
/* -------------------------------------------------------------------------- */

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-xl bg-white/[0.06]", className)} />;
}

/* Fotografía editorial y cabeceras con imagen (módulos separados). */
export { FotoEditorial, CreditoFoto } from "./Foto";
export { HeroFoto } from "./HeroFoto";
