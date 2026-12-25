import type { Metadata } from "next";
import {
  Braces,
  ChevronDown,
  CloudSun,
  Code2,
  MapPinned,
  Route,
  ShieldCheck,
  TrafficCone,
  Users,
} from "lucide-react";
import { Badge, Card, HeroFoto } from "@/components/ui";
import { ENDPOINTS_API, type EndpointApi } from "@/lib/api/catalog";
import { SITE_URL } from "@/lib/site-url";

export const metadata: Metadata = {
  title: "API pública",
  description:
    "API abierta de la Semana Santa de Jerez: hermandades, recorridos, cortes, posiciones simuladas, rutas peatonales, meteo y avisos. OpenAPI 3.1 y CORS.",
};

const ICONOS: Record<string, typeof Users> = {
  "/api/estado": ShieldCheck,
  "/api/cofradias": Users,
  "/api/mapa": MapPinned,
  "/api/positions": MapPinned,
  "/api/closures": TrafficCone,
  "/api/rutas": Route,
  "/api/weather": CloudSun,
  "/api/configuracion": Code2,
  "/api/calendario": Code2,
  "/api/notificaciones": Braces,
  "/api/openapi": Braces,
};

function TarjetaEndpoint({ endpoint }: { endpoint: EndpointApi }) {
  const Icono = ICONOS[endpoint.ruta] ?? Code2;
  const metodo = endpoint.metodo;
  return (
    <Card className="card-hover flex flex-col p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={metodo === "GET" ? "green" : "gold"}>{metodo}</Badge>
            <code className="break-all font-mono text-[0.8125rem] text-cream/85">{endpoint.ruta}</code>
          </div>
          <h3 className="mt-2 flex items-center gap-2 font-display text-lg text-cream">
            <Icono className="h-4 w-4 text-gold-300" aria-hidden />
            {endpoint.titulo}
          </h3>
        </div>
      </div>

      <p className="mt-2 text-[0.8125rem] leading-relaxed text-cream/85">{endpoint.descripcion}</p>

      {endpoint.parametros && endpoint.parametros.length > 0 && (
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left text-[0.8125rem]">
            <caption className="sr-only">Parámetros de {endpoint.titulo}</caption>
            <thead>
              <tr className="text-[0.75rem] uppercase tracking-[0.12em] text-cream/80">
                <th scope="col" className="py-1 pr-2 font-semibold">Parámetro</th>
                <th scope="col" className="py-1 pr-2 font-semibold">Tipo</th>
                <th scope="col" className="py-1 font-semibold">Descripción</th>
              </tr>
            </thead>
            <tbody className="text-cream/85">
              {endpoint.parametros.map((parametro) => (
                <tr key={parametro.nombre} className="border-t border-white/[0.06]">
                  <td className="py-1 pr-2 font-mono text-gold-200">{parametro.nombre}</td>
                  <td className="py-1 pr-2">{parametro.tipo}</td>
                  <td className="py-1">{parametro.descripcion}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {endpoint.cuerpo && (
        // biome-ignore lint/a11y/noNoninteractiveTabindex: contenedor con scroll horizontal; debe poder enfocarse para desplazarse con teclado
        <pre tabIndex={0} className="scroll-x mt-3 rounded-xl border border-white/[0.07] bg-night-950/70 p-3 font-mono text-[0.75rem] leading-relaxed text-cream/90">
          <code>{endpoint.cuerpo}</code>
        </pre>
      )}
      {/* biome-ignore lint/a11y/noNoninteractiveTabindex: contenedor con scroll horizontal; debe poder enfocarse para desplazarse con teclado */}
      <pre tabIndex={0} className="scroll-x mt-3 rounded-xl border border-white/[0.07] bg-night-950/70 p-3 font-mono text-[0.75rem] leading-relaxed text-gold-100/85">
        <code>{endpoint.ejemplo.replaceAll("{{base}}", SITE_URL)}</code>
      </pre>
      <p className="mt-auto pt-3 text-[0.75rem] text-cream/80">Caché: {endpoint.cache}</p>
    </Card>
  );
}

export default function ApiPage() {
  const destacados = ENDPOINTS_API.slice(0, 3);
  const resto = ENDPOINTS_API.slice(3);

  return (
    <div className="space-y-8">
      <HeroFoto
        fotoId="venera"
        eyebrow="Datos abiertos · API pública"
        titulo="La Semana Santa de Jerez, también en tu web"
        descripcion="Endpoints de lectura para medios, hostelería y proyectos ciudadanos. Funciona sin token, con CORS de mismo origen por defecto y un documento OpenAPI 3.1."
        compacta
        acciones={
          <>
            <a href="/api/openapi" className="btn-primary" target="_blank" rel="noreferrer">
              <Braces className="h-4 w-4" aria-hidden />
              openapi.json
            </a>
            <a href="/docs/API-POSICIONES.md" className="btn-ghost">
              <Code2 className="h-4 w-4" aria-hidden />
              Contrato de posiciones
            </a>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="surface space-y-2 p-4">
          <p className="eyebrow">Base de la API</p>
          <p className="break-all font-mono text-[0.8125rem] text-cream/90">{SITE_URL}/api</p>
          <p className="text-body">
            Todas las rutas empiezan por <code>/api</code>. Respuestas JSON salvo el calendario (.ics).
          </p>
        </div>
        <div className="surface space-y-2 p-4">
          <p className="eyebrow">CORS y límites</p>
          <p className="text-body">
            Por defecto solo se permite el mismo origen (los clientes de servidor no necesitan CORS). Para llamarla desde otros dominios, el operador debe listarlos en <code>API_CORS_ORIGINS</code>; el comodín <code>*</code> no se acepta. Sin token: 120 peticiones/min por IP y endpoint. Con{" "}
            <code>Authorization: Bearer</code>, el límite es mayor y queda registrado el uso.
          </p>
        </div>
        <div className="surface space-y-2 p-4">
          <p className="eyebrow">Antes de integrar</p>
          <p className="text-body">
            Datos del programa de 2026 aplicados a 2027. Cita la fuente y verifica el día en el
            programa oficial. No hay SLA.
          </p>
        </div>
      </div>

      <section aria-labelledby="endpoints" className="space-y-4">
        <div className="max-w-2xl space-y-2">
          <h2 id="endpoints" className="section-title">Endpoints principales</h2>
          <p className="text-body">
            Ejemplos listos para copiar. Las fechas de ejemplo usan el Sábado Santo de 2027.
          </p>
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          {destacados.map((endpoint) => (
            <TarjetaEndpoint key={`${endpoint.metodo}-${endpoint.ruta}`} endpoint={endpoint} />
          ))}
        </div>

        <details className="group rounded-2xl border border-white/10 bg-white/[0.02] p-4">
          <summary className="focus-ring flex cursor-pointer list-none items-center justify-between gap-2 text-sm font-medium text-cream/90 transition hover:text-cream [&::-webkit-details-marker]:hidden">
            Ver los {resto.length} endpoints restantes y sus parámetros
            <ChevronDown className="h-4 w-4 shrink-0 transition group-open:rotate-180" aria-hidden />
          </summary>
          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            {resto.map((endpoint) => (
              <TarjetaEndpoint key={`${endpoint.metodo}-${endpoint.ruta}`} endpoint={endpoint} />
            ))}
          </div>
        </details>
      </section>

      <Card className="p-5">
        <h2 className="font-display text-xl text-cream">Datos abiertos relacionados</h2>
        <ul className="mt-2 flex flex-wrap gap-x-6 gap-y-2 text-[0.8125rem] text-cream/85">
          <li><a className="text-gold-300 hover:underline" href="/kml/jerez-2026/">Itinerarios en KML</a></li>
          <li><a className="text-gold-300 hover:underline" href="/api/openapi">Especificación OpenAPI 3.1</a></li>
          <li><a className="text-gold-300 hover:underline" href="/programa">Programa imprimible</a></li>
        </ul>
      </Card>
    </div>
  );
}
