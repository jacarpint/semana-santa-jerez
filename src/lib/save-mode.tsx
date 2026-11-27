"use client";

/**
 * Modo ahorro de batería.
 *
 * La batería es el recurso escaso en la calle. Este proveedor:
 *  - permite fijar el ahorro en «automático», «activado» o «desactivado»;
 *  - lo activa solo por debajo del 20 % si el dispositivo no está cargando;
 *  - publica `data-ahorro` en `<html>` para que el CSS desactive animaciones;
 *  - lo consume el reloj para espaciar sus actualizaciones.
 *
 * La preferencia se guarda solo en el dispositivo.
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type PrefAhorro = "auto" | "on" | "off";

export interface BateriaInfo {
  /** Nivel entre 0 y 1. */
  level: number;
  charging: boolean;
}

export interface EstadoAhorro {
  ahorro: boolean;
  pref: PrefAhorro;
  bateria: BateriaInfo | null;
  /** true si el ahorro lo ha decidido el nivel de batería, no el usuario. */
  automatico: boolean;
  setPref: (pref: PrefAhorro) => void;
}

const STORAGE_KEY = "carrera-oficial:ahorro:v1";
const UMBRAL_BATERIA = 0.2;

const SaveModeContext = createContext<EstadoAhorro | null>(null);

/**
 * Decide si toca ahorrar. Es una función pura para poder probarla sin
 * navegador: el modo manual siempre manda; en automático, solo se activa con
 * batería baja y sin cargador.
 */
export function resolverAhorro(
  pref: PrefAhorro,
  bateria: BateriaInfo | null,
): { ahorro: boolean; automatico: boolean } {
  if (pref === "on") return { ahorro: true, automatico: false };
  if (pref === "off") return { ahorro: false, automatico: false };
  const baja = bateria !== null && !bateria.charging && bateria.level <= UMBRAL_BATERIA;
  return { ahorro: baja, automatico: true };
}

function leerPref(): PrefAhorro {
  try {
    const valor = localStorage.getItem(STORAGE_KEY);
    return valor === "on" || valor === "off" ? valor : "auto";
  } catch {
    return "auto";
  }
}

interface BatteryManagerLike extends EventTarget {
  level: number;
  charging: boolean;
}

type NavigatorWithBattery = Navigator & {
  getBattery?: () => Promise<BatteryManagerLike>;
};

export function SaveModeProvider({ children }: { children: ReactNode }) {
  const [pref, setPrefState] = useState<PrefAhorro>("auto");
  const [bateria, setBateria] = useState<BateriaInfo | null>(null);
  const [montado, setMontado] = useState(false);

  useEffect(() => {
    setPrefState(leerPref());
    setMontado(true);
  }, []);

  // Lectura de la batería cuando el navegador la expone (Chromium).
  useEffect(() => {
    let gestor: BatteryManagerLike | null = null;
    let cancelado = false;
    const nav = navigator as NavigatorWithBattery;
    if (!nav.getBattery) return;

    const actualizar = () => {
      if (!gestor) return;
      setBateria({ level: gestor.level, charging: gestor.charging });
    };

    nav
      .getBattery()
      .then((b) => {
        if (cancelado) return;
        gestor = b;
        actualizar();
        b.addEventListener("levelchange", actualizar);
        b.addEventListener("chargingchange", actualizar);
      })
      .catch(() => {
        // Sin API de batería: el modo manual sigue disponible.
      });

    return () => {
      cancelado = true;
      gestor?.removeEventListener("levelchange", actualizar);
      gestor?.removeEventListener("chargingchange", actualizar);
    };
  }, []);

  // Sincroniza la preferencia entre pestañas.
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY) setPrefState(leerPref());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const setPref = useCallback((next: PrefAhorro) => {
    setPrefState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Sin almacenamiento, la preferencia dura lo que la pestaña.
    }
  }, []);

  const { ahorro, automatico } = resolverAhorro(pref, bateria);

  // El CSS reacciona a `data-ahorro` para desactivar animaciones y el fondo.
  useEffect(() => {
    if (!montado) return;
    document.documentElement.dataset.ahorro = ahorro ? "1" : "0";
  }, [ahorro, montado]);

  const value = useMemo<EstadoAhorro>(
    () => ({ ahorro, pref, bateria, automatico, setPref }),
    [ahorro, pref, bateria, automatico, setPref],
  );

  return <SaveModeContext.Provider value={value}>{children}</SaveModeContext.Provider>;
}

export function useSaveMode(): EstadoAhorro {
  const ctx = useContext(SaveModeContext);
  if (!ctx) throw new Error("useSaveMode debe usarse dentro de <SaveModeProvider>");
  return ctx;
}
