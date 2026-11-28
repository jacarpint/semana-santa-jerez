/**
 * Codemod del rediseño «Noche de cirios editorial».
 *
 * Sube el suelo de legibilidad de forma mecánica y reproducible:
 *  - tamaños de 9-12 px pasan a 12-13 px;
 *  - textos secundarios con opacidad muy baja ganan contraste;
 *  - el oro atenuado pasa a oro casi sólido.
 *
 * Solo toca ficheros .tsx de src/app y src/components. No cambia lógica.
 */
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const DIRS = ["src/app", "src/components"];

const REPLACEMENTS = [
  [/text-\[0\.5rem\]/g, "text-[0.75rem]"],
  [/text-\[0\.5625rem\]/g, "text-[0.75rem]"],
  [/text-\[0\.625rem\]/g, "text-[0.75rem]"],
  [/text-\[0\.6875rem\]/g, "text-[0.8125rem]"],
  [/\btext-xs\b/g, "text-[0.8125rem]"],
  [/text-cream\/30\b/g, "text-cream/65"],
  [/text-cream\/35\b/g, "text-cream/70"],
  [/text-cream\/40\b/g, "text-cream/70"],
  [/text-cream\/45\b/g, "text-cream/75"],
  [/text-cream\/50\b/g, "text-cream/80"],
  [/text-cream\/55\b/g, "text-cream/80"],
  [/text-cream\/60\b/g, "text-cream/85"],
  [/text-cream\/65\b/g, "text-cream/85"],
  [/text-cream\/70\b/g, "text-cream/90"],
  [/text-cream\/75\b/g, "text-cream/90"],
  [/text-gold-300\/60\b/g, "text-gold-300/90"],
  [/text-gold-300\/70\b/g, "text-gold-300/90"],
  [/text-gold-300\/80\b/g, "text-gold-300/95"],
  [/text-gold-300\/85\b/g, "text-gold-300/95"],
  [/text-gold-200\/80\b/g, "text-gold-200"],
  [/text-gold-100\b/g, "text-gold-100"],
];

async function* tsxFiles(dir) {
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* tsxFiles(path);
    else if (entry.name.endsWith(".tsx")) yield path;
  }
}

let files = 0;
let changes = 0;
for (const dir of DIRS) {
  for await (const path of tsxFiles(join(ROOT, dir))) {
    const before = await readFile(path, "utf8");
    let after = before;
    for (const [pattern, replacement] of REPLACEMENTS) {
      after = after.replace(pattern, replacement);
    }
    if (after !== before) {
      await writeFile(path, after, "utf8");
      files += 1;
      changes += (before.match(/text-(?:cream|gold)[^\s"'`]*/g) ?? []).length;
      console.log(relative(ROOT, path));
    }
  }
}
console.log(`\n${files} ficheros actualizados (${changes} referencias de texto revisadas).`);
