"use client";

import { useEffect, useState } from "react";
import { Contrast, Type } from "lucide-react";
import { cn } from "@/lib/cn";
import { guardarTema } from "@/lib/tema";
import { useTema } from "./TemaToggle";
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
    <div className="flex items-start justify-between gap-4">
      <div className="min-w-0">
        <p className="text-sm font-medium text-cream">{etiqueta}</p>
        <p className="mt-1 text-[0.8125rem] leading-relaxed text-cream/75">{descripcion}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={activo}
        aria-label={etiqueta}
        onClick={onChange}
        className="focus-ring -my-1.5 -mr-1 grid h-11 w-16 shrink-0 place-items-center rounded-full"
      >
        <span
          className={cn(
            "relative block h-8 w-14 rounded-full border transition",
            activo
              ? "border-gold-400/60 bg-gold-400/30"
              : "border-white/15 bg-white/10",
          )}
        >
          <span
            className={cn(
              "absolute top-1 h-6 w-6 rounded-full bg-cream shadow transition-all",
              activo ? "left-[25px]" : "left-1",
            )}
          />
        </span>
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
  const tema = useTema();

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
        compacto ? "surface px-4 py-3.5" : "card p-6",
      )}
      role="group"
      aria-label="Ajustes de lectura"
    >
      <p className="flex items-center gap-2 text-sm font-semibold text-cream">
        <Type className="h-4 w-4 text-gold-300" aria-hidden />
        Lectura y tema
      </p>
      <div className={cn("space-y-4", compacto ? "mt-3" : "mt-5")}>
        <Interruptor
          etiqueta="Texto más grande"
          descripcion="Aumenta el tamaño base de toda la app."
          activo={preferencias.textoGrande}
          onChange={() => cambiar("textoGrande")}
        />
        <div className="divider" />
        <Interruptor
          etiqueta="Alto contraste"
          descripcion="Fondos sólidos y texto más brillante."
          activo={preferencias.contraste}
          onChange={() => cambiar("contraste")}
        />
        <div className="divider" />
        <Interruptor
          etiqueta="Tema de día"
          descripcion="Fondo de papel y tinta para leer a pleno sol."
          activo={tema === "dia"}
          onChange={() => guardarTema(tema === "dia" ? "noche" : "dia")}
        />
      </div>
      <p className="mt-5 flex items-center gap-2 text-[0.8125rem] text-cream/75">
        <Contrast className="h-3.5 w-3.5 text-gold-300/80" aria-hidden />
        Se guarda solo en este dispositivo.
      </p>
    </div>
  );
}
