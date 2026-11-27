"use client";

import { useEffect } from "react";
import {
  alCambiarControlador,
  anunciarActualizacion,
} from "@/lib/pwa-update";

/** Id del build, inyectado por next.config.ts. Cambia el URL del SW en cada despliegue. */
const BUILD_ID = process.env.NEXT_PUBLIC_BUILD_ID ?? "dev";

/**
 * Registra el service worker de la PWA solo en producción y mantiene su ciclo
 * de actualización: comprueba al volver la conexión, al recuperar la pestaña y
 * cada cinco minutos (los kioscos pueden estar abiertos horas sin navegar).
 *
 * El worker nuevo NO toma el control solo: se anuncia y el usuario decide
 * cuándo recargar desde el aviso `PwaUpdateNotice`.
 */
export function PwaRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;

    let activo = true;
    let registro: ServiceWorkerRegistration | null = null;
    let limpiarEscuchas: (() => void) | null = null;

    const vigilar = (reg: ServiceWorkerRegistration) => {
      if (reg.waiting) anunciarActualizacion(reg.waiting);
      reg.addEventListener("updatefound", () => {
        const instalado = reg.installing;
        if (!instalado) return;
        instalado.addEventListener("statechange", () => {
          // Solo hay una versión nueva si ya había un controlador anterior:
          // en la primera instalación no hay nada que actualizar.
          if (instalado.state === "installed" && navigator.serviceWorker.controller) {
            anunciarActualizacion(reg.waiting ?? instalado);
          }
        });
      });
    };

    const comprobar = () => {
      void registro?.update().catch(() => {
        // Sin conexión o servidor caído: se reintentará en el siguiente evento.
      });
    };

    const id = window.setTimeout(() => {
      navigator.serviceWorker
        .register(`/sw.js?v=${BUILD_ID}`)
        .then((reg) => {
          if (!activo) return;
          registro = reg;
          vigilar(reg);
          comprobar();

          const intervalo = window.setInterval(comprobar, 5 * 60_000);
          window.addEventListener("online", comprobar);
          document.addEventListener("visibilitychange", comprobar);
          limpiarEscuchas = () => {
            window.clearInterval(intervalo);
            window.removeEventListener("online", comprobar);
            document.removeEventListener("visibilitychange", comprobar);
          };
        })
        .catch(() => {
          // Sin service worker la app sigue funcionando; no es crítico.
        });
    }, 1200);

    navigator.serviceWorker.addEventListener("controllerchange", alCambiarControlador);

    return () => {
      activo = false;
      window.clearTimeout(id);
      limpiarEscuchas?.();
      navigator.serviceWorker.removeEventListener("controllerchange", alCambiarControlador);
    };
  }, []);

  return null;
}
