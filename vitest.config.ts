import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
    // Hilos en lugar de procesos: compatible con entornos con sandbox estricto.
    pool: "threads",
  },
});
