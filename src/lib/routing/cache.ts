import type { LatLng, ModoRuta, RutaPlan } from "@/lib/types";

interface Entry {
  plan: RutaPlan;
  expires: number;
}

const CACHE = new Map<string, Entry>();
const MAX_ENTRIES = 200;
const TTL_MS = 4 * 60 * 1000;

export function routeCacheKey(options: {
  from: LatLng;
  to: LatLng;
  when: Date;
  modo: ModoRuta;
  cortesKey: string;
}): string {
  const { from, to, when, modo, cortesKey } = options;
  const bucket = Math.floor(when.getTime() / (5 * 60 * 1000));
  return [
    modo,
    from.lat.toFixed(5),
    from.lon.toFixed(5),
    to.lat.toFixed(5),
    to.lon.toFixed(5),
    bucket,
    cortesKey,
  ].join("|");
}

export function getCachedRoute(key: string): RutaPlan | null {
  const entry = CACHE.get(key);
  if (!entry) return null;
  if (entry.expires < Date.now()) {
    CACHE.delete(key);
    return null;
  }
  return entry.plan;
}

export function setCachedRoute(key: string, plan: RutaPlan): void {
  if (CACHE.size >= MAX_ENTRIES) {
    const oldest = CACHE.keys().next().value;
    if (oldest) CACHE.delete(oldest);
  }
  CACHE.set(key, { plan, expires: Date.now() + TTL_MS });
}
