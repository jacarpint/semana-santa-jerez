import { beforeEach, describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "../auth/password";
import { createSessionToken, verifySessionToken } from "../auth/token";

describe("autenticación del panel", () => {
  beforeEach(() => {
    process.env.AUTH_SECRET = "test-secret";
  });

  it("verifica el hash scrypt de la contraseña", () => {
    const hash = hashPassword("secreto");
    expect(hash.startsWith("scrypt:")).toBe(true);
    expect(verifyPassword("secreto", hash)).toBe(true);
    expect(verifyPassword("otra", hash)).toBe(false);
    expect(verifyPassword("secreto", "no-es-un-hash")).toBe(false);
  });

  it("acepta el formato antiguo con dólares", () => {
    const hash = hashPassword("secreto");
    const [algoritmo, salt, digest] = hash.split(":");
    expect(verifyPassword("secreto", `${algoritmo}$${salt}$${digest}`)).toBe(true);
  });

  it("firma y verifica la sesión", () => {
    const token = createSessionToken("admin@carrera-oficial.local");
    expect(verifySessionToken(token)?.email).toBe("admin@carrera-oficial.local");
    expect(verifySessionToken("manipulado")).toBeNull();
    expect(verifySessionToken(`${token}x`)).toBeNull();
  });
});
