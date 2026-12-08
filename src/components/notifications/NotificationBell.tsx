"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  Bell,
  BellRing,
  CheckCheck,
  Church,
  CloudRain,
  Construction,
  MapPin,
  Megaphone,
  Moon,
  X,
  type LucideIcon,
} from "lucide-react";
import { useSimClockMinute } from "@/lib/sim-clock";
import { usePlanIds } from "@/lib/plan-store";
import { useWeather } from "@/lib/use-weather";
import { getRiesgoAhora } from "@/lib/weather-nowcast";
import type { Notificacion, TipoNotificacion } from "@/lib/notifications/engine";
import { guardarLeidas, leerLeidas } from "@/lib/notifications/store";
import { PushSettings } from "./PushSettings";
import { cn } from "@/lib/cn";

const ICONOS: Record<TipoNotificacion, LucideIcon> = {
  salida: MapPin,
  carrera: Megaphone,
  estacion: Church,
  recogida: Moon,
  lluvia: CloudRain,
  corte: Construction,
  retraso: Bell,
};

const HORA = new Intl.DateTimeFormat("es-ES", { hour: "2-digit", minute: "2-digit" });

export function NotificationBell() {
  const { now, clock, day, mode, isDemo } = useSimClockMinute();
  const favoritos = usePlanIds();
  const { weather } = useWeather();
  const [open, setOpen] = useState(false);
  const [leidas, setLeidas] = useState<string[]>([]);
  const [notificaciones, setNotificaciones] = useState<Notificacion[]>([]);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const disparadorRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    setLeidas(leerLeidas());
  }, []);

  // Mientras el panel está abierto: foco dentro, Escape/Tab controlados y
  // bloqueo del scroll de fondo, como el resto de hojas de la app.
  useEffect(() => {
    if (!open) return;
    const enfocables = () =>
      Array.from(
        panelRef.current?.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ) ?? [],
      ).filter((elemento) => elemento.offsetParent !== null);

    const temporizador = window.setTimeout(() => panelRef.current?.focus(), 40);
    const alPulsar = (evento: KeyboardEvent) => {
      if (evento.key === "Escape") {
        setOpen(false);
        return;
      }
      if (evento.key !== "Tab") return;
      const lista = enfocables();
      if (lista.length === 0) return;
      const primero = lista[0]!;
      const ultimo = lista[lista.length - 1]!;
      if (
        (evento.shiftKey &&
          (document.activeElement === primero || document.activeElement === panelRef.current)) ||
        (!evento.shiftKey && document.activeElement === ultimo)
      ) {
        evento.preventDefault();
        (evento.shiftKey ? ultimo : primero).focus();
      }
    };
    document.addEventListener("keydown", alPulsar);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.clearTimeout(temporizador);
      document.removeEventListener("keydown", alPulsar);
      document.body.style.overflow = overflow;
      disparadorRef.current?.focus();
    };
  }, [open]);

  // El cálculo vive en el servidor para no cargar `cofradias.ts` en el bundle
  // global. Se recalcula al cambiar de minuto o de cofradías favoritas.
  useEffect(() => {
    if (favoritos.length === 0) {
      setNotificaciones([]);
      return;
    }
    const controller = new AbortController();
    fetch("/api/notificaciones", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        favoritos,
        when: now.toISOString(),
        day,
        time: clock,
        mode,
      }),
      signal: controller.signal,
    })
      .then((response) => (response.ok ? response.json() : []))
      .then((data: Notificacion[]) => setNotificaciones(Array.isArray(data) ? data : []))
      .catch(() => {
        // Sin avisos si falla la red: el resto de la app sigue funcionando.
      });
    return () => controller.abort();
    // `now` viene del contexto de minuto: es estable dentro del minuto y no
    // provoca una petición por cada tick del reloj. `day`/`mode`/`clock`
    // viajan para que el servidor interprete la hora de pared en Jerez.
  }, [favoritos, now, day, clock, mode]);

  // Aviso de lluvia real: independiente de las favoritas y de la simulación.
  const riesgoLluvia = weather ? getRiesgoAhora(weather) : null;
  const avisoLluvia: Notificacion | null =
    riesgoLluvia && riesgoLluvia.nivel !== "bajo" && riesgoLluvia.ventana
      ? {
          id: `lluvia-${riesgoLluvia.ventana.inicio}`,
          tipo: "lluvia",
          titulo: riesgoLluvia.titulo,
          cuerpo: `${riesgoLluvia.resumen} ${riesgoLluvia.recomendacion}`,
          prioridad: "alta",
          fecha: riesgoLluvia.ventana.inicio,
          href: "/meteo",
        }
      : null;
  const todas = avisoLluvia ? [avisoLluvia, ...notificaciones] : notificaciones;

  const noLeidas = todas.filter((notificacion) => !leidas.includes(notificacion.id));

  const marcarTodas = () => {
    const nuevas = Array.from(new Set([...leidas, ...todas.map((n) => n.id)]));
    setLeidas(nuevas);
    guardarLeidas(nuevas);
  };

  const marcarUna = (id: string) => {
    if (leidas.includes(id)) return;
    const nuevas = [...leidas, id];
    setLeidas(nuevas);
    guardarLeidas(nuevas);
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((valor) => !valor)}
        ref={disparadorRef}
        aria-expanded={open}
        aria-controls="panel-avisos"
        aria-label={
          noLeidas.length > 0
            ? `Mis avisos: ${noLeidas.length} sin leer`
            : "Mis avisos"
        }
        className="focus-ring relative grid h-11 w-11 place-items-center rounded-full border border-white/10 bg-white/[0.04] text-cream/90 transition hover:border-gold-400/30 hover:text-cream"
      >
        {noLeidas.length > 0 ? (
          <BellRing className="h-4 w-4" aria-hidden />
        ) : (
          <Bell className="h-4 w-4" aria-hidden />
        )}
        {noLeidas.length > 0 && (
          <span className="absolute -right-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-gold-400 px-1 text-[0.75rem] font-bold text-night-950">
            {noLeidas.length > 9 ? "9+" : noLeidas.length}
          </span>
        )}
      </button>

      {open && createPortal(
        <>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Cerrar avisos"
            className="fixed inset-0 z-[120] cursor-default bg-night-950/45 backdrop-blur-[1px]"
          />
          <div
            id="panel-avisos"
            ref={panelRef}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-label="Mis avisos"
            className="fixed inset-x-3 top-[calc(4.75rem+env(safe-area-inset-top))] z-[130] max-h-[calc(100dvh-5.75rem-env(safe-area-inset-top))] overflow-y-auto overscroll-contain rounded-2xl border border-white/12 bg-night-900/97 shadow-2xl shadow-black/60 backdrop-blur-xl outline-none sm:left-auto sm:right-4 sm:w-[22rem]"
          >
            <div className="flex items-center justify-between gap-3 border-b border-white/[0.07] px-4 py-2.5">
              <div className="min-w-0">
                <p className="eyebrow">Mis avisos</p>
                <p className="mt-0.5 text-[0.8125rem] text-cream/90">
                  {noLeidas.length > 0
                    ? `${noLeidas.length} sin leer`
                    : todas.length > 0
                      ? "Todo al día"
                      : favoritos.length > 0
                        ? "No hay avisos próximos"
                        : "Sin cofradías en Mi Semana"}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                {noLeidas.length > 0 && (
                  <button
                    type="button"
                    onClick={marcarTodas}
                    className="focus-ring inline-flex min-h-11 items-center gap-1 rounded-lg px-2 text-[0.75rem] text-cream/80 transition hover:bg-white/5 hover:text-cream"
                  >
                    <CheckCheck className="h-3.5 w-3.5" aria-hidden />
                    Marcar todas
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="focus-ring grid h-11 w-11 place-items-center rounded-full text-cream/90 transition hover:bg-white/5 hover:text-cream"
                  aria-label="Cerrar"
                >
                  <X className="h-4 w-4" aria-hidden />
                </button>
              </div>
            </div>

            {favoritos.length === 0 && todas.length === 0 ? (
              <div className="px-4 py-6 text-center">
                <p className="text-sm text-cream/90">Añade cofradías a Mi Semana</p>
                <p className="mt-1 text-[0.8125rem] leading-relaxed text-cream/90">
                  Los avisos se calculan para tus cofradías favoritas: salida, carrera, estación,
                  recogida y riesgo de lluvia.
                </p>
                <Link
                  href="/cofradias"
                  onClick={() => setOpen(false)}
                  className="btn-outline mt-4 text-[0.8125rem]"
                >
                  Explorar hermandades
                </Link>
              </div>
            ) : todas.length === 0 ? (
              <div className="px-4 py-6 text-center">
                <p className="text-sm text-cream/90">No hay avisos próximos</p>
                <p className="mt-1 text-[0.8125rem] leading-relaxed text-cream/90">
                  Aparecerán 60 minutos antes de cada hito de tus cofradías. Mueve el reloj de la app
                  para probarlos.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-white/[0.05]">
                {todas.map((notificacion) => {
                  const Icono = ICONOS[notificacion.tipo];
                  const leida = leidas.includes(notificacion.id);
                  return (
                    <li key={notificacion.id}>
                      <Link
                        href={notificacion.href ?? "/plan"}
                        onClick={() => {
                          marcarUna(notificacion.id);
                          setOpen(false);
                        }}
                        className={cn(
                          "flex items-start gap-2.5 px-4 py-3 transition hover:bg-white/[0.04]",
                          leida && "opacity-55",
                        )}
                      >
                        <span
                          className={cn(
                            "mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full",
                            notificacion.prioridad === "alta"
                              ? "bg-gold-400/15 text-gold-200"
                              : "bg-white/[0.06] text-cream/80",
                          )}
                        >
                          <Icono className="h-3.5 w-3.5" aria-hidden />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-[0.8125rem] font-medium leading-snug text-cream/85">
                            {notificacion.titulo}
                          </span>
                          <span className="mt-0.5 block text-[0.8125rem] leading-relaxed text-cream/90">
                            {notificacion.cuerpo}
                          </span>
                        </span>
                        <span className="shrink-0 text-[0.75rem] tabular-nums text-cream/85">
                          {HORA.format(new Date(notificacion.fecha))}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}

            <div className="space-y-2 border-t border-white/[0.07] px-4 py-2.5">
              <PushSettings favoritos={favoritos} />
              <p className="text-[0.75rem] leading-relaxed text-cream/85">
                El aviso de lluvia usa la previsión real, no la vista previa.
                {isDemo ? ` Ahora: vista previa ${clock}.` : ""}
              </p>
            </div>
          </div>
        </>,
        document.body,
      )}
    </div>
  );
}
