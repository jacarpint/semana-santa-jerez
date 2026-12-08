import { createHmac, timingSafeEqual } from "node:crypto";

export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 12;

export interface AdminSession {
  email: string;
}

function secret(): string {
  const value = process.env.AUTH_SECRET;
  if (value) return value;
  // Solo `next dev` puede usar el secreto de juguete. Cualquier otro entorno
  // (staging con NODE_ENV sin definir, contenedor mal configurado) falla
  // cerrado en vez de firmar sesiones con una constante pública.
  if (process.env.NODE_ENV !== "development") {
    throw new Error("AUTH_SECRET no está configurado: el panel no puede firmar sesiones");
  }
  return "dev-carrera-oficial-secret-change-me";
}

function sign(payload: string): string {
  return createHmac("sha256", secret()).update(payload).digest("base64url");
}

function safeEqual(a: string, b: string): boolean {
  const bufferA = Buffer.from(a);
  const bufferB = Buffer.from(b);
  return bufferA.length === bufferB.length && timingSafeEqual(bufferA, bufferB);
}

export function createSessionToken(email: string): string {
  const payload = Buffer.from(
    JSON.stringify({ sub: email, exp: Date.now() + SESSION_MAX_AGE_SECONDS * 1000 }),
  ).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

export function verifySessionToken(token: string | undefined | null): AdminSession | null {
  if (!token) return null;
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return null;
  if (!safeEqual(signature, sign(payload))) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as {
      sub?: unknown;
      exp?: unknown;
    };
    if (typeof parsed.sub !== "string" || typeof parsed.exp !== "number") return null;
    if (parsed.exp < Date.now()) return null;
    return { email: parsed.sub };
  } catch {
    return null;
  }
}
