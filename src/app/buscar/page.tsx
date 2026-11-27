import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Church, Search as SearchIcon, Sparkles } from "lucide-react";
import { Badge, Card, EmptyState } from "@/components/ui";
import { PageHeader } from "@/components/ui/PageHeader";
import { getDay } from "@/lib/demo-clock";
import { getCofradiasRuntime } from "@/lib/data/runtime";
import { resumirCofradias } from "@/lib/data/resumen";
import { buscarCofradias, buscarPaginas } from "@/lib/search";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Buscar",
  description: "Busca hermandades, templos, pasos y páginas de la app.",
  robots: { index: false, follow: false },
};

interface PageProps {
  searchParams: Promise<{ q?: string }>;
}

const SUGERENCIAS = [
  "La Angustias",
  "Madrugada",
  "Catedral",
  "Pasaporte",
  "Accesible",
  "Arenal",
];

export default async function BuscarPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const consulta = (params.q ?? "").trim().slice(0, 80);

  const cofradias = consulta
    ? buscarCofradias(resumirCofradias(await getCofradiasRuntime()), consulta)
    : [];
  const paginas = consulta ? buscarPaginas(consulta) : [];
  const total = cofradias.length + paginas.length;

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Buscar en la app"
        title={consulta ? `Resultados para «${consulta}»` : "¿Qué estás buscando?"}
        description="Busca por nombre de hermandad, templo, paso, día o página. No hace falta poner tildes."
      />

      <form action="/buscar" method="get" role="search" className="flex flex-wrap gap-2">
        <label htmlFor="q" className="sr-only">
          Buscar hermandades o páginas
        </label>
        <div className="relative min-w-[16rem] flex-1">
          <SearchIcon
            className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-cream/40"
            aria-hidden
          />
          <input
            id="q"
            name="q"
            type="search"
            defaultValue={consulta}
            maxLength={80}
            placeholder="Ej.: Angustias, Catedral, Pasaporte…"
            className="field pl-11 text-base"
          />
        </div>
        <button type="submit" className="btn-primary">
          Buscar
        </button>
        {consulta && (
          <Link href="/buscar" className="btn-ghost">
            Limpiar
          </Link>
        )}
      </form>

      {!consulta ? (
        <div className="space-y-6">
          <Card className="p-5">
            <p className="eyebrow flex items-center gap-2">
              <Sparkles className="h-3.5 w-3.5" aria-hidden />
              Prueba con
            </p>
            <ul className="mt-3 flex flex-wrap gap-2">
              {SUGERENCIAS.map((sugerencia) => (
                <li key={sugerencia}>
                  <Link
                    href={`/buscar?q=${encodeURIComponent(sugerencia)}`}
                    className="chip transition hover:border-gold-400/40 hover:text-gold-200"
                  >
                    {sugerencia}
                  </Link>
                </li>
              ))}
            </ul>
          </Card>

          <div className="grid gap-3 sm:grid-cols-3">
            <Card className="p-4">
              <p className="eyebrow">Hermandades</p>
              <p className="mt-1 text-sm leading-relaxed text-cream/60">
                Por nombre, templo, día o nombre de un paso.
              </p>
            </Card>
            <Card className="p-4">
              <p className="eyebrow">Páginas</p>
              <p className="mt-1 text-sm leading-relaxed text-cream/60">
                Mapa, plan, rutas, accesibilidad, API y mucho más.
              </p>
            </Card>
            <Card className="p-4">
              <p className="eyebrow">Sin tildes</p>
              <p className="mt-1 text-sm leading-relaxed text-cream/60">
                «coronacion» encuentra La Coronación.
              </p>
            </Card>
          </div>
        </div>
      ) : total === 0 ? (
        <EmptyState
          icon={<SearchIcon className="h-6 w-6" aria-hidden />}
          title="No encontramos nada"
          description="Prueba con otra palabra, el nombre del templo o revisa las tildes. También puedes buscar solo una parte del nombre."
          action={
            <Link href="/cofradias" className="btn-outline mt-1">
              Ver todas las hermandades
            </Link>
          }
        />
      ) : (
        <div className="space-y-8">
          <p className="text-sm text-cream/55" role="status">
            {total} {total === 1 ? "resultado" : "resultados"}
          </p>

          {cofradias.length > 0 && (
            <section aria-labelledby="resultados-hermandades" className="space-y-3">
              <h2 id="resultados-hermandades" className="font-display text-2xl text-cream">
                Hermandades
              </h2>
              <ul className="grid gap-3 sm:grid-cols-2">
                {cofradias.map(({ cofradia }) => (
                  <li key={cofradia.slug}>
                    <Link
                      href={`/cofradias/${cofradia.slug}`}
                      className="card card-hover flex items-start gap-3 p-4"
                    >
                      <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white/[0.04]">
                        <Church className="h-4 w-4 text-gold-300" aria-hidden />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-2">
                          <span className="font-display text-lg text-cream">
                            {cofradia.nombreCorto}
                          </span>
                          <Badge tone="outline">{getDay(cofradia.dia).nombreCorto}</Badge>
                        </span>
                        <span className="mt-0.5 block text-xs text-cream/50">
                          {cofradia.templo}
                        </span>
                        {cofradia.pasosNombres.length > 0 && (
                          <span className="mt-1 block truncate text-[0.6875rem] text-cream/40">
                            {cofradia.pasosNombres.join(" · ")}
                          </span>
                        )}
                      </span>
                      <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-cream/30" aria-hidden />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {paginas.length > 0 && (
            <section aria-labelledby="resultados-paginas" className="space-y-3">
              <h2 id="resultados-paginas" className="font-display text-2xl text-cream">
                Páginas
              </h2>
              <ul className="grid gap-3 sm:grid-cols-2">
                {paginas.map(({ pagina }) => (
                  <li key={pagina.href}>
                    <Link
                      href={pagina.href}
                      className="card card-hover flex items-start gap-3 p-4"
                    >
                      <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gold-400/10">
                        <SearchIcon className="h-4 w-4 text-gold-200" aria-hidden />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-display text-lg text-cream">
                          {pagina.titulo}
                        </span>
                        <span className="mt-0.5 block text-xs leading-relaxed text-cream/50">
                          {pagina.descripcion}
                        </span>
                      </span>
                      <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-cream/30" aria-hidden />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
