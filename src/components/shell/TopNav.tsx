"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Search } from "lucide-react";
import { cn } from "@/lib/cn";
import { ClockBarChip } from "./ClockBar";
import { NotificationBell } from "@/components/notifications/NotificationBell";
import { BottomMoreMenu, TopMoreMenu } from "./MoreMenu";
import { TemaToggle } from "./TemaToggle";
import { esDestinoActivo, NAV_PRINCIPAL } from "@/lib/nav";

/** Marca propia: cirio encendido, sin dependencias ni emoji. */
function CandleMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
      <path
        d="M12 1.8c1.85 2.05 2.78 3.5 2.78 4.85a2.78 2.78 0 0 1-5.56 0C9.22 5.3 10.15 3.85 12 1.8Z"
        fill="currentColor"
      />
      <path
        d="M9.1 9.4h5.8v10a1.6 1.6 0 0 1-1.6 1.6h-2.6a1.6 1.6 0 0 1-1.6-1.6v-10Z"
        fill="currentColor"
        opacity="0.55"
      />
      <path d="M12 11.4v6.2" stroke="#0e0918" strokeWidth="1" strokeLinecap="round" opacity="0.45" />
    </svg>
  );
}

export function TopNav() {
  const pathname = usePathname();

  return (
    <header className="no-print fixed inset-x-0 top-0 z-40 border-b border-white/[0.08] pt-[env(safe-area-inset-top)] glass">
      <div className="mx-auto flex h-[4.25rem] w-full max-w-7xl items-center gap-2 px-3 sm:gap-3 sm:px-6 lg:h-[4.5rem] lg:gap-4 lg:px-8">
        <Link
          href="/"
          aria-label="Carrera Oficial Semana Santa · Jerez"
          className="focus-ring group flex shrink-0 items-center gap-3 rounded-xl"
        >
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl border border-gold-400/25 bg-gradient-to-b from-plum-500/70 to-night-800 text-gold-200 shadow-[0_10px_30px_-16px_rgba(231,194,116,0.85)] transition group-hover:border-gold-400/50">
            <CandleMark className="h-5 w-5" />
          </span>
          <span className="hidden flex-col leading-none md:flex">
            <span className="font-display text-lg font-semibold tracking-wide text-cream xl:text-xl">
              Carrera Oficial{" "}
            </span>
            <span className="mt-1.5 text-[0.6875rem] font-semibold uppercase tracking-[0.24em] text-gold-300/90">
              Semana Santa · Jerez
            </span>
          </span>
        </Link>

        <nav className="ml-2 hidden items-center gap-0.5 lg:flex" aria-label="Principal">
          {NAV_PRINCIPAL.map((item) => {
            const active = esDestinoActivo(item.href, pathname);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "focus-ring relative inline-flex min-h-11 items-center rounded-full px-3.5 text-sm font-medium transition xl:px-4",
                  active
                    ? "bg-gold-400/10 text-gold-200 ring-1 ring-inset ring-gold-400/25"
                    : "text-cream/85 hover:bg-white/[0.07] hover:text-cream",
                )}
              >
                {item.label}
                <span
                  className={cn(
                    "absolute inset-x-3.5 -bottom-[1px] h-0.5 rounded-full transition",
                    active ? "bg-gold-300" : "bg-transparent",
                  )}
                  aria-hidden
                />
              </Link>
            );
          })}
          <TopMoreMenu />
        </nav>

        <div className="ml-auto flex shrink-0 items-center gap-0.5 sm:gap-1.5">
          <BottomMoreMenu enCabecera />
          <span className="hidden lg:block">
            <TemaToggle compacto />
          </span>
          <Link
            href="/buscar"
            aria-label="Buscar en la app"
            title="Buscar (Ctrl+K)"
            className="focus-ring grid h-11 w-11 place-items-center rounded-full text-cream/80 transition hover:bg-white/[0.06] hover:text-cream"
          >
            <Search className="h-[1.125rem] w-[1.125rem]" aria-hidden />
          </Link>
          <NotificationBell />
          <ClockBarChip />
        </div>
      </div>
    </header>
  );
}
