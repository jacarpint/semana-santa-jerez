#!/usr/bin/env node
/**
 * Extrae los itinerarios publicados por Diario de Jerez en las fichas de la
 * Semana Santa de Jerez 2026 y genera KML.
 *
 * Cada ficha incrusta un mapa Leaflet (nx-body-embed) con los arrays de
 * coordenadas del recorrido y los hitos horarios. Este script:
 *   1. recorre las páginas de cada jornada para descubrir las fichas,
 *   2. descarga cada ficha (cacheada en .tmp/ddj-cache),
 *   3. extrae rutas, hitos y puntos de interés,
 *   4. genera un KML por hermandad y un KML conjunto.
 *
 * Uso:
 *   node scripts/ddj-kml.mjs
 *   node scripts/ddj-kml.mjs --force   # ignora la caché de HTML
 *
 * Salidas:
 *   public/kml/jerez-2026/<slug>.kml
 *   public/kml/jerez-2026/cofradias-jerez-2026.kml
 *   scripts/data/ddj-mapas-2026.json
 */
import { mkdir, readdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

const ORIGIN = "https://www.diariodejerez.es";
const DAY_PAGES = [
  { dia: "Sábado de Pasión", url: `${ORIGIN}/semanasanta/itinerarios-horarios-sabado-pasion-jerez-2026_0_2006203476.html` },
  { dia: "Domingo de Ramos", url: `${ORIGIN}/semanasanta/horarios-itinerarios-sincronizados-domingo-ramos-jerez-2026_0_2006204342.html` },
  { dia: "Lunes Santo", url: `${ORIGIN}/semanasanta/horarios-itinerarios-sincronizados-lunes-santo-jerez-2026_0_2006257037.html` },
  { dia: "Martes Santo", url: `${ORIGIN}/semanasanta/horarios-itinerarios-sincronizados-martes-santo-jerez-2026_0_2006274714.html` },
  { dia: "Miércoles Santo", url: `${ORIGIN}/semanasanta/itinerarios-horarios-sincronizados-miercoles-santo_0_2006277989.html` },
  { dia: "Jueves Santo", url: `${ORIGIN}/semanasanta/itinerarios-horarios-sincronizados-jueves-santo-2026_0_2006279015.html` },
  { dia: "Madrugada del Viernes Santo", url: `${ORIGIN}/semanasanta/itinerarios-horarios-sincronizados-madrugada-viernes-santo-20206_0_2006286242.html` },
  { dia: "Viernes Santo", url: `${ORIGIN}/semanasanta/itinerarios-horarios-sincronizados-viernes-santo-2026_0_2006288365.html` },
  { dia: "Sábado Santo", url: `${ORIGIN}/semanasanta/itinerarios-horarios-sincronizados-sabado-santo-2026_0_2006291335.html` },
];

// El Domingo de Resurrección solo tiene una hermandad y la guía enlaza
// directamente su ficha (no hay página de jornada con enlaces).
const EXTRA_ARTICLES = [
  `${ORIGIN}/semanasanta/horario-itinerario-detalles-hermandad-resucitado-jerez-2026_0_2006294592.html`,
];

const OUT_DIR = path.join("public", "kml", "jerez-2026");
const DATA_FILE = path.join("scripts", "data", "ddj-mapas-2026.json");
const CACHE_DIR = path.join(".tmp", "ddj-cache");
const FORCE = process.argv.includes("--force");
const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function fetchText(url, cacheName) {
  const cacheFile = path.join(CACHE_DIR, `${cacheName}.html`);
  if (!FORCE) {
    try {
      return await readFile(cacheFile, "utf8");
    } catch {
      /* sin caché */
    }
  }
  let lastError;
  for (let attempt = 1; attempt <= 2; attempt += 1) {
    try {
      const res = await fetch(url, {
        headers: { "user-agent": UA, "accept-language": "es-ES,es;q=0.9" },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const html = await res.text();
      await writeFile(cacheFile, html, "utf8");
      await sleep(600);
      return html;
    } catch (error) {
      lastError = error;
      await sleep(1500 * attempt);
    }
  }
  throw new Error(`No se pudo descargar ${url}: ${lastError?.message}`);
}

const ENTITIES = {
  "&quot;": '"',
  "&#039;": "'",
  "&#39;": "'",
  "&#x27;": "'",
  "&apos;": "'",
  "&lt;": "<",
  "&gt;": ">",
  "&nbsp;": " ",
  "&amp;": "&",
};

function decodeEntities(text) {
  return text.replace(/&(?:quot|#0?39|#x27|apos|lt|gt|nbsp|amp);/g, (entity) => ENTITIES[entity] ?? entity);
}

function stripTags(text) {
  return decodeEntities(String(text ?? ""))
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function escapeXml(text) {
  return String(text ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function cdata(text) {
  return `<![CDATA[${String(text ?? "").replace(/]]>/g, "]]]]><![CDATA[>")}]]>`;
}

/** Devuelve el HTML interno de todos los embeds de la ficha. */
function extractEmbedHtml(pageHtml) {
  const embeds = [];
  const re = /nx-body-embed\s+:element="([\s\S]*?)"\s*>\s*<\/nx-body-embed>/g;
  let match;
  while ((match = re.exec(pageHtml))) {
    try {
      const payload = JSON.parse(decodeEntities(match[1]));
      if (typeof payload?.html === "string") embeds.push(payload.html);
    } catch (error) {
      console.warn(`  ! embed no parseable: ${error.message}`);
    }
  }
  return embeds;
}

/** Extrae arrays de coordenadas tipo [[lat,lon],...] asociados a una variable. */
function extractRoutes(js) {
  const routes = [];
  const re =
    /(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(\[\s*\[\s*-?\d+(?:\.\d+)?\s*,\s*-?\d+(?:\.\d+)?\s*\]\s*(?:,\s*\[\s*-?\d+(?:\.\d+)?\s*,\s*-?\d+(?:\.\d+)?\s*\]\s*)*\])/g;
  let match;
  while ((match = re.exec(js))) {
    const name = match[1];
    let coords;
    try {
      coords = JSON.parse(match[2]);
    } catch {
      continue;
    }
    if (!Array.isArray(coords) || coords.length < 2) continue;
    if (!coords.every((pair) => Array.isArray(pair) && pair.length === 2 && pair.every(Number.isFinite))) continue;

    const polyRe = new RegExp(`L\\.polyline\\(\\s*${name.replace(/[$]/g, "\\$")}\\s*,\\s*\\{([^}]*)\\}`);
    const poly = js.match(polyRe)?.[1] ?? "";
    const color = poly.match(/#[0-9a-fA-F]{3,8}/)?.[0] ?? null;
    const dashed = /dashArray/i.test(poly);
    routes.push({ variable: name, coords, color, dashed });
  }
  return routes;
}

/** Recorre un array literal JS y devuelve el texto de cada objeto {...}. */
function extractObjectLiterals(js, variableName) {
  const startMatch = new RegExp(`(?:const|let|var)\\s+${variableName}\\s*=\\s*\\[`).exec(js);
  if (!startMatch) return [];
  let index = startMatch.index + startMatch[0].length - 1;
  const start = index;
  let depth = 0;
  let quote = null;
  let escaped = false;
  for (; index < js.length; index += 1) {
    const char = js[index];
    if (quote) {
      if (escaped) escaped = false;
      else if (char === "\\") escaped = true;
      else if (char === quote) quote = null;
      continue;
    }
    if (char === '"' || char === "'" || char === "`") {
      quote = char;
      continue;
    }
    if (char === "[") depth += 1;
    else if (char === "]") {
      depth -= 1;
      if (depth === 0) {
        index += 1;
        break;
      }
    }
  }
  const arrayText = js.slice(start, index);
  const objects = [];
  let objStart = -1;
  depth = 0;
  quote = null;
  escaped = false;
  for (let i = 0; i < arrayText.length; i += 1) {
    const char = arrayText[i];
    if (quote) {
      if (escaped) escaped = false;
      else if (char === "\\") escaped = true;
      else if (char === quote) quote = null;
      continue;
    }
    if (char === '"' || char === "'" || char === "`") {
      quote = char;
      continue;
    }
    if (char === "{") {
      if (depth === 0) objStart = i;
      depth += 1;
    } else if (char === "}") {
      depth -= 1;
      if (depth === 0 && objStart >= 0) {
        objects.push(arrayText.slice(objStart, i + 1));
        objStart = -1;
      }
    }
  }
  return objects;
}

function objectField(objectText, key) {
  const re = new RegExp(
    `(?:^|[,{\\s])["']?${key}["']?\\s*:\\s*(?:"((?:[^"\\\\]|\\\\.)*)"|'((?:[^'\\\\]|\\\\.)*)'|(-?\\d+(?:\\.\\d+)?))`,
  );
  const match = objectText.match(re);
  if (!match) return undefined;
  const raw = match[1] ?? match[2];
  if (raw !== undefined) {
    return raw.replace(/\\"/g, '"').replace(/\\'/g, "'").replace(/\\\\/g, "\\");
  }
  return Number(match[3]);
}

function extractPoints(js, variableName, { isPoi = false } = {}) {
  return extractObjectLiterals(js, variableName)
    .map((objectText) => {
      const lat = objectField(objectText, "lat");
      const lon = objectField(objectText, "lon");
      if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
      return {
        name:
          objectField(objectText, "n") ??
          objectField(objectText, "nombre") ??
          objectField(objectText, "name") ??
          (isPoi ? "Punto de interés" : "Hito"),
        cruzGuia: objectField(objectText, "cg") ?? objectField(objectText, "cruz") ?? null,
        ultimoPaso: objectField(objectText, "up") ?? objectField(objectText, "ultimo") ?? null,
        clase: objectField(objectText, "clase") ?? null,
        lat,
        lon,
      };
    })
    .filter(Boolean);
}

function segmentLabel(variable, color) {
  const name = variable.toLowerCase();
  if (/ida/.test(name)) return "Ida";
  if (/^(r?co|carrera)/.test(name)) return "Carrera Oficial";
  if (/vuelta|regreso/.test(name)) return "Vuelta";
  if (color === "#a52714") return "Carrera Oficial";
  if (color === "#f57c00") return "Vuelta";
  if (color === "#0097a7") return "Ida";
  return "Recorrido";
}

function distanceMeters([lat1, lon1], [lat2, lon2]) {
  const toRad = (degrees) => (degrees * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.sqrt(a));
}

/**
 * Algunas fichas publican la vuelta en sentido inverso (del templo a la
 * Catedral). Orienta cada tramo para que ida → carrera → vuelta encadenen.
 */
function orientSegments(segments) {
  const ida = segments.find((segment) => segment.label === "Ida");
  const co = segments.find((segment) => segment.label === "Carrera Oficial");
  const vuelta = segments.find((segment) => segment.label === "Vuelta");

  if (ida && co) {
    const endsAtCo = distanceMeters(ida.coords.at(-1), co.coords[0]);
    const startsAtCo = distanceMeters(ida.coords[0], co.coords[0]);
    if (startsAtCo < endsAtCo) ida.coords.reverse();
  }

  if (vuelta) {
    const anchor = co ? co.coords.at(-1) : ida?.coords.at(-1);
    if (anchor) {
      const startsAtAnchor = distanceMeters(vuelta.coords[0], anchor);
      const endsAtAnchor = distanceMeters(vuelta.coords.at(-1), anchor);
      if (endsAtAnchor < startsAtAnchor) vuelta.coords.reverse();
    }
  }
}

function cacheKeyFromUrl(url) {
  return url
    .replace(/\.amp\.html.*$/, "")
    .replace(/\?.*$/, "")
    .split("/")
    .pop()
    .replace(/\.html$/, "");
}

function slugFromUrl(url) {
  const slug = url
    .replace(/\.amp\.html.*$/, "")
    .replace(/\?.*$/, "")
    .split("/")
    .pop()
    .replace(/\.html$/, "")
    .replace(/_0_\d+$/, "")
    .replace(/^horario-itinerario-detalles-hermandad-/, "")
    .replace(/^horario-itinerario-detalles-agrupacion-parroquial-/, "")
    .replace(/-jerez-2026$/, "")
    .replace(/-2026$/, "");
  return slug;
}

// Nombres para fichas que no están en el dataset de la app.
const NAME_OVERRIDES = {
  "humildad-barbadillo": "Humildad de Barbadillo",
  "cautivo-portal": "Jesús Cautivo de El Portal",
};

function cleanName(title, buttonText) {
  let fromButton = stripTags(buttonText ?? "")
    .replace(/^Ver mapa\s*/i, "")
    .trim();
  // "del Amor" -> "El Amor", "de las Angustias" -> "Las Angustias", "de Santiago" -> "Santiago".
  fromButton = fromButton
    .replace(/^del\s+/i, "El ")
    .replace(/^de\s+la\s+/i, "La ")
    .replace(/^de\s+las\s+/i, "Las ")
    .replace(/^de\s+los\s+/i, "Los ")
    .replace(/^de\s+/i, "");
  if (fromButton) return fromButton;

  const fromTitle = stripTags(title ?? "")
    .replace(/^Horario,?\s*/i, "")
    .replace(/^itinerario y detalles (de|del|de la|de las|de los)\s*/i, "")
    .replace(/\s+(de|del) Jerez.*$/i, "")
    .trim();
  return fromTitle || "Hermandad";
}

/** Nombre oficial ("Nombre completo") que la ficha incluye en su articleBody. */
function officialNameFromPage(pageHtml) {
  const scripts = pageHtml.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g);
  for (const [, raw] of scripts) {
    try {
      const data = JSON.parse(raw);
      const nodes = Array.isArray(data) ? data : (data["@graph"] ?? [data]);
      const article = nodes.find((node) => typeof node?.articleBody === "string");
      const body = article?.articleBody ?? "";
      const match = body.match(/Nombre completo\s+([\s\S]+?)\s+Templo\s/);
      if (match) return match[1].replace(/\s+/g, " ").trim();
    } catch {
      /* JSON-LD no parseable */
    }
  }
  return "";
}

const NAME_STOPWORDS = new Set(
  (
    "hermandad cofradia cofradía archicofradia archicofradía sacramental nazarenos real venerable antigua " +
    "ilustre ilustrisima ilustrísima fervorosa piadosa pontificia primitiva hospitalaria serafica seráfica " +
    "franciscana castrense hospitalaria lasaliana salesiana agustina carmelitana trinitaria mercedaria " +
    "nuestra nuestro senor señor santisimo santísimo santa santo san de del la las los el y en su con " +
    "maria maría jesucristo jesus jesús dios apostol apóstol"
  ).split(/\s+/),
);

function nameTokens(text) {
  return new Set(
    String(text ?? "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .split(" ")
      .filter((token) => token.length > 2 && !NAME_STOPWORDS.has(token)),
  );
}

function nameSimilarity(a, b) {
  const left = nameTokens(a);
  const right = nameTokens(b);
  if (!left.size || !right.size) return 0;
  let intersection = 0;
  for (const token of left) if (right.has(token)) intersection += 1;
  return intersection / Math.max(left.size, right.size);
}

/** Nombres cortos ya usados por la app (src/lib/data/cofradias.ts). */
async function loadRepoCofradias() {
  const source = await readFile(path.join("src", "lib", "data", "cofradias.ts"), "utf8");
  const re = /"slug":"([^"]+)","nombre":"([^"]+)","nombreCorto":"([^"]+)"/g;
  const result = [];
  let match;
  while ((match = re.exec(source))) {
    result.push({ slug: match[1], nombre: match[2], nombreCorto: match[3] });
  }
  if (result.length === 0) {
    console.warn("  ! no se pudo leer el catálogo de src/lib/data/cofradias.ts");
  }
  return result;
}

function parseArticle(pageHtml, url, dia) {
  const title = pageHtml.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1] ?? pageHtml.match(/<title>([\s\S]*?)<\/title>/)?.[1] ?? "";
  const slug = slugFromUrl(url);
  const embeds = extractEmbedHtml(pageHtml);
  let best = null;
  for (const embed of embeds) {
    const routes = extractRoutes(embed);
    if (routes.length === 0) continue;
    const hitos = extractPoints(embed, "hitos");
    const pois = [
      ...extractPoints(embed, "pois", { isPoi: true }),
      ...extractPoints(embed, "interes", { isPoi: true }),
      ...extractPoints(embed, "puntosInteres", { isPoi: true }),
      ...extractPoints(embed, "puntos", { isPoi: true }),
    ].filter(
      (poi, index, all) =>
        all.findIndex((other) => other.name === poi.name && other.lat === poi.lat && other.lon === poi.lon) ===
        index,
    );
    if (!best || routes.length > best.routes.length) best = { embed, routes, hitos, pois };
  }
  if (!best) return null;

  // Nombre popular: botón "Ver mapa ..." del embed del mapa.
  const buttonText = best.embed.match(/Ver mapa[^<]*/)?.[0] ?? "";
  const mapId = best.embed.match(/id="seccion-([a-z0-9-]+)"/)?.[1] ?? null;

  const segments = best.routes.map((route) => ({
    label: segmentLabel(route.variable, route.color),
    variable: route.variable,
    color: route.color,
    dashed: route.dashed,
    coords: route.coords,
  }));
  const order = { Ida: 0, "Carrera Oficial": 1, Vuelta: 2, Recorrido: 3 };
  segments.sort((a, b) => (order[a.label] ?? 9) - (order[b.label] ?? 9));
  orientSegments(segments);

  return {
    slug,
    articleSlug: slug,
    dia,
    url,
    title: stripTags(title),
    name: cleanName(title, buttonText),
    officialName: officialNameFromPage(pageHtml),
    mapId,
    segments,
    hitos: best.hitos,
    pois: best.pois,
  };
}

function collectArticleUrls(dayHtml) {
  const urls = new Set();
  const re = /https:\/\/www\.diariodejerez\.es\/semanasanta\/([a-z0-9-]+)_0_\d+\.html/g;
  let match;
  while ((match = re.exec(dayHtml))) {
    // Solo fichas de cofradía/agrupación, no noticias que mencionan hermandades.
    if (/^horario-itinerario-detalles-(hermandad|agrupacion-parroquial)-/.test(match[1])) {
      urls.add(match[0]);
    }
  }
  return [...urls];
}

const STYLE_COLORS = {
  Ida: "ffa79700",
  "Carrera Oficial": "ff1427a5",
  Vuelta: "ff007cf5",
  Recorrido: "ffa79700",
};

function stylesXml() {
  const lineStyles = Object.entries(STYLE_COLORS)
    .map(([label, color]) => {
      const id = label.toLowerCase().replace(/\s+/g, "-");
      const width = label === "Carrera Oficial" ? 5 : 4;
      return `    <Style id="${id}">
      <LineStyle><color>${color}</color><width>${width}</width></LineStyle>
    </Style>`;
    })
    .join("\n");
  return `${lineStyles}
    <Style id="hito">
      <IconStyle><color>ff1a1aa5</color><scale>0.9</scale>
        <Icon><href>https://maps.google.com/mapfiles/kml/paddle/red-circle.png</href></Icon>
      </IconStyle>
      <LabelStyle><scale>0.8</scale></LabelStyle>
    </Style>
    <Style id="poi">
      <IconStyle><color>ffc0c0c0</color><scale>0.6</scale>
        <Icon><href>https://maps.google.com/mapfiles/kml/shapes/placemark_circle.png</href></Icon>
      </IconStyle>
    </Style>`;
}

function folderXml(cofradia, { withFolder = true } = {}) {
  const parts = [];
  for (const segment of cofradia.segments) {
    const id = segment.label.toLowerCase().replace(/\s+/g, "-");
    const coordinates = segment.coords.map(([lat, lon]) => `${lon},${lat},0`).join(" ");
    parts.push(`      <Placemark>
        <name>${escapeXml(segment.label)}</name>
        <description>${cdata(`${cofradia.name} · ${segment.label} (${segment.coords.length} puntos)`)}</description>
        <styleUrl>#${id}</styleUrl>
        <LineString>
          <tessellate>1</tessellate>
          <coordinates>${coordinates}</coordinates>
        </LineString>
      </Placemark>`);
  }

  for (const hito of cofradia.hitos) {
    const detail = [
      hito.cruzGuia && hito.cruzGuia !== "---" ? `Cruz de Guía: ${hito.cruzGuia}` : null,
      hito.ultimoPaso && hito.ultimoPaso !== "---" ? `Último paso: ${hito.ultimoPaso}` : null,
    ]
      .filter(Boolean)
      .join("\n");
    parts.push(`      <Placemark>
        <name>${escapeXml(hito.name)}</name>
        <description>${cdata(detail || hito.name)}</description>
        <styleUrl>#hito</styleUrl>
        <Point><coordinates>${hito.lon},${hito.lat},0</coordinates></Point>
      </Placemark>`);
  }

  for (const poi of cofradia.pois) {
    parts.push(`      <Placemark>
        <name>${escapeXml(poi.name)}</name>
        <description>${cdata("Punto de interés")}</description>
        <styleUrl>#poi</styleUrl>
        <Point><coordinates>${poi.lon},${poi.lat},0</coordinates></Point>
      </Placemark>`);
  }

  const body = parts.join("\n");
  if (!withFolder) return body;
  return `    <Folder>
      <name>${escapeXml(cofradia.name)}</name>
      <description>${cdata(`${cofradia.dia}\n${cofradia.title}\nFuente: ${cofradia.url}`)}</description>
${body}
    </Folder>`;
}

function documentXml(name, description, folders) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2" xmlns:gx="http://www.google.com/kml/ext/2.2">
  <Document>
    <name>${escapeXml(name)}</name>
    <description>${cdata(description)}</description>
${stylesXml()}
${folders.join("\n")}
  </Document>
</kml>
`;
}

async function main() {
  await mkdir(CACHE_DIR, { recursive: true });
  await mkdir(OUT_DIR, { recursive: true });

  const articles = new Map();
  for (const day of DAY_PAGES) {
    process.stdout.write(`· ${day.dia}: `);
    const html = await fetchText(day.url, `jornada-${slugFromUrl(day.url)}`);
    const urls = collectArticleUrls(html);
    for (const url of urls) {
      if (!articles.has(url)) articles.set(url, { dia: day.dia });
    }
    console.log(`${urls.length} fichas`);
  }
  for (const url of EXTRA_ARTICLES) {
    if (!articles.has(url)) articles.set(url, { dia: "Domingo de Resurrección" });
  }

  console.log(`\nFichas descubiertas: ${articles.size}\n`);

  const cofradias = [];
  const failed = [];
  let index = 0;
  for (const [url, meta] of articles) {
    index += 1;
    const slug = slugFromUrl(url);
    process.stdout.write(`  [${String(index).padStart(2, "0")}/${articles.size}] ${slug} … `);
    try {
      const html = await fetchText(url, cacheKeyFromUrl(url));
      const parsed = parseArticle(html, url, meta.dia);
      if (!parsed) {
        failed.push({ slug, url, reason: "sin rutas en el embed" });
        console.log("sin mapa");
        continue;
      }
      cofradias.push(parsed);
      const points = parsed.segments.reduce((acc, segment) => acc + segment.coords.length, 0);
      console.log(
        `${parsed.segments.length} tramo(s), ${points} pts, ${parsed.hitos.length} hitos, ${parsed.pois.length} POIs`,
      );
    } catch (error) {
      failed.push({ slug, url, reason: error.message });
      console.log(`ERROR: ${error.message}`);
    }
  }

  cofradias.sort((a, b) => a.name.localeCompare(b.name, "es"));

  // Alinea nombre y slug con los de la app cuando el nombre oficial coincide.
  const repoCofradias = await loadRepoCofradias();
  for (const cofradia of cofradias) {
    let best = null;
    for (const candidate of repoCofradias) {
      const score = nameSimilarity(cofradia.officialName, candidate.nombre);
      if (!best || score > best.score) best = { ...candidate, score };
    }
    cofradia.matchScore = best ? Number(best.score.toFixed(3)) : 0;
    if (best && best.score >= 0.55) {
      cofradia.name = best.nombreCorto;
      cofradia.slug = best.slug;
      cofradia.repoSlug = best.slug;
      if (best.score < 0.8) {
        console.log(`  · emparejado ${cofradia.articleSlug} → ${best.nombreCorto} (${cofradia.matchScore})`);
      }
    } else {
      cofradia.name = NAME_OVERRIDES[cofradia.articleSlug] ?? cofradia.name;
      console.log(`  ! sin emparejar ${cofradia.articleSlug} (${cofradia.matchScore}): ${cofradia.officialName}`);
    }
  }

  console.log(`\nGenerando KML en ${OUT_DIR} …`);
  for (const file of await readdir(OUT_DIR).catch(() => [])) {
    if (file.endsWith(".kml")) await unlink(path.join(OUT_DIR, file));
  }
  for (const cofradia of cofradias) {
    const kml = documentXml(
      `${cofradia.name} · Semana Santa Jerez 2026`,
      `${cofradia.dia}\n${cofradia.title}\n\nFuente: Diario de Jerez\n${cofradia.url}`,
      [folderXml(cofradia, { withFolder: false })],
    );
    await writeFile(path.join(OUT_DIR, `${cofradia.slug}.kml`), kml, "utf8");
  }

  const combined = documentXml(
    "Semana Santa de Jerez 2026 · itinerarios",
    `Itinerarios de las cofradías de Jerez de la Frontera publicados por Diario de Jerez.\n` +
      `Generado el ${new Date().toISOString().slice(0, 10)} desde ${ORIGIN}/semanasanta/.\n` +
      `Colores: azul = ida, rojo = carrera oficial, naranja = vuelta.`,
    cofradias.map((cofradia) => folderXml(cofradia)),
  );
  await writeFile(path.join(OUT_DIR, "cofradias-jerez-2026.kml"), combined, "utf8");

  await writeFile(
    DATA_FILE,
    JSON.stringify(
      {
        source: `${ORIGIN}/semanasanta/`,
        generatedAt: new Date().toISOString(),
        total: cofradias.length,
        cofradias,
        failed,
      },
      null,
      2,
    ),
    "utf8",
  );

  console.log(`\n✔ ${cofradias.length} KML individuales + cofradias-jerez-2026.kml`);
  console.log(`✔ Datos: ${DATA_FILE}`);
  if (failed.length) {
    console.log(`\n⚠ ${failed.length} ficha(s) sin KML:`);
    for (const item of failed) console.log(`  - ${item.slug}: ${item.reason}`);
  }
  const byDay = new Map();
  for (const cofradia of cofradias) byDay.set(cofradia.dia, (byDay.get(cofradia.dia) ?? 0) + 1);
  console.log("\nPor jornada:");
  for (const [dia, count] of byDay) console.log(`  ${dia}: ${count}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
