"use client";

/**
 * Página `/mapa`: seguimiento en vivo de la Semana Santa de Jerez.
 *
 * Mapa a pantalla completa debajo del encabezado fijo, con panel lateral en
 * escritorio y hoja inferior en móvil. Todo se calcula con el reloj de la app
 * (`useSimClock`), de modo que se puede recorrer la semana entera sin tocar la
 * fecha del dispositivo.
 */

import dynamic from "next/dynamic";
import { Suspense, useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowRight,
  CalendarClock,
  Check,
  ChevronDown,
  ChevronUp,
  Compass,
  Crosshair,
  Layers,
  LocateFixed,
  Maximize2,
  Minimize2,
  Minus,
  Plus,
  Radio,
  Rotate3d,
  RotateCcw,
  RotateCw,
  Route,
  Share2,
  Users,
  X,
} from "lucide-react";
import { useSimClock } from "@/lib/sim-clock";
import { getEstadoEnVivo } from "@/lib/simulator";
import { DEMO_DAYS, getDay } from "@/lib/demo-clock";
import { distanciaCortejo } from "@/lib/proximity";
import { getLineaControl } from "@/lib/live/linea-control";
import type {
  Cofradia,
  CofradiaAgenda,
  CofradiaEnVivo,
  CorteActivo,
  DayId,
  LatLng,
  Punto,
  PuntoRecomendado,
} from "@/lib/types";
import { getSnapshotDelMapa, type PuntoMapa } from "@/lib/live/snapshot";
import { filtrarCortesPorOcultas } from "@/lib/cortes";
import { MARGEN_CORTE_MIN } from "@/lib/config/cortes";
import { fmtHora, fmtMinutos } from "@/lib/format";
import { DemoNotice } from "@/components/ui";
import { OfflineNotice } from "@/components/shell/OfflineNotice";
import { cn } from "@/lib/cn";
import { resolverAlias } from "@/lib/slug-alias";
import { getPoint } from "@/lib/data/places";
import { TimeScrubber } from "@/components/map/TimeScrubber";
import { MapLegend, cuentaCapasActivas } from "@/components/map/MapLegend";
import { type CapasVisibles, capasIniciales } from "@/lib/map-view/capas";
import {
  estadoInicialMapa,
  parsearParametrosMapa,
  reducerVistaMapa,
} from "@/lib/map-view/store";
import type { PaddingCamara } from "@/lib/map-view/camara";
import { CofradiaQuickCard } from "@/components/map/CofradiaQuickCard";
import { ListaEnLaCalle } from "@/components/map/ListaEnLaCalle";
import { MapQuickLegend } from "@/components/map/MapQuickLegend";
import { PanelPuntos } from "@/components/map/PanelPuntos";
import { MeteoPanel } from "@/components/map/MeteoPanel";
import { FuenteDatos } from "@/components/map/FuenteDatos";
import { RADAR_AEMET_BOUNDS, type RadarData, type VientoData } from "@/lib/weather-layers";
import { ESTILOS_MAPA } from "@/components/map/estilos";
import { useTema } from "@/components/shell/TemaToggle";
import { useHojaArrastre } from "@/components/map/useHojaArrastre";
import type { LiveMapHandle } from "@/components/map/LiveMap";

const LiveMap = dynamic(() => import("@/components/map/LiveMap"), {
  ssr: false,
  loading: () => (
    <div className="absolute inset-0 grid place-items-center bg-night-900">
      <div className="surface flex items-center gap-3 rounded-full px-5 py-3 text-sm text-cream/90">
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-gold-300/70 border-t-transparent" aria-hidden />
        Preparando el mapa en vivo…
      </div>
    </div>
  ),
});

interface MapaDia {
  day: DayId;
  fecha: string;
  aliases?: Record<string, string>;
  cofradias: Cofradia[];
  puntos: PuntoMapa[];
  servicios: Punto[];
  agenda: CofradiaAgenda[];
  margenCorteMin?: number;
}

export default function MapaPage() {
  return (
    <Suspense fallback={<CargandoMapa />}>
      <MapaContenido />
    </Suspense>
  );
}

function CargandoMapa({
  error = false,
  onReintentar,
}: {
  error?: boolean;
  onReintentar?: () => void;
}) {
  return (
    <section className="fixed inset-0 z-10 grid place-items-center bg-night-900" aria-label="Cargando el mapa en vivo">
      <div className="surface-strong flex flex-col items-center gap-4 px-6 py-5 text-base text-cream/90">
        <div className="flex items-center gap-3">
          {!error && (
            <span className="h-5 w-5 animate-spin rounded-full border-2 border-gold-300/70 border-t-transparent" aria-hidden />
          )}
          {error
            ? "No se han podido cargar los recorridos. Comprueba tu conexión."
            : "Preparando el seguimiento en vivo…"}
        </div>
        {error && onReintentar && (
          <button type="button" onClick={onReintentar} className="btn-outline px-5">
            Reintentar
          </button>
        )}
      </div>
    </section>
  );
}

