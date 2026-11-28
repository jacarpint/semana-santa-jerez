import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/cn";
import type { Foto as TipoFoto } from "@/lib/data/fotos";

/**
 * Fotografía de ambiente con blur-up. Se usa dentro de `.photo-frame` o
 * `.photo-hero`, que aportan el degradado de lectura encima de la imagen.
 */
export function FotoEditorial({
  foto,
  className,
  sizes = "(max-width: 768px) 100vw, 60vw",
  priority = false,
  objectPosition,
}: {
  foto: TipoFoto;
  className?: string;
  sizes?: string;
  priority?: boolean;
  objectPosition?: string;
}) {
  return (
    <Image
      src={foto.src}
      alt={foto.alt}
      fill
      sizes={sizes}
      priority={priority}
      placeholder="blur"
      blurDataURL={foto.blurDataURL}
      className={cn("object-cover", className)}
      style={objectPosition ? { objectPosition } : undefined}
    />
  );
}

/** Crédito corto para mostrar sobre la foto o bajo ella. */
export function CreditoFoto({
  foto,
  className,
  sobreFoto = false,
}: {
  foto: TipoFoto;
  className?: string;
  sobreFoto?: boolean;
}) {
  return (
    <p
      className={cn(
        "text-xs leading-relaxed",
        sobreFoto ? "photo-credit" : "text-cream/70",
        className,
      )}
    >
      Foto:{" "}
      <a href={foto.pagina} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-gold-200">
        {foto.autor}
      </a>{" "}
      · <span>{foto.licencia}</span> · <Link href="/creditos" className="underline underline-offset-2 hover:text-gold-200">créditos</Link>
    </p>
  );
}
