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
  id,
}: {
  className?: string;
  children: ReactNode;
  as?: "div" | "article" | "section" | "li";
  /** Ancla estable para enlaces internos (p. ej. desde la agenda al itinerario). */
  id?: string;
}) {
  return (
    <Tag id={id} className={cn("card p-5", className)}>
      {children}
    </Tag>
  );
}

export function CardTitle({ children, className }: { children: ReactNode; className?: string }) {
  return <h3 className={cn("font-display text-xl font-semibold text-cream", className)}>{children}</h3>;
}

/* -------------------------------------------------------------------------- */
/* Badge                                                                      */
/* -------------------------------------------------------------------------- */

export type BadgeTone = "neutral" | "gold" | "wine" | "green" | "plum" | "outline";

const BADGE_TONES: Record<BadgeTone, string> = {
  neutral: "bg-white/[0.09] text-cream ring-white/20",
  gold: "bg-gold-400/15 text-gold-200 ring-gold-400/30",
  wine: "bg-wine/25 text-red-200 ring-red-400/25",
  green: "bg-emerald-400/10 text-emerald-200 ring-emerald-400/25",
  plum: "bg-plum-500/20 text-plum-300 ring-plum-400/30",
  outline: "bg-transparent text-cream ring-white/25",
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
        {description && <p className="text-body mt-2">{description}</p>}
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
  compacto = false,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  className?: string;
  /** En móvil reduce altura ocultando la ayuda: útil antes de una lista. */
  compacto?: boolean;
}) {
  return (
    <div
      className={cn(
        "card px-4 py-3.5",
        compacto && "max-sm:px-3 max-sm:py-2.5",
        className,
      )}
    >
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-cream/85">
        {label}
      </p>
      <p className={cn("kpi mt-1.5 text-2xl sm:text-3xl", compacto && "max-sm:mt-1 max-sm:text-xl")}>
        {value}
      </p>
      {hint && (
        <p className={cn("mt-1 text-sm leading-tight text-cream/85", compacto && "max-sm:hidden")}>
          {hint}
        </p>
      )}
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
      className={cn("h-2 w-full overflow-hidden rounded-full bg-white/[0.16]", className)}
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
        "flex items-start gap-3 rounded-2xl border border-gold-400/35 bg-gold-400/[0.09] px-4 py-3",
        className,
      )}
    >
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-gold-300" aria-hidden />
      <p className="text-[0.8125rem] leading-relaxed text-cream/85">
        <span className="font-semibold text-gold-200">Datos base de 2026.</span>{" "}
        {compact
          ? "Horarios y posiciones estimados; no es un servicio oficial. Consulta el programa de 2027."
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
      <summary className="focus-ring flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-base font-medium text-cream transition hover:bg-white/[0.05]">
        {title}
        <span className="text-cream/90 transition group-open:rotate-45" aria-hidden>
          +
        </span>
      </summary>
      <div className="border-t border-white/[0.10] px-5 py-4 text-base leading-relaxed text-cream/85">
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
    <div className="card flex flex-col items-center gap-3 px-5 py-8 text-center sm:px-6 sm:py-12">
      {icon && <div className="grid h-12 w-12 place-items-center rounded-full bg-gold-400/10 text-gold-200">{icon}</div>}
      <p className="font-display text-2xl text-cream">{title}</p>
      {description && <p className="text-body max-w-md">{description}</p>}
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