function MapaContenido() {
  const { now, day, isDemo, mode, label, clock, setSimulated, advanceMinutes, setVelocidad, velocidad } =
    useSimClock();
  const mapaRef = useRef<LiveMapHandle | null>(null);
  const searchParams = useSearchParams();
  const cofradiaUrlAplicadaRef = useRef("");
  const puntoUrlAplicadoRef = useRef("");
  const capaUrlAplicadaRef = useRef(false);
  const centrarUrlPendienteRef = useRef(false);
  const enlaceTimeoutRef = useRef<number | null>(null);
  const errorTimeoutRef = useRef<number | null>(null);
  const barraTiempoRef = useRef<HTMLDivElement | null>(null);
  const asaBotonRef = useRef<HTMLButtonElement | null>(null);
  const meteoPendienteRef = useRef(false);
  const [paddingMapa, setPaddingMapa] = useState<PaddingCamara | null>(null);
  const [escritorio, setEscritorio] = useState(false);
  const tema = useTema();
  const temaAnteriorRef = useRef<string | null>(null);

  const [vista, dispatch] = useReducer(reducerVistaMapa, undefined, () =>
    estadoInicialMapa(typeof window === "undefined" ? undefined : window.innerWidth),
  );

  // El mapa acompaña al tema: de noche, «Noche cofrade»; de día, un estilo
  // claro con edificios para seguir leyendo las calles a pleno sol.
  useEffect(() => {
    if (temaAnteriorRef.current === tema) return;
    const primeraVez = temaAnteriorRef.current === null;
    temaAnteriorRef.current = tema;
    const indice = ESTILOS_MAPA.findIndex((estilo) => estilo.id === (tema === "dia" ? "dia-cal" : "noche-cofrade"));
    if (indice < 0) return;
    // En el primer render de noche el reducer ya parte del estilo nocturno.
    if (primeraVez && tema === "noche") return;
    dispatch({ tipo: "setEstilo", indice });
  }, [tema]);
  const {
    seleccionadaId,
    seguir,
    hojaSnap,
    pestañaHoja,
    capas,
    estiloIndex,
    vista3d,
    pitch,
    rutaCompleta,
    ocultas,
    puntoDestacado,
  } = vista;
  const hojaAbierta = hojaSnap !== "peek";

  // La hoja se arrastra con el dedo. El hook escribe la altura directamente en
  // el nodo para que el mapa no se reencuadre en cada fotograma.
  const {
    hojaRef,
    hojaNodo,
    asaRef,
    manejadores: manejadoresHoja,
    consumirClic,
  } = useHojaArrastre({
    snap: hojaSnap,
    onSnap: (snap) => dispatch({ tipo: "setHojaSnap", snap }),
    deshabilitado: escritorio,
  });

  const restablecerCapas = () => {
    dispatch({ tipo: "setCapas", capas: capasIniciales(window.innerWidth) });
  };

  /** Flechas del tablist: mueve el foco y la pestaña, saltando las ocultas. */
  const moverPestanaHoja = (paso: number) => {
    const orden = ["cortejos", "puntos", "mapa"] as const;
    const actual = orden.indexOf(pestañaHoja);
    for (let i = 1; i <= orden.length; i++) {
      const siguiente = orden[(actual + paso * i + orden.length * 2) % orden.length];
      if (!siguiente) continue;
      const boton = document.getElementById(`tab-hoja-${siguiente}`);
      if (boton && boton.offsetParent !== null) {
        dispatch({ tipo: "setPestañaHoja", pestaña: siguiente });
        boton.focus();
        return;
      }
    }
  };

  const [miUbicacion, setMiUbicacion] = useState<LatLng | null>(null);
  const [ubicacionEstado, setUbicacionEstado] = useState<
    "inactiva" | "pidiendo" | "lista" | "denegada" | "error"
  >("inactiva");
  const [enlaceCopiado, setEnlaceCopiado] = useState(false);
  const [errorCompartir, setErrorCompartir] = useState(false);
  const [intentoCarga, setIntentoCarga] = useState(0);

  // Capas meteo: el frame de radar y la rejilla de viento se cargan solo al
  // activarlas; no pesan en la primera visita al mapa.
  const [radar, setRadar] = useState<RadarData | null>(null);
  const [radarFrame, setRadarFrame] = useState(0);
  const [radarPlaying, setRadarPlaying] = useState(false);
  const [viento, setViento] = useState<VientoData | null>(null);

  // Atajos de simulación: solo cuando el foco no está en un control.
  useEffect(() => {
    const alPulsar = (evento: KeyboardEvent) => {
      const destino = evento.target as HTMLElement | null;
      if (
        destino?.isContentEditable ||
        ["INPUT", "SELECT", "TEXTAREA", "BUTTON", "SUMMARY"].includes(destino?.tagName ?? "")
      ) {
        return;
      }
      if (evento.code === "Space") {
        evento.preventDefault();
        setSimulated({});
        setVelocidad(velocidad > 0 ? 0 : 1);
      } else if (evento.key === "ArrowLeft") {
        evento.preventDefault();
        advanceMinutes(-5);
      } else if (evento.key === "ArrowRight") {
        evento.preventDefault();
        advanceMinutes(5);
      }
    };
    window.addEventListener("keydown", alPulsar);
    return () => window.removeEventListener("keydown", alPulsar);
  }, [advanceMinutes, setSimulated, setVelocidad, velocidad]);

  // Los avisos de "copiado"/"error" se autolimpian; al desmontar no deben
  // quedar callbacks apuntando a estado que ya no existe.
  useEffect(
    () => () => {
      if (enlaceTimeoutRef.current !== null) window.clearTimeout(enlaceTimeoutRef.current);
      if (errorTimeoutRef.current !== null) window.clearTimeout(errorTimeoutRef.current);
    },
    [],
  );

  useEffect(() => {
    const consulta = window.matchMedia("(min-width: 1024px)");
    const actualizar = () => setEscritorio(consulta.matches);
    actualizar();
    consulta.addEventListener("change", actualizar);
    return () => consulta.removeEventListener("change", actualizar);
  }, []);

  // Escape pliega la hoja y devuelve el foco al tirador, igual que el botón X.
  useEffect(() => {
    if (escritorio || !hojaAbierta) return;
    const alPulsar = (evento: KeyboardEvent) => {
      if (evento.key !== "Escape") return;
      dispatch({ tipo: "setHojaSnap", snap: "peek" });
      asaBotonRef.current?.focus();
    };
    document.addEventListener("keydown", alPulsar);
    return () => document.removeEventListener("keydown", alPulsar);
  }, [escritorio, hojaAbierta]);

  // Al llegar desde /meteo con ?capa=..., la hoja se abre en «Capas» y la
  // tarjeta de meteo (que vive bajo la lista de capas) se lleva a la vista.
  useEffect(() => {
    if (!meteoPendienteRef.current) return;
    if (escritorio || !hojaAbierta || pestañaHoja !== "mapa") return;
    meteoPendienteRef.current = false;
    const temporizador = window.setTimeout(() => {
      document.getElementById("meteo-hoja")?.scrollIntoView({ block: "start" });
    }, 260);
    return () => window.clearTimeout(temporizador);
  }, [escritorio, hojaAbierta, pestañaHoja]);

  const [datosMapa, setDatosMapa] = useState<MapaDia | null>(null);
  const [errorMapa, setErrorMapa] = useState(false);
  // Mismo valor que usan /api/closures y /api/rutas, servido por /api/mapa.
  // El valor de entorno solo es el respaldo si la respuesta no lo trae.
  const margenCorteMin = datosMapa?.margenCorteMin ?? MARGEN_CORTE_MIN;

  // El encuadre de cámara se calcula con las alturas reales de la barra
  // superior y de la hoja, no con números mágicos. Se mide con debounce para
  // no recentrar el mapa en cada fotograma de la animación de la hoja.
  useEffect(() => {
    if (!datosMapa) return;
    let timer: number | null = null;

    const medir = () => {
      if (timer !== null) window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        const barra = barraTiempoRef.current?.getBoundingClientRect();
        const hoja = hojaNodo.current?.getBoundingClientRect();
        if (!barra || !hoja) return;

        const ancho = window.innerWidth;
        const alto = window.innerHeight;
        const arriba = Math.round(barra.bottom + (ancho >= 1024 ? 16 : 12));
        // Al maximizar, la hoja empieza bajo la cabecera y el padding no puede
        // sumar más que el viewport: se deja una franja mínima de mapa.
        const abajo = Math.min(
          Math.round(alto - hoja.top + 12),
          Math.max(0, alto - arriba - 120),
        );
        const siguiente: PaddingCamara =
          ancho >= 1024
            ? {
                top: arriba,
                bottom: 80,
                left: Math.round(hoja.right + 24),
                right: 60,
              }
            : {
                top: arriba,
                bottom: abajo,
                left: 16,
                right: 16,
              };

        setPaddingMapa((prev) =>
          prev &&
          prev.top === siguiente.top &&
          prev.bottom === siguiente.bottom &&
          prev.left === siguiente.left &&
          prev.right === siguiente.right
            ? prev
            : siguiente,
        );
      }, 120);
    };

    medir();
    const observador = new ResizeObserver(medir);
    if (barraTiempoRef.current) observador.observe(barraTiempoRef.current);
    if (hojaNodo.current) observador.observe(hojaNodo.current);
    window.addEventListener("resize", medir);
    return () => {
      if (timer !== null) window.clearTimeout(timer);
      observador.disconnect();
      window.removeEventListener("resize", medir);
    };
  }, [datosMapa, escritorio]);

  // Los recorridos completos se piden por día: el navegador no descarga los
  // hitos de las 46 cofradías para pintar una sola jornada.
  useEffect(() => {
    const controller = new AbortController();
    setDatosMapa(null);
    setErrorMapa(false);
    // Si la petición se cuelga, mostrar el estado de error con reintento en vez
    // de dejar el mapa para siempre en «Preparando el seguimiento…».
    const temporizador = window.setTimeout(() => {
      setErrorMapa(true);
      controller.abort();
    }, 12_000);
    fetch(`/api/mapa?day=${day}`, { signal: controller.signal })
      .then((respuesta) => (respuesta.ok ? respuesta.json() : null))
      .then((datos: MapaDia | null) => {
        window.clearTimeout(temporizador);
        if (datos) setDatosMapa(datos);
        else setErrorMapa(true);
      })
      .catch((error) => {
        window.clearTimeout(temporizador);
        if (error instanceof DOMException && error.name === "AbortError") return;
        setErrorMapa(true);
      });
    return () => {
      window.clearTimeout(temporizador);
      controller.abort();
    };
  }, [day, intentoCarga]);

  // Radar observado: se pide al activar la capa y se refresca cada 5 minutos
  // mientras siga activa. AEMET publica un marco nuevo cada 10 min, con un
  // retraso de 10–20 min; el panel siempre muestra la hora del marco.
  useEffect(() => {
    if (!capas.radar) return;
    let vigente = true;
    let primera = true;

    const cargar = () => {
      fetch("/api/radar")
        .then((respuesta) => (respuesta.ok ? respuesta.json() : null))
        .then((datos: RadarData | null) => {
          if (!vigente) return;
          const siguiente: RadarData = datos ?? {
            actualizado: null,
            fuente: null,
            frames: [],
            bounds: RADAR_AEMET_BOUNDS,
          };
          setRadar(siguiente);
          setRadarFrame((indice) =>
            primera
              ? Math.max(0, siguiente.frames.length - 1)
              : Math.min(indice, Math.max(0, siguiente.frames.length - 1)),
          );
          primera = false;
        })
        .catch(() => {
          if (!vigente) return;
          setRadar((anterior) =>
            anterior ?? {
              actualizado: null,
              fuente: null,
              frames: [],
              bounds: RADAR_AEMET_BOUNDS,
            },
          );
        });
    };

    cargar();
    const intervalo = window.setInterval(cargar, 300_000);
    return () => {
      vigente = false;
      window.clearInterval(intervalo);
    };
  }, [capas.radar]);

  // Viento: rejilla de Open-Meteo al activar la capa.
  useEffect(() => {
    if (!capas.viento || viento) return;
    let activo = true;
    fetch("/api/viento")
      .then((respuesta) => (respuesta.ok ? respuesta.json() : null))
      .then((datos: VientoData | null) => {
        if (activo) setViento(datos ?? { actualizado: "", puntos: [] });
      })
      .catch(() => {
        if (activo) setViento({ actualizado: "", puntos: [] });
      });
    return () => {
      activo = false;
    };
  }, [capas.viento, viento]);

  // Bucle del radar. Se detiene al apagar la capa o al desmontar.
  useEffect(() => {
    if (!radarPlaying || !radar || radar.frames.length < 2) return;
    const intervalo = window.setInterval(() => {
      setRadarFrame((indice) => (indice + 1) % radar.frames.length);
    }, 850);
    return () => window.clearInterval(intervalo);
  }, [radarPlaying, radar]);

  useEffect(() => {
    if (!capas.radar) setRadarPlaying(false);
  }, [capas.radar]);

  // Enlace desde Meteo: /mapa?capa=radar o /mapa?capa=viento. Se aplica una
  // sola vez para no volver a encender la capa si la persona la apaga.
  useEffect(() => {
    if (capaUrlAplicadaRef.current) return;
    const capa = searchParams.get("capa");
    if (capa !== "radar" && capa !== "viento") return;
    capaUrlAplicadaRef.current = true;
    if (!capas[capa]) dispatch({ tipo: "alternarCapa", clave: capa });
    // En móvil los controles meteo viven en la pestaña «Capas»: al llegar
    // desde /meteo se abre la hoja ahí y se lleva la tarjeta a la vista.
    if (window.innerWidth < 1024) {
      meteoPendienteRef.current = true;
      dispatch({ tipo: "setPestañaHoja", pestaña: "mapa" });
    }
  }, [searchParams, capas]);

  const cofradiasDelDia = useMemo(() => datosMapa?.cofradias ?? [], [datosMapa]);

  const snapshot = useMemo(
    () =>
      getSnapshotDelMapa({
        day,
        now,
        cofradias: cofradiasDelDia,
        puntos: datosMapa?.puntos ?? [],
        servicios: datosMapa?.servicios ?? [],
        agenda: datosMapa?.agenda ?? [],
        margenCorteMin,
      }),
    [day, now, cofradiasDelDia, datosMapa, margenCorteMin],
  );

  // Ocultar una cofradía en la leyenda también retira su corte dinámico.
  // La carrera oficial (fija) se mantiene siempre.
  const cortesVisibles = useMemo(
    () => filtrarCortesPorOcultas(snapshot.cortes, ocultas),
    [snapshot.cortes, ocultas],
  );

  // Al cambiar de día, una cofradía seleccionada puede dejar de existir.
  useEffect(() => {
    dispatch({
      tipo: "validarSeleccion",
      idsDelDia: cofradiasDelDia.map((cofradia) => cofradia.id),
    });
  }, [cofradiasDelDia, seleccionadaId]);

  const cofradiaSeleccionada = useMemo(
    () => (seleccionadaId ? cofradiasDelDia.find((c) => c.id === seleccionadaId) ?? null : null),
    [cofradiasDelDia, seleccionadaId],
  );

  const vivoSeleccionada = useMemo(
    () => (cofradiaSeleccionada ? getEstadoEnVivo(cofradiaSeleccionada, now) : null),
    [cofradiaSeleccionada, now],
  );

  /** Resumen del cortejo elegido para el tirador de la hoja. */
  const lineaSeleccionada = useMemo(
    () => (cofradiaSeleccionada ? getLineaControl(cofradiaSeleccionada, now) : null),
    [cofradiaSeleccionada, now],
  );

  // Momento compartido: /mapa?dia=sabado-santo&hora=21:10. Se aplica una sola
  // vez al abrir el enlace para no pisar lo que haga el usuario después.
  const momentoAplicadoRef = useRef(false);
  useEffect(() => {
    if (momentoAplicadoRef.current) return;
    const { dia: diaParam, hora: horaValida } = parsearParametrosMapa(searchParams);
    if (!diaParam && !horaValida) return;
    momentoAplicadoRef.current = true;
    const diaValido = DEMO_DAYS.find((opcion) => opcion.id === diaParam)?.id;
    if (!diaValido && !horaValida) return;
    setSimulated({
      ...(diaValido ? { day: diaValido } : {}),
      ...(horaValida ? { time: horaValida } : {}),
    });
  }, [searchParams, setSimulated]);

  // Vista 3D compartida: /mapa?vista=3d (y /3d, que redirige aquí). Se aplica
  // una sola vez para no pisar lo que el usuario elija después.
  const vistaUrlAplicadaRef = useRef(false);
  useEffect(() => {
    if (vistaUrlAplicadaRef.current) return;
    if (!parsearParametrosMapa(searchParams).vista3d) return;
    vistaUrlAplicadaRef.current = true;
    dispatch({ tipo: "setVista3d", activa: true });
  }, [searchParams]);

  // Enlaces externos: /mapa?cofradia=<slug>&point=<pointId>. Cada parámetro
  // tiene su propio registro: resolver antes el punto no debe impedir que la
  // cofradía se seleccione cuando lleguen los datos de su día.
  useEffect(() => {
    const { cofradia: slugParam, point } = parsearParametrosMapa(searchParams);
    const pointId = point;
    if ((!slugParam || cofradiaUrlAplicadaRef.current === slugParam) &&
        (!pointId || puntoUrlAplicadoRef.current === pointId)) return;
    if (!datosMapa) return;
    // Un enlace compartido o impreso puede llevar el slug anterior al renombrado.
    const slug = slugParam ? resolverAlias(datosMapa.aliases ?? {}, slugParam) : null;

    // Si el enlace trae día/hora, ese es el "momento" compartido y manda:
    // no lo sobrescribimos con la hora sugerida de la cofradía.
    const { dia: diaParam, hora: horaCompartida } = parsearParametrosMapa(searchParams);

    if (slug && cofradiaUrlAplicadaRef.current !== slug) {
      const enAgenda = datosMapa.agenda.find((c) => c.slug === slug);
      if (enAgenda && enAgenda.dia !== datosMapa.day && !diaParam) {
        // La cofradía es de otro día: movemos el reloj y esperamos a que
        // lleguen sus recorridos antes de seleccionarla.
        setSimulated({
          day: enAgenda.dia,
          time: horaCompartida ?? getDay(enAgenda.dia).horaSugerida,
        });
        return;
      }
      const cofradia = datosMapa.cofradias.find((c) => c.slug === slug);
      if (cofradia) {
        cofradiaUrlAplicadaRef.current = slugParam ?? "";
        if (!diaParam) {
          setSimulated({
            day: cofradia.dia,
            time: horaCompartida ?? getDay(cofradia.dia).horaSugerida,
          });
        }
        // Abrir la hoja móvil: si no, «Ficha» queda fuera de vista.
        dispatch({ tipo: "seleccionar", id: cofradia.id });
        centrarUrlPendienteRef.current = true;
      }
    }

    if (pointId && puntoUrlAplicadoRef.current !== pointId) {
      const encontrado = datosMapa.puntos.find(
        ({ punto, recomendado }) => punto.id === pointId || recomendado.id === pointId,
      );
      if (encontrado) {
        puntoUrlAplicadoRef.current = pointId;
        dispatch({
          tipo: "setPuntoDestacado",
          punto: { punto: encontrado.punto, recomendado: encontrado.recomendado },
        });
      } else {
        // El dataset puede no recomendar el punto, pero el enlace trae su id:
        // se abre igual con la ficha básica del lugar.
        try {
          const punto = getPoint(pointId);
          puntoUrlAplicadoRef.current = pointId;
          dispatch({ tipo: "setPuntoDestacado", punto: { punto } });
        } catch {
          // Id desconocido: no hay nada que mostrar.
        }
      }
    }
  }, [searchParams, setSimulated, datosMapa]);

  // Si venimos de un enlace con cofradía, encuadramos su recorrido en cuanto
  // el mapa está montado (el módulo de MapLibre se carga en diferido).
  useEffect(() => {
    if (!cofradiaSeleccionada || !centrarUrlPendienteRef.current) return;
    let intentos = 0;
    const intervalo = window.setInterval(() => {
      intentos += 1;
      if (mapaRef.current) {
        mapaRef.current.encuadrarSeleccion();
        centrarUrlPendienteRef.current = false;
        window.clearInterval(intervalo);
      } else if (intentos > 60) {
        centrarUrlPendienteRef.current = false;
        window.clearInterval(intervalo);
      }
    }, 200);
    return () => window.clearInterval(intervalo);
  }, [cofradiaSeleccionada]);

  const alternarCofradia = (id: string) => dispatch({ tipo: "alternarOculta", id });

  const seleccionar = (id: string | null) => dispatch({ tipo: "seleccionar", id });

  const centrarEnCorte = (corte: CorteActivo) => {
    mapaRef.current?.centrarEnCorte(corte);
    dispatch({ tipo: "setHojaSnap", snap: "peek" });
  };

  const totalCortes = cortesVisibles.length;

  const radarActual =
    radar && radar.frames.length > 0
      ? radar.frames[Math.min(radarFrame, radar.frames.length - 1)] ?? null
      : null;

  /** Próximo paso de un cortejo por un control: la lectura útil de la hoja. */
  const proximoPaso = useMemo(() => {
    let mejor: {
      vivo: CofradiaEnVivo;
      nombre: string;
      hora: string;
      minutos: number;
    } | null = null;
    for (const vivo of snapshot.vivos) {
      const parada = getLineaControl(vivo.cofradia, now).siguiente;
      if (!parada || parada.minutosParaCabeza <= 0) continue;
      if (!mejor || parada.minutosParaCabeza < mejor.minutos) {
        mejor = {
          vivo,
          nombre: parada.nombreCorto,
          hora: parada.horaCabeza,
          minutos: parada.minutosParaCabeza,
        };
      }
    }
    return mejor;
  }, [snapshot.vivos, now]);

  /** Cofradía en la calle más cercana al usuario (si ha compartido ubicación). */
  const cercana = useMemo(() => {
    if (!miUbicacion) return null;
    let mejor: { nombre: string; distancia: number } | null = null;
    for (const vivo of snapshot.vivos) {
      const distancia = distanciaCortejo(vivo.posicion, vivo.cola, miUbicacion);
      if (distancia === null) continue;
      if (!mejor || distancia < mejor.distancia) {
        mejor = { nombre: vivo.cofradia.nombreCorto, distancia };
      }
    }
    return mejor;
  }, [snapshot.vivos, miUbicacion]);

  const pedirUbicacion = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setUbicacionEstado("error");
      return;
    }
    setUbicacionEstado("pidiendo");
    navigator.geolocation.getCurrentPosition(
      (posicion) => {
        setMiUbicacion({ lat: posicion.coords.latitude, lon: posicion.coords.longitude });
        setUbicacionEstado("lista");
      },
      (error) => {
        setUbicacionEstado(error.code === error.PERMISSION_DENIED ? "denegada" : "error");
      },
      { enableHighAccuracy: true, timeout: 12_000, maximumAge: 30_000 },
    );
  };

  /** Controles de cámara compartidos por la columna de escritorio y el panel móvil. */
  const botonesCamara = (
    <>
      <BotonMapa
        etiqueta={miUbicacion ? "Volver a mi ubicación" : "Centrar el mapa en mi ubicación"}
        onClick={pedirUbicacion}
        activo={miUbicacion !== null}
      >
        <Crosshair className="h-4 w-4" aria-hidden />
      </BotonMapa>
      <BotonMapa etiqueta="Acercar el mapa" onClick={() => mapaRef.current?.zoom(1)}>
        <Plus className="h-4 w-4" aria-hidden />
      </BotonMapa>
      <BotonMapa etiqueta="Alejar el mapa" onClick={() => mapaRef.current?.zoom(-1)}>
        <Minus className="h-4 w-4" aria-hidden />
      </BotonMapa>
      {snapshot.vivos.length > 0 && (
        <BotonMapa
          etiqueta="Centrar en los cortejos en vivo"
          onClick={() => mapaRef.current?.encuadrarCortejos()}
        >
          <Users className="h-4 w-4" aria-hidden />
        </BotonMapa>
      )}
      <BotonMapa etiqueta="Centrar en el centro de Jerez" onClick={() => mapaRef.current?.centrarEnJerez()}>
        <LocateFixed className="h-4 w-4" aria-hidden />
      </BotonMapa>
      {cofradiaSeleccionada && (
        <BotonMapa
          etiqueta={`Ver el recorrido completo de ${cofradiaSeleccionada.nombreCorto}`}
          onClick={() => mapaRef.current?.encuadrarSeleccion()}
        >
          <Maximize2 className="h-4 w-4" aria-hidden />
        </BotonMapa>
      )}
      <BotonMapa etiqueta="Orientar el mapa al norte" onClick={() => mapaRef.current?.orientarAlNorte()}>
        <Compass className="h-4 w-4" aria-hidden />
      </BotonMapa>
      <BotonMapa
        etiqueta={pitch > 0 ? "Poner el mapa plano" : "Inclinar el mapa"}
        onClick={() => dispatch({ tipo: "alternarPitch" })}
        activo={pitch > 0}
      >
        <Rotate3d className="h-4 w-4" aria-hidden />
      </BotonMapa>
      <BotonMapa
        etiqueta="Girar la cámara a la izquierda"
        onClick={() => mapaRef.current?.girar(-25)}
      >
        <RotateCcw className="h-4 w-4" aria-hidden />
      </BotonMapa>
      <BotonMapa
        etiqueta="Girar la cámara a la derecha"
        onClick={() => mapaRef.current?.girar(25)}
      >
        <RotateCw className="h-4 w-4" aria-hidden />
      </BotonMapa>
    </>
  );

  /**
   * Comparte el "momento": el enlace lleva día y hora simulados (y la cofradía
   * seleccionada) para que quien lo abra vea lo mismo que quien lo envía.
   */
  const compartirMomento = async () => {
    const url = new URL(window.location.href);
    url.searchParams.set("dia", day);
    url.searchParams.set("hora", clock);
    if (cofradiaSeleccionada) url.searchParams.set("cofradia", cofradiaSeleccionada.slug);
    else url.searchParams.delete("cofradia");
    if (vista3d) url.searchParams.set("vista", "3d");
    else url.searchParams.delete("vista");
    url.searchParams.delete("point");
    const enlace = url.toString();
    try {
      if (navigator.share) {
        await navigator.share({
          title: "Semana Santa de Jerez · mapa en vivo",
          text: `${label} · ${snapshot.vivos.length} ${
            snapshot.vivos.length === 1 ? "cofradía en la calle" : "cofradías en la calle"
          }`,
          url: enlace,
        });
        return;
      }
      await navigator.clipboard.writeText(enlace);
      setEnlaceCopiado(true);
      if (enlaceTimeoutRef.current !== null) window.clearTimeout(enlaceTimeoutRef.current);
      enlaceTimeoutRef.current = window.setTimeout(() => setEnlaceCopiado(false), 2600);
    } catch {
      setErrorCompartir(true);
      if (errorTimeoutRef.current !== null) window.clearTimeout(errorTimeoutRef.current);
      errorTimeoutRef.current = window.setTimeout(() => setErrorCompartir(false), 5000);
    }
  };

  const estadoUbicacion: Record<typeof ubicacionEstado, string> = {
    inactiva: "",
    pidiendo: "Localizándote…",
    lista: cercana
      ? `Estás a ${Math.round(cercana.distancia)} m de ${cercana.nombre}`
      : "Ubicación lista. No hay cortejos cerca ahora mismo.",
    denegada: "Ubicación no permitida. Puedes seguir usando el mapa.",
    error: "No se pudo obtener la ubicación.",
  };

  if (!datosMapa) {
    return <CargandoMapa error={errorMapa} onReintentar={() => setIntentoCarga((n) => n + 1)} />;
  }

  return (
    <>
      <h1 className="sr-only">Seguimiento en vivo de la Semana Santa de Jerez</h1>

      <section className="fixed inset-0 z-10 overflow-hidden bg-night-900" aria-label="Mapa en vivo">
        <LiveMap
          apiRef={mapaRef}
          className="absolute inset-0"
          cofradias={snapshot.cofradias.filter((cofradia) => !ocultas.includes(cofradia.id))}
          vivos={snapshot.vivos.filter((vivo) => !ocultas.includes(vivo.cofradia.id))}
          cortes={cortesVisibles}
          puntos={snapshot.puntos}
          servicios={snapshot.servicios}
          now={now}
          seleccionadaId={seleccionadaId}
          onSeleccionarCofradia={seleccionar}
          seguir={seguir}
          capas={capas}
          estiloIndex={estiloIndex}
          onCambiarEstilo={(indice) => dispatch({ tipo: "setEstilo", indice })}
          vista3d={vista3d}
          puntoDestacado={puntoDestacado}
          miUbicacion={miUbicacion}
          panelAbierto={hojaAbierta}
          padding={paddingMapa ?? undefined}
          pitch={pitch}
          onPitchChange={(valor) =>
            dispatch({ tipo: "setPitch", pitch: Math.round(valor) })
          }
          rutaCompleta={rutaCompleta}
          radar={radarActual}
          radarBounds={radar?.bounds}
          viento={viento?.puntos ?? null}
          onInteraccion={() => dispatch({ tipo: "dejarDeSeguir" })}
          onAbrirLista={() => {
            dispatch({ tipo: "setPestañaHoja", pestaña: "cortejos" });
            dispatch({ tipo: "setHojaSnap", snap: "media" });
          }}
        />

        {/* ------------------------------------------------------------ */}
        {/* Capa de interfaz sobre el mapa                                */}
        {/* ------------------------------------------------------------ */}
        <div className="pointer-events-none absolute inset-0 z-20">
          {/* Insignias de datos y, en escritorio, la línea de tiempo. En móvil
              el tiempo vive dentro de la hoja inferior. */}
          <div
            ref={barraTiempoRef}
            className={cn(
              "pointer-events-auto absolute inset-x-2 top-[calc(68px+env(safe-area-inset-top))] z-20 flex flex-col gap-2 lg:inset-x-auto lg:left-6 lg:top-20 lg:z-40 lg:w-[clamp(408px,32vw,480px)]",
              hojaAbierta && "max-lg:inset-x-3",
            )}
          >
            <div className="flex items-center gap-2">
              <FuenteDatos className="shrink-0" />
              <OfflineNotice compacto />
            </div>
            {escritorio && (
              <TimeScrubber
                compacto={hojaAbierta}
                rutaCompleta={rutaCompleta}
                onRutaCompleta={(activa) => dispatch({ tipo: "setRutaCompleta", activa })}
                siguiente={
                  snapshot.siguiente
                    ? {
                        minutos: snapshot.siguiente.minutos,
                        descripcion: snapshot.siguiente.descripcion,
                      }
                    : null
                }
              />
            )}

            {/* En móvil la leyenda y el tiempo viven dentro de la hoja: aquí
                solo quedan las claves rápidas de escritorio, junto al reloj. */}
            <MapQuickLegend
              cortesVisibles={capas.cortes}
              className="relative z-20 hidden lg:absolute lg:left-[calc(100%+3.5rem)] lg:top-0 lg:block"
            />
          </div>

          {/* Escritorio: capas, meteo y cámara en una sola columna, sin
              solaparse con la leyenda ni con el mapa. */}
          {escritorio && (
            <div className="pointer-events-auto absolute right-6 top-20 z-40 flex w-[292px] flex-col items-stretch gap-3">
              <PanelCapas
                capas={capas}
                onToggle={(clave) => dispatch({ tipo: "alternarCapa", clave })}
                estiloIndex={estiloIndex}
                onEstilo={(indice) => dispatch({ tipo: "setEstilo", indice })}
                vista3d={vista3d}
                onVista3d={(activa) => dispatch({ tipo: "setVista3d", activa })}
                cofradias={cofradiasDelDia}
                ocultas={ocultas}
                onAlternar={alternarCofradia}
                onRestablecer={restablecerCapas}
              />
              {(capas.radar || capas.viento) && (
                <MeteoPanel
                  capas={capas}
                  radar={radar}
                  radarFrame={radarFrame}
                  onRadarFrame={setRadarFrame}
                  radarPlaying={radarPlaying}
                  onRadarPlaying={setRadarPlaying}
                  viento={viento}
                />
              )}
              <div className="surface rounded-2xl p-2">
                <p className="eyebrow mb-1.5 px-1">Cámara</p>
                <div className="grid grid-cols-4 gap-2">{botonesCamara}</div>
              </div>
            </div>
          )}

          {/* Móvil: las capas, la leyenda y la cámara viven en la pestaña
              «Capas» de la hoja. El acceso rápido queda sobre el mapa para que
              no haya que abrir la hoja y buscarlo. */}
          {!escritorio && !hojaAbierta && (
            <div className="pointer-events-auto absolute bottom-[calc(var(--mapa-nav)+5.75rem)] right-3 z-40">
              <button
                type="button"
                onClick={() => dispatch({ tipo: "setPestañaHoja", pestaña: "mapa" })}
                aria-label={`Capas ${cuentaCapasActivas(capas)} activas`}
                className="focus-ring inline-flex min-h-11 items-center gap-2 rounded-full border border-white/20 bg-night-900/95 px-3.5 text-sm font-semibold text-cream/90 shadow-lg shadow-black/40 backdrop-blur transition hover:border-gold-400/50 hover:text-cream"
              >
                <Layers className="h-4 w-4 text-gold-300" aria-hidden />
                <span className="tabular-nums">{`Capas ${cuentaCapasActivas(capas)}`}</span>
              </button>
            </div>
          )}

          {/* Estado de la geolocalización: solo se anuncia cuando cambia. */}
          {ubicacionEstado !== "inactiva" && estadoUbicacion[ubicacionEstado] && (
            <div className="pointer-events-auto absolute bottom-[var(--mapa-ubicacion)] left-3 z-20 max-w-[min(70vw,320px)] lg:bottom-[116px] lg:left-auto lg:right-20">
              <div
                role="status"
                aria-live="polite"
                className="surface flex flex-wrap items-center gap-2 rounded-xl px-3 py-2 text-left text-sm leading-snug text-cream/90 shadow-lg shadow-black/40 backdrop-blur lg:text-right"
              >
                <span className="min-w-0 flex-1">{estadoUbicacion[ubicacionEstado]}</span>
                {(ubicacionEstado === "denegada" || ubicacionEstado === "error") && (
                  <button
                    type="button"
                    onClick={pedirUbicacion}
                    className="focus-ring min-h-11 rounded-lg border border-gold-400/40 px-2 text-xs font-medium text-gold-200"
                  >
                    Reintentar
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Panel lateral / hoja inferior */}
          <aside
            ref={hojaRef}
            className={cn(
              "pointer-events-auto absolute inset-x-0 z-30 flex flex-col overflow-hidden rounded-t-[1.75rem] border border-white/15 bg-night-900/95 shadow-2xl shadow-black/70 backdrop-blur-xl",
              "bottom-[var(--mapa-nav)]",
              // Altura de respaldo antes de que el hook mida el tirador; a
              // partir de ahí la altura real la escribe `useHojaArrastre`.
              "max-lg:h-auto max-lg:transition-[height] max-lg:duration-300 max-lg:ease-out motion-reduce:transition-none",
              "lg:inset-x-auto lg:bottom-6 lg:left-6 lg:top-[320px] lg:h-auto lg:w-[clamp(408px,32vw,480px)] lg:rounded-[1.75rem] lg:transition-none",
            )}
            aria-label="Panel de seguimiento en vivo"
          >
            {/* Tirador / resumen (solo móvil). El arrastre vive en este
                contenedor; dentro conviven el botón del resumen y el de
                ampliar/minimizar para no anidar botones. */}
            <div
              ref={asaRef}
              {...manejadoresHoja}
              className="relative flex shrink-0 touch-none flex-col lg:hidden"
            >
              <span
                className="mx-auto mb-1.5 mt-2 block h-1.5 w-12 rounded-full bg-white/30"
                aria-hidden
              />
              <div className="flex items-center gap-1.5 pr-2">
                <button
                  ref={asaBotonRef}
                  type="button"
                  onClick={() => {
                    if (consumirClic()) return;
                    dispatch({
                      tipo: "setHojaSnap",
                      snap: hojaSnap === "peek" ? "media" : "peek",
                    });
                  }}
                  aria-expanded={hojaAbierta}
                  aria-controls="panel-vivo"
                  title={hojaSnap === "peek" ? "Abrir la ficha" : "Cerrar la ficha"}
                  className="focus-ring flex min-h-14 min-w-0 flex-1 items-center gap-3 rounded-xl py-1 pl-4 text-left"
                >
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-gold-400/15 text-gold-200">
                    <Radio className="h-5 w-5" aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[0.95rem] font-semibold leading-snug text-cream">
                      {cofradiaSeleccionada
                        ? cofradiaSeleccionada.nombreCorto
                        : `${snapshot.vivos.length} ${snapshot.vivos.length === 1 ? "cofradía" : "cofradías"} en la calle`}
                    </span>
                    <span className="mt-0.5 line-clamp-2 text-[0.8125rem] leading-snug text-cream/80">
                      {mode === "simulado" && (
                        <span className="font-medium text-gold-200">Vista previa · </span>
                      )}
                      {cofradiaSeleccionada && lineaSeleccionada
                        ? lineaSeleccionada.pasandoAhora
                          ? lineaSeleccionada.pasandoAhora.tipo === "recogida"
                            ? `Recogida en curso · hasta las ${lineaSeleccionada.pasandoAhora.horaCola}`
                            : lineaSeleccionada.pasandoAhora.tipo === "salida"
                              ? `Saliendo · hasta las ${lineaSeleccionada.pasandoAhora.horaCola}`
                              : `Por ${lineaSeleccionada.pasandoAhora.nombreCorto} · hasta las ${lineaSeleccionada.pasandoAhora.horaCola}`
                          : lineaSeleccionada.siguiente
                            ? `Próximo: ${lineaSeleccionada.siguiente.nombreCorto} a las ${lineaSeleccionada.siguiente.horaCabeza} · en ${fmtMinutos(Math.max(0, lineaSeleccionada.siguiente.minutosParaCabeza))}`
                            : lineaSeleccionada.estado === "recogida"
                              ? "Recogida completada"
                              : "En la calle"
                        : proximoPaso
                          ? `${proximoPaso.vivo.cofradia.nombreCorto} · ${proximoPaso.nombre} ${proximoPaso.hora} · en ${fmtMinutos(proximoPaso.minutos)}`
                          : snapshot.siguiente
                            ? `${snapshot.siguiente.descripcion} · ${fmtMinutos(snapshot.siguiente.minutos)}`
                            : "Mueve el reloj para ver la próxima salida"}
                    </span>
                  </span>
                  {!hojaAbierta && (
                    <ChevronUp className="h-5 w-5 shrink-0 text-gold-300" aria-hidden />
                  )}
                  <span className="sr-only">
                    {hojaSnap === "peek" ? "Abrir la ficha" : "Cerrar la ficha"}
                  </span>
                </button>

                {hojaAbierta && (
                  <button
                    type="button"
                    onClick={() =>
                      dispatch({
                        tipo: "setHojaSnap",
                        snap: hojaSnap === "media" ? "completa" : "media",
                      })
                    }
                    aria-label={hojaSnap === "media" ? "Ampliar la ficha" : "Minimizar la ficha"}
                    title={hojaSnap === "media" ? "Ampliar la ficha" : "Minimizar a media altura"}
                    className="focus-ring grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-white/15 bg-white/[0.05] text-cream/90 transition hover:text-cream"
                  >
                    {hojaSnap === "media" ? (
                      <Maximize2 className="h-4 w-4" aria-hidden />
                    ) : (
                      <Minimize2 className="h-4 w-4" aria-hidden />
                    )}
                  </button>
                )}
              </div>
            </div>

            {/* Contenido desplazable: el tirador y las pestañas quedan fijos. */}
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
              {/* El tiempo y el contenido comparten hoja: al abrirla aparecen
                  ambos, sin paneles flotantes apilados sobre el mapa. */}
              {!escritorio && hojaAbierta && (
                <div className="px-3 pb-1 pt-1">
                  <TimeScrubber
                    compacto
                    etiqueta="Línea de tiempo del seguimiento en vivo"
                    rutaCompleta={rutaCompleta}
                    onRutaCompleta={(activa) => dispatch({ tipo: "setRutaCompleta", activa })}
                    siguiente={
                      snapshot.siguiente
                        ? {
                            minutos: snapshot.siguiente.minutos,
                            descripcion: snapshot.siguiente.descripcion,
                          }
                        : null
                    }
                  />
                </div>
              )}

              {/* Panel minimalista: la cofradía seleccionada y el próximo hito. */}
              <div
                id="panel-vivo"
                className={cn(
                  "flex min-h-0 flex-col px-4 pb-4 pt-3 lg:border-t-0",
                  hojaSnap === "peek" && "hidden lg:flex",
                )}
              >
                <div className="sticky top-0 z-20 -mx-4 mb-3 flex items-stretch gap-2 border-b border-white/[0.08] bg-night-900/95 px-4 pb-2 pt-1 backdrop-blur-xl">
                  <div className="grid flex-1 grid-cols-3 gap-2 lg:grid-cols-2" role="tablist" aria-label="Contenido del panel"
                  onKeyDown={(evento) => {
                    if (evento.key === "ArrowRight" || evento.key === "ArrowDown") {
                      evento.preventDefault();
                      moverPestanaHoja(1);
                    } else if (evento.key === "ArrowLeft" || evento.key === "ArrowUp") {
                      evento.preventDefault();
                      moverPestanaHoja(-1);
                    }
                  }}
                >
                  <button
                    type="button"
                    role="tab"
                    id="tab-hoja-cortejos"
                    aria-controls="panel-hoja"
                    aria-selected={pestañaHoja === "cortejos"}
                    onClick={() => dispatch({ tipo: "setPestañaHoja", pestaña: "cortejos" })}
                    className={cn(
                      "focus-ring inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border text-sm font-semibold transition",
                      pestañaHoja === "cortejos"
                        ? "border-gold-400/50 bg-gold-400/15 text-gold-200"
                        : "border-white/15 bg-white/[0.05] text-cream/85",
                    )}
                  >
                    <Radio className="h-4 w-4" aria-hidden /> Calle
                  </button>
                  <button
                    type="button"
                    role="tab"
                    id="tab-hoja-puntos"
                    aria-controls="panel-hoja"
                    aria-selected={pestañaHoja === "puntos"}
                    onClick={() => dispatch({ tipo: "setPestañaHoja", pestaña: "puntos" })}
                    className={cn(
                      "focus-ring inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border text-sm font-semibold transition",
                      pestañaHoja === "puntos"
                        ? "border-gold-400/50 bg-gold-400/15 text-gold-200"
                        : "border-white/15 bg-white/[0.05] text-cream/85",
                    )}
                  >
                    <CalendarClock className="h-4 w-4" aria-hidden /> Puntos
                  </button>
                  <button
                    type="button"
                    role="tab"
                    id="tab-hoja-mapa"
                    aria-controls="panel-hoja"
                    aria-selected={pestañaHoja === "mapa"}
                    onClick={() => dispatch({ tipo: "setPestañaHoja", pestaña: "mapa" })}
                    className={cn(
                      "focus-ring inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border text-sm font-semibold transition lg:hidden",
                      pestañaHoja === "mapa"
                        ? "border-gold-400/50 bg-gold-400/15 text-gold-200"
                        : "border-white/15 bg-white/[0.05] text-cream/85",
                    )}
                  >
                    <Layers className="h-4 w-4" aria-hidden /> Capas
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    dispatch({ tipo: "setHojaSnap", snap: "peek" });
                    asaBotonRef.current?.focus();
                  }}
                  className="focus-ring grid h-11 w-11 place-items-center rounded-xl border border-white/15 bg-white/[0.05] text-cream/90 transition hover:text-cream lg:hidden"
                  aria-label="Plegar la ficha"
                >
                  <X className="h-4 w-4" aria-hidden />
                </button>
              </div>

              <div
                role="tabpanel"
                id="panel-hoja"
                aria-labelledby={`tab-hoja-${pestañaHoja}`}
                className="min-h-0"
              >
              {pestañaHoja === "puntos" ? (
                <PanelPuntos cofradias={cofradiasDelDia} day={day} now={now} hora={clock} />
              ) : pestañaHoja === "mapa" ? (
                <div className="space-y-4">
                  {/* Las capas van primero: es lo que se viene a cambiar.
                      La meteo queda debajo y, si se llega desde /meteo, el
                      efecto de arriba la lleva a la vista. */}
                  <PanelMapa
                    capas={capas}
                    onToggle={(clave) => dispatch({ tipo: "alternarCapa", clave })}
                    estiloIndex={estiloIndex}
                    onEstilo={(indice) => dispatch({ tipo: "setEstilo", indice })}
                    vista3d={vista3d}
                    onVista3d={(activa) => dispatch({ tipo: "setVista3d", activa })}
                    cofradias={cofradiasDelDia}
                    ocultas={ocultas}
                    onAlternar={alternarCofradia}
                    onRestablecer={restablecerCapas}
                    botonesCamara={botonesCamara}
                  />
                  <div id="meteo-hoja">
                    <MeteoPanel
                      capas={capas}
                      radar={radar}
                      radarFrame={radarFrame}
                      onRadarFrame={setRadarFrame}
                      radarPlaying={radarPlaying}
                      onRadarPlaying={setRadarPlaying}
                      viento={viento}
                    />
                  </div>
                </div>
              ) : (
              <>
                <div className="mb-4 hidden items-center justify-between gap-3 lg:flex">
                <div>
                  <p className="eyebrow">Panel en vivo</p>
                  <p className="display mt-1 text-xl leading-tight text-cream">{label}</p>
                </div>
              </div>

              {vivoSeleccionada ? (
                <CofradiaQuickCard
                  vivo={vivoSeleccionada}
                  now={now}
                  siguiendo={seguir}
                  onSeguir={() => dispatch({ tipo: "alternarSeguir" })}
                  onVerRecorrido={() => mapaRef.current?.encuadrarSeleccion()}
                  onCerrar={() => seleccionar(null)}
                />
              ) : (
                <>
                  {snapshot.vivos.length > 0 ? (
                    <ListaEnLaCalle
                      vivos={snapshot.vivos}
                      now={now}
                      onSeleccionar={seleccionar}
                      miUbicacion={miUbicacion}
                    />
                  ) : (
                    <div className="surface flex shrink-0 flex-wrap items-center gap-3 px-4 py-4">
                      <p className="min-w-0 flex-1 text-sm leading-snug text-cream/90">
                        Ahora mismo no hay ninguna cofradía en la calle. Mueve el reloj o consulta
                        el próximo hito.
                      </p>
                    </div>
                  )}
                  <Link
                    href="/cofradias"
                    className="focus-ring mt-2 inline-flex min-h-11 shrink-0 items-center gap-1.5 px-1 text-sm font-medium text-gold-300 hover:text-gold-200"
                  >
                    Ver todas las hermandades <ArrowRight className="h-4 w-4" aria-hidden />
                  </Link>
                </>
              )}

              {proximoPaso ? (
                <section
                  className="mt-3 flex shrink-0 flex-wrap items-center gap-3 rounded-xl border border-gold-400/25 bg-gold-400/[0.07] px-4 py-3.5"
                  aria-label="Próximo paso"
                >
                  <span className="min-w-0 flex-1">
                    <span className="eyebrow block truncate text-xs">Próximo paso</span>
                    <span className="mt-1 block text-sm text-cream">
                      {proximoPaso.vivo.cofradia.nombreCorto} por {proximoPaso.nombre} ·{" "}
                      {proximoPaso.hora} (en {fmtMinutos(proximoPaso.minutos)})
                    </span>
                  </span>
                </section>
              ) : snapshot.siguiente ? (
                <section
                  className="mt-3 flex shrink-0 flex-wrap items-center gap-3 rounded-xl border border-gold-400/25 bg-gold-400/[0.07] px-4 py-3.5"
                  aria-label="Próximo hito"
                >
                  <span className="min-w-0 flex-1">
                    <span className="eyebrow block truncate text-xs">Próximo hito</span>
                    <span className="mt-1 block text-sm text-cream">
                      {snapshot.siguiente.descripcion} · {fmtHora(snapshot.siguiente.hora)} (en{" "}
                      {fmtMinutos(snapshot.siguiente.minutos)})
                    </span>
                  </span>
                </section>
              ) : null}

              <div className="hairline mt-4 shrink-0 space-y-3 pt-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={compartirMomento}
                    className="focus-ring btn-outline px-5"
                  >
                    {enlaceCopiado ? (
                      <Check className="h-4 w-4 text-emerald-300" aria-hidden />
                    ) : (
                      <Share2 className="h-4 w-4 text-gold-300" aria-hidden />
                    )}
                    {enlaceCopiado ? "Enlace copiado" : "Compartir este momento"}
                  </button>
                  <span className="text-sm tabular-nums text-cream/90">
                    {fmtHora(now)} · {day === "sabado-santo" ? "Sábado Santo" : getDay(day).nombreCorto}
                  </span>
                </div>
                {errorCompartir && (
                  <p role="status" className="text-small text-amber-200">
                    No se pudo copiar el enlace. Puedes copiarlo desde la barra del navegador.
                  </p>
                )}
                <DemoNotice compact />
                <details className="group">
                  <summary className="focus-ring inline-flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-lg text-sm font-medium text-cream/90 transition hover:text-cream [&::-webkit-details-marker]:hidden">
                    <Route className="h-4 w-4 text-gold-300" aria-hidden />
                    Cómo leer el mapa y estos datos
                    <ChevronDown className="h-4 w-4 transition group-open:rotate-180" aria-hidden />
                  </summary>
                  <div className="text-body mt-2 space-y-3">
                    <p>
                      Las líneas muestran la ruta que queda por recorrer. Pulsa el icono de ruta del
                      reloj para ver el itinerario completo.
                    </p>
                    <p>
                      En 3D cada nazareno marcha en dos filas, con los colores reales de su túnica y
                      su capirote, y cada paso lleva su palio o su cruz. Con los botones de la
                      derecha puedes girar la cámara, volver al norte e inclinar el mapa; también
                      puedes arrastrar con dos dedos (o con el botón derecho) para orientarlo.
                    </p>
                    <p>
                      La posición se calcula con los horarios oficiales de 2026 aplicados a 2027: no es
                      GPS.
                      {snapshot.siguiente
                        ? ` Próximo hito: ${snapshot.siguiente.descripcion} en ${fmtMinutos(snapshot.siguiente.minutos)}.`
                        : ""}{" "}
                      <Link href="/rutas" className="font-medium text-gold-300/90 underline-offset-2 hover:underline">
                        Planifica una ruta sin cortes
                      </Link>
                      .
                    </p>
                  </div>
                </details>
              </div>
              </>
              )}
              </div>
            </div>
            </div>
          </aside>
        </div>
      </section>

      {/* Enlace de respaldo para lectores de pantalla y navegación sin JS */}
      <p className="sr-only">
        {label}. {snapshot.vivos.length} cofradías en la calle y {totalCortes} cortes activos.
        <Link href="/rutas">Ir al planificador de rutas</Link>
      </p>
    </>
  );
}

