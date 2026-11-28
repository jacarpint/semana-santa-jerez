import Link from "next/link";
import { HeroFoto } from "@/components/ui";

export default function NotFound() {
  return (
    <div className="flex min-h-[70vh] flex-col justify-center">
      <HeroFoto
        fotoId="madrugada"
        eyebrow="Calle cortada"
        titulo="Esta calle no existe"
        descripcion="La página que buscas no está en el recorrido. Vuelve al inicio o consulta el mapa en vivo para encontrar a tu cofradía."
        acciones={
          <>
            <Link href="/" className="btn-primary">
              Volver al inicio
            </Link>
            <Link href="/mapa" className="btn-outline">
              Ver el mapa en vivo
            </Link>
          </>
        }
        compacta
      />
    </div>
  );
}
