import { describe, expect, it } from "vitest";
import { MAX_MODELO_BYTES, validarModeloGltf } from "../three-d/validacion";

const valido = {
  asset: { version: "2.0", copyright: "CC0-1.0" },
  nodes: [{ name: "Anda" }],
  meshes: [{ name: "Cubo" }],
  materials: [{ name: "Oro" }],
  buffers: [{ byteLength: 648, uri: "data:application/octet-stream;base64,AAAA" }],
};

describe("validación de modelos glTF", () => {
  it("acepta un glTF 2.0 autocontenido", () => {
    const resultado = validarModeloGltf(valido, 7000);
    expect(resultado.ok).toBe(true);
    expect(resultado.errores).toEqual([]);
    expect(resultado.nodos).toBe(1);
    expect(resultado.avisos).toEqual([]);
  });

  it("rechaza versiones, buffers externos y recursos por HTTP", () => {
    const resultado = validarModeloGltf(
      {
        ...valido,
        asset: { version: "1.0", copyright: "CC0" },
        buffers: [{ byteLength: 10, uri: "https://ejemplo.test/modelo.bin" }],
        images: [{ uri: "https://ejemplo.test/textura.png" }],
      },
      7000,
    );
    expect(resultado.ok).toBe(false);
    expect(resultado.errores.join(" ")).toMatch(/2\.0/);
    expect(resultado.errores.join(" ")).toMatch(/embebido/);
    expect(resultado.errores.join(" ")).toMatch(/externa/);
    expect(resultado.errores.join(" ")).toMatch(/autocontenido/);
  });

  it("rechaza modelos sin nodos o demasiado grandes", () => {
    const sinNodos = validarModeloGltf({ ...valido, nodes: [] }, 7000);
    expect(sinNodos.ok).toBe(false);
    expect(sinNodos.errores.join(" ")).toMatch(/nodos/);

    const grande = validarModeloGltf(valido, MAX_MODELO_BYTES + 1);
    expect(grande.ok).toBe(false);
    expect(grande.errores.join(" ")).toMatch(/8 MB/);
  });

  it("avisa si falta copyright o materiales", () => {
    const resultado = validarModeloGltf(
      { ...valido, asset: { version: "2.0" }, materials: [] },
      7000,
    );
    expect(resultado.ok).toBe(true);
    expect(resultado.avisos.join(" ")).toMatch(/copyright/);
    expect(resultado.avisos.join(" ")).toMatch(/materiales/);
  });

  it("rechaza datos que ni siquiera son un objeto", () => {
    const resultado = validarModeloGltf("no es glTF", 10);
    expect(resultado.ok).toBe(false);
    expect(resultado.errores).toHaveLength(1);
  });
});
