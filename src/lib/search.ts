import { getDay } from "./demo-clock";
import type { DayId } from "./types";

/**
 * Búsqueda global de la app.
 *
 * Sin servicios externos: se comparan los campos de las 46 fichas y un índice
 * de páginas. La comparación ignora mayúsculas y tildes, y una consulta con
 * varias palabras exige que todas aparezcan en algún campo.
 */

export interface CofradiaBuscable {
  slug: string;
  nombre: string;
  nombreCorto: string;
  templo: string;
  dia: DayId;
  pasosNombres: string[];
}

export interface ResultadoCofradia<T extends CofradiaBuscable> {
  cofradia: T;
  puntuacion: number;
}

export interface PaginaBuscable {
  href: string;
  titulo: string;
  descripcion: string;
  claves: string[];
}

export interface ResultadoPagina {
  pagina: PaginaBuscable;
  puntuacion: number;
}

export const PAGINAS_BUSCABLES: PaginaBuscable[] = [
  {
    href: "/mapa",
    titulo: "Mapa en vivo",
    descripcion: "Cofradías en la calle, cortes y recorridos del día.",
    claves: ["mapa", "en vivo", "seguimiento", "cortes", "posiciones", "calles"],
  },
  {
    href: "/mapa?vista=3d",
    titulo: "Mapa y ciudad en 3D",
    descripcion: "Edificios reales de Jerez en 3D sobre el mapa en vivo.",
    claves: ["3d", "edificios", "ciudad", "tres dimensiones", "openfreemap", "mapa"],
  },
  {
    href: "/cofradias",
    titulo: "Hermandades y horarios",
    descripcion: "Las 46 cofradías, sus pasos, templos y recorridos.",
    claves: ["cofradías", "hermandades", "horarios", "pasos", "templos", "listado"],
  },
  {
    href: "/plan",
    titulo: "Mi Semana",
    descripcion: "Guarda tus cofradías, tramos a pie y calendario.",
    claves: ["plan", "favoritos", "agenda", "calendario", "itinerario"],
  },
  {
    href: "/rutas",
    titulo: "Rutas sin cortes",
    descripcion: "Planificador peatonal y en silla de ruedas.",
    claves: ["rutas", "caminar", "silla de ruedas", "cortes", "llegar", "aparcar", "parking", "taxi"],
  },
  {
    href: "/rutas/tematicas",
    titulo: "Rutas temáticas",
    descripcion: "Cinco paseos por barrios, saetas, fotografía y gastronomía.",
    claves: ["temáticas", "paseos", "barrios", "fotografía", "gastronomía", "saetas"],
  },
  {
    href: "/guia",
    titulo: "Guía práctica",
    descripcion: "Dónde colocarte, consejos de calle, glosario y tiempo.",
    claves: ["guía", "consejos", "práctica", "información", "aparcar", "llegar", "glosario"],
  },
  {
    href: "/programa",
    titulo: "Programa de mano",
    descripcion: "Horarios por día para imprimir o guardar en PDF.",
    claves: ["programa", "imprimir", "pdf", "horarios"],
  },
  {
    href: "/accesible",
    titulo: "Semana Santa accesible",
    descripcion: "Zonas PMR, aparcamientos adaptados, aseos y ajustes de lectura.",
    claves: [
      "accesible",
      "pmr",
      "discapacidad",
      "silla de ruedas",
      "aseos",
      "fácil",
      "lectura fácil",
      "contraste",
      "texto grande",
    ],
  },
  {
    href: "/api",
    titulo: "API pública",
    descripcion: "Datos abiertos para medios, hostelería y proyectos.",
    claves: ["api", "datos", "openapi", "desarrolladores", "tokens", "kml", "google earth"],
  },
  {
    href: "/en",
    titulo: "Holy Week in English",
    descripcion: "Guía breve para visitantes en inglés.",
    claves: ["english", "inglés", "visitantes", "tourists"],
  },
  {
    href: "/fr",
    titulo: "Semaine Sainte en français",
    descripcion: "Guía breve para visitantes en francés.",
    claves: ["français", "francés", "visiteurs", "touristes"],
  },
  {
    href: "/creditos",
    titulo: "Créditos y licencias",
    descripcion: "Autoría de las fotografías y fuentes de los datos.",
    claves: ["créditos", "licencias", "fotos", "autoría", "wikimedia"],
  },
];

/** Minúsculas y sin tildes, para comparar de forma tolerante. */
export function normalizarBusqueda(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

function tokens(consulta: string): string[] {
  return normalizarBusqueda(consulta).split(" ").filter(Boolean);
}

function contiene(haystack: string, aguja: string): boolean {
  return haystack.includes(aguja);
}

function puntuarCofradia(cofradia: CofradiaBuscable, consulta: string, trozos: string[]): number {
  const nombre = normalizarBusqueda(cofradia.nombre);
  const corto = normalizarBusqueda(cofradia.nombreCorto);
  const templo = normalizarBusqueda(cofradia.templo);
  const dia = normalizarBusqueda(getDay(cofradia.dia).nombre);
  const pasos = normalizarBusqueda(cofradia.pasosNombres.join(" "));
  const completo = `${nombre} ${corto} ${templo} ${dia} ${pasos}`;

  if (!trozos.every((trozo) => contiene(completo, trozo))) return 0;

  let puntuacion = 0;
  const q = normalizarBusqueda(consulta);

  if (corto === q || nombre === q) puntuacion += 100;
  else if (corto.startsWith(q) || nombre.startsWith(q)) puntuacion += 80;
  else if (contiene(corto, q) || contiene(nombre, q)) puntuacion += 60;

  if (contiene(templo, q)) puntuacion += 30;
  if (contiene(pasos, q)) puntuacion += 25;
  if (contiene(dia, q)) puntuacion += 15;

  // Cada palabra extra encontrada suma un poco, para desempatar.
  puntuacion += trozos.filter((trozo) => contiene(completo, trozo)).length;

  return puntuacion;
}

export function buscarCofradias<T extends CofradiaBuscable>(
  cofradias: readonly T[],
  consulta: string,
  limite = 12,
): ResultadoCofradia<T>[] {
  const trozos = tokens(consulta);
  if (trozos.length === 0) return [];

  return cofradias
    .flatMap((cofradia) => {
      const puntuacion = puntuarCofradia(cofradia, consulta, trozos);
      return puntuacion > 0 ? [{ cofradia, puntuacion }] : [];
    })
    .sort(
      (a, b) =>
        b.puntuacion - a.puntuacion ||
        a.cofradia.nombreCorto.localeCompare(b.cofradia.nombreCorto, "es"),
    )
    .slice(0, Math.max(1, limite));
}

export function buscarPaginas(
  consulta: string,
  limite = 6,
): ResultadoPagina[] {
  const trozos = tokens(consulta);
  if (trozos.length === 0) return [];

  return PAGINAS_BUSCABLES.flatMap((pagina) => {
    const completo = normalizarBusqueda(
      `${pagina.titulo} ${pagina.descripcion} ${pagina.claves.join(" ")}`,
    );
    if (!trozos.every((trozo) => contiene(completo, trozo))) return [];
    const titulo = normalizarBusqueda(pagina.titulo);
    let puntuacion = 1;
    if (titulo === normalizarBusqueda(consulta) || titulo.startsWith(normalizarBusqueda(consulta))) {
      puntuacion += 10;
    }
    return [{ pagina, puntuacion }];
  })
    .sort((a, b) => b.puntuacion - a.puntuacion || a.pagina.titulo.localeCompare(b.pagina.titulo, "es"))
    .slice(0, Math.max(1, limite));
}
