import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { foto } from "@/lib/data/fotos";
import { CreditoFoto, FotoEditorial } from "./Foto";

/**
 * Cabecera editorial con fotografía de fondo. Concentra una sola acción
 * principal, deja el crédito siempre visible y se adapta al móvil sin
 * comerse la pantalla: el contenido empieza a la vista.
 */
export function HeroFoto({
  fotoId,
  eyebrow,
  titulo,
  descripcion,
  acciones,
  children,
  className,
  compacta = false,
}: {
  fotoId: string;
  eyebrow?: string;
  titulo: ReactNode;
  descripcion?: ReactNode;
  acciones?: ReactNode;
  children?: ReactNode;
  className?: string;
  compacta?: boolean;
}) {
  const imagen = foto(fotoId);

  return (
    <section
      className={cn(
        "photo-hero rise-in flex flex-col justify-end",
        compacta
          ? "min-h-[15rem] p-5 sm:min-h-[17rem] sm:p-7 lg:min-h-[19rem] lg:p-9"
          : "min-h-[19rem] p-5 sm:min-h-[23rem] sm:p-8 lg:min-h-[26rem] lg:p-11",
        className,
      )}
    >
      <FotoEditorial foto={imagen} priority sizes="100vw" className="scale-105" />

      <div className={cn("relative z-10", compacta ? "max-w-2xl" : "max-w-3xl")}>
        {eyebrow && (
          <p className="eyebrow text-[0.6875rem] drop-shadow sm:text-xs">{eyebrow}</p>
        )}
        <h1
          className={cn(
            "display mt-2.5 text-balance text-cream text-shadow-glow",
            compacta
              ? "text-[1.75rem] leading-[1.08] sm:text-4xl lg:text-[2.75rem]"
              : "text-[2.125rem] leading-[1.05] sm:text-[2.75rem] lg:text-[3.5rem]",
          )}
        >
          {titulo}
        </h1>
        {descripcion && (
          <p
            className={cn(
              "mt-3 max-w-2xl text-cream/90 drop-shadow-md",
              compacta
                ? "text-[0.9375rem] leading-relaxed sm:text-base"
                : "text-[0.9375rem] leading-[1.65] sm:text-lg sm:leading-[1.7]",
            )}
          >
            {descripcion}
          </p>
        )}
        {acciones && <div className="mt-5 flex flex-wrap items-center gap-2.5">{acciones}</div>}
        {children}
      </div>

      <CreditoFoto foto={imagen} sobreFoto className="mt-4 max-w-md" />
    </section>
  );
}
