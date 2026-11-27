/**
 * Genera un par de claves VAPID para Web Push.
 * Uso: npm run push:keys
 */
import { generateVAPIDKeys } from "web-push";

const keys = generateVAPIDKeys();
console.log("# Copia estas variables en .env.local y vuelve a construir la app");
console.log(`VAPID_PUBLIC_KEY=${keys.publicKey}`);
console.log(`VAPID_PRIVATE_KEY=${keys.privateKey}`);
console.log(`NEXT_PUBLIC_VAPID_PUBLIC_KEY=${keys.publicKey}`);
console.log("");
console.log("# Opcional: activa el planificador interno en un VPS/Fly.io");
console.log("PUSH_ENABLED=true");
console.log("VAPID_SUBJECT=mailto:admin@carrera-oficial.local");
console.log("PUSH_CRON_SECRET=un-secreto-largo-aleatorio");
