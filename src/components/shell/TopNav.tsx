"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Search } from "lucide-react";
import { cn } from "@/lib/cn";
import { ClockBarChip } from "./ClockBar";
import { NotificationBell } from "@/components/notifications/NotificationBell";
import { TopMoreMenu } from "./MoreMenu";
import { ModoCalleBoton } from "./ModoCalleControl";

export const NAV_ITEMS = [
  { href: "/", label: "Inicio", icon: "home" },
  { href: "/mapa", label: "En vivo", icon: "radio" },
  { href: "/cofradias", label: "Hermandades", icon: "church" },
  { href: "/plan", label: "Mi plan", icon: "star" },
] as const;

export function TopNav() {
  const pathname = usePathname();

  return (
    <header className="no-print fixed inset-x-0 top-0 z-40 border-b border-white/[0.06] glass">
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center gap-4 px-4 sm:px-6 lg:px-8">
        <Link href="/" className="group flex items-center gap-3">
          <span className="relative grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-b from-plum-500 to-night-800 ring-1 ring-white/10">
            <span className="text-base" aria-hidden>
              🕯️
            </span>
          </span>
          <span className="hidden flex-col leading-none sm:flex">
            <span className="font-display text-lg font-semibold tracking-wide text-cream">
              Carrera Oficial
            </span>
            <span className="mt-0.5 text-[0.625rem] uppercase tracking-[0.24em] text-gold-300/70">
              Semana Santa · Jerez
            </span>
          </span>
        </Link>

        <nav className="ml-4 hidden items-center gap-1 lg:flex" aria-label="Principal">
          {NAV_ITEMS.map((item) => {
            const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "rounded-full px-3.5 py-2 text-sm transition",
                  active
                    ? "bg-white/[0.07] text-cream"
                    : "text-cream/60 hover:bg-white/5 hover:text-cream",
                )}
              >
                {item.label}
              </Link>
            );
          })}
          <TopMoreMenu />
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <Link
            href="/buscar"
            aria-label="Buscar en la app"
            title="Buscar (Ctrl+K)"
            className="focus-ring grid h-9 w-9 place-items-center rounded-full text-cream/60 transition hover:bg-white/5 hover:text-cream"
          >
            <Search className="h-4 w-4" aria-hidden />
          </Link>
          <NotificationBell />
          <ModoCalleBoton />
          <ClockBarChip />
        </div>
      </div>
    </header>
  );
}
