"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";
import { esDestinoActivo, NAV_PRINCIPAL } from "@/lib/nav";

/**
 * Navegación inferior: solo en móvil y con los cuatro destinos esenciales. Las
 * herramientas secundarias se abren desde la cabecera para no robar altura al
 * mapa, que es la pantalla principal.
 */
export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav
      className="no-print safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-white/[0.1] bg-night-950/95 backdrop-blur-xl lg:hidden"
      aria-label="Navegación inferior"
    >
      <div className="mx-auto grid max-w-lg grid-cols-4 gap-0.5 px-1.5">
        {NAV_PRINCIPAL.map((item) => {
          const active = esDestinoActivo(item.href, pathname);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "focus-ring relative flex min-h-[3.5rem] flex-col items-center justify-center gap-1 rounded-2xl px-1 py-1.5 text-xs tracking-wide transition",
                active
                  ? "bg-gold-400/[0.16] font-bold text-gold-200 ring-1 ring-inset ring-gold-400/30"
                  : "font-semibold text-cream/85 active:bg-white/[0.06] active:text-cream",
              )}
            >
              <span
                className={cn(
                  "absolute inset-x-3 top-0 h-0.5 rounded-full transition",
                  active ? "bg-gold-300" : "bg-transparent",
                )}
                aria-hidden
              />
              <Icon className="h-5 w-5" aria-hidden strokeWidth={active ? 2.2 : 1.7} />
              {item.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
