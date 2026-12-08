import { Suspense } from "react";
import type { Metadata } from "next";
import { Buscador } from "@/components/buscar/Buscador";
import { getCofradiasRuntime } from "@/lib/data/runtime";
import { resumirCofradias } from "@/lib/data/resumen";

/**
 * El buscador es estático: el listado se genera en el build y la consulta se
 * lee en cliente con `useSearchParams`. Así Vercel no crea una función por
 * cada búsqueda.
 */
export const dynamic = "force-static";

export const metadata: Metadata = {
  title: "Buscar",
  description: "Busca hermandades, templos, pasos y páginas de la app.",
  robots: { index: false, follow: false },
};

export default async function BuscarPage() {
  const cofradias = resumirCofradias(await getCofradiasRuntime());

  return (
    <Suspense
      fallback={
        <p className="surface mx-auto mt-10 w-fit px-5 py-3 text-sm text-cream/80">
          Cargando el buscador…
        </p>
      }
    >
      <Buscador cofradias={cofradias} />
    </Suspense>
  );
}
