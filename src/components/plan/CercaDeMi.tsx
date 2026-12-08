"use client";

import { useEffect, useRef, useState } from "react";
import { MapPin, Vibrate } from "lucide-react";
import { cn } from "@/lib/cn";
import {
  RADIO_CERCA_M,
  debeAvisar,
  distanciaCortejo,
  guardarAvisos,
  guardarPreferenciaCerca,
  leerAvisos,
  leerPreferenciaCerca,
} from "@/lib/proximity";
import type { DayId, LatLng } from "@/lib/types";

interface Favorita {
  slug: string;
  nombreCorto: string;
}

interface PosicionApi {
  slug: string;
  nombre: string;
  posicion: LatLng | null;
  cola: LatLng | null;
}

/**
 * Aviso visual y vibración cuando una cofradía guardada pasa a menos de 150 m.
 * La ubicación se queda en el navegador; solo se consulta la API de posiciones.
 */
export function CercaDeMi({
  favoritos,
  dia,
  hora,
}: {
  favoritos: Favorita[];
  dia: DayId;
  hora: string;
}) {
  const [montado, setMontado] = useState(false);
  const [activo, setActivo] = useState(false);
  const [estado, setEstado] = useState("Desactivado");
  const [alerta, setAlerta] = useState<{ nombre: string; distancia: number } | null>(null);
  const [vibra, setVibra] = useState(true);
  const [posicionVersion, setPosicionVersion] = useState(0);

  const posicionRef = useRef<LatLng | null>(null);
  const horaRef = useRef(hora);
  const favoritosKey = favoritos.map((f) => f.slug).join(",");

  useEffect(() => {
    horaRef.current = hora;
  }, [hora]);

  useEffect(() => {
    setMontado(true);
    setActivo(leerPreferenciaCerca().activo);
    setVibra(typeof navigator !== "undefined" && typeof navigator.vibrate === "function");
  }, []);

  useEffect(() => {
    if (!montado) return;
    if (!activo) {
      posicionRef.current = null;
      setEstado("Desactivado");
      return;
    }
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setEstado("Este navegador no permite compartir la ubicación.");
      return;
    }

    setEstado("Pidiendo permiso de ubicación…");
    const watch = navigator.geolocation.watchPosition(
      (pos) => {
        posicionRef.current = { lat: pos.coords.latitude, lon: pos.coords.longitude };
        setEstado("Ubicación activa. Buscando cofradías cerca…");
        setPosicionVersion((v) => v + 1);
      },
      () => setEstado("No se pudo obtener la ubicación. Revisa los permisos del navegador."),
      { enableHighAccuracy: false, maximumAge: 15_000, timeout: 10_000 },
    );

    return () => navigator.geolocation.clearWatch(watch);
  }, [activo, montado]);

  useEffect(() => {
    if (!activo || !montado) return;
    let cancelado = false;

    const comprobar = async () => {
      if (document.hidden) return;
      const usuario = posicionRef.current;
      if (!usuario || favoritos.length === 0) return;

      try {
        const respuesta = await fetch(
          `/api/positions?day=${dia}&time=${encodeURIComponent(horaRef.current)}`,
          { cache: "no-store" },
        );
        if (!respuesta.ok) return;
        const datos = (await respuesta.json()) as { cofradias?: PosicionApi[] };
        if (cancelado || !Array.isArray(datos.cofradias)) return;

        const ultimos = leerAvisos();
        const ahora = Date.now();
        for (const favorita of favoritos) {
          const vivo = datos.cofradias.find((c) => c.slug === favorita.slug);
          if (!vivo) continue;
          const distancia = distanciaCortejo(vivo.posicion, vivo.cola, usuario);
          if (distancia === null) continue;
          if (!debeAvisar(distancia, ultimos[favorita.slug] ?? null, ahora)) continue;

          ultimos[favorita.slug] = ahora;
          guardarAvisos(ultimos);
          setAlerta({ nombre: favorita.nombreCorto, distancia });
          if (typeof navigator.vibrate === "function") {
            navigator.vibrate([200, 100, 200]);
          }
          break;
        }
      } catch {
        // Sin red se mantiene el último estado; no se avisa de nada.
      }
    };

    comprobar();
    const id = window.setInterval(comprobar, 30_000);
    const onVisible = () => {
      if (!document.hidden) comprobar();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelado = true;
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
    // favoritosKey resume el contenido del array sin reiniciar en cada render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activo, montado, dia, favoritosKey, posicionVersion]);

  useEffect(() => {
    if (!alerta) return;
    const id = window.setTimeout(() => setAlerta(null), 30_000);
    return () => window.clearTimeout(id);
  }, [alerta]);

  const alternar = () => {
    const siguiente = !activo;
    setActivo(siguiente);
    guardarPreferenciaCerca(siguiente);
    setAlerta(null);
    if (!siguiente) {
      posicionRef.current = null;
      setEstado("Desactivado");
    }
  };

  if (favoritos.length === 0) return null;

  return (
    <section className="card p-5 sm:p-6" aria-labelledby="cerca-titulo">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="eyebrow flex items-center gap-2">
            <Vibrate className="h-4 w-4" aria-hidden />
            Accesibilidad en la calle
          </p>
          <h2 id="cerca-titulo" className="display mt-2 text-2xl text-cream">
            Cerca de mí
          </h2>
          <p className="text-body mt-2 max-w-xl">
            Vibra y muestra un aviso cuando una cofradía de Mi Semana pasa a menos de{" "}
            {RADIO_CERCA_M} m. Solo funciona con la app abierta y la ubicación activa; la ubicación
            no sale de tu dispositivo.
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={activo}
          aria-label="Avisar cuando una cofradía pase cerca"
          onClick={alternar}
          disabled={!montado}
          className="focus-ring grid h-11 w-16 shrink-0 place-items-center self-start rounded-full disabled:opacity-60"
        >
          <span
            className={cn(
              "relative block h-8 w-14 rounded-full border transition",
              activo ? "border-emerald-400/50 bg-emerald-400/25" : "border-white/15 bg-white/10",
            )}
          >
            <span
              className={cn(
                "absolute top-1 h-6 w-6 rounded-full bg-cream transition-all",
                activo ? "left-[26px]" : "left-1",
              )}
            />
          </span>
        </button>
      </div>

      <p className="text-small mt-3 flex items-center gap-2" role="status">
        <MapPin className="h-4 w-4 text-gold-300" aria-hidden />
        {estado}
      </p>

      {!vibra && activo && (
        <p className="text-small mt-1">
          Este dispositivo no permite vibrar; el aviso aparecerá en pantalla.
        </p>
      )}

      <div role="alert" aria-live="assertive">
        {alerta && (
          <p className="mt-4 rounded-xl border border-gold-400/35 bg-gold-400/[0.08] px-4 py-3 text-sm text-gold-100">
            <strong>{alerta.nombre}</strong> está a {Math.round(alerta.distancia)} m. Mira hacia la
            calle.
          </p>
        )}
      </div>

      <p className="sr-only">
        Los avisos se repiten como máximo cada 15 minutos por cofradía.
      </p>
    </section>
  );
}
