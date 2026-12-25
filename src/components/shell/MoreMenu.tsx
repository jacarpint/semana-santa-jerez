"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, MoreHorizontal, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { HERRAMIENTAS } from "./nav-mas";
import { TemaToggle } from "./TemaToggle";

/** Enlaces secundarios en una sola lista, para recorrerlos de un vistazo. */
function Enlaces({ alNavegar, compacto = false }: { alNavegar: () => void; compacto?: boolean }) {
  return (
    <div className={cn(compacto ? "space-y-1" : "space-y-4")}>
      {HERRAMIENTAS.map((grupo) => (
        <section key={grupo.titulo}>
          <p className={cn("label", compacto ? "px-1 pb-1" : "px-1 pb-2")}>{grupo.titulo}</p>
          <ul className={cn(compacto ? "space-y-1" : "grid grid-cols-2 gap-2")}>
            {grupo.enlaces.map(({ href, label, descripcion, icon: Icon }) => (
              <li key={href}>
                <Link
                  href={href}
                  onClick={alNavegar}
                  className={cn(
                    "focus-ring group flex items-start gap-3 rounded-xl border border-transparent px-2.5 py-2.5 transition",
                    "hover:border-white/10 hover:bg-white/[0.05]",
                  )}
                >
                  <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-gold-400/10 text-gold-300 ring-1 ring-inset ring-gold-400/15 transition group-hover:bg-gold-400/15 group-hover:text-gold-200">
                    <Icon className="h-4 w-4" aria-hidden />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-medium leading-snug text-cream">{label}</span>
                    <span className="mt-0.5 block text-[0.8125rem] leading-snug text-cream/70">
                      {descripcion}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

/** Menú «Más» de la cabecera de escritorio. */
export function TopMoreMenu() {
  const [abierto, setAbierto] = useState(false);
  const contenedor = useRef<HTMLDivElement | null>(null);
  const pathname = usePathname();

  useEffect(() => setAbierto(false), [pathname]);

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
        aria-controls="menu-mas"
        className={cn(
          "focus-ring inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 text-sm font-medium transition",
          abierto
            ? "bg-gold-400/10 text-gold-200 ring-1 ring-inset ring-gold-400/25"
            : "text-cream/80 hover:bg-white/[0.06] hover:text-cream",
        )}
      >
        Más
        <ChevronDown className={cn("h-3.5 w-3.5 transition", abierto && "rotate-180")} aria-hidden />
      </button>

      {abierto && (
        <div
          id="menu-mas"
          className="surface-strong absolute right-0 top-full z-50 mt-3 w-[30rem] p-3 shadow-2xl shadow-black/70 rise-in"
        >
          <Enlaces alNavegar={() => setAbierto(false)} />
        </div>
      )}
    </div>
  );
}

/**
 * Menú de herramientas en móvil. Vive en la cabecera (la barra inferior tiene
 * solo los cuatro destinos), pero conserva el nombre accesible «Más secciones».
 */
export function BottomMoreMenu({ enCabecera = false }: { enCabecera?: boolean }) {
  const [abierto, setAbierto] = useState(false);
  const [montado, setMontado] = useState(false);
  const pathname = usePathname();
  const dialogoRef = useRef<HTMLDivElement | null>(null);
  const disparadorRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => setMontado(true), []);

  useEffect(() => {
    setAbierto(false);
  }, [pathname]);

  // Mientras la hoja está abierta: Escape la cierra, el foco queda dentro y se
  // devuelve al botón que la abrió (role="dialog" aria-modal exige trampa).
  useEffect(() => {
    if (!abierto) return;
    const enfocables = () =>
      Array.from(
        dialogoRef.current?.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ) ?? [],
      ).filter((elemento) => elemento.offsetParent !== null);

    const temporizador = window.setTimeout(() => enfocables()[0]?.focus(), 40);
    const alPulsar = (evento: KeyboardEvent) => {
      if (evento.key === "Escape") {
        setAbierto(false);
        return;
      }
      if (evento.key !== "Tab") return;
      const lista = enfocables();
      if (lista.length === 0) return;
      const primero = lista[0]!;
      const ultimo = lista[lista.length - 1]!;
      if (evento.shiftKey && document.activeElement === primero) {
        evento.preventDefault();
        ultimo.focus();
      } else if (!evento.shiftKey && document.activeElement === ultimo) {
        evento.preventDefault();
        primero.focus();
      }
    };
    document.addEventListener("keydown", alPulsar);
    const anterior = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.clearTimeout(temporizador);
      document.removeEventListener("keydown", alPulsar);
      document.body.style.overflow = anterior;
      disparadorRef.current?.focus();
    };
  }, [abierto]);

  return (
    <>
      <button
        type="button"
        onClick={(evento) => {
          disparadorRef.current = evento.currentTarget;
          setAbierto((valor) => !valor);
        }}
        ref={disparadorRef}
        aria-expanded={abierto}
        aria-controls="menu-mas-movil"
        aria-label="Más secciones"
        title="Más secciones"
        className={cn(
          enCabecera
            ? "focus-ring grid h-11 w-11 place-items-center rounded-full text-cream/85 transition hover:bg-white/[0.07] hover:text-cream lg:hidden"
            : "focus-ring relative flex min-h-16 flex-col items-center justify-center gap-1.5 rounded-2xl px-1 py-2 text-xs font-semibold tracking-wide transition",
          abierto && !enCabecera
            ? "bg-gold-400/[0.12] text-gold-200 ring-1 ring-inset ring-gold-400/25"
            : !enCabecera && "text-cream/85 active:bg-white/[0.05] active:text-cream",
        )}
      >
        {!enCabecera && (
          <span
            className={cn(
              "absolute inset-x-3 top-0 h-0.5 rounded-full transition",
              abierto ? "bg-gold-300" : "bg-transparent",
            )}
            aria-hidden
          />
        )}
        <span
          className={cn(
            enCabecera
              ? "grid h-11 w-11 place-items-center rounded-full"
              : cn(
                  "grid h-6 w-6 place-items-center rounded-lg border transition",
                  abierto ? "border-gold-400/50 bg-gold-400/10" : "border-white/20",
                ),
          )}
        >
          {enCabecera ? (
            <MoreHorizontal className="h-[1.125rem] w-[1.125rem]" aria-hidden />
          ) : (
            <MoreHorizontal className="h-4 w-4" aria-hidden />
          )}
        </span>
        {!enCabecera && "Más"}
      </button>

      {abierto && montado && createPortal(
        <>
          <button
            type="button"
            aria-label="Cerrar el menú"
            onClick={() => setAbierto(false)}
            className="fixed inset-0 z-[125] cursor-default bg-night-950/70 backdrop-blur-sm"
          />
          <div
            ref={dialogoRef}
            id="menu-mas-movil"
            role="dialog"
            aria-modal="true"
            aria-label="Más secciones"
            className="safe-bottom fixed inset-x-0 bottom-0 z-[130] max-h-[85dvh] overflow-y-auto rounded-t-[1.75rem] border border-b-0 border-white/15 bg-night-900 px-5 pb-10 pt-3 shadow-2xl shadow-black/80 rise-in"
          >
            <span className="mx-auto mb-3 block h-1.5 w-12 rounded-full bg-white/25" aria-hidden />
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <p className="eyebrow">Más secciones</p>
                <p className="mt-1 font-display text-2xl text-cream">Todo lo demás, a mano</p>
              </div>
              <button
                type="button"
                onClick={() => setAbierto(false)}
                aria-label="Cerrar el menú"
                className="focus-ring grid h-11 w-11 shrink-0 place-items-center rounded-full text-cream/80 transition hover:bg-white/[0.06] hover:text-cream"
              >
                <X className="h-5 w-5" aria-hidden />
              </button>
            </div>

            <div className="mb-4 flex flex-col items-start gap-2.5 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
              <span className="min-w-0">
                <span className="block text-sm font-medium leading-snug text-cream">Tema</span>
                <span className="mt-0.5 block text-[0.8125rem] leading-snug text-cream/70">
                  Noche de cirios o día de cal.
                </span>
              </span>
              <TemaToggle />
            </div>

            <Enlaces alNavegar={() => setAbierto(false)} compacto />
          </div>
        </>,
        document.body,
      )}
    </>
  );
}
