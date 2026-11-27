"use client";

import { useEffect, useState } from "react";
import { WifiOff } from "lucide-react";

/**
 * Aviso honesto de que la app funciona con datos guardados. La agenda y los
 * recorridos precargados siguen disponibles; el mapa en directo y la meteo
 * pueden estar desactualizados.
 */
export function OfflineNotice() {
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    const actualizar = () => setOffline(!navigator.onLine);
    actualizar();
    window.addEventListener("online", actualizar);
    window.addEventListener("offline", actualizar);
    return () => {
      window.removeEventListener("online", actualizar);
      window.removeEventListener("offline", actualizar);
    };
  }, []);

  if (!offline) return null;

  return (
    <div
      role="status"
      className="mb-4 flex items-start gap-2 rounded-2xl border border-orange-400/25 bg-orange-400/[0.08] px-4 py-3 text-xs leading-relaxed text-orange-100"
    >
      <WifiOff className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
      <p>
        <strong>Sin conexión.</strong> Estás viendo la agenda y los recorridos guardados. El mapa en
        directo, las rutas nuevas y la previsión del tiempo pueden estar desactualizados.
      </p>
    </div>
  );
}
