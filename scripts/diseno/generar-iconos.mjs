/**
 * Genera los iconos PNG de la PWA, el apple-touch-icon y la imagen Open Graph
 * a partir de `public/icon.svg`. Reproducible con `npm run iconos`.
 */
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const ICONO = path.join(ROOT, "public", "icon.svg");
const SALIDA = path.join(ROOT, "public", "icons");

const svg = await fs.readFile(ICONO);
await fs.mkdir(SALIDA, { recursive: true });

async function icono(size, destino) {
  await sharp(svg, { density: 384 }).resize(size, size).png().toFile(destino);
}

await icono(192, path.join(SALIDA, "icon-192.png"));
await icono(512, path.join(SALIDA, "icon-512.png"));
await icono(180, path.join(ROOT, "public", "apple-touch-icon.png"));

// Maskable: fondo completo (sin esquinas transparentes) e icono al ~80 % para
// que la máscara circular de Android no corte el escudo.
const interior = await sharp(svg, { density: 384 }).resize(410, 410).png().toBuffer();
await sharp({
  create: { width: 512, height: 512, channels: 4, background: { r: 27, g: 16, b: 48, alpha: 1 } },
})
  .composite([{ input: interior, gravity: "center" }])
  .png()
  .toFile(path.join(SALIDA, "icon-maskable-512.png"));

const fondo = `
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
  <defs>
    <linearGradient id="fondo" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#1b1030"/>
      <stop offset="0.55" stop-color="#0f0d18"/>
      <stop offset="1" stop-color="#07040d"/>
    </linearGradient>
    <radialGradient id="brillo" cx="0.88" cy="0.1" r="0.7">
      <stop offset="0" stop-color="#d4af37" stop-opacity="0.22"/>
      <stop offset="1" stop-color="#d4af37" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#fondo)"/>
  <rect width="1200" height="630" fill="url(#brillo)"/>
  <text x="80" y="236" font-family="Liberation Serif, DejaVu Serif, Georgia, serif" font-size="66" fill="#faf5ec">Carrera Oficial</text>
  <text x="82" y="310" font-family="Liberation Sans, DejaVu Sans, Helvetica, sans-serif" font-size="34" fill="#e7c983">Semana Santa de Jerez · 2027</text>
  <text x="82" y="382" font-family="Liberation Sans, DejaVu Sans, Helvetica, sans-serif" font-size="24" fill="#cfc6bb">Horarios, mapa en vivo y rutas sin cortes</text>
  <rect x="82" y="432" width="360" height="3" fill="#d4af37" opacity="0.85"/>
  <text x="82" y="510" font-family="Liberation Sans, DejaVu Sans, Helvetica, sans-serif" font-size="19" fill="#a99f95">Datos de 2026 aplicados a 2027 · Vista previa, no oficial</text>
</svg>`;

const logo = await sharp(svg, { density: 384 }).resize(300, 300).png().toBuffer();
await sharp(Buffer.from(fondo))
  .composite([{ input: logo, left: 840, top: 165 }])
  .png()
  .toFile(path.join(ROOT, "public", "og.png"));

console.log("Iconos y og.png generados.");
