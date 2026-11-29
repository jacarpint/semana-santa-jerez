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
    <header className={cn("relative mb-8 sm:mb-10", className)}>
      {breadcrumb && (
        <Link
          href={breadcrumb.href}
          className="focus-ring mb-5 inline-flex min-h-11 items-center gap-1.5 rounded-full bg-white/[0.04] pl-2 pr-4 text-sm text-cream/85 transition hover:bg-white/[0.08] hover:text-gold-200"
        >
          <ChevronRight className="h-4 w-4 rotate-180" aria-hidden />
          {breadcrumb.label}
        </Link>
      )}
      {eyebrow && <p className="eyebrow">{eyebrow}</p>}
      <div className="mt-3 flex flex-wrap items-end justify-between gap-6">
        <div className="max-w-3xl">
          <h1 className="display-title text-balance">{title}</h1>
          {description && <p className="text-lead mt-4 max-w-2xl">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
      <div className="divider mt-7 opacity-90" />
    </header>
  );
}
