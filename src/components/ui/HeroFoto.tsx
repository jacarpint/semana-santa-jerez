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
          ? "min-h-[9.5rem] p-4 sm:min-h-[11rem] sm:p-6 lg:min-h-[12rem] lg:p-8"
          : "min-h-[13rem] p-5 sm:min-h-[16rem] sm:p-8 lg:min-h-[19rem] lg:p-10",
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
              ? "text-[1.5rem] leading-[1.08] sm:text-[2rem] lg:text-[2.25rem]"
              : "text-[1.875rem] leading-[1.05] sm:text-[2.5rem] lg:text-[3rem]",
          )}
        >
          {titulo}
        </h1>
        {descripcion && (
          <p
            className={cn(
              "mt-3 max-w-2xl text-cream/90 drop-shadow-md",
              compacta
                ? "text-sm leading-relaxed sm:text-[0.9375rem]"
                : "text-[0.9375rem] leading-[1.65] sm:text-lg sm:leading-[1.7]",
            )}
          >
            {descripcion}
          </p>
        )}
        {acciones && (
          <div className={cn("flex flex-wrap items-center gap-2", compacta ? "mt-3" : "mt-5")}>
            {acciones}
          </div>
        )}
        {children}
      </div>

      <CreditoFoto
        foto={imagen}
        sobreFoto
        className={cn("max-w-md", compacta ? "mt-2" : "mt-4")}
      />
    </section>
  );
}
