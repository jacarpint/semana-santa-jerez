"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Accessibility, ChevronDown, Clock3, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { openClockPanel } from "./ClockBar";
import { ModoCalleFila } from "./ModoCalleControl";
import { HERRAMIENTAS } from "./nav-mas";

/** Botón «Herramientas» de la cabecera de escritorio. */
export function TopMoreMenu() {
  const [abierto, setAbierto] = useState(false);
  const contenedor = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!abierto) return;
    const cerrarFuera = (evento: PointerEvent) => {
      if (!contenedor.current?.contains(evento.target as Node)) setAbierto(false);
    };
    const cerrarEsc = (evento: KeyboardEvent) => {
      if (evento.key === "Escape") setAbierto(false);
    };
    document.addEventListener("pointerdown", cerrarFuera);
    document.addEventListener("keydown", cerrarEsc);
    return () => {
      document.removeEventListener("pointerdown", cerrarFuera);
      document.removeEventListener("keydown", cerrarEsc);
    };
  }, [abierto]);

  return (
    <div ref={contenedor} className="relative">
      <button
        type="button"
        onClick={() => setAbierto((valor) => !valor)}
        aria-expanded={abierto}
        aria-controls="nav-mas-escritorio"
        className={cn(
          "flex items-center gap-1 rounded-full px-3.5 py-2 text-sm transition",
          abierto ? "bg-white/[0.07] text-cream" : "text-cream/60 hover:bg-white/5 hover:text-cream",
        )}
      >
        Herramientas
        <ChevronDown className={cn("h-3.5 w-3.5 transition", abierto && "rotate-180")} aria-hidden />
      </button>

      {abierto && (
        <div
          id="nav-mas-escritorio"
          className="absolute right-0 top-full z-50 mt-2 w-72 rounded-2xl border border-white/10 bg-night-900/97 p-2 shadow-2xl shadow-black/60 backdrop-blur-xl"
        >
          <p className="px-2 py-1 text-[0.5625rem] font-semibold uppercase tracking-[0.18em] text-cream/40">
            Herramientas
          </p>
          <div className="max-h-[60dvh] overflow-y-auto">
            {HERRAMIENTAS.map((grupo) => (
              <div key={grupo.titulo} className="mb-1 last:mb-0">
                <p className="px-2 pt-1.5 text-[0.5625rem] font-semibold uppercase tracking-[0.14em] text-gold-300/60">
                  {grupo.titulo}
                </p>
                <ul>
                  {grupo.enlaces.map(({ href, label, icon: Icon }) => (
                    <li key={href}>
                      <Link
                        href={href}
                        onClick={() => setAbierto(false)}
                        className="focus-ring flex items-center gap-2.5 rounded-xl px-2 py-1.5 text-sm text-cream/70 transition hover:bg-white/[0.05] hover:text-cream"
                      >
                        <Icon className="h-4 w-4 shrink-0 text-gold-300/80" aria-hidden />
                        {label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <Link
            href="/accesible#ajustes-lectura"
            onClick={() => setAbierto(false)}
            className="focus-ring mt-1 flex w-full items-center gap-2.5 rounded-xl border-t border-white/10 px-2 py-2 text-left text-sm text-cream/70 transition hover:bg-white/[0.05] hover:text-cream"
          >
            <Accessibility className="h-4 w-4 shrink-0 text-gold-300/80" aria-hidden />
            Texto grande y contraste
          </Link>
          <button
            type="button"
            onClick={() => {
              setAbierto(false);
              openClockPanel();
            }}
            className="focus-ring flex w-full items-center gap-2.5 rounded-xl px-2 py-2 text-left text-sm text-cream/70 transition hover:bg-white/[0.05] hover:text-cream"
          >
            <Clock3 className="h-4 w-4 shrink-0 text-gold-300/80" aria-hidden />
            Reloj
          </button>
        </div>
      )}
    </div>
  );
}

/** Celda «Herramientas» de la navegación inferior, con hoja agrupada. */
export function BottomMoreMenu() {
  const [abierto, setAbierto] = useState(false);
  const [montado, setMontado] = useState(false);
  const pathname = usePathname();

  useEffect(() => setMontado(true), []);

  useEffect(() => {
    setAbierto(false);
  }, [pathname]);

  return (
    <>
      <button
        type="button"
        onClick={() => setAbierto((valor) => !valor)}
        aria-expanded={abierto}
        aria-controls="nav-mas-movil"
        aria-label="Herramientas"
        className={cn(
          "flex flex-col items-center gap-1 px-1 py-2.5 text-[0.625rem] font-medium transition",
          abierto ? "text-gold-300" : "text-cream/50 active:text-cream",
        )}
      >
        <span className={cn("grid h-5 w-5 place-items-center rounded-lg border transition", abierto ? "border-gold-400/50" : "border-white/20")}>
          <span className="text-[0.625rem] leading-none" aria-hidden>
            ···
          </span>
        </span>
        Herramientas
      </button>

      {abierto && montado && createPortal(
        <div
          id="nav-mas-movil"
          className="safe-bottom fixed inset-x-0 bottom-[3.75rem] z-[130] max-h-[68dvh] overflow-y-auto rounded-t-3xl border-t border-white/10 bg-night-900/97 px-4 py-4 shadow-2xl shadow-black/70 backdrop-blur-xl"
        >
          <div className="mb-3 flex items-center justify-between">
            <p className="font-display text-lg text-cream">Herramientas</p>
            <button
              type="button"
              onClick={() => setAbierto(false)}
              aria-label="Cerrar el menú"
              className="focus-ring rounded-full p-2 text-cream/50 transition hover:text-cream"
            >
              <X className="h-4 w-4" aria-hidden />
            </button>
          </div>
          <div className="space-y-3">
            {HERRAMIENTAS.map((grupo) => (
              <div key={grupo.titulo}>
                <p className="mb-1 text-[0.5625rem] font-semibold uppercase tracking-[0.16em] text-gold-300/70">
                  {grupo.titulo}
                </p>
                <ul className="grid grid-cols-2 gap-1.5">
                  {grupo.enlaces.map(({ href, label, icon: Icon }) => (
                    <li key={href}>
                      <Link
                        href={href}
                        onClick={() => setAbierto(false)}
                        className="focus-ring flex items-center gap-2 rounded-xl border border-white/[0.07] bg-white/[0.03] px-2.5 py-2 text-xs text-cream/75 transition hover:border-gold-400/30 hover:text-cream"
                      >
                        <Icon className="h-4 w-4 shrink-0 text-gold-300/80" aria-hidden />
                        <span className="min-w-0 leading-tight">{label}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <div className="mt-3 space-y-2">
            <ModoCalleFila />
            <Link
              href="/accesible#ajustes-lectura"
              onClick={() => setAbierto(false)}
              className="focus-ring flex w-full items-center gap-2 rounded-xl border border-white/[0.07] bg-white/[0.03] px-2.5 py-2 text-left text-xs text-cream/75 transition hover:text-cream"
            >
              <Accessibility className="h-4 w-4 shrink-0 text-gold-300/80" aria-hidden />
              Texto grande y contraste
            </Link>
            <button
              type="button"
              onClick={() => {
                setAbierto(false);
                openClockPanel();
              }}
              className="focus-ring flex w-full items-center gap-2 rounded-xl border border-gold-400/25 bg-gold-400/[0.07] px-2.5 py-2 text-left text-xs text-gold-100 transition hover:bg-gold-400/[0.14]"
            >
              <Clock3 className="h-4 w-4 shrink-0" aria-hidden />
              Reloj
            </button>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
