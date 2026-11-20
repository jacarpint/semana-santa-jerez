"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChurchIcon, CompassIcon, HouseIcon, RadioIcon, RouteIcon, SparklesIcon } from "./nav-icons";
import { cn } from "@/lib/cn";

const ITEMS = [
  { href: "/", label: "Inicio", icon: HouseIcon },
  { href: "/mapa", label: "En vivo", icon: RadioIcon },
  { href: "/cofradias", label: "Cofradías", icon: ChurchIcon },
  { href: "/rutas", label: "Rutas", icon: RouteIcon },
  { href: "/3d", label: "3D", icon: SparklesIcon },
  { href: "/guia", label: "Guía", icon: CompassIcon },
];

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav
      className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-white/[0.08] glass lg:hidden"
      aria-label="Navegación inferior"
    >
      <div className="mx-auto grid max-w-md grid-cols-6">
        {ITEMS.map((item) => {
          const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex flex-col items-center gap-1 px-1 py-2.5 text-[10px] font-medium transition",
                active ? "text-gold-300" : "text-cream/50 active:text-cream",
              )}
            >
              <Icon className="h-5 w-5" aria-hidden strokeWidth={1.6} />
              {item.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
