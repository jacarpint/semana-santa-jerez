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

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav
      className="no-print safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-white/[0.08] glass lg:hidden"
      aria-label="Navegación inferior"
    >
      <div className="mx-auto grid max-w-md grid-cols-5">
        {ITEMS.map((item) => {
          const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex flex-col items-center gap-1 px-1 py-2.5 text-[0.625rem] font-medium transition",
                active ? "text-gold-300" : "text-cream/50 active:text-cream",
              )}
            >
              <Icon className="h-5 w-5" aria-hidden strokeWidth={1.6} />
              {item.label}
            </Link>
          );
        })}
        <BottomMoreMenu />
      </div>
    </nav>
  );
}
