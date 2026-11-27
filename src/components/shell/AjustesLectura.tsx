"use client";

import { useEffect, useState } from "react";
import { Contrast, Type } from "lucide-react";
import { cn } from "@/lib/cn";
import {
  aplicarPreferenciasLectura,
  guardarPreferenciasLectura,
  leerPreferenciasLectura,
  LECTURA_DEFECTO,
  type ClaveLectura,
  type PreferenciasLectura,
} from "@/lib/display-prefs";

function Interruptor({
  etiqueta,
  descripcion,
  activo,
  onChange,
}: {
  etiqueta: string;
  descripcion: string;
  activo: boolean;
  onChange: () => void;
}) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="text-xs font-medium text-cream">{etiqueta}</p>
        <p className="mt-0.5 text-[0.625rem] leading-relaxed text-cream/60">{descripcion}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={activo}
        aria-label={etiqueta}
        onClick={onChange}
        className={cn(
          "focus-ring relative mt-0.5 h-6 w-11 shrink-0 rounded-full border transition",
          activo
            ? "border-gold-400/60 bg-gold-400/30"
            : "border-white/15 bg-white/10",
        )}
      >
        <span
          className={cn(
            "absolute top-1 h-4 w-4 rounded-full bg-cream transition-all",
            activo ? "left-[22px]" : "left-1",
          )}
        />
      </button>
    </div>
  );
}

/**
 * Ajustes de lectura de toda la app. Se aplican en `<html>` y se recuerdan en
 * el dispositivo. Se usa en `/accesible` y en el panel flotante del reloj.
 */
export function AjustesLectura({ compacto = false }: { compacto?: boolean }) {
  const [preferencias, setPreferencias] = useState<PreferenciasLectura>(LECTURA_DEFECTO);

  useEffect(() => {
    const guardadas = leerPreferenciasLectura(window.localStorage);
    setPreferencias(guardadas);
    aplicarPreferenciasLectura(document, guardadas);
  }, []);

  const cambiar = (clave: ClaveLectura) => {
    const siguientes = { ...preferencias, [clave]: !preferencias[clave] };
    setPreferencias(siguientes);
    guardarPreferenciasLectura(window.localStorage, siguientes);
    aplicarPreferenciasLectura(document, siguientes);
  };

  return (
    <div
      className={cn(
        compacto
          ? "rounded-xl border border-white/[0.07] bg-white/[0.03] px-3 py-2.5"
          : "rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4",
      )}
      aria-label="Ajustes de lectura"
    >
      <p className="flex items-center gap-1.5 text-xs font-medium text-cream">
        <Type className="h-3.5 w-3.5 text-gold-300" aria-hidden />
        Lectura
      </p>
      <div className={cn("space-y-3", compacto ? "mt-2" : "mt-3")}>
        <Interruptor
          etiqueta="Texto más grande"
          descripcion="Aumenta el tamaño base de toda la app."
          activo={preferencias.textoGrande}
          onChange={() => cambiar("textoGrande")}
        />
        <Interruptor
          etiqueta="Alto contraste"
          descripcion="Fondos sólidos y texto más brillante."
          activo={preferencias.contraste}
          onChange={() => cambiar("contraste")}
        />
      </div>
      <p className="mt-2 flex items-center gap-1 text-[0.625rem] text-cream/50">
        <Contrast className="h-3 w-3" aria-hidden />
        Se guarda solo en este dispositivo.
      </p>
    </div>
  );
}
