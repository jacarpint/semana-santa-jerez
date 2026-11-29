"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import {
  ArrowLeft,
  Crosshair,
  Info,
  MapPin,
  Plus,
  RotateCcw,
  Save,
  Trash2,
} from "lucide-react";
import {
  type FilterSpecification,
  type GeoJSONSource,
  LngLatBounds,
  type Map as MapLibreMap,
  type MapLayerMouseEvent,
} from "maplibre-gl";
import type { Feature, FeatureCollection, LineString, Point } from "geojson";
import { Badge, Card } from "@/components/ui";
import {
  AdminBreadcrumb,
  AdminField,
  AdminNotice,
} from "@/components/admin/AdminUI";
import BaseMap, { ESTILOS_MAPA } from "@/components/map/BaseMap";
import { saveCofradiaAction } from "@/app/admin/actions";
import { COLOR_CARRERA, COLOR_CREMA } from "@/lib/map/palette";
import type { Cofradia, HitoRecorrido } from "@/lib/types";

const IDS = {
  ruta: "admin-ruta-src",
  puntos: "admin-puntos-src",
} as const;

const INPUT = "field text-sm";

function rutaGeo(hitos: HitoRecorrido[]): FeatureCollection<LineString> {
  return {
    type: "FeatureCollection",
    features: [
      {
        type: "Feature",
        properties: {},
        geometry: { type: "LineString", coordinates: hitos.map((h) => [h.lon, h.lat]) },
      },
    ],
  };
}

function puntosGeo(hitos: HitoRecorrido[]): FeatureCollection<Point> {
  return {
    type: "FeatureCollection",
    features: hitos.map(
      (hito, index): Feature<Point> => ({
        type: "Feature",
        properties: { index, nombre: hito.nombre, minuto: hito.minuto },
        geometry: { type: "Point", coordinates: [hito.lon, hito.lat] },
      }),
    ),
  };
}

