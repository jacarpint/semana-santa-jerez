"use client";

/**
 * Carga diferida del visor 3D (Next `dynamic` con `ssr: false`): Cesium solo se
 * descarga y ejecuta en el navegador, nunca durante el render en servidor.
 *
 * La escena ocupa la pantalla completa bajo la cabecera fija. Al hacer scroll
 * hacia el contenido informativo se pausa el motor (deja de renderizar y de
 * recalcular posiciones) y se desvanece, para no gastar batería ni GPU.
 */

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/cn";

function SceneLoading() {
  return (
    <div className="grid h-full w-full place-items-center bg-night-950">
      <div className="flex flex-col items-center gap-3 px-6 text-center text-cream/60">
        <span className="relative grid h-12 w-12 place-items-center">
          <span className="absolute inset-0 rounded-full bg-gold-400/10 blur-xl" aria-hidden />
          <Loader2 className="relative h-6 w-6 animate-spin text-gold-300" aria-hidden />
        </span>
        <p className="font-display text-lg text-cream">Preparando la escena 3D…</p>
        <p className="max-w-xs text-[11px] leading-relaxed text-cream/40">
          Cargando el motor Cesium, el centro de Jerez y el recorrido de la cofradía.
        </p>
      </div>
    </div>
  );
}

const ThreeDExperience = dynamic(
  () => import("./ThreeDExperience").then((module) => module.ThreeDExperience),
  { ssr: false, loading: () => <SceneLoading /> },
);

export function ThreeDShell() {
  const [active, setActive] = useState(true);
  const frameRef = useRef<number | null>(null);

  useEffect(() => {
    const update = () => {
      frameRef.current = null;
      // La escena es la "portada" de la página: se mantiene activa hasta que el
      // usuario baja lo suficiente como para que el contenido informativo ocupe
      // la pantalla.
      const limite = window.innerHeight * 0.88;
      setActive(window.scrollY < limite);
    };
    const onScroll = () => {
      if (frameRef.current === null) frameRef.current = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frameRef.current !== null) window.cancelAnimationFrame(frameRef.current);
    };
  }, []);

  return (
    <section aria-labelledby="three-d-titulo" className="relative">
      <h2 id="three-d-titulo" className="sr-only">
        Visor 3D de la Semana Santa de Jerez
      </h2>
      {/* Reserva la altura de la escena para que el contenido quede justo debajo. */}
      <div className="h-dvh w-full" aria-hidden />
      <div
        aria-hidden={!active}
        className={cn(
          "fixed inset-x-0 top-16 z-0 h-[calc(100dvh-4rem)] overflow-hidden bg-night-950 transition-opacity duration-300",
          active ? "opacity-100" : "pointer-events-none opacity-0",
        )}
      >
        <ThreeDExperience active={active} />
      </div>
    </section>
  );
}
