import Link from "next/link";

export function Footer() {
  return (
    <footer className="relative mt-16 border-t border-white/[0.06] pb-24 pt-10 lg:pb-10">
      <div className="mx-auto grid w-full max-w-7xl gap-8 px-4 sm:px-6 lg:grid-cols-[1.4fr_1fr_1fr] lg:px-8">
        <div>
          <p className="font-display text-2xl font-semibold text-cream">Carrera Oficial</p>
          <p className="mt-2 max-w-sm text-sm leading-relaxed text-cream/55">
            Proyecto ciudadano para seguir la Semana Santa de Jerez de la Frontera, construido
            sobre el programa oficial de 2026 (Unión de Hermandades) y el mapa de servicios del
            Ayuntamiento. Aplicado al calendario de 2027: verifica siempre el programa oficial.
          </p>
        </div>

        <div>
          <p className="eyebrow">Explorar</p>
          <ul className="mt-3 space-y-2 text-sm text-cream/60">
            <li>
              <Link className="transition hover:text-gold-300" href="/mapa">
                Seguimiento en vivo
              </Link>
            </li>
            <li>
              <Link className="transition hover:text-gold-300" href="/cofradias">
                Hermandades y horarios
              </Link>
            </li>
            <li>
              <Link className="transition hover:text-gold-300" href="/rutas">
                Rutas sin cortes
              </Link>
            </li>
            <li>
              <Link className="transition hover:text-gold-300" href="/3d">
                Experiencia 3D
              </Link>
            </li>
            <li>
              <Link className="transition hover:text-gold-300" href="/plan">
                Mi plan
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <p className="eyebrow">Proyecto</p>
          <ul className="mt-3 space-y-2 text-sm text-cream/60">
            <li>Base oficial 2026 · calendario 2027</li>
            <li>Next.js · MapLibre · Cesium</li>
            <li>
              <Link className="transition hover:text-gold-300" href="/guia">
                Guía e información práctica
              </Link>
            </li>
            <li>
              <Link className="transition hover:text-gold-300" href="/guia#api-key">
                Cómo activar las 3D Tiles de Google
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="mx-auto mt-10 flex w-full max-w-7xl flex-col gap-2 px-4 text-xs text-cream/35 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
        <p>© {new Date().getFullYear()} Carrera Oficial · Hecho con respeto por la tradición jerezana.</p>
        <p>Sin ánimo de lucro · Datos abiertos y colaborativos.</p>
      </div>
    </footer>
  );
}
