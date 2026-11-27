import Link from "next/link";

/** Enlaces secundarios, agrupados por intención y sin repetir la navegación principal. */
const SECCIONES = [
  {
    titulo: "Herramientas",
    enlaces: [
      { href: "/rutas", label: "Rutas sin cortes" },
      { href: "/cerca", label: "Cerca de mí" },
      { href: "/reportes", label: "Avisos de la calle" },
      { href: "/kiosco", label: "Modo kiosco" },
    ],
  },
  {
    titulo: "Ayuda",
    enlaces: [
      { href: "/guia", label: "Guía práctica" },
      { href: "/accesible", label: "Accesibilidad" },
      { href: "/facil", label: "Lectura fácil" },
      { href: "/familia", label: "Guía para peques" },
    ],
  },
  {
    titulo: "Datos abiertos",
    enlaces: [
      { href: "/api", label: "API y datos abiertos" },
      { href: "/kml", label: "Itinerarios en KML" },
      { href: "/programa", label: "Programa imprimible" },
      { href: "/qr", label: "Carteles y QR" },
      { href: "/en", label: "English guide" },
      { href: "/fr", label: "Guide français" },
    ],
  },
] as const;

export function Footer() {
  return (
    <footer className="no-print relative mt-16 border-t border-white/[0.06] pb-24 pt-10 lg:pb-10">
      <div className="mx-auto grid w-full max-w-7xl gap-8 px-4 sm:px-6 lg:grid-cols-[1.2fr_repeat(3,1fr)] lg:px-8">
        <div>
          <p className="font-display text-2xl font-semibold text-cream">Carrera Oficial</p>
          <p className="mt-2 max-w-sm text-sm leading-relaxed text-cream/55">
            Proyecto ciudadano para seguir la Semana Santa de Jerez de la Frontera, construido sobre
            el programa oficial de 2026 (Unión de Hermandades) y el mapa de servicios del
            Ayuntamiento. Aplicado al calendario de 2027: verifica siempre el programa oficial.
          </p>
          <p className="mt-4 text-[0.625rem] uppercase tracking-[0.16em] text-cream/30">
            Next.js · MapLibre · OpenFreeMap
          </p>
        </div>

        {SECCIONES.map((seccion) => (
          <div key={seccion.titulo}>
            <p className="eyebrow">{seccion.titulo}</p>
            <ul className="mt-3 space-y-2 text-sm text-cream/60">
              {seccion.enlaces.map((enlace) => (
                <li key={enlace.href}>
                  <Link className="transition hover:text-gold-300" href={enlace.href}>
                    {enlace.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="mx-auto mt-10 flex w-full max-w-7xl flex-col gap-2 px-4 text-xs text-cream/35 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
        <p>© {new Date().getFullYear()} Carrera Oficial · Hecho con respeto por la tradición jerezana.</p>
        <p>Sin ánimo de lucro · Datos abiertos y colaborativos.</p>
      </div>
    </footer>
  );
}
