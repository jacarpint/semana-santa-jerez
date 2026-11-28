import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { PWA_CACHE } from "../pwa";

/**
 * La caché del service worker y la que usa el plan para guardar fichas deben
 * ser la misma: el worker borra en `activate` cualquier caché con otro nombre,
 * así que un desajuste deja "Mi plan" sin funcionamiento offline sin avisar.
 */
describe("caché PWA", () => {
  it("el service worker usa la misma versión que la app", () => {
    const sw = readFileSync(resolve(process.cwd(), "public/sw.js"), "utf8");
    const version = sw.match(/searchParams\.get\("v"\) \|\| "([^"]+)"/)?.[1];
    expect(version).toBeTruthy();
    expect(PWA_CACHE).toBe(`carrera-oficial-${version}`);
  });

  it("el service worker no cachea el panel de administración", () => {
    const sw = readFileSync(resolve(process.cwd(), "public/sw.js"), "utf8");
    expect(sw).toMatch(/pathname === "\/admin"/);
  });

  it("no toma el control solo: espera a que el usuario acepte la actualización", () => {
    const sw = readFileSync(resolve(process.cwd(), "public/sw.js"), "utf8");
    expect(sw).toMatch(/type === "SKIP_WAITING"/);
    const install = sw.slice(sw.indexOf('addEventListener("install"'), sw.indexOf('addEventListener("activate"'));
    expect(install).not.toMatch(/skipWaiting\(\)/);
  });

  it("no guarda respuestas fallidas de /api/mapa", () => {
    const sw = readFileSync(resolve(process.cwd(), "public/sw.js"), "utf8");
    const bloque = sw.slice(sw.indexOf('=== "/api/mapa"'), sw.indexOf('=== "/api/configuracion"'));
    expect(bloque).toMatch(/response\.ok/);
    expect(bloque).toMatch(/cached \|\| Response\.error\(\)/);
  });
});
