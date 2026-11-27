import { describe, expect, it } from "vitest";
import { reporteSchema } from "../data/reportes";
import { permitir, reiniciarLimites } from "../rate-limit";
import { TIPOS_REPORTE } from "../reportes";

describe("avisos ciudadanos", () => {
  it("acepta un aviso con punto del mapa", () => {
    const resultado = reporteSchema.safeParse({
      tipo: "corte",
      descripcion: "Calle cortada y no dejan pasar hacia la plaza",
      puntoId: "p-arenal",
    });
    expect(resultado.success).toBe(true);
  });

  it("acepta coordenadas si no hay punto", () => {
    const resultado = reporteSchema.safeParse({
      tipo: "incidencia",
      descripcion: "Hay un obstáculo en la acera y no se puede pasar",
      lat: 36.685,
      lon: -6.126,
    });
    expect(resultado.success).toBe(true);
  });

  it("exige descripción suficiente y ubicación", () => {
    expect(
      reporteSchema.safeParse({ tipo: "corte", descripcion: "corto", puntoId: "p-arenal" })
        .success,
    ).toBe(false);
    expect(
      reporteSchema.safeParse({
        tipo: "corte",
        descripcion: "Una descripción suficientemente larga",
      }).success,
    ).toBe(false);
  });

  it("rechaza tipos desconocidos", () => {
    expect(
      reporteSchema.safeParse({
        tipo: "otro",
        descripcion: "Una descripción suficientemente larga",
        puntoId: "p-arenal",
      }).success,
    ).toBe(false);
  });

  it("tiene etiquetas para todos los tipos", () => {
    expect(Object.keys(TIPOS_REPORTE)).toEqual([
      "corte",
      "incidencia",
      "aglomeracion",
      "paso",
    ]);
    for (const info of Object.values(TIPOS_REPORTE)) {
      expect(info.nombre.length).toBeGreaterThan(3);
      expect(info.descripcion.length).toBeGreaterThan(10);
    }
  });

  it("limita los avisos por IP", () => {
    reiniciarLimites();
    for (let i = 0; i < 5; i++) expect(permitir("test-ip", 5, 60_000, 1000)).toBe(true);
    expect(permitir("test-ip", 5, 60_000, 1000)).toBe(false);
    expect(permitir("otra-ip", 5, 60_000, 1000)).toBe(true);
  });

  it("reinicia el cubo al pasar la ventana", () => {
    reiniciarLimites();
    expect(permitir("ventana", 1, 100, 1000)).toBe(true);
    expect(permitir("ventana", 1, 100, 1050)).toBe(false);
    expect(permitir("ventana", 1, 100, 1200)).toBe(true);
  });
});
