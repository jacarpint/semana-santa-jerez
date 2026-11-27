import { describe, expect, it } from "vitest";
import {
  esTokenValido,
  generarToken,
  hashToken,
  normalizarLimiteToken,
  prefijoVisible,
} from "../api/token-format";
import {
  LIMITE_TOKEN_DEFECTO,
  LIMITE_TOKEN_MAX,
  LIMITE_TOKEN_MIN,
} from "../api/token-constants";

describe("formato de tokens de API", () => {
  it("genera tokens con prefijo, forma correcta y hash estable", () => {
    const { token, prefijo, hash } = generarToken();
    expect(token.startsWith("coj_")).toBe(true);
    expect(esTokenValido(token)).toBe(true);
    expect(prefijo.startsWith("coj_")).toBe(true);
    expect(prefijo.endsWith("…")).toBe(true);
    expect(hash).toMatch(/^[a-f0-9]{64}$/);
    expect(hashToken(token)).toBe(hash);
  });

  it("no repite tokens y no guarda el valor en el prefijo", () => {
    const uno = generarToken();
    const dos = generarToken();
    expect(uno.token).not.toBe(dos.token);
    expect(uno.hash).not.toBe(dos.hash);
    expect(uno.prefijo.length).toBeLessThan(uno.token.length);
    expect(uno.prefijo).not.toBe(uno.token);
  });

  it("rechaza formas inválidas", () => {
    expect(esTokenValido("")).toBe(false);
    expect(esTokenValido("coj_corto")).toBe(false);
    expect(esTokenValido("otro_prefijo_01234567890123456789012345678901")).toBe(false);
    expect(esTokenValido(`coj_${"x".repeat(32)}`)).toBe(true);
  });

  it("normaliza el límite por minuto", () => {
    expect(normalizarLimiteToken(10)).toBe(LIMITE_TOKEN_MIN);
    expect(normalizarLimiteToken(5000)).toBe(LIMITE_TOKEN_MAX);
    expect(normalizarLimiteToken("120")).toBe(120);
    expect(normalizarLimiteToken("no-es-numero")).toBe(LIMITE_TOKEN_DEFECTO);
    expect(normalizarLimiteToken(undefined)).toBe(LIMITE_TOKEN_DEFECTO);
    expect(normalizarLimiteToken(120.6)).toBe(121);
  });

  it("recorta el prefijo visible sin exponer el token", () => {
    const token = `coj_${"a".repeat(32)}`;
    const prefijo = prefijoVisible(token);
    expect(prefijo).toBe("coj_aaaaaa…");
    expect(token.startsWith(prefijo.replace("…", ""))).toBe(true);
  });
});
