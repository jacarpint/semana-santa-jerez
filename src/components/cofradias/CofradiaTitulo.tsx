import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import type { CofradiaResumen } from "@/lib/types";
import { EscudoCofradia } from "./EscudoCofradia";

type DatosTitulo = Pick<CofradiaResumen, "colores" | "nombreCorto" | "emblema" | "slug">;

/**
 * Escudo + nombre compartidos por la tarjeta del listado y la ficha rápida del
 * mapa. Cada una conserva su propio layout debajo; lo único que se unifica es
 * la identidad visual y el marcado del título.
 */
export function CofradiaTitulo({
  cofradia,
  tituloClassName,
  escudoClassName,
  accion,
  children,
  className,
}: {
  cofradia: DatosTitulo;
  tituloClassName?: string;
  escudoClassName?: string;
  /** Elemento a la derecha del nombre (chip de estado, etc.). */
  accion?: ReactNode;
  /** Contenido bajo el nombre (templo, cuenta atrás…). */
  children?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex items-start gap-3", className)}>
      <EscudoCofradia cofradia={cofradia} tamano="md" className={escudoClassName} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <h3
            className={cn(
              tituloClassName ??
                "font-display text-[1.0625rem] font-semibold leading-tight text-cream sm:text-lg",
            )}
          >
            {cofradia.nombreCorto}
          </h3>
          {accion}
        </div>
        {children}
      </div>
    </div>
  );
}
