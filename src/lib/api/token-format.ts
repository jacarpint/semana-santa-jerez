import { createHash, randomBytes } from "node:crypto";
import {
  LIMITE_TOKEN_DEFECTO,
  LIMITE_TOKEN_MAX,
  LIMITE_TOKEN_MIN,
} from "./token-constants";

/**
 * Formato de los tokens de la API pública.
 *
 * El token se compone de un prefijo fijo, una parte aleatoria y nada más. En la
 * base de datos solo se guarda su hash SHA-256 y un prefijo corto para poder
 * identificarlo en el panel sin enseñarlo entero.
 */

export const PREFIJO_TOKEN = "coj_";
export const TOKEN_BYTES = 24;

const TOKEN_RE = /^coj_[A-Za-z0-9_-]{32}$/;

export interface TokenGenerado {
  /** Token completo: solo se enseña una vez. */
  token: string;
  /** Prefijo visible en el panel (12 caracteres). */
  prefijo: string;
  /** Hash SHA-256 en hexadecimal. */
  hash: string;
}

export function generarToken(): TokenGenerado {
  const token = `${PREFIJO_TOKEN}${randomBytes(TOKEN_BYTES).toString("base64url")}`;
  return {
    token,
    prefijo: prefijoVisible(token),
    hash: hashToken(token),
  };
}

export function hashToken(token: string): string {
  return createHash("sha256").update(token, "utf8").digest("hex");
}

export function prefijoVisible(token: string): string {
  return `${token.slice(0, 10)}…`;
}

/** Comprueba la forma antes de tocar la base de datos. */
export function esTokenValido(token: string): boolean {
  return TOKEN_RE.test(token);
}

/** Normaliza el límite por minuto de un token. */
export function normalizarLimiteToken(valor: unknown): number {
  const numero = typeof valor === "string" ? Number(valor) : valor;
  if (typeof numero !== "number" || !Number.isFinite(numero)) {
    return LIMITE_TOKEN_DEFECTO;
  }
  return Math.min(
    LIMITE_TOKEN_MAX,
    Math.max(LIMITE_TOKEN_MIN, Math.round(numero)),
  );
}
