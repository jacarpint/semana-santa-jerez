import { describe, expect, it } from "vitest";
import {
  aplicarPreferenciasLectura,
  guardarPreferenciasLectura,
  leerPreferenciasLectura,
  LECTURA_DEFECTO,
  LECTURA_STORAGE_KEY,
  scriptPreferenciasLectura,
} from "../display-prefs";

function almacen(inicial: Record<string, string> = {}) {
  const datos = new Map(Object.entries(inicial));
  return {
    getItem: (clave: string) => datos.get(clave) ?? null,
    setItem: (clave: string, valor: string) => {
      datos.set(clave, valor);
    },
    datos,
  };
}

function documento() {
  return { documentElement: { dataset: {} as Record<string, string | undefined> } };
}

describe("preferencias de lectura", () => {
  it("devuelve los valores por defecto sin almacén o con datos inválidos", () => {
    expect(leerPreferenciasLectura(null)).toEqual(LECTURA_DEFECTO);
    expect(leerPreferenciasLectura(almacen())).toEqual(LECTURA_DEFECTO);
    expect(leerPreferenciasLectura(almacen({ [LECTURA_STORAGE_KEY]: "no-json" }))).toEqual(
      LECTURA_DEFECTO,
    );
    expect(
      leerPreferenciasLectura(almacen({ [LECTURA_STORAGE_KEY]: '{"contraste":"sí"}' })),
    ).toEqual(LECTURA_DEFECTO);
  });

  it("lee solo booleanos verdaderos", () => {
    const guardado = almacen({
      [LECTURA_STORAGE_KEY]: JSON.stringify({ contraste: true, textoGrande: false }),
    });
    expect(leerPreferenciasLectura(guardado)).toEqual({
      contraste: true,
      textoGrande: false,
    });
  });

  it("guarda y vuelve a leer la preferencia", () => {
    const store = almacen();
    guardarPreferenciasLectura(store, { contraste: true, textoGrande: true });
    expect(leerPreferenciasLectura(store)).toEqual({ contraste: true, textoGrande: true });
  });

  it("aplica y retira los atributos del documento", () => {
    const doc = documento();
    aplicarPreferenciasLectura(doc, { contraste: true, textoGrande: true });
    expect(doc.documentElement.dataset).toEqual({ contraste: "1", texto: "grande" });

    aplicarPreferenciasLectura(doc, { contraste: false, textoGrande: false });
    expect(doc.documentElement.dataset).toEqual({});
  });

  it("genera un script previo al pintado que tolera errores", () => {
    const script = scriptPreferenciasLectura();
    expect(script).toContain(LECTURA_STORAGE_KEY);
    expect(script).toContain('dataset.contraste="1"');
    expect(script).toContain('dataset.texto="grande"');
    expect(script).toContain("try{");
    expect(script).toContain("catch(e)");
  });
});