/** Pestaña «Capas» de la hoja móvil: capas, leyenda, cofradías y cámara. */
function PanelMapa({
  capas,
  onToggle,
  estiloIndex,
  onEstilo,
  vista3d,
  onVista3d,
  cofradias,
  ocultas,
  onAlternar,
  onRestablecer,
  botonesCamara,
}: {
  capas: CapasVisibles;
  onToggle: (clave: keyof CapasVisibles) => void;
  estiloIndex: number;
  onEstilo: (indice: number) => void;
  vista3d: boolean;
  onVista3d: (activa: boolean) => void;
  cofradias: Cofradia[];
  ocultas: string[];
  onAlternar: (id: string) => void;
  onRestablecer: () => void;
  botonesCamara: ReactNode;
}) {
  return (
    <div className="space-y-4">
      <MapLegend
        inline
        capas={capas}
        onToggle={onToggle}
        estiloIndex={estiloIndex}
        onEstilo={onEstilo}
        vista3d={vista3d}
        onVista3d={onVista3d}
        cofradias={cofradias}
        ocultas={ocultas}
        onAlternar={onAlternar}
        onRestablecer={onRestablecer}
      />

      <div className="divider" />

      <div>
        <p className="eyebrow mb-2">Cámara</p>
        <div className="grid grid-cols-4 gap-2">{botonesCamara}</div>
      </div>
    </div>
  );
}

