"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Bell, CalendarHeart, ChevronDown, Download, Smartphone, X } from "lucide-react";
import { cn } from "@/lib/cn";

/**
 * Tarjeta de primera visita: explica que la app es una vista previa, para qué
 * sirve «Mi Semana» y cómo activar los avisos. Se muestra una sola vez por
 * dispositivo y no bloquea la navegación.
 */
const CLAVE = "carrera-oficial:bienvenida:v1";
const PARAMETRO_REABRIR = "bienvenida";

interface EventoInstalacion extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

type VentanaConInstalacion = Window & {
  __carreraInstalacion?: EventoInstalacion;
};

export function Bienvenida({ className }: { className?: string }) {
  const [visible, setVisible] = useState(false);
  const [detalle, setDetalle] = useState(false);
  const [instalable, setInstalable] = useState(false);
  const [ios, setIos] = useState(false);
  const [pasosIOS, setPasosIOS] = useState(false);

  useEffect(() => {
    const quiereReabrir =
      new URLSearchParams(window.location.search).get(PARAMETRO_REABRIR) === "1";
    if (!quiereReabrir) {
      try {
        if (localStorage.getItem(CLAVE) === "1") return;
      } catch {
        // Modo privado: se muestra igualmente en esta sesión.
      }
    }
    setVisible(true);

    const ua = navigator.userAgent;
    const esIOS = /iphone|ipad|ipod/i.test(ua);
    const independiente =
      window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true;
    setIos(esIOS && !independiente);

    const alPoderInstalar = (evento: Event) => {
      evento.preventDefault();
      (window as VentanaConInstalacion).__carreraInstalacion =
        evento as EventoInstalacion;
      setInstalable(true);
    };
    window.addEventListener("beforeinstallprompt", alPoderInstalar);
    return () => window.removeEventListener("beforeinstallprompt", alPoderInstalar);
  }, []);

  if (!visible) return null;

  const cerrar = () => {
    setVisible(false);
    try {
      localStorage.setItem(CLAVE, "1");
    } catch {
      // Sin almacenamiento, la tarjeta vuelve en la próxima visita.
    }
    // Al reabrirla desde el pie con ?bienvenida=1, el parámetro no debe
    // hacer que vuelva a aparecer al recargar.
    const url = new URL(window.location.href);
    if (url.searchParams.has(PARAMETRO_REABRIR)) {
      url.searchParams.delete(PARAMETRO_REABRIR);
      window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
    }
  };

  const instalar = async () => {
    const evento = (window as VentanaConInstalacion).__carreraInstalacion;
    if (!evento) return;
    await evento.prompt();
    await evento.userChoice;
    (window as VentanaConInstalacion).__carreraInstalacion = undefined;
    setInstalable(false);
    cerrar();
  };

  return (
    <section
      aria-label="Primera visita"
      className={cn(
        "surface relative w-full max-w-2xl p-4 pr-12 sm:p-5 sm:pr-14",
        className,
      )}
    >
      <button
        type="button"
        onClick={cerrar}
        aria-label="Cerrar la bienvenida"
        className="focus-ring absolute right-2 top-2 grid h-11 w-11 place-items-center rounded-xl text-cream/70 transition hover:bg-white/[0.06] hover:text-cream"
      >
        <X className="h-4 w-4" aria-hidden />
      </button>

      <div>
        <p className="eyebrow">Primera vez por aquí</p>
        <p className="mt-1 font-display text-lg leading-tight text-cream sm:text-xl">
          Cómo sacarle partido a la app
        </p>
      </div>

      <button
        type="button"
        onClick={() => setDetalle((valor) => !valor)}
        aria-expanded={detalle}
        aria-controls="bienvenida-detalle"
        className="focus-ring mt-3 inline-flex min-h-11 items-center gap-1.5 rounded-full text-sm font-medium text-gold-300 transition hover:text-gold-200"
      >
        {detalle ? "Ocultar detalles" : "Cómo funciona la app"}
        <ChevronDown
          className={cn("h-4 w-4 transition", detalle && "rotate-180")}
          aria-hidden
        />
      </button>

      {detalle && (
        <ul
          id="bienvenida-detalle"
          className="mt-1 space-y-2.5 text-sm leading-relaxed text-cream/85"
        >
          <li className="flex gap-2">
            <CalendarHeart className="mt-0.5 h-4 w-4 shrink-0 text-gold-300" aria-hidden />
            <span>
              Guarda tus cofradías en{" "}
              <Link
                href="/plan"
                className="font-medium text-gold-200 underline underline-offset-2"
              >
                Mi Semana
              </Link>{" "}
              para consultarlas sin conexión.
            </span>
          </li>
          <li className="flex gap-2">
            <Bell className="mt-0.5 h-4 w-4 shrink-0 text-gold-300" aria-hidden />
            <span>
              Activa los avisos desde la campana para saber cuándo sale tu hermandad.
            </span>
          </li>
        </ul>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {instalable && (
          <button type="button" onClick={instalar} className="btn-primary">
            <Download className="h-4 w-4" aria-hidden />
            Instalar la app
          </button>
        )}
        {ios && !instalable && (
          <button
            type="button"
            onClick={() => setPasosIOS((abierto) => !abierto)}
            aria-expanded={pasosIOS}
            className="btn-outline"
          >
            <Smartphone className="h-4 w-4" aria-hidden />
            Cómo instalarla en iPhone
          </button>
        )}
        <button
          type="button"
          onClick={cerrar}
          className="btn-outline w-full sm:w-auto"
        >
          Entendido
        </button>
      </div>

      {ios && pasosIOS && (
        <p className="text-small text-cream/80">
          En Safari, pulsa <strong className="text-cream">Compartir</strong> y elige{" "}
          <strong className="text-cream">Añadir a pantalla de inicio</strong>. Sin instalar,
          iOS no permite recibir avisos push.
        </p>
      )}
    </section>
  );
}
