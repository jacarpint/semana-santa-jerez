/**
 * Build para Vercel Hobby.
 *
 * El plan gratuito limita el despliegue a 12 Serverless Functions y Next.js
 * crea una por página dinámica y por `route.ts`. La API ya vive en un único
 * catch-all; aquí se retira el panel de administración del despliegue, porque
 * depende de PGlite (filesystem persistente) y no tiene sentido en serverless.
 *
 * Las carpetas se mueven a un directorio temporal fuera del repositorio y se
 * restauran siempre, aunque el build falle.
 */

import { execFileSync } from "node:child_process";
import fs from "node:fs/promises";
import path from "node:path";

const raiz = process.cwd();
const PIEZAS = ["src/app/admin", "src/components/admin"];

// Debe estar en el mismo sistema de ficheros que el repo para que `rename` sea
// atómico (en Vercel /tmp puede ser otro dispositivo).
const refugio = path.join(raiz, ".vercel-fuera");

async function retirar() {
  await fs.rm(refugio, { recursive: true, force: true });
  for (const pieza of PIEZAS) {
    const origen = path.join(raiz, pieza);
    const destino = path.join(refugio, pieza);
    try {
      await fs.access(origen);
    } catch {
      continue;
    }
    await fs.mkdir(path.dirname(destino), { recursive: true });
    await fs.rename(origen, destino);
    console.log(`· fuera del build: ${pieza}`);
  }
}

async function restaurar() {
  for (const pieza of PIEZAS) {
    const origen = path.join(refugio, pieza);
    const destino = path.join(raiz, pieza);
    try {
      await fs.access(origen);
    } catch {
      continue;
    }
    await fs.mkdir(path.dirname(destino), { recursive: true });
    await fs.rename(origen, destino);
    console.log(`· restaurado: ${pieza}`);
  }
  await fs.rm(refugio, { recursive: true, force: true });
}

let codigo = 0;
try {
  await retirar();
  console.log("· next build sin panel de administración");
  execFileSync(process.execPath, ["node_modules/next/dist/bin/next", "build"], {
    stdio: "inherit",
    env: { ...process.env, VERCEL: "1" },
  });
} catch (error) {
  codigo = typeof error?.status === "number" ? error.status : 1;
  console.error(error?.message ?? error);
} finally {
  await restaurar();
}
process.exit(codigo);
