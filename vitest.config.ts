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
    include: ["src/**/*.test.ts"],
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
