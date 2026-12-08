interface Bucket {
  count: number;
  reset: number;
}

const BUCKETS = new Map<string, Bucket>();
const LIMIT = 60;
const WINDOW_MS = 60_000;

/** Tope de cubos en memoria: evita que rotar IPs la haga crecer sin límite. */
const MAX_CUBOS = 5_000;

/**
 * Presupuesto global por minuto. El planificador de rutas llama a proveedores
 * externos (ORS/Valhalla) con cuota propia; sin un tope global, rotar IPs
 * agota esa cuota aunque cada IP respete su límite.
 */
const LIMITE_GLOBAL = Math.max(
  60,
  Number(process.env.RUTAS_LIMITE_GLOBAL_POR_MINUTO ?? "600") || 600,
);

let global: Bucket = { count: 0, reset: 0 };

function purgarCaducados(now: number): void {
  for (const [clave, bucket] of BUCKETS) {
    if (bucket.reset <= now) BUCKETS.delete(clave);
  }
}

function acotar(now: number): void {
  if (BUCKETS.size < MAX_CUBOS) return;
  purgarCaducados(now);
  if (BUCKETS.size < MAX_CUBOS) return;
  let victima: string | null = null;
  let reset = Number.POSITIVE_INFINITY;
  for (const [clave, bucket] of BUCKETS) {
    if (bucket.reset < reset) {
      reset = bucket.reset;
      victima = clave;
    }
  }
  if (victima) BUCKETS.delete(victima);
}

/**
 * Límite sencillo en memoria por IP. Suficiente para un despliegue de una
 * instancia; si se escala horizontalmente, se sustituye por Redis/Upstash.
 */
export function permitirPeticion(ip: string): boolean {
  const now = Date.now();
  const bucket = BUCKETS.get(ip);
  if (!bucket || bucket.reset < now) {
    acotar(now);
    BUCKETS.set(ip, { count: 1, reset: now + WINDOW_MS });
    return true;
  }
  if (bucket.count >= LIMIT) return false;
  bucket.count++;
  return true;
}

/** Tope agregado para todas las IPs. */
export function permitirPeticionGlobal(now: number = Date.now()): boolean {
  if (global.reset <= now) {
    global = { count: 1, reset: now + WINDOW_MS };
    return true;
  }
  if (global.count >= LIMITE_GLOBAL) return false;
  global.count++;
  return true;
}

/** Solo para tests: vacía los cubos. */
export function reiniciarLimitesRutas(): void {
  BUCKETS.clear();
  global = { count: 0, reset: 0 };
}
