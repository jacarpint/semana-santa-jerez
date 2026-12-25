// La app se sirve con TZ=Europe/Madrid (ver Dockerfile). Los tests deben
// interpretar las horas de pared igual que producción; si no, el cambio de
// hora del 28-mar-2027 pasa desapercibido.
process.env.TZ = "Europe/Madrid";

import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const root = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(root, "src"),
    },
  },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts", "scripts/**/*.test.ts"],
    // Hilos en lugar de procesos: compatible con entornos con sandbox estricto.
    pool: "threads",
    // PGlite tarda más de 5 s en arrancar cuando se lanzan 53 workers a la vez
    // en una máquina modesta. Menos workers y timeouts realistas evitan
    // fallos falsos por tiempo en `npm test`.
    maxWorkers: 2,
    testTimeout: 30_000,
    hookTimeout: 30_000,
  },
});
