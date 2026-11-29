import Link from "next/link";
import type { ReactNode } from "react";
import {
  AlertTriangle,
  ArrowLeftRight,
  CheckCircle2,
  ChevronRight,
  Info,
  XCircle,
} from "lucide-react";
import { cn } from "@/lib/cn";

/* -------------------------------------------------------------------------- */
/* Piezas compartidas del panel.                                              */
/* Solo presentación: no contienen lógica de negocio ni cambian contratos.    */
/* -------------------------------------------------------------------------- */

/** Migas de pan. El último elemento es la página actual (no enlace). */
export function AdminBreadcrumb({ items }: { items: { label: string; href?: string }[] }) {
  return (
    <nav aria-label="Ruta de navegación" className="mb-5">
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-cream/75">
        {items.map((item, index) => (
          <li key={`${item.label}-${index}`} className="inline-flex items-center gap-2">
            {index > 0 && (
              <ChevronRight className="h-3.5 w-3.5 shrink-0 text-gold-300/70" aria-hidden />
            )}
            {item.href ? (
              <Link
                href={item.href}
                className="focus-ring inline-flex min-h-11 items-center rounded-md px-1 transition hover:text-gold-200"
              >
                {item.label}
              </Link>
            ) : (
              <span aria-current="page" className="font-medium text-cream">
                {item.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

/** Cabecera consistente: migas, eyebrow, título, descripción y acciones. */
export function AdminPageHeader({
  eyebrow,
  title,
  description,
  breadcrumb,
  actions,
  icon,
}: {
  eyebrow: string;
  title: ReactNode;
  description?: ReactNode;
  breadcrumb?: { label: string; href?: string }[];
  actions?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <header>
      {breadcrumb && <AdminBreadcrumb items={breadcrumb} />}
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-3xl space-y-3">
          <p className="eyebrow flex items-center gap-2">
            {icon}
            {eyebrow}
          </p>
          <h1 className="display text-4xl leading-[1.08] text-cream sm:text-5xl">{title}</h1>
          {description && <p className="text-lead">{description}</p>}
        </div>
        {actions && (
          <div className="flex flex-wrap items-center gap-2 lg:justify-end">{actions}</div>
        )}
      </div>
    </header>
  );
}

const TONOS_AVISO = {
  success: {
    caja: "border-emerald-400/30 bg-emerald-400/[0.08]",
    texto: "text-emerald-100",
    Icono: CheckCircle2,
  },
  warning: {
    caja: "border-amber-400/30 bg-amber-400/[0.08]",
    texto: "text-amber-100",
    Icono: AlertTriangle,
  },
  danger: {
    caja: "border-red-400/35 bg-red-400/[0.09]",
    texto: "text-red-100",
    Icono: XCircle,
  },
  info: {
    caja: "border-gold-400/30 bg-gold-400/[0.07]",
    texto: "text-cream/90",
    Icono: Info,
  },
} as const;

/** Aviso con icono, texto y color: el estado nunca se comunica solo por color. */
export function AdminNotice({
  tone = "info",
  title,
  children,
  className,
}: {
  tone?: keyof typeof TONOS_AVISO;
  title?: string;
  children: ReactNode;
  className?: string;
}) {
  const { caja, texto, Icono } = TONOS_AVISO[tone];
  return (
    <div
      role={tone === "danger" ? "alert" : "status"}
      className={cn(
        "surface flex items-start gap-3 px-5 py-4 text-sm leading-relaxed",
        caja,
        texto,
        className,
      )}
    >
      <Icono className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
      <div className="min-w-0 space-y-1">
        {title && <p className="font-semibold text-cream">{title}</p>}
        {children}
      </div>
    </div>
  );
}

const TONOS_STAT = {
  gold: "bg-gold-400/15 text-gold-300 ring-gold-400/25",
  plum: "bg-plum-500/20 text-plum-300 ring-plum-400/30",
  green: "bg-emerald-400/10 text-emerald-200 ring-emerald-400/25",
  amber: "bg-amber-400/10 text-amber-200 ring-amber-400/25",
  wine: "bg-wine/25 text-red-200 ring-red-400/25",
} as const;

/** Métrica protagonista del panel, legible también en móvil. */
export function AdminStat({
  label,
  value,
  hint,
  icon,
  tone = "gold",
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon?: ReactNode;
  tone?: keyof typeof TONOS_STAT;
}) {
  return (
    <div className="stat-tile flex min-h-[8.5rem] flex-col justify-between gap-4 p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="eyebrow">{label}</p>
        {icon && (
          <span
            className={cn(
              "grid h-9 w-9 shrink-0 place-items-center rounded-xl ring-1 ring-inset",
              TONOS_STAT[tone],
            )}
            aria-hidden
          >
            {icon}
          </span>
        )}
      </div>
      <div>
        <p className="kpi text-4xl sm:text-[2.5rem]">{value}</p>
        {hint && <p className="mt-2 text-sm leading-snug text-cream/80">{hint}</p>}
      </div>
    </div>
  );
}

/** Tabla con desplazamiento horizontal y pista visible en pantallas pequeñas. */
export function AdminTableScroll({
  children,
  hint = "Desliza para ver todas las columnas",
  className,
}: {
  children: ReactNode;
  hint?: string;
  className?: string;
}) {
  return (
    <div className={className}>
      <p className="mb-3 flex items-center gap-2 text-sm text-cream/80 sm:hidden">
        <ArrowLeftRight className="h-4 w-4 shrink-0 text-gold-300" aria-hidden />
        {hint}
      </p>
      <div className="overflow-x-auto pb-1">{children}</div>
    </div>
  );
}

/** Campo de formulario con etiqueta, ayuda y error legibles. */
export function AdminField({
  id,
  label,
  help,
  error,
  children,
  className,
}: {
  id: string;
  label: string;
  help?: ReactNode;
  error?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("space-y-2", className)}>
      <label htmlFor={id} className="label block">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-sm leading-relaxed text-red-200">
          {error}
        </p>
      ) : (
        help && (
          <p id={`${id}-help`} className="text-sm leading-relaxed text-cream/80">
            {help}
          </p>
        )
      )}
    </div>
  );
}

/** Título de bloque dentro de una página del panel. */
export function AdminSectionTitle({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string;
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="max-w-2xl space-y-2">
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h2 className="display text-3xl leading-tight text-cream sm:text-4xl">{title}</h2>
        {description && <p className="text-body">{description}</p>}
      </div>
      {action}
    </div>
  );
}
