import { describe, expect, it } from "vitest";
import {
  aplicarTema,
  leerTema,
  normalizarTema,
  scriptTemaInicial,
  TEMA_DEFECTO,
  TEMA_DIA_DESDE,
  TEMA_DIA_HASTA,
  TEMA_STORAGE_KEY,
  temaPorHora,
} from "../tema";
import {
  guardarMiPunto,
  leerMiPunto,
  MI_PUNTO_STORAGE_KEY,
} from "../mi-punto";

function almacen(inicial: Record<string, string> = {}) {
  const datos = new Map(Object.entries(inicial));
  return {
    getItem: (clave: string) => datos.get(clave) ?? null,
    setItem: (clave: string, valor: string) => {
      datos.set(clave, valor);
    },
    removeItem: (clave: string) => {
      datos.delete(clave);
    },
    datos,
  };
}

function documento() {
  const atributos: Record<string, string> = {};
  return {
    documentElement: { dataset: {} as Record<string, string | undefined> },
    querySelector: (selector: string) =>
      selector === 'meta[name="theme-color"]'
        ? {
            setAttribute: (nombre: string, valor: string) => {
              atributos[nombre] = valor;
            },
          }
        : null,
    atributos,
  };
}

describe("tema de la app", () => {
  it("normaliza cualquier valor a noche o día", () => {
    expect(normalizarTema("dia")).toBe("dia");
    expect(normalizarTema("noche")).toBe("noche");
    expect(normalizarTema(undefined)).toBe(TEMA_DEFECTO);
    expect(normalizarTema("mañana")).toBe(TEMA_DEFECTO);
  });

  it("sin elección guardada usa el tema automático por hora", () => {
    expect(leerTema(null, 12)).toBe("dia");
    expect(leerTema(null, 23)).toBe("noche");
    expect(temaPorHora(TEMA_DIA_DESDE)).toBe("dia");
    expect(temaPorHora(TEMA_DIA_HASTA)).toBe("noche");
    expect(leerTema(almacen(), 10)).toBe("dia");
    // La elección explícita manda sobre la hora.
    expect(leerTema(almacen({ [TEMA_STORAGE_KEY]: "dia" }), 2)).toBe("dia");
    expect(leerTema(almacen({ [TEMA_STORAGE_KEY]: "noche" }), 12)).toBe("noche");
  });

  it("tolera un almacén roto y cae al automático", () => {
    const roto = {
      getItem: () => {
        throw new Error("bloqueado");
      },
      setItem: () => undefined,
    };
    expect(leerTema(roto, 12)).toBe("dia");
    expect(leerTema(roto, 22)).toBe("noche");
  });

  it("aplica el atributo, la barra del navegador y lo retira al volver a noche", () => {
    const doc = documento();
    aplicarTema(doc, "dia");
    expect(doc.documentElement.dataset).toEqual({ tema: "dia" });
    expect(doc.atributos.content).toBe("#f5ecdd");

    aplicarTema(doc, "noche");
    expect(doc.documentElement.dataset).toEqual({});
    expect(doc.atributos.content).toBe("#06040c");
  });

  it("genera un script previo al pintado que tolera errores", () => {
    const script = scriptTemaInicial();
    expect(script).toContain(TEMA_STORAGE_KEY);
    expect(script).toContain('dataset.tema="dia"');
    expect(script).toContain("try{");
    expect(script).toContain("catch(e)");
  });
});

describe("mi punto", () => {
  it("devuelve null sin almacén o cuando no hay elección", () => {
    expect(leerMiPunto(null)).toBeNull();
    expect(leerMiPunto(almacen())).toBeNull();
    expect(leerMiPunto(almacen({ [MI_PUNTO_STORAGE_KEY]: "   " }))).toBeNull();
  });

  it("guarda, recupera y borra el punto elegido", () => {
    const store = almacen();
    guardarMiPunto(store, "catedral");
    expect(leerMiPunto(store)).toBe("catedral");
    guardarMiPunto(store, null);
    expect(leerMiPunto(store)).toBeNull();
  });

  it("tolera un almacén bloqueado", () => {
    const roto = {
      getItem: () => {
        throw new Error("bloqueado");
      },
      setItem: () => {
        throw new Error("bloqueado");
      },
      removeItem: () => {
        throw new Error("bloqueado");
      },
    };
    expect(leerMiPunto(roto)).toBeNull();
    expect(() => guardarMiPunto(roto, "catedral")).not.toThrow();
  });
});
