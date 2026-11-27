"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/**
 * Atajo global Ctrl/Cmd+K → /buscar. No se activa mientras se escribe en un
 * campo, para no interferir con formularios ni con el buscador de la lista.
 */
export function AtajoBusqueda() {
  const router = useRouter();

  useEffect(() => {
    const alPulsar = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== "k") return;
      const objetivo = event.target as HTMLElement | null;
      if (
        objetivo?.closest(
          "input, textarea, select, [contenteditable='true'], [role='textbox']",
        )
      ) {
        return;
      }
      event.preventDefault();
      router.push("/buscar");
    };

    window.addEventListener("keydown", alPulsar);
    return () => window.removeEventListener("keydown", alPulsar);
  }, [router]);

  return null;
}
