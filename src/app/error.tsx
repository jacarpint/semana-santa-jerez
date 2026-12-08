"use client";

import { useEffect } from "react";
import Link from "next/link";

/**
 * Frontera de error de las rutas. Mantiene la shell y ofrece reintento sin
 * recargar toda la aplicación. El `digest` permite cruzar el fallo con el log
 * del servidor sin mostrar detalles internos.
 */
export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Solo el digest: el mensaje puede contener datos de la petición.
    console.error("Error de interfaz", error.digest ?? "sin digest");
  }, [error.digest]);

  return (
    <div className="flex min-h-[70vh] flex-col justify-center gap-5">
      <p className="eyebrow">Algo se ha torcido</p>
      <h1 className="display text-balance text-3xl text-cream sm:text-4xl">
        No hemos podido cargar esta página
      </h1>
      <p className="text-lead max-w-xl">
        Puede ser un fallo temporal. Reinténtalo; si sigue, vuelve al inicio o
        consulta el mapa en vivo.
      </p>
      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={reset} className="btn-primary">
          Reintentar
        </button>
        <Link href="/" className="btn-outline">
          Volver al inicio
        </Link>
        <Link href="/mapa" className="btn-ghost">
          Ver el mapa
        </Link>
      </div>
      {error.digest && (
        <p className="text-small text-cream/70">Código de referencia: {error.digest}</p>
      )}
    </div>
  );
}
