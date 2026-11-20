"use client";

import { useEffect } from "react";

/** Registra el service worker de la PWA solo en producción. */
export function PwaRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;
    const id = window.setTimeout(() => {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // Sin service worker la app sigue funcionando; no es crítico.
      });
    }, 1200);
    return () => window.clearTimeout(id);
  }, []);

  return null;
}
