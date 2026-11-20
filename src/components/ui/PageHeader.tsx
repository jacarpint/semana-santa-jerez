import Link from "next/link";
import type { ReactNode } from "react";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/cn";

/** Cabecera estándar de las páginas interiores. */
export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  breadcrumb,
  className,
}: {
  eyebrow?: string;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  breadcrumb?: { href: string; label: string };
  className?: string;
}) {
  return (
    <header className={cn("relative mb-8", className)}>
      {breadcrumb && (
        <Link
          href={breadcrumb.href}
          className="mb-4 inline-flex items-center gap-1 text-xs text-cream/45 transition hover:text-gold-300"
        >
          <ChevronRight className="h-3.5 w-3.5 rotate-180" aria-hidden />
          {breadcrumb.label}
        </Link>
      )}
      {eyebrow && <p className="eyebrow">{eyebrow}</p>}
      <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-3xl">
          <h1 className="display text-balance text-4xl leading-[1.05] text-cream sm:text-5xl">{title}</h1>
          {description && (
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-cream/55 sm:text-base">{description}</p>
          )}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </header>
  );
}