/** Controles de capas y leyenda, compartidos por escritorio y móvil. */
function PanelCapas({
  capas,
  onToggle,
  estiloIndex,
  onEstilo,
  vista3d,
  onVista3d,
  cofradias,
  ocultas,
  onAlternar,
  onRestablecer,
}: {
  capas: CapasVisibles;
  onToggle: (clave: keyof CapasVisibles) => void;
  estiloIndex: number;
  onEstilo: (indice: number) => void;
  vista3d: boolean;
  onVista3d: (activa: boolean) => void;
  cofradias: Cofradia[];
  ocultas: string[];
  onAlternar: (id: string) => void;
  onRestablecer: () => void;
}) {
  return (
    <>
      <MapLegend
        capas={capas}
        onToggle={onToggle}
        estiloIndex={estiloIndex}
        onEstilo={onEstilo}
        vista3d={vista3d}
        onVista3d={onVista3d}
        cofradias={cofradias}
        ocultas={ocultas}
        onAlternar={onAlternar}
        onRestablecer={onRestablecer}
      />
    </>
  );
}

function BotonMapa({
  etiqueta,
  onClick,
  children,
  activo = false,
}: {
  etiqueta: string;
  onClick: () => void;
  children: ReactNode;
  /** Resalta el botón cuando su modo está en uso (p. ej. «mi ubicación»). */
  activo?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={etiqueta}
      aria-pressed={activo || undefined}
      title={etiqueta}
      className={cn(
        "focus-ring grid h-11 w-11 place-items-center rounded-xl border border-white/15 bg-night-900/95 text-cream/90 shadow-lg shadow-black/40 backdrop-blur transition hover:border-gold-400/50 hover:text-cream",
        activo && "border-sky-400/60 text-sky-200 hover:border-sky-300/70",
      )}
    >
      {children}
    </button>
  );
}
