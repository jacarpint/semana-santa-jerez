import Link from "next/link";

/** Enlaces secundarios, agrupados por intención y sin repetir la navegación principal. */
const SECCIONES = [
  {
    titulo: "La Semana Santa",
    enlaces: [
      { href: "/mapa", label: "Seguimiento en vivo" },
      { href: "/cofradias", label: "Las 46 hermandades" },
      { href: "/plan", label: "Mi Semana" },
      { href: "/programa", label: "Programa de mano" },
    ],
  },
  {
    titulo: "Ayuda",
    enlaces: [
      { href: "/?bienvenida=1", label: "Primeros pasos" },
      { href: "/guia", label: "Guía práctica" },
      { href: "/rutas", label: "Rutas sin cortes" },
      { href: "/accesible", label: "Accesibilidad" },
      { href: "/en", label: "English guide" },
      { href: "/fr", label: "Guide français" },
    ],
  },
] as const;

export function Footer() {
  return (
    <footer className="no-print relative mt-12 border-t border-white/[0.08] bg-white/[0.015] pb-28 pt-14 sm:mt-20 lg:pb-12">
      <div className="mx-auto grid w-full max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-[1.5fr_1fr_1fr] lg:gap-16 lg:px-8">
        <div>
          <p className="eyebrow">Semana Santa · Jerez</p>
          <p className="mt-3 font-display text-3xl font-semibold tracking-wide text-cream">
            Carrera Oficial
          </p>
          <p className="mt-4 max-w-sm text-sm leading-[1.7] text-cream/70">
            Guía ciudadana para seguir la Semana Santa de Jerez de la Frontera. Datos del programa
            oficial de 2026 aplicados al calendario de 2027: verifica siempre el programa oficial.
          </p>
          <p className="mt-4 flex flex-wrap gap-x-5 gap-y-0 text-[0.8125rem] text-cream/60">
            <Link className="focus-ring inline-flex min-h-11 items-center rounded transition hover:text-gold-200" href="/api">
              Datos abiertos
            </Link>
            <Link className="focus-ring inline-flex min-h-11 items-center rounded transition hover:text-gold-200" href="/creditos">
              Créditos y licencias
            </Link>
            <Link className="focus-ring inline-flex min-h-11 items-center rounded transition hover:text-gold-200" href="/aviso-legal">
              Aviso legal
            </Link>
            <Link className="focus-ring inline-flex min-h-11 items-center rounded transition hover:text-gold-200" href="/privacidad">
              Privacidad
            </Link>
            <Link className="focus-ring inline-flex min-h-11 items-center rounded transition hover:text-gold-200" href="/cookies">
              Cookies
            </Link>
          </p>
        </div>

        {SECCIONES.map((seccion) => (
          <div key={seccion.titulo}>
            <p className="eyebrow">{seccion.titulo}</p>
            <div className="divider my-4" />
            <ul className="space-y-0.5 text-sm text-cream/75">
              {seccion.enlaces.map((enlace) => (
                <li key={enlace.href}>
                  <Link
                    className="focus-ring inline-flex min-h-11 items-center rounded transition hover:text-gold-200"
                    href={enlace.href}
                  >
                    {enlace.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="mx-auto mt-14 w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="divider" />
        <div className="flex flex-col gap-2 pt-6 text-sm leading-relaxed text-cream/60 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Carrera Oficial · Hecho con respeto por la tradición jerezana.</p>
          <p>Proyecto ciudadano sin ánimo de lucro · OpenStreetMap y programa oficial 2026</p>
        </div>
      </div>
    </footer>
  );
}
