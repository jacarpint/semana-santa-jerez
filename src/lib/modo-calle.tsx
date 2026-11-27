"use client";

/**
 * Modo calle: un solo interruptor para las tres cosas que importan cuando el
 * móvil se usa en la calle con una mano: pantalla encendida, reloj espaciado y
 * sin animaciones. Antes eran tres ajustes repartidos entre el reloj, la
 * batería y la calidad 3D.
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
import { useSaveMode } from "./save-mode";
import { activarPantalla, alLiberarPantalla, desactivarPantalla, wakeLockSoportado } from "./wake-lock";

export interface EstadoModoCalle {
  activo: boolean;
  disponible: boolean;
  denegado: boolean;
  alternar: () => void;
}

const ModoCalleContext = createContext<EstadoModoCalle | null>(null);

export function ModoCalleProvider({ children }: { children: ReactNode }) {
  const { pref, setPref } = useSaveMode();
  const [disponible, setDisponible] = useState(false);
  const [denegado, setDenegado] = useState(false);
  // «on» es el modo calle; «auto» deja que el dispositivo decida por batería.
  const activo = pref === "on";

  useEffect(() => {
    setDisponible(wakeLockSoportado());
  }, []);

  useEffect(() => {
    if (!activo) {
      void desactivarPantalla();
      return;
    }
    let vigente = true;
    const pedir = () => {
      void activarPantalla().then((ok) => {
        if (!vigente) return;
        setDenegado(!ok);
      });
    };
    pedir();
    alLiberarPantalla(() => {
      if (vigente) setPref("auto");
    });
    const onVisibility = () => {
      if (document.visibilityState === "visible" && vigente) pedir();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      vigente = false;
      document.removeEventListener("visibilitychange", onVisibility);
      alLiberarPantalla(null);
      void desactivarPantalla();
    };
  }, [activo, setPref]);

  const alternar = useCallback(() => {
    setDenegado(false);
    setPref(activo ? "auto" : "on");
  }, [activo, setPref]);

  const value = useMemo<EstadoModoCalle>(
    () => ({ activo, disponible, denegado, alternar }),
    [activo, disponible, denegado, alternar],
  );

  return <ModoCalleContext.Provider value={value}>{children}</ModoCalleContext.Provider>;
}

export function useModoCalle(): EstadoModoCalle {
  const ctx = useContext(ModoCalleContext);
  if (!ctx) throw new Error("useModoCalle debe usarse dentro de <ModoCalleProvider>");
  return ctx;
}
