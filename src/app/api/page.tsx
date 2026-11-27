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
import { Badge, Card } from "@/components/ui";
import { PageHeader } from "@/components/ui/PageHeader";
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
    <Card className="flex flex-col p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={metodo === "GET" ? "green" : "gold"}>{metodo}</Badge>
            <code className="break-all font-mono text-xs text-cream/85">{endpoint.ruta}</code>
          </div>
          <h3 className="mt-2 flex items-center gap-2 font-display text-lg text-cream">
            <Icono className="h-4 w-4 text-gold-300" aria-hidden />
            {endpoint.titulo}
          </h3>
        </div>
      </div>

      <p className="mt-2 text-xs leading-relaxed text-cream/60">{endpoint.descripcion}</p>

      {endpoint.parametros && endpoint.parametros.length > 0 && (
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left text-[0.6875rem]">
            <caption className="sr-only">Parámetros de {endpoint.titulo}</caption>
            <thead>
              <tr className="text-[0.625rem] uppercase tracking-[0.12em] text-cream/50">
                <th scope="col" className="py-1 pr-2 font-semibold">Parámetro</th>
                <th scope="col" className="py-1 pr-2 font-semibold">Tipo</th>
                <th scope="col" className="py-1 font-semibold">Descripción</th>
              </tr>
            </thead>
            <tbody className="text-cream/65">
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
        <pre tabIndex={0} className="scroll-x mt-3 rounded-xl border border-white/[0.07] bg-night-950/70 p-3 font-mono text-[0.625rem] leading-relaxed text-cream/70">
          <code>{endpoint.cuerpo}</code>
        </pre>
      )}
      <pre tabIndex={0} className="scroll-x mt-3 rounded-xl border border-white/[0.07] bg-night-950/70 p-3 font-mono text-[0.625rem] leading-relaxed text-gold-100/85">
        <code>{endpoint.ejemplo.replaceAll("{{base}}", SITE_URL)}</code>
      </pre>
      <p className="mt-auto pt-3 text-[0.625rem] text-cream/50">Caché: {endpoint.cache}</p>
    </Card>
  );
}

export default function ApiPage() {
  const destacados = ENDPOINTS_API.slice(0, 3);
  const resto = ENDPOINTS_API.slice(3);

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Datos abiertos · API pública"
        title="La Semana Santa de Jerez, también en tu web"
        description="Endpoints de lectura para medios, hostelería y proyectos ciudadanos. Funciona sin token, con CORS abierto y un documento OpenAPI 3.1."
        actions={
          <>
            <a href="/api/openapi" className="btn-primary" target="_blank" rel="noreferrer">
              <Braces className="h-4 w-4" aria-hidden />
              openapi.json
            </a>
            <a href="/docs/API-POSICIONES.md" className="btn-outline">
              <Code2 className="h-4 w-4" aria-hidden />
              Contrato de posiciones
            </a>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="p-4">
          <p className="eyebrow">Base de la API</p>
          <p className="mt-2 break-all font-mono text-xs text-cream/80">{SITE_URL}/api</p>
          <p className="mt-1 text-[0.6875rem] leading-relaxed text-cream/55">
            Todas las rutas empiezan por <code>/api</code>. Respuestas JSON salvo el calendario (.ics).
          </p>
        </Card>
        <Card className="p-4">
          <p className="eyebrow">CORS y límites</p>
          <p className="mt-2 text-xs leading-relaxed text-cream/60">
            CORS abierto para la API pública. Sin token: 120 peticiones/min por IP y endpoint. Con{" "}
            <code>Authorization: Bearer</code>, el límite es mayor y queda registrado el uso.
          </p>
        </Card>
        <Card className="p-4">
          <p className="eyebrow">Antes de integrar</p>
          <p className="mt-2 text-xs leading-relaxed text-cream/60">
            Datos de demostración (programa 2026 aplicado a 2027). Cita la fuente y verifica el
            programa oficial. No hay SLA.
          </p>
        </Card>
      </div>

      <section aria-labelledby="endpoints" className="space-y-4">
        <div>
          <h2 id="endpoints" className="font-display text-2xl text-cream">Endpoints principales</h2>
          <p className="mt-1 text-sm leading-relaxed text-cream/55">
            Ejemplos listos para copiar. Las fechas de ejemplo usan el Sábado Santo de 2027.
          </p>
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          {destacados.map((endpoint) => (
            <TarjetaEndpoint key={`${endpoint.metodo}-${endpoint.ruta}`} endpoint={endpoint} />
          ))}
        </div>

        <details className="group rounded-2xl border border-white/10 bg-white/[0.02] p-4">
          <summary className="focus-ring flex cursor-pointer list-none items-center justify-between gap-2 text-sm font-medium text-cream/75 transition hover:text-cream [&::-webkit-details-marker]:hidden">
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
        <ul className="mt-2 flex flex-wrap gap-x-6 gap-y-2 text-xs text-cream/60">
          <li><a className="text-gold-300 hover:underline" href="/kml">Itinerarios en KML</a></li>
          <li><a className="text-gold-300 hover:underline" href="/api/openapi">Especificación OpenAPI 3.1</a></li>
          <li><a className="text-gold-300 hover:underline" href="/programa">Programa imprimible</a></li>
          <li><a className="text-gold-300 hover:underline" href="/qr">Carteles y códigos QR</a></li>
        </ul>
      </Card>
    </div>
  );
}
