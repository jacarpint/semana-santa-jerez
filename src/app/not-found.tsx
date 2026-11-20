import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
      <p className="eyebrow">Calle cortada</p>
      <h1 className="display mt-3 text-5xl text-cream sm:text-6xl">Esta calle no existe</h1>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-cream/55">
        La página que buscas no está en el recorrido. Vuelve al inicio o consulta el mapa en vivo
        para encontrar a tu cofradía.
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <Link href="/" className="btn-primary">
          Volver al inicio
        </Link>
        <Link href="/mapa" className="btn-outline">
          Ver el mapa en vivo
        </Link>
      </div>
    </div>
  );
}
