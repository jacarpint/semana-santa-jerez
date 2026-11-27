import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

const KEY_LENGTH = 64;

/**
 * Formato guardado en `ADMIN_PASSWORD_HASH`:
 *
 *   scrypt:<salt-base64url>:<hash-base64url>
 *
 * Se usa `:` y no `$` porque Next expande las variables `$VAR` de los ficheros
 * `.env` y rompería el hash. Se acepta el formato antiguo `scrypt$...$...`
 * para no invalidar hashes ya generados.
 */
export function hashPassword(password: string, salt = randomBytes(16).toString("base64url")): string {
  const hash = scryptSync(password, salt, KEY_LENGTH).toString("base64url");
  return `scrypt:${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const separador = stored.includes("$") ? "$" : ":";
  const [algoritmo, salt, hash] = stored.split(separador);
  if (algoritmo !== "scrypt" || !salt || !hash) return false;
  const esperado = Buffer.from(hash, "base64url");
  if (esperado.length !== KEY_LENGTH) return false;
  const calculado = scryptSync(password, salt, KEY_LENGTH);
  return timingSafeEqual(calculado, esperado);
}
