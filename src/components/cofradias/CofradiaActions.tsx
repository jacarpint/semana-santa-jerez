"use client";

import { useEffect, useState } from "react";
import { Check, Share2 } from "lucide-react";
import { PlanToggle } from "@/components/plan/PlanToggle";
import type { Cofradia } from "@/lib/types";

type Aviso = { tono: "ok" | "error"; texto: string } | null;

/** Acciones de la ficha: guardar en "Mi plan" y compartir la hermandad. */
export function CofradiaActions({ cofradia }: { cofradia: Cofradia }) {
  const [aviso, setAviso] = useState<Aviso>(null);

  useEffect(() => {
    if (!aviso) return;
    const id = window.setTimeout(() => setAviso(null), 3200);
    return () => window.clearTimeout(id);
  }, [aviso]);

  const compartir = async () => {
    const url = typeof window === "undefined" ? "" : window.location.href;
    const texto = `${cofradia.nombreCorto} · ${cofradia.templo} · Semana Santa de Jerez (programa oficial 2026)`;

    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({ title: `${cofradia.nombreCorto} · Carrera Oficial`, text: texto, url });
        setAviso({ tono: "ok", texto: "Compartido" });
        return;
      } catch {
        // El usuario canceló o el navegador no pudo: probamos el portapapeles.
      }
    }

    try {
      if (typeof navigator === "undefined" || !navigator.clipboard) {
        throw new Error("Clipboard no disponible");
      }
      await navigator.clipboard.writeText(`${texto}\n${url}`);
      setAviso({ tono: "ok", texto: "Enlace copiado" });
    } catch {
      setAviso({
        tono: "error",
        texto: "No se pudo compartir. Copia la dirección del navegador.",
      });
    }
  };

  return (
    <div className="flex flex-col items-stretch gap-2 sm:items-end">
      <div className="flex flex-wrap items-center gap-2">
        <PlanToggle slug={cofradia.slug} nombreCorto={cofradia.nombreCorto} />
        <button
          type="button"
          onClick={compartir}
          className="focus-ring inline-flex items-center justify-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-4 py-2.5 text-sm font-medium text-cream transition hover:border-gold-400/40 hover:bg-white/[0.07]"
        >
          <Share2 className="h-4 w-4" aria-hidden />
          Compartir
        </button>
      </div>
      <p
        className={
          aviso
            ? aviso.tono === "ok"
              ? "flex items-center gap-1 text-[11px] text-emerald-300 sm:text-right"
              : "text-[11px] text-red-300 sm:text-right"
            : "sr-only"
        }
        role="status"
        aria-live="polite"
      >
        {aviso && aviso.tono === "ok" && <Check className="h-3 w-3" aria-hidden />}
        {aviso?.texto ?? ""}
      </p>
    </div>
  );
}
