/**
 * Genera el hash de contraseña del administrador.
 * Uso: npm run auth:hash -- "mi contraseña"
 */
import { randomBytes, scryptSync } from "node:crypto";

const password = process.argv.slice(2).join(" ");
if (!password) {
  console.error('Uso: npm run auth:hash -- "mi contraseña"');
  process.exit(1);
}

const salt = randomBytes(16).toString("base64url");
const hash = scryptSync(password, salt, 64).toString("base64url");
console.log(`scrypt:${salt}:${hash}`);
