"use client";

import { useState } from "react";
import { cn } from "@/lib/cn";
import { ESCUDOS_OFICIALES } from "@/lib/data/escudos-oficiales";
import type { CofradiaResumen } from "@/lib/types";

type DatosEscudo = Pick<CofradiaResumen, "colores" | "nombreCorto" | "emblema" | "slug">;

/** Motivos heráldicos sencillos, en un lienzo de 24 × 24. */
const MOTIVOS: Record<string, string> = {
  "🌿": '<path d="M20 4C10 4 4 10 4 20c8 0 16-4 16-16Z"/><path d="M4 20 18 6"/>',
  "👑": '<path d="M3 18h18l-2-9-5 4-2-8-2 8-5-4-2 9Z"/><path d="M4 21h16"/>',
  "🕯️": '<path d="M12 2c3 5 7 7 7 12a7 7 0 1 1-14 0c0-3 2-5 3-7 1 2 2 3 3 3 1-3 1-6 1-8Z"/>',
  "✝️": '<path d="M10 2h4v7h7v4h-7v9h-4v-9H3V9h7Z"/>',
  "🌙": '<path d="M18 3a9 9 0 1 0 3 16A7 7 0 0 1 18 3Z"/>',
  "🕊️": '<path d="M3 16c6-2 8-8 17-10-2 6-6 9-11 10 4 0 7 2 9 5-8 2-13 0-15-5Z"/>',
  "❤️": '<path d="M12 21S3 15 3 9a5 5 0 0 1 9-3 5 5 0 0 1 9 3c0 6-9 12-9 12Z"/>',
  "🍞": '<path d="M12 22V5M12 10C8 10 6 8 6 5c4 0 6 2 6 5Zm0 4c4 0 6-2 6-5-4 0-6 2-6 5Z"/>',
  "⚔️": '<path d="M4 20 20 4M17 4h4v4M4 4l16 16M7 20H3v-4"/>',
  "🌑": '<path d="M18 3a9 9 0 1 0 3 16A7 7 0 0 1 18 3Z"/><path d="m6 4 .8 2.2L9 7l-2.2.8L6 10l-.8-2.2L3 7l2.2-.8Z"/>',
  "🌅": '<path d="M3 19h18M12 3v4M5 8l2 2M19 8l-2 2M7 19a5 5 0 0 1 10 0"/>',
};

/**
 * Escudo heráldico vectorial, compartido por tarjetas, fichas y marcadores.
 * Se genera como cadena para poder usarlo también en los marcadores que
 * MapLibre crea con DOM en `useCortejoMarkers`.
 */
export function escudoSvg(cofradia: DatosEscudo, px = 64): string {
  const escapar = (valor: string) =>
    valor.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const tunica = escapar(cofradia.colores.tunica);
  const capirote = escapar(cofradia.colores.capirote);
  const acento = escapar(cofradia.colores.acento);
  const motivo = MOTIVOS[cofradia.emblema] ?? MOTIVOS["🕯️"];
  const nombre = escapar(cofradia.nombreCorto);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 72" width="${px}" height="${px}" role="img" aria-label="Escudo de ${nombre}">
  <path d="M32 2C21 8 9 10 6 12v24c0 16 11 27 26 34 15-7 26-18 26-34V12c-3-2-15-4-26-10Z" fill="${tunica}" stroke="${acento}" stroke-width="3"/>
  <path d="M32 7C22 12 12 14 10 15v21c0 13 9 22 22 28 13-6 22-15 22-28V15c-2-1-12-3-22-8Z" fill="none" stroke="#f5efe2" stroke-opacity=".42" stroke-width="1.2"/>
  <path d="M32 9v54" stroke="${capirote}" stroke-opacity=".55" stroke-width="1.4"/>
  <g transform="translate(16 18) scale(1.34)" fill="none" stroke="${acento}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${motivo}</g>
</svg>`;
}

const TAMANOS = {
  sm: "h-9 w-9",
  md: "h-12 w-12",
  lg: "h-16 w-16",
  xl: "h-20 w-20",
} as const;

/**
 * Muestra el blasón generado por defecto (idéntico al de los marcadores del
 * mapa) y, solo si está declarado en `escudos-oficiales.ts`, prueba el escudo
 * oficial de `public/escudos/<slug>.svg`.
 */
export function EscudoCofradia({
  cofradia,
  tamano = "md",
  className,
  px = 64,
}: {
  cofradia: DatosEscudo;
  tamano?: keyof typeof TAMANOS;
  className?: string;
  px?: number;
}) {
  // El blasón generado se dibuja en el servidor: ninguna ficha hace una
  // petición 404 antes de hidratar. Solo se prueba el archivo oficial cuando
  // el slug está declarado en el manifiesto.
  const [oficialDisponible, setOficialDisponible] = useState(
    ESCUDOS_OFICIALES.has(cofradia.slug),
  );
  const html = escudoSvg(cofradia, px);

  return (
    <span
      className={cn("inline-grid shrink-0 place-items-center", TAMANOS[tamano], className)}
      role="img"
      aria-label={`Escudo de ${cofradia.nombreCorto}`}
    >
      {oficialDisponible ? (
        <img
          src={`/escudos/${cofradia.slug}.svg`}
          alt=""
          width={px}
          height={px}
          className="h-full w-full object-contain"
          onError={() => setOficialDisponible(false)}
        />
      ) : (
        <span
          className="h-full w-full [&>svg]:h-full [&>svg]:w-full"
          aria-hidden
          dangerouslySetInnerHTML={{ __html: html }}
        />
      )}
    </span>
  );
}

/** Franja con los tres colores de la hermandad (túnica, capirote, acento). */
export function FranjaColores({
  cofradia,
  className,
}: {
  cofradia: Pick<CofradiaResumen, "colores">;
  className?: string;
}) {
  const { tunica, capirote, acento } = cofradia.colores;
  return (
    <span
      aria-hidden
      className={cn("block h-[3px] w-full", className)}
      style={{
        background: `linear-gradient(90deg, ${tunica} 0 34%, ${capirote} 34% 67%, ${acento} 67% 100%)`,
      }}
    />
  );
}
