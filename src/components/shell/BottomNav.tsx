"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChurchIcon, HouseIcon, RadioIcon, StarIcon } from "./nav-icons";
import { BottomMoreMenu } from "./MoreMenu";
import { cn } from "@/lib/cn";

const ITEMS = [
  { href: "/", label: "Inicio", icon: HouseIcon },
  { href: "/mapa", label: "En vivo", icon: RadioIcon },
  { href: "/cofradias", label: "Hermandades", icon: ChurchIcon },
  { href: "/plan", label: "Mi plan", icon: StarIcon },
];

/**
 * Navegación inferior: solo en móvil. En escritorio la cabecera ya ofrece los
 * mismos cuatro destinos y duplicarlos solo añadía ruido.
 */
export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav
      className="no-print safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-white/[0.1] glass lg:hidden"
      aria-label="Navegación inferior"
    >
      <div className="mx-auto grid max-w-md grid-cols-5 gap-1 px-2">
        {ITEMS.map((item) => {
          const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "focus-ring relative flex min-h-16 flex-col items-center justify-center gap-1.5 rounded-2xl px-1 py-2 text-[0.7rem] font-semibold tracking-wide transition",
                active
                  ? "bg-gold-400/[0.12] text-gold-200 ring-1 ring-inset ring-gold-400/25"
                  : "text-cream/75 active:bg-white/[0.05] active:text-cream",
              )}
            >
              <span
                className={cn(
                  "absolute inset-x-3 top-0 h-0.5 rounded-full transition",
                  active ? "bg-gold-300" : "bg-transparent",
                )}
                aria-hidden
              />
              <Icon className="h-6 w-6" aria-hidden strokeWidth={active ? 2 : 1.6} />
              {item.label}
            </Link>
          );
        })}
        <BottomMoreMenu />
      </div>
    </nav>
  );
}
