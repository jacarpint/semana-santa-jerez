/**
 * Validación de suscripciones Web Push.
 *
 * `web-push` hace una petición HTTPS al `endpoint` que guarda el cliente. Sin
 * validación, cualquiera puede registrar la URL de un servicio interno propio
 * o de un host suyo y usar el servidor como proxy de salida (SSRF) o como
 * amplificador de tráfico. Aquí se exige HTTPS, un host de un servicio push
 * conocido (ampliable por entorno) y unas claves con la forma esperada.
 */

/** Hosts de los servicios push reales (Chrome, Firefox, Edge y Safari). */
const HOSTS_ESPERADOS = [
  /^fcm\.googleapis\.com$/,
  /^(?:[a-z0-9-]+\.)*push\.services\.mozilla\.com$/,
  /^(?:[a-z0-9-]+\.)*notify\.windows\.com$/,
  /^(?:[a-z0-9-]+\.)*push\.apple\.com$/,
];

/** Hosts extra separados por comas en `PUSH_ENDPOINT_HOSTS` (self-hosted). */
function hostsExtra(): RegExp[] {
  const bruto = process.env.PUSH_ENDPOINT_HOSTS ?? "";
  return bruto
    .split(",")
    .map((host) => host.trim().toLowerCase())
    .filter(Boolean)
    .map((host) => new RegExp(`^(?:[a-z0-9-]+\\.)*${host.replace(/\./g, "\\.")}$`));
}

const CLAVES_VALIDAS = /^[A-Za-z0-9_\-+/=]{8,200}$/;

export function endpointPushValido(endpoint: unknown): endpoint is string {
  if (typeof endpoint !== "string" || endpoint.length > 1024) return false;
  let url: URL;
  try {
    url = new URL(endpoint);
  } catch {
    return false;
  }
  if (url.protocol !== "https:") return false;
  if (url.username || url.password) return false;
  const host = url.hostname.toLowerCase();
  // Literales de IP y hosts locales nunca son servicios push legítimos.
  if (/^\d{1,3}(?:\.\d{1,3}){3}$/.test(host)) return false;
  if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".internal")) return false;
  if (host.startsWith("[") || host.includes(":")) return false; // IPv6
  const patrones = [...HOSTS_ESPERADOS, ...hostsExtra()];
  return patrones.some((patron) => patron.test(host));
}

/** p256dh es base64url de una clave EC de 65 bytes; auth, de 16 bytes. */
export function clavesPushValidas(p256dh: unknown, auth: unknown): boolean {
  return (
    typeof p256dh === "string" &&
    typeof auth === "string" &&
    p256dh.length >= 80 &&
    p256dh.length <= 120 &&
    auth.length >= 16 &&
    auth.length <= 40 &&
    CLAVES_VALIDAS.test(p256dh) &&
    CLAVES_VALIDAS.test(auth)
  );
}
