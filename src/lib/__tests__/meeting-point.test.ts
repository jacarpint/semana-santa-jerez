import { describe, expect, it } from "vitest";
import {
  MAX_ETIQUETA,
  codificarPuntoEncuentro,
  codigoDeEncuentroEnUrl,
  decodificarPuntoEncuentro,
  enlacePuntoEncuentro,
  horaDeEncuentroValida,
  leerPuntoDeUrl,
  urlSinPuntoEncuentro,
  type PuntoEncuentro,
} from "../meeting-point";

/** Código "a mano" para probar versiones y formas que el codec no genera. */
function codigoManual(forma: Record<string, unknown>): string {
  return Buffer.from(JSON.stringify(forma), "utf8").toString("base64url");
}

const PUNTO: PuntoEncuentro = {
  puntoId: "p-arenal",
  hora: "21:30",
  etiqueta: "Fuente del Arenal",
};

describe("punto de encuentro familiar", () => {
  it("va y vuelve conservando punto, hora y etiqueta", () => {
    const codigo = codificarPuntoEncuentro(PUNTO);
    expect(decodificarPuntoEncuentro(codigo)).toEqual(PUNTO);
  });

  it("usa base64url: sin '+', '/' ni relleno", () => {
    const codigo = codificarPuntoEncuentro({ ...PUNTO, etiqueta: "¿Fuente? ¿Arenal?" });
    expect(codigo).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(decodificarPuntoEncuentro(codigo)?.etiqueta).toBe("¿Fuente? ¿Arenal?");
  });

  it("admite etiqueta vacía y la recorta al codificar", () => {
    expect(decodificarPuntoEncuentro(codificarPuntoEncuentro({ ...PUNTO, etiqueta: "" }))).toEqual({
      ...PUNTO,
      etiqueta: "",
    });

    const larga = "a".repeat(MAX_ETIQUETA + 20);
    const recortada = decodificarPuntoEncuentro(
      codificarPuntoEncuentro({ ...PUNTO, etiqueta: larga }),
    );
    expect(recortada?.etiqueta).toHaveLength(MAX_ETIQUETA);
  });

  it("rechaza basura y códigos manipulados", () => {
    expect(decodificarPuntoEncuentro(null)).toBeNull();
    expect(decodificarPuntoEncuentro(undefined)).toBeNull();
    expect(decodificarPuntoEncuentro("")).toBeNull();
    expect(decodificarPuntoEncuentro("   ")).toBeNull();
    expect(decodificarPuntoEncuentro("esto no es base64url!!!")).toBeNull();
    // base64 válido que no es JSON.
    expect(decodificarPuntoEncuentro(Buffer.from("hola", "utf8").toString("base64url"))).toBeNull();
    // JSON válido que no es un objeto.
    expect(
      decodificarPuntoEncuentro(Buffer.from("[1,2]", "utf8").toString("base64url")),
    ).toBeNull();
    // Campos que faltan o con tipos raros.
    expect(decodificarPuntoEncuentro(codigoManual({ v: 1, p: "p-arenal" }))).toBeNull();
    expect(decodificarPuntoEncuentro(codigoManual({ v: 1, p: 42, h: "21:30", e: "" }))).toBeNull();
    // Hora imposible y punto vacío.
    expect(
      decodificarPuntoEncuentro(codigoManual({ v: 1, p: "p-arenal", h: "25:00", e: "" })),
    ).toBeNull();
    expect(decodificarPuntoEncuentro(codigoManual({ v: 1, p: "  ", h: "21:30", e: "" }))).toBeNull();
    // Etiqueta por encima del máximo.
    expect(
      decodificarPuntoEncuentro(
        codigoManual({ v: 1, p: "p-arenal", h: "21:30", e: "b".repeat(MAX_ETIQUETA + 1) }),
      ),
    ).toBeNull();
  });

  it("rechaza versiones desconocidas", () => {
    expect(decodificarPuntoEncuentro(codigoManual({ v: 2, p: "p-arenal", h: "21:30", e: "" }))).toBeNull();
    expect(decodificarPuntoEncuentro(codigoManual({ p: "p-arenal", h: "21:30", e: "" }))).toBeNull();
  });

  it("no deja codificar horas inválidas ni puntos vacíos", () => {
    expect(() => codificarPuntoEncuentro({ ...PUNTO, hora: "9:30" })).toThrow(RangeError);
    expect(() => codificarPuntoEncuentro({ ...PUNTO, hora: "21:60" })).toThrow(RangeError);
    expect(() => codificarPuntoEncuentro({ ...PUNTO, puntoId: "   " })).toThrow(RangeError);
    expect(horaDeEncuentroValida("07:05")).toBe(true);
    expect(horaDeEncuentroValida("7:05")).toBe(false);
  });

  it("genera el enlace de /familia y lo vuelve a leer", () => {
    const enlace = enlacePuntoEncuentro("https://jerez.test/", PUNTO);
    expect(enlace.startsWith("https://jerez.test/familia?punto=")).toBe(true);
    expect(leerPuntoDeUrl(enlace)).toEqual(PUNTO);

    // También acepta el código en el hash y rutas relativas.
    const codigo = codificarPuntoEncuentro(PUNTO);
    expect(leerPuntoDeUrl(`/familia#punto=${codigo}`)).toEqual(PUNTO);
    expect(codigoDeEncuentroEnUrl(`/familia?punto=${codigo}`)).toBe(codigo);
    expect(leerPuntoDeUrl("/familia")).toBeNull();
  });

  it("quita el punto de la URL sin tocar el resto", () => {
    const codigo = codificarPuntoEncuentro(PUNTO);
    expect(urlSinPuntoEncuentro(`/familia?punto=${codigo}&dia=lunes-santo#top`)).toBe(
      "/familia?dia=lunes-santo#top",
    );
    expect(urlSinPuntoEncuentro(`/familia?punto=${codigo}`)).toBe("/familia");
    expect(urlSinPuntoEncuentro("/familia?dia=lunes-santo")).toBe("/familia?dia=lunes-santo");
  });
});
