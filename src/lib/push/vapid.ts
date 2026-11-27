import { setVapidDetails } from "web-push";

/**
 * Configura las claves VAPID. Devuelve false si el despliegue no tiene Web Push
 * configurado; en ese caso la app sigue funcionando con avisos in-app.
 */
export function configurarVapid(): boolean {
  const publicKey = process.env.VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT ?? "mailto:admin@carrera-oficial.local";
  if (!publicKey || !privateKey) return false;
  try {
    setVapidDetails(subject, publicKey, privateKey);
    return true;
  } catch {
    return false;
  }
}

export function pushConfigurado(): boolean {
  return Boolean(process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY);
}
