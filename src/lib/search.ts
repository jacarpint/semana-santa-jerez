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
    href: "/cerca",
    titulo: "Qué tienes cerca",
    descripcion: "Radar de cofradías ordenado por distancia a ti.",
    claves: ["cerca", "radar", "distancia", "ubicación", "geolocalización"],
  },
  {
    href: "/calle",
    titulo: "Qué pasa en mi calle",
    descripcion: "Calles con más paso, cofradías que pasan y horarios por calle.",
    claves: ["calle", "mi calle", "paso", "cofradías por calle", "cortes"],
  },
  {
    href: "/cofradias",
    titulo: "Hermandades y horarios",
    descripcion: "Las 46 cofradías, sus pasos, templos y recorridos.",
    claves: ["cofradías", "hermandades", "horarios", "pasos", "templos", "listado"],
  },
  {
    href: "/plan",
    titulo: "Mi plan",
    descripcion: "Guarda tus cofradías, tramos a pie y calendario.",
    claves: ["plan", "favoritos", "agenda", "calendario", "itinerario"],
  },
  {
    href: "/rutas",
    titulo: "Rutas sin cortes",
    descripcion: "Planificador peatonal y en silla de ruedas.",
    claves: ["rutas", "caminar", "silla de ruedas", "cortes", "llegar"],
  },
  {
    href: "/rutas/tematicas",
    titulo: "Rutas temáticas",
    descripcion: "Cinco paseos por barrios, saetas, fotografía y gastronomía.",
    claves: ["temáticas", "paseos", "barrios", "fotografía", "gastronomía", "saetas"],
  },
  {
    href: "/llegar",
    titulo: "Cómo llegar y aparcar",
    descripcion: "Aparcamientos, taxi, tren y tiempos a pie.",
    claves: ["llegar", "aparcar", "parking", "taxi", "tren", "estación"],
  },
  {
    href: "/accesible",
    titulo: "Semana Santa accesible",
    descripcion: "Zonas PMR, aparcamientos adaptados, aseos y ajustes de lectura.",
    claves: ["accesible", "pmr", "discapacidad", "silla de ruedas", "aseos", "aparcamiento"],
  },
  {
    href: "/facil",
    titulo: "Lectura fácil",
    descripcion: "La Semana Santa explicada con frases cortas.",
    claves: ["fácil", "lectura fácil", "explicación", "lenguaje claro", "escuchar"],
  },
  {
    href: "/familia",
    titulo: "La Semana Santa para peques",
    descripcion: "Quién es quién en el cortejo, juego y consejos con niños.",
    claves: ["familia", "niños", "peques", "juego", "cortejo"],
  },
  {
    href: "/pasaporte",
    titulo: "Pasaporte cofrade",
    descripcion: "Sellos, logros y tarjeta para compartir.",
    claves: ["pasaporte", "sellos", "logros", "retos"],
  },
  {
    href: "/guia",
    titulo: "Guía práctica",
    descripcion: "Cómo vivir la Semana Santa: horarios, sitios y consejos.",
    claves: ["guía", "consejos", "práctica", "información"],
  },
  {
    href: "/programa",
    titulo: "Programa imprimible",
    descripcion: "Horarios por día para imprimir o guardar en PDF.",
    claves: ["programa", "imprimir", "pdf", "horarios"],
  },
  {
    href: "/qr",
    titulo: "Carteles y códigos QR",
    descripcion: "Genera QR para carteles, bares y fichas.",
    claves: ["qr", "carteles", "código", "bares"],
  },
  {
    href: "/reportes",
    titulo: "Avisos ciudadanos",
    descripcion: "Envía y consulta avisos de cortes e incidencias.",
    claves: ["avisos", "reportes", "incidencias", "cortes", "aglomeraciones"],
  },
  {
    href: "/mapa?vista=3d",
    titulo: "Mapa y ciudad en 3D",
    descripcion: "Edificios reales de Jerez en 3D sobre el mapa en vivo.",
    claves: ["3d", "edificios", "ciudad", "tres dimensiones", "openfreemap", "mapa"],
  },
  {
    href: "/3d/ar",
    titulo: "Ver un paso en AR",
    descripcion: "Coloca un paso de demostración a tamaño real con la cámara.",
    claves: ["ar", "realidad aumentada", "paso", "webxr", "cámara"],
  },
  {
    href: "/api",
    titulo: "API pública",
    descripcion: "Datos abiertos para medios, hostelería y proyectos.",
    claves: ["api", "datos", "openapi", "desarrolladores", "tokens"],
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
    href: "/kiosco",
    titulo: "Modo kiosco",
    descripcion: "Pantalla para bares y hoteles con lo que está pasando.",
    claves: ["kiosco", "bares", "hoteles", "pantalla"],
  },
  {
    href: "/kml",
    titulo: "KML de itinerarios",
    descripcion: "Descarga los recorridos para Google Earth.",
    claves: ["kml", "google earth", "recorridos", "mapas"],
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
