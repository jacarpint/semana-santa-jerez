import { describe, expect, it } from "vitest";
import { GUIAS_VISITANTE } from "../i18n/guia-visitante";

describe("guías para visitantes", () => {
  for (const [locale, guia] of Object.entries(GUIAS_VISITANTE)) {
    it(`${locale} tiene contenido completo y enlaces internos`, () => {
      expect(guia.lang).toBe(locale);
      expect(guia.titulo.length).toBeGreaterThan(10);
      expect(guia.intro.length).toBeGreaterThan(80);
      expect(guia.fechas.length).toBeGreaterThan(10);
      expect(guia.bloques.length).toBeGreaterThanOrEqual(6);
      expect(guia.enlaces.length).toBeGreaterThanOrEqual(4);

      for (const bloque of guia.bloques) {
        expect(bloque.titulo.length).toBeGreaterThan(3);
        expect(bloque.texto.length).toBeGreaterThan(60);
      }
      for (const enlace of guia.enlaces) {
        expect(enlace.href.startsWith("/")).toBe(true);
        expect(enlace.label.length).toBeGreaterThan(3);
      }
      expect(guia.aviso.length).toBeGreaterThan(40);
    });
  }

  it("inglés y francés tienen títulos distintos", () => {
    expect(GUIAS_VISITANTE.en.titulo).not.toBe(GUIAS_VISITANTE.fr.titulo);
  });
});
