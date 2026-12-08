/**
 * Limitador en memoria por clave (IP + ámbito). Suficiente para una instancia.
 * En un despliegue horizontal se sustituye por Redis/Upstash.
 *
 * Sobre la IP: un route handler de Next no expone el socket, así que la única
 * fuente es `X-Forwarded-For`, que un cliente puede inventar. Por eso:
 *  - si hay un proxy de confianza (`TRUST_PROXY_HOPS=N`), se toma la IP que
 *    añade ese proxy (la enésima desde la derecha), no la primera;
 *  - sin proxy, se usa la cabecera como partición best-effort pero se acota el
 *    número de cubos y se barre a los caducados, de modo que rotar la cabecera
 *    no puede crecer la memoria sin límite.
 */

interface Bucket {
  count: number;
  reset: number;
}

const BUCKETS = new Map<string, Bucket>();

/** Tope duro de cubos en memoria (≈ 40 bytes + clave por cubo). */
const MAX_CUBOS = 5_000;

function purgarCaducados(now: number): void {
  for (const [clave, bucket] of BUCKETS) {
    if (bucket.reset <= now) BUCKETS.delete(clave);
  }
}

function acotar(now: number): void {
  if (BUCKETS.size < MAX_CUBOS) return;
  purgarCaducados(now);
  if (BUCKETS.size < MAX_CUBOS) return;
  // Sigue lleno: se descarta el cubo que antes caduca (los más antiguos).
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

export function permitir(
  clave: string,
  limite: number,
  ventanaMs: number,
  now: number = Date.now(),
): boolean {
  const bucket = BUCKETS.get(clave);
  if (!bucket || bucket.reset <= now) {
    acotar(now);
    BUCKETS.set(clave, { count: 1, reset: now + ventanaMs });
    return true;
  }
  if (bucket.count >= limite) return false;
  bucket.count++;
  return true;
}

/** Número de saltos de confianza declarados por el operador. */
function saltosDeConfianza(): number {
  const bruto = Number(process.env.TRUST_PROXY_HOPS ?? "0");
  return Number.isFinite(bruto) && bruto > 0 ? Math.floor(bruto) : 0;
}

/** Cabeceras mínimas que necesita la derivación de IP. */
export interface CabecerasIp {
  get(nombre: string): string | null;
}

export function ipDeCabeceras(cabeceras: CabecerasIp): string {
  const saltos = saltosDeConfianza();
  const forwarded = cabeceras.get("x-forwarded-for");
  const real = cabeceras.get("x-real-ip")?.trim();

  if (saltos > 0) {
    if (forwarded) {
      const partes = forwarded
        .split(",")
        .map((valor) => valor.trim())
        .filter(Boolean);
      // El proxy añade la IP del cliente al final de la cadena.
      return partes[Math.max(0, partes.length - saltos)] ?? real ?? "local";
    }
    return real || "local";
  }

  // Sin proxy declarado la cabecera es manipulable; se mantiene como
  // partición para no castigar a todos los usuarios a la vez.
  if (real) return real;
  if (forwarded) return forwarded.split(",")[0]!.trim();
  return "local";
}

export function ipDe(request: Request): string {
  return ipDeCabeceras(request.headers);
}

/** Solo para tests: vacía los cubos. */
export function reiniciarLimites(): void {
  BUCKETS.clear();
}
