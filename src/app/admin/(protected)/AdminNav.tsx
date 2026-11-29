"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  History,
  KeyRound,
  LayoutDashboard,
  MessageSquareWarning,
  ScrollText,
  Settings2,
  Upload,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";

const SECCIONES: { titulo: string; enlaces: { href: string; label: string; icon: LucideIcon }[] }[] = [
  {
    titulo: "Datos",
    enlaces: [
      { href: "/admin", label: "Cofradías", icon: LayoutDashboard },
      { href: "/admin/importar", label: "Importar", icon: Upload },
      { href: "/admin/ajustes", label: "Ajustes", icon: Settings2 },
    ],
  },
  {
    titulo: "Operación",
    enlaces: [
      { href: "/admin/publicaciones", label: "Versiones", icon: History },
      { href: "/admin/auditoria", label: "Auditoría", icon: ScrollText },
    ],
  },
  {
    titulo: "Comunidad",
    enlaces: [
      { href: "/admin/reportes", label: "Avisos", icon: MessageSquareWarning },
      { href: "/admin/analitica", label: "Analítica", icon: BarChart3 },
    ],
  },
  {
    titulo: "Accesos",
    enlaces: [{ href: "/admin/tokens", label: "Tokens", icon: KeyRound }],
  },
];

/** Navegación del panel con el estado activo siempre visible. */
export function AdminNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="Navegación del panel" className="space-y-5">
      {SECCIONES.map((seccion) => (
        <div key={seccion.titulo} className={cn(seccion.titulo !== "Datos" && "hairline pt-5")}>
          <p className="label mb-2 flex items-center gap-2 px-3">
            <span className="h-px w-3 bg-gold-400/50" aria-hidden />
            {seccion.titulo}
          </p>
          <ul className="space-y-1">
            {seccion.enlaces.map(({ href, label, icon: Icon }) => {
              const active = href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
              return (
                <li key={href}>
                  <Link
                    href={href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "focus-ring relative flex min-h-11 items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition",
                      active
                        ? "bg-gold-400/[0.14] text-gold-200 ring-1 ring-inset ring-gold-400/30"
                        : "text-cream/80 hover:bg-white/[0.07] hover:text-cream",
                    )}
                  >
                    {active && (
                      <span
                        className="absolute inset-y-2 left-0 w-0.5 rounded-full bg-gold-300"
                        aria-hidden
                      />
                    )}
                    <Icon
                      className={cn(
                        "h-4 w-4 shrink-0",
                        active ? "text-gold-300" : "text-gold-300/80",
                      )}
                      aria-hidden
                    />
                    {label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}
