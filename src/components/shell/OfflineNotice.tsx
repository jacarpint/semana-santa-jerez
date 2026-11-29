"use client";

import { useEffect, useState } from "react";
import { WifiOff } from "lucide-react";

/**
 * Aviso honesto de que la app funciona con datos guardados. La agenda y los
 * recorridos precargados siguen disponibles; el mapa en directo y la meteo
 * pueden estar desactualizados.
 */
export function OfflineNotice({ compacto = false }: { compacto?: boolean }) {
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

  if (compacto) {
    return (
      <div
        role="status"
        className="surface pointer-events-auto flex items-center gap-2 self-start rounded-full border-orange-400/30 bg-orange-400/[0.12] px-3 py-1.5 text-xs font-medium text-orange-100 shadow-lg shadow-black/40 backdrop-blur"
      >
        <WifiOff className="h-3.5 w-3.5 shrink-0" aria-hidden />
        Sin conexión · datos guardados
      </div>
    );
  }

  return (
    <div
      role="status"
      className="surface mb-5 flex items-start gap-3 border-orange-400/25 bg-orange-400/[0.07] px-5 py-4"
    >
      <WifiOff className="mt-0.5 h-5 w-5 shrink-0 text-orange-200" aria-hidden />
      <p className="text-sm leading-[1.7] text-orange-100">
        <strong className="font-semibold text-orange-50">Sin conexión.</strong> Estás viendo la agenda y los recorridos guardados. El mapa en
        directo, las rutas nuevas y la previsión del tiempo pueden estar desactualizados.
      </p>
    </div>
  );
}
