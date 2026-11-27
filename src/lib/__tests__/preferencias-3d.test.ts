import { describe, expect, it } from "vitest";
import {
  CALIDAD_STORAGE_KEY,
  calidadInicial3D,
  guardarCalidad3D,
  leerCalidad3D,
} from "../three-d/preferencias";

function almacen(inicial: Record<string, string> = {}) {
  const datos = new Map(Object.entries(inicial));
  return {
    getItem: (clave: string) => datos.get(clave) ?? null,
    setItem: (clave: string, valor: string) => {
      datos.set(clave, valor);
    },
  };
}

describe("preferencia de calidad 3D", () => {
  it("lee solo valores válidos", () => {
    expect(leerCalidad3D(almacen())).toBeNull();
    expect(leerCalidad3D(almacen({ [CALIDAD_STORAGE_KEY]: "alta" }))).toBe("alta");
    expect(leerCalidad3D(almacen({ [CALIDAD_STORAGE_KEY]: "baja" }))).toBe("baja");
    expect(leerCalidad3D(almacen({ [CALIDAD_STORAGE_KEY]: "ultra" }))).toBeNull();
    expect(leerCalidad3D(null)).toBeNull();
  });

  it("guarda y recupera la preferencia", () => {
    const store = almacen();
    guardarCalidad3D(store, "alta");
    expect(leerCalidad3D(store)).toBe("alta");
  });

  it("arranca en baja con ahorro de batería si no hay preferencia", () => {
    expect(calidadInicial3D(almacen(), true)).toBe("baja");
    expect(calidadInicial3D(almacen(), false)).toBe("auto");
    expect(
      calidadInicial3D(almacen({ [CALIDAD_STORAGE_KEY]: "alta" }), true),
    ).toBe("alta");
  });
});
