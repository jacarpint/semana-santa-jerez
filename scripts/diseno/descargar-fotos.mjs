/**
 * Descarga un conjunto curado de fotos CC de Wikimedia Commons, las optimiza
 * a WebP y genera el manifiesto tipado usado por los componentes editoriales.
 *
 * Uso: node scripts/diseno/descargar-fotos.mjs
 * Las licencias se verifican en la respuesta de la API antes de descargar.
 */
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";

const API = "https://commons.wikimedia.org/w/api.php";
const HEADERS = { "User-Agent": "CarreraOficialJerez/1.0 (demo educativa; wikimedia-commons)" };
const OUT_DIR = "public/fotos";
const DATA_FILE = "src/lib/data/fotos.ts";

/** id, fichero de Commons y texto alternativo. */
const SELECCION = [
  ["cirios", "Viernes Santo 2019 Jerez-IMG 5369.jpg", "Cortejo iluminado por cirios frente a una iglesia de Jerez en Viernes Santo"],
  ["paso-dorado", "Semana Santa Jerez-2015-DSC07061.JPG", "Paso dorado de la Semana Santa de Jerez avanzando de noche entre cirios"],
  ["madrugada", "Madrugada Viernes Santo 2019 Jerez-P1350890.jpg", "Fachada iluminada y cortejo en la madrugada jerezana"],
  ["nazarenos", "Madrugada Viernes Santo 2019 Jerez-P1350783.jpg", "Nazarenos con túnica morada en un cortejo de la madrugada"],
  ["soledad", "Soledad de Jerez.jpg", "Imagen de la Soledad con corona y mantilla en el interior de una iglesia"],
  ["mortaja", "Convento-Capuchinos-Jerez-SemanaSanta 20160324 202656.jpg", "Interior del convento de Capuchinos de Jerez durante la Semana Santa"],
  ["borriquita", "Borriquita Jerez - IMG 20230402 213119.jpg", "Cortejo de La Borriquita recorriendo las calles de Jerez"],
  ["paz", "Fátima - Jerez P1010608.JPG", "Paso de la Virgen de Fátima bajo dosel en el interior de una iglesia"],
  ["yedra", "La yedra Jerez - P1530788.jpg", "Virgen de la Yedra coronada bajo arcos de iluminación cálida"],
  ["consuelo", "Consuelo Jerez2016 P1010780.JPG", "Cortejo del Consuelo a la salida de una iglesia de Jerez"],
  ["coronacion", "Desamparados-Jerez P1010420.JPG", "Altar dorado con la imagen de los Desamparados en Jerez"],
  ["expiracion", "Semana Santa Jerez-2015-DSC07035.JPG", "Paso iluminado por cirios en una calle de Jerez de noche"],
  ["venera", "Misterio Victoria Jerez.jpg", "Misterio de la Victoria en el interior de una iglesia de Jerez"],
  ["almas", "Santiago-Jerez IMG 20190816 211606 013.jpg", "Cristo crucificado iluminado por cirios en la iglesia de Santiago"],
];

const limpiar = (html = "") =>
  html
    .replace(/<[^>]*>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .trim();

const params = new URLSearchParams({
  action: "query",
  titles: SELECCION.map(([, titulo]) => `File:${titulo}`).join("|"),
  prop: "imageinfo",
  iiprop: "url|extmetadata|size",
  iiurlwidth: "1600",
  format: "json",
});

const response = await fetch(`${API}?${params}`, { headers: HEADERS });
if (!response.ok) throw new Error(`Commons devolvió HTTP ${response.status}`);
const json = await response.json();
const porTitulo = new Map(
  Object.values(json.query?.pages ?? {}).map((page) => [page.title.replace(/^File:/, ""), page.imageinfo?.[0]]),
);

await mkdir(OUT_DIR, { recursive: true });
const manifiesto = [];

for (const [id, titulo, alt] of SELECCION) {
  const info = porTitulo.get(titulo);
  if (!info?.thumburl) throw new Error(`Sin miniatura para ${titulo}`);

  const meta = info.extmetadata ?? {};
  const licencia = limpiar(meta.LicenseShortName?.value);
  if (!/CC BY/i.test(licencia)) {
    throw new Error(`Licencia no aceptada en ${titulo}: ${licencia}`);
  }

  const autor = limpiar(meta.Artist?.value).slice(0, 120) || "Autor anónimo";
  const licenciaUrl = limpiar(meta.LicenseUrl?.value) || "https://creativecommons.org/licenses/by-sa/4.0/";
  const pagina = `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(titulo.replace(/ /g, "_"))}`;
  const descripcion = limpiar(meta.ImageDescription?.value).slice(0, 220);

  const imagen = await fetch(info.thumburl, { headers: HEADERS });
  if (!imagen.ok) throw new Error(`Fallo al descargar ${titulo}: ${imagen.status}`);
  const buffer = Buffer.from(await imagen.arrayBuffer());

  const webp = await sharp(buffer)
    .rotate()
    .resize({ width: 1600, withoutEnlargement: true })
    .webp({ quality: 80, effort: 5 })
    .toFile(join(OUT_DIR, `${id}.webp`));

  const blurBuffer = await sharp(buffer)
    .resize({ width: 24 })
    .webp({ quality: 40 })
    .toBuffer();
  const blurDataURL = `data:image/webp;base64,${blurBuffer.toString("base64")}`;

  manifiesto.push({
    id,
    src: `/fotos/${id}.webp`,
    alt,
    autor,
    licencia,
    licenciaUrl,
    pagina,
    descripcion,
    ancho: webp.width,
    alto: webp.height,
    blurDataURL,
  });
  console.log(`${id.padEnd(14)} ${webp.width}x${webp.height}  ${(webp.size / 1024).toFixed(0)} KB  ${licencia} · ${autor}`);
  await new Promise((res) => setTimeout(res, 300));
}

const contenido = `/**
 * Fotografía editorialGenerada con scripts/diseno/descargar-fotos.mjs.
 * Todas las imágenes son Creative Commons de Wikimedia Commons y se
 * acreditan en /creditos. No son documentación de horarios ni recorridos.
 */
export type Foto = {
  id: string;
  src: string;
  alt: string;
  autor: string;
  licencia: string;
  licenciaUrl: string;
  pagina: string;
  descripcion: string;
  ancho: number;
  alto: number;
  blurDataURL: string;
};

export const FOTOS = ${JSON.stringify(manifiesto, null, 2)} as const satisfies readonly Foto[];

export function foto(id: string): Foto {
  return FOTOS.find((f) => f.id === id) ?? FOTOS[0]!;
}
`.replace("editorialGenerada", " generada");

await mkdir("src/lib/data", { recursive: true });
await writeFile(DATA_FILE, contenido, "utf8");
console.log(`\n${manifiesto.length} fotos y ${DATA_FILE} generados.`);
