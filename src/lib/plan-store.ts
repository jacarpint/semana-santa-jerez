"use client";

/**
 * Estado del "Mi plan" de cada usuario: una lista de `slug` de cofradías
 * guardada en `localStorage`.
 *
 * Se implementa como store externo mínimo (sin Zustand, para no añadir
 * dependencias ni un provider extra) y se consume con `useSyncExternalStore`,
 * de modo que la hidratación es segura: en el servidor y en el primer render
 * del cliente la lista está vacía y, justo después de hidratar, React vuelve a
 * leer lo guardado en el dispositivo.
 */

import { useCallback, useSyncExternalStore } from "react";

export const PLAN_STORAGE_KEY = "carrera-oficial:plan:cofradias:v1";

/** Referencia estable para el snapshot del servidor (evita renders infinitos). */
const EMPTY: readonly string[] = Object.freeze([]);

let plan: readonly string[] = EMPTY;
let loaded = false;
const listeners = new Set<() => void>();

function esListaDeSlugs(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

function leerDeStorage(): readonly string[] {
  if (typeof window === "undefined") return EMPTY;
  try {
    const raw = window.localStorage.getItem(PLAN_STORAGE_KEY);
    if (!raw) return EMPTY;
    const parsed: unknown = JSON.parse(raw);
    if (!esListaDeSlugs(parsed)) return EMPTY;
    const limpio = Array.from(new Set(parsed));
    return limpio.length > 0 ? Object.freeze(limpio) : EMPTY;
  } catch {
    // localStorage puede no estar disponible (modo privado, cuota, permisos).
    return EMPTY;
  }
}

function asegurarCarga(): void {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  plan = leerDeStorage();
}

function emitir(): void {
  for (const listener of listeners) listener();
}

function persistir(next: readonly string[]): void {
  plan = next;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(PLAN_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Sin persistencia disponible: el plan sigue funcionando en memoria.
    }
  }
  emitir();
}

function alCambiarStorage(event: StorageEvent): void {
  if (event.key !== null && event.key !== PLAN_STORAGE_KEY) return;
  loaded = true;
  plan = leerDeStorage();
  emitir();
}

function subscribe(listener: () => void): () => void {
  asegurarCarga();
  listeners.add(listener);
  if (listeners.size === 1 && typeof window !== "undefined") {
    window.addEventListener("storage", alCambiarStorage);
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && typeof window !== "undefined") {
      window.removeEventListener("storage", alCambiarStorage);
    }
  };
}

function getSnapshot(): readonly string[] {
  asegurarCarga();
  return plan;
}

function getServerSnapshot(): readonly string[] {
  return EMPTY;
}

/** Slugs de las cofradías guardadas en "Mi plan". */
export function usePlanIds(): readonly string[] {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

/** ¿Está esta cofradía en el plan? */
export function useEnPlan(slug: string): boolean {
  const ids = usePlanIds();
  return ids.includes(slug);
}

export function anadirAlPlan(slug: string): void {
  asegurarCarga();
  if (plan.includes(slug)) return;
  persistir([...plan, slug]);
}

export function quitarDelPlan(slug: string): void {
  asegurarCarga();
  if (!plan.includes(slug)) return;
  persistir(plan.filter((id) => id !== slug));
}

export function alternarEnPlan(slug: string): void {
  asegurarCarga();
  if (plan.includes(slug)) quitarDelPlan(slug);
  else anadirAlPlan(slug);
}

export function vaciarPlan(): void {
  asegurarCarga();
  if (plan.length === 0) return;
  persistir(EMPTY);
}

export function guardarPlan(slugs: readonly string[]): void {
  asegurarCarga();
  persistir(Object.freeze(Array.from(new Set(slugs))));
}

/**
 * Suscripción imperativa para acciones fuera de React (por ejemplo, un
 * manejador de eventos que necesita la lista actual sin volver a renderizar).
 */
export function leerPlan(): readonly string[] {
  asegurarCarga();
  return plan;
}

/** Hook de conveniencia: devuelve la lista y las acciones estables. */
export function usePlan() {
  const ids = usePlanIds();
  const alternar = useCallback((slug: string) => alternarEnPlan(slug), []);
  const quitar = useCallback((slug: string) => quitarDelPlan(slug), []);
  const añadir = useCallback((slug: string) => anadirAlPlan(slug), []);
  const vaciar = useCallback(() => vaciarPlan(), []);
  return { ids, alternar, quitar, añadir, vaciar };
}

/**
 * Nombre acordado en el contrato de desarrollo para el hook del plan
 * (`usePlanStore`). Devuelve los slugs guardados y las acciones del plan.
 */
export const usePlanStore = usePlan;
