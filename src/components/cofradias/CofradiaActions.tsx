"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Box,
  Boxes,
  CalendarDays,
  Check,
  ChevronDown,
  FileDown,
  Printer,
  QrCode,
  Share2,
} from "lucide-react";
import { PlanToggle } from "@/components/plan/PlanToggle";
import { PassportToggle } from "@/components/passport/PassportToggle";
import type { Cofradia } from "@/lib/types";

type Aviso = { tono: "ok" | "error"; texto: string } | null;

const boton = "focus-ring inline-flex items-center justify-center gap-2 rounded-full border px-4 py-2.5 text-sm font-medium transition";
const secundario = "border-white/15 bg-white/[0.04] text-cream hover:border-gold-400/40 hover:bg-white/[0.07]";

/** Acciones de la ficha: solo tres a la vista; el resto bajo «Más opciones». */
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
        <Link
          href={`/mapa?vista=3d&cofradia=${cofradia.slug}`}
          className={`${boton} border-gold-400/25 bg-gold-400/[0.06] text-gold-100 hover:border-gold-400/50 hover:bg-gold-400/[0.12]`}
        >
          <Boxes className="h-4 w-4" aria-hidden />
          Ver en el mapa
        </Link>
        <button type="button" onClick={compartir} className={`${boton} ${secundario}`}>
          <Share2 className="h-4 w-4" aria-hidden />
          Compartir
        </button>

        <details className="group">
          <summary
            className={`${boton} ${secundario} cursor-pointer list-none [&::-webkit-details-marker]:hidden`}
          >
            Más opciones
            <ChevronDown className="h-4 w-4 transition group-open:rotate-180" aria-hidden />
          </summary>
          <div className="mt-2 flex flex-wrap items-center gap-2 sm:justify-end">
            <PassportToggle slug={cofradia.slug} nombreCorto={cofradia.nombreCorto} />
            <a
              href={`/api/calendario?cofradia=${cofradia.slug}`}
              download={`${cofradia.slug}.ics`}
              className={`${boton} ${secundario}`}
            >
              <CalendarDays className="h-4 w-4" aria-hidden />
              Calendario
            </a>
            <Link
              href={`/cofradias/${cofradia.slug}/imprimir`}
              className={`${boton} ${secundario}`}
            >
              <Printer className="h-4 w-4" aria-hidden />
              Ficha de bolsillo
            </Link>
            <a
              href={`/kml/jerez-2026/${cofradia.slug}.kml`}
              download={`${cofradia.slug}.kml`}
              className={`${boton} ${secundario}`}
            >
              <FileDown className="h-4 w-4" aria-hidden />
              KML
            </a>
            <Link href={`/qr?cofradia=${cofradia.slug}`} className={`${boton} ${secundario}`}>
              <QrCode className="h-4 w-4" aria-hidden />
              QR
            </Link>
            <Link
              href={`/3d/ar?cofradia=${cofradia.slug}`}
              className={`${boton} border-plum-400/25 bg-plum-400/[0.08] text-plum-100 hover:border-plum-300/50 hover:bg-plum-400/[0.14]`}
            >
              <Box className="h-4 w-4" aria-hidden />
              Ver en AR
            </Link>
          </div>
        </details>
      </div>
      <p
        className={
          aviso
            ? aviso.tono === "ok"
              ? "flex items-center gap-1 text-[0.6875rem] text-emerald-300 sm:text-right"
              : "text-[0.6875rem] text-red-300 sm:text-right"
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
