interface Bucket {
  count: number;
  reset: number;
}

const BUCKETS = new Map<string, Bucket>();
const LIMIT = 60;
const WINDOW_MS = 60_000;

/**
 * Límite sencillo en memoria por IP. Suficiente para un despliegue de una
 * instancia; si se escala horizontalmente, se sustituye por Redis/Upstash.
 */
export function permitirPeticion(ip: string): boolean {
  const now = Date.now();
  const bucket = BUCKETS.get(ip);
  if (!bucket || bucket.reset < now) {
    BUCKETS.set(ip, { count: 1, reset: now + WINDOW_MS });
    return true;
  }
  if (bucket.count >= LIMIT) return false;
  bucket.count++;
  return true;
}