export function RouteEditor({ cofradia }: { cofradia: Cofradia }) {
  const [hitos, setHitos] = useState<HitoRecorrido[]>(cofradia.recorrido.hitos);
  const [selected, setSelected] = useState<number | null>(null);
  const [addMode, setAddMode] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [estiloIndex, setEstiloIndex] = useState(0);
  const [pending, startTransition] = useTransition();

  const mapRef = useRef<MapLibreMap | null>(null);
  const hitosRef = useRef(hitos);
  const selectedRef = useRef(selected);
  const addModeRef = useRef(addMode);
  const draggingRef = useRef<number | null>(null);
  const interaccionesRef = useRef(false);
  const encuadradoRef = useRef(false);

  hitosRef.current = hitos;
  selectedRef.current = selected;
  addModeRef.current = addMode;

  const sincronizar = (map: MapLibreMap) => {
    const ruta = map.getSource(IDS.ruta) as GeoJSONSource | undefined;
    if (ruta) ruta.setData(rutaGeo(hitosRef.current));
    const puntos = map.getSource(IDS.puntos) as GeoJSONSource | undefined;
    if (puntos) puntos.setData(puntosGeo(hitosRef.current));
  };

  const encuadrar = (map: MapLibreMap) => {
    if (hitosRef.current.length < 2) return;
    const bounds = new LngLatBounds();
    for (const hito of hitosRef.current) bounds.extend([hito.lon, hito.lat]);
    map.fitBounds(bounds, {
      padding: { top: 48, bottom: 48, left: 48, right: 48 },
      duration: 500,
      maxZoom: 17,
    });
  };

  const instalarCapas = (map: MapLibreMap) => {
    if (!map.getSource(IDS.ruta)) {
      map.addSource(IDS.ruta, { type: "geojson", data: rutaGeo(hitosRef.current) });
    }
    if (!map.getSource(IDS.puntos)) {
      map.addSource(IDS.puntos, { type: "geojson", data: puntosGeo(hitosRef.current) });
    }
    if (!map.getLayer("admin-ruta-casing")) {
      map.addLayer({
        id: "admin-ruta-casing",
        type: "line",
        source: IDS.ruta,
        layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-color": "#06040c", "line-width": 9, "line-opacity": 0.6 },
      });
    }
    if (!map.getLayer("admin-ruta")) {
      map.addLayer({
        id: "admin-ruta",
        type: "line",
        source: IDS.ruta,
        layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-color": COLOR_CARRERA, "line-width": 4 },
      });
    }
    if (!map.getLayer("admin-puntos")) {
      map.addLayer({
        id: "admin-puntos",
        type: "circle",
        source: IDS.puntos,
        paint: {
          "circle-radius": 5,
          "circle-color": COLOR_CREMA,
          "circle-stroke-width": 1.5,
          "circle-stroke-color": "#06040c",
        },
      });
    }
    if (!map.getLayer("admin-punto-sel")) {
      map.addLayer({
        id: "admin-punto-sel",
        type: "circle",
        source: IDS.puntos,
        filter: ["==", ["get", "index"], -1] as FilterSpecification,
        paint: {
          "circle-radius": 10,
          "circle-color": COLOR_CARRERA,
          "circle-opacity": 0.35,
        },
      });
    }
    sincronizar(map);
    if (!encuadradoRef.current) {
      encuadrar(map);
      encuadradoRef.current = true;
    }
  };

  const adjuntarInteracciones = (map: MapLibreMap) => {
    if (interaccionesRef.current) return;
    interaccionesRef.current = true;

    map.on("mousedown", "admin-puntos", (event: MapLayerMouseEvent) => {
      const feature = event.features?.[0];
      const index = Number(feature?.properties?.index);
      if (!Number.isFinite(index)) return;
      draggingRef.current = index;
      setSelected(index);
      map.dragPan.disable();
      map.getCanvas().style.cursor = "grabbing";
      event.preventDefault();
    });

    map.on("mousemove", (event) => {
      const index = draggingRef.current;
      if (index == null) return;
      const lat = event.lngLat.lat;
      const lon = event.lngLat.lng;
      setHitos((prev) =>
        prev.map((hito, i) => (i === index ? { ...hito, lat, lon } : hito)),
      );
      setDirty(true);
    });

    map.on("mouseup", () => {
      if (draggingRef.current == null) return;
      draggingRef.current = null;
      map.dragPan.enable();
      map.getCanvas().style.cursor = "";
    });

    map.on("click", (event) => {
      if (!addModeRef.current) return;
      const last = hitosRef.current[hitosRef.current.length - 1];
      const nuevo: HitoRecorrido = {
        nombre: "Nuevo punto",
        lat: event.lngLat.lat,
        lon: event.lngLat.lng,
        minuto: (last?.minuto ?? 0) + 1,
      };
      setHitos((prev) => [...prev, nuevo]);
      setSelected(hitosRef.current.length);
      setAddMode(false);
      setDirty(true);
    });

    map.on("mouseenter", "admin-puntos", () => {
      map.getCanvas().style.cursor = "grab";
    });
    map.on("mouseleave", "admin-puntos", () => {
      if (draggingRef.current == null) map.getCanvas().style.cursor = "";
    });
  };

  const alEstiloListo = (map: MapLibreMap) => {
    mapRef.current = map;
    instalarCapas(map);
    adjuntarInteracciones(map);
  };

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !map.getSource(IDS.ruta)) return;
    sincronizar(map);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hitos]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !map.getLayer("admin-punto-sel")) return;
    map.setFilter(
      "admin-punto-sel",
      ["==", ["get", "index"], selected ?? -1] as FilterSpecification,
    );
  }, [selected]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    map.getCanvas().style.cursor = addMode ? "crosshair" : "";
  }, [addMode]);

  const actualizarSeleccionado = (partial: Partial<HitoRecorrido>) => {
    if (selected == null) return;
    setHitos((prev) =>
      prev.map((hito, index) => (index === selected ? { ...hito, ...partial } : hito)),
    );
    setDirty(true);
  };

  const eliminarSeleccionado = () => {
    if (selected == null) return;
    setHitos((prev) => prev.filter((_, index) => index !== selected));
    setSelected(null);
    setDirty(true);
  };

  const guardar = () => {
    setMessage(null);
    setError(null);
    startTransition(async () => {
      try {
        const nombresCalles: string[] = [];
        for (const hito of hitos) {
          if (nombresCalles[nombresCalles.length - 1] !== hito.nombre) {
            nombresCalles.push(hito.nombre);
          }
        }
        await saveCofradiaAction({
          ...cofradia,
          recorrido: {
            ...cofradia.recorrido,
            hitos,
            nombresCalles,
          },
        });
        setDirty(false);
        setMessage("Trazado guardado. Publica para actualizar la app pública.");
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : "No se pudo guardar el trazado");
      }
    });
  };

  const restablecer = () => {
    setHitos(cofradia.recorrido.hitos);
    setSelected(null);
    setDirty(false);
    setMessage(null);
    setError(null);
    const map = mapRef.current;
    if (map) {
      sincronizar(map);
      encuadrar(map);
    }
  };

  const seleccionado = selected != null ? hitos[selected] : null;
  const estilo = ESTILOS_MAPA[estiloIndex] ?? ESTILOS_MAPA[0];

  return (
    <div className="space-y-6">
      <header>
        <AdminBreadcrumb
          items={[
            { label: "Panel", href: "/admin" },
            {
              label: cofradia.nombreCorto,
              href: `/admin/cofradias/${cofradia.slug}`,
            },
            { label: "Trazado" },
          ]}
        />
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl space-y-3">
            <p className="eyebrow flex items-center gap-2">
              <Crosshair className="h-3.5 w-3.5" aria-hidden />
              Editor de trazado
            </p>
            <h1 className="display text-4xl leading-[1.08] text-cream sm:text-5xl">
              Trazado de {cofradia.nombreCorto}
            </h1>
            <p className="text-lead">
              Arrastra los puntos, añade o elimina hitos y ajusta los nombres. Los tiempos se editan
              en la ficha.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 lg:justify-end">
            {dirty && <Badge tone="gold">Sin guardar</Badge>}
            <Link
              href={`/admin/cofradias/${cofradia.slug}`}
              className="focus-ring inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm text-cream/80 transition hover:bg-white/[0.06] hover:text-cream"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden />
              Volver a la ficha
            </Link>
            <button type="button" onClick={restablecer} className="btn-outline">
              <RotateCcw className="h-4 w-4" aria-hidden />
              Deshacer
            </button>
            <button type="button" onClick={guardar} disabled={pending} className="btn-primary">
              <Save className="h-4 w-4" aria-hidden />
              {pending ? "Guardando…" : "Guardar trazado"}
            </button>
          </div>
        </div>
      </header>

      {message && (
        <AdminNotice tone="success" title="Trazado actualizado">
          {message}
        </AdminNotice>
      )}
      {error && (
        <AdminNotice tone="danger" title="No se pudo guardar el trazado">
          {error}
        </AdminNotice>
      )}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="relative h-[520px] overflow-hidden rounded-[1.5rem] border border-white/10 lg:h-[calc(100dvh-14rem)]">
          <BaseMap
            className="absolute inset-0"
            center={[-6.1385, 36.6845]}
            zoom={13.5}
            minZoom={12}
            maxZoom={19}
            styleIndex={estiloIndex}
            onStyleFallback={setEstiloIndex}
            onStyleReady={alEstiloListo}
            ariaLabel={`Editor de trazado de ${cofradia.nombreCorto}`}
          />
          <div className="pointer-events-none absolute inset-x-2 top-2 z-10 flex flex-wrap items-center gap-2">
            <span className="surface-strong pointer-events-auto inline-flex min-h-11 items-center rounded-full px-4 text-sm text-cream/85 shadow-lg">
              Mapa base: {estilo.label}
            </span>
            <button
              type="button"
              onClick={() => {
                const map = mapRef.current;
                if (map) encuadrar(map);
              }}
              className="surface-strong focus-ring pointer-events-auto inline-flex min-h-11 items-center rounded-full px-4 text-sm text-cream/85 shadow-lg transition hover:text-cream"
            >
              <Crosshair className="mr-2 h-4 w-4" aria-hidden />
              Encuadrar
            </button>
            <button
              type="button"
              onClick={() => setAddMode((value) => !value)}
              aria-pressed={addMode}
              className={
                addMode
                  ? "focus-ring pointer-events-auto inline-flex min-h-11 items-center rounded-full border border-gold-400/50 bg-gold-400/20 px-4 text-sm font-semibold text-gold-200 shadow-lg"
                  : "surface-strong focus-ring pointer-events-auto inline-flex min-h-11 items-center rounded-full px-4 text-sm text-cream/85 shadow-lg transition hover:text-cream"
              }
            >
              <Plus className="mr-2 h-4 w-4" aria-hidden />
              {addMode ? "Toca el mapa para añadir" : "Añadir punto"}
            </button>
          </div>
          <p className="surface-strong pointer-events-none absolute inset-x-2 bottom-2 z-10 hidden rounded-xl px-4 py-2 text-sm text-cream/85 sm:block">
            Arrastra un punto para moverlo · usa «Añadir punto» para crear uno nuevo.
          </p>
        </div>

        <div className="space-y-4">
          <Card className="p-4 sm:p-5">
            <p className="eyebrow flex items-center gap-2">
              <MapPin className="h-3.5 w-3.5" aria-hidden />
              Punto seleccionado
            </p>
            {seleccionado ? (
              <div className="mt-4 space-y-3">
                <AdminField id="hito-nombre" label="Nombre">
                  <input
                    id="hito-nombre"
                    value={seleccionado.nombre}
                    onChange={(event) =>
                      actualizarSeleccionado({ nombre: event.target.value })
                    }
                    className={INPUT}
                  />
                </AdminField>
                <div className="grid grid-cols-2 gap-3">
                  <AdminField id="hito-minuto" label="Minuto">
                    <input
                      id="hito-minuto"
                      type="number"
                      min={0}
                      value={seleccionado.minuto}
                      onChange={(event) =>
                        actualizarSeleccionado({ minuto: Number(event.target.value) })
                      }
                      className={INPUT}
                    />
                  </AdminField>
                  <AdminField id="hito-indice" label="Índice">
                    <input id="hito-indice" value={selected ?? ""} readOnly className={INPUT} />
                  </AdminField>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <AdminField id="hito-lat" label="Lat">
                    <input
                      id="hito-lat"
                      type="number"
                      step="0.00001"
                      value={seleccionado.lat}
                      onChange={(event) =>
                        actualizarSeleccionado({ lat: Number(event.target.value) })
                      }
                      className={INPUT}
                    />
                  </AdminField>
                  <AdminField id="hito-lon" label="Lon">
                    <input
                      id="hito-lon"
                      type="number"
                      step="0.00001"
                      value={seleccionado.lon}
                      onChange={(event) =>
                        actualizarSeleccionado({ lon: Number(event.target.value) })
                      }
                      className={INPUT}
                    />
                  </AdminField>
                </div>
                <button
                  type="button"
                  onClick={eliminarSeleccionado}
                  className="focus-ring inline-flex min-h-11 items-center gap-2 rounded-full border border-red-400/35 bg-red-400/10 px-4 text-sm font-medium text-red-200 transition hover:bg-red-400/20"
                >
                  <Trash2 className="h-4 w-4" aria-hidden />
                  Eliminar punto
                </button>
              </div>
            ) : (
              <p className="text-small mt-4">
                Toca un punto del mapa o de la lista para editarlo. Arrastra un punto para moverlo.
              </p>
            )}
          </Card>

          <Card className="p-4 sm:p-5">
            <div className="flex items-center justify-between gap-3">
              <p className="eyebrow">Hitos del trazado</p>
              <Badge tone="outline">{hitos.length}</Badge>
            </div>
            <ol className="mt-3 max-h-[26rem] space-y-1 overflow-y-auto pr-1">
              {hitos.map((hito, index) => (
                <li key={`${hito.nombre}-${index}`}>
                  <button
                    type="button"
                    onClick={() => {
                      setSelected(index);
                      const map = mapRef.current;
                      if (map) {
                        map.flyTo({
                          center: [hito.lon, hito.lat],
                          zoom: 16,
                          duration: 400,
                        });
                      }
                    }}
                    className={
                      index === selected
                        ? "focus-ring flex min-h-11 w-full items-center gap-3 rounded-xl bg-gold-400/15 px-3 py-2 text-left text-sm font-medium text-gold-200 ring-1 ring-inset ring-gold-400/25"
                        : "focus-ring flex min-h-11 w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm text-cream/80 transition hover:bg-white/[0.06] hover:text-cream"
                    }
                  >
                    <span className="stat-tile w-9 shrink-0 px-1 py-1 text-right tabular-nums">
                      {hito.minuto}
                    </span>
                    <span className="min-w-0 flex-1 truncate">{hito.nombre}</span>
                  </button>
                </li>
              ))}
            </ol>
          </Card>

          <div className="surface flex items-start gap-3 px-4 py-3.5 text-sm leading-relaxed text-cream/80">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-gold-300" aria-hidden />
            <p>
              Los cambios no se publican hasta que guardes y publiques la temporada desde el panel.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
