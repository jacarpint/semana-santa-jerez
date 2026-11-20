"use client";

/**
 * Escena Cesium de la página /3d.
 *
 * - Carga Cesium en cliente (`await import("cesium")`) tras fijar
 *   `window.CESIUM_BASE_URL = "/cesium/"`; nunca se importa en SSR.
 * - Con `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` intenta cargar las Google
 *   Photorealistic 3D Tiles; si la clave falla (403, red, cuota…) cae con un
 *   aviso claro al modo estilizado, que también es el modo por defecto sin clave.
 * - Los nazarenos y pasos son piezas procedurales agrupadas en primitivas
 *   (ver `scene-primitives.ts`): se recolocan cada ~450 ms, no por fotograma.
 *
 * Toda la escena se recrea una sola vez; los cambios de la UI (cofradía, hora,
 * capas, cámara) llegan por props y se aplican desde un ticker propio, por lo
 * que React puede re-renderizar cada segundo sin tocar el `Viewer`.
 */

import { useEffect, useRef } from "react";
import type * as CesiumNS from "cesium";
import type { Cofradia } from "@/lib/types";
import {
  JEREZ_CENTRO,
  JEREZ_GROUND_Z,
  STYLIZED_GROUND_Z,
  buildDynamicPlan,
  buildStaticPlan,
  maxNazarenosPara,
  type StaticPlan,
} from "@/lib/three-d/plan";
import { createPartLayer, type CesiumRuntime, type PartLayer } from "./scene-primitives";

declare global {
  interface Window {
    CESIUM_BASE_URL?: string;
  }
}

export type CameraMode = "libre" | "seguir" | "aereo";

export interface LayerState {
  recorrido: boolean;
  nazarenos: boolean;
  pasos: boolean;
  edificios: boolean;
}

export interface SceneStatus {
  mode: "inicializando" | "google" | "estilizado";
  googleError: string | null;
  webglError: string | null;
  tilesLoading: boolean;
  /** Instancias (piezas) dibujadas en la última actualización. */
  instances: number;
  nazarenos: number;
  pasos: number;
  groundZ: number;
  /** Hay cabeza de cortejo que se pueda seguir con la cámara. */
  followAvailable: boolean;
}

export interface CesiumSceneProps {
  cofradia: Cofradia;
  when: Date;
  cameraMode: CameraMode;
  layers: LayerState;
  /** Cambia para pedir "restablecer vista". */
  resetToken: number;
  /** false cuando la escena queda fuera de pantalla: pausa render y recálculos. */
  active: boolean;
  /** Clave de Map Tiles API (vacía si no hay). */
  googleKey: string;
  onStatus: (status: SceneStatus) => void;
}

const M_PER_DEG_LAT = 110_540;
const TICK_MS = 450;
const GOOGLE_TIMEOUT_MS = 15_000;

const CSS_LINK_ID = "three-d-cesium-widgets-css";
const STYLE_ID = "three-d-cesium-overrides";

function injectCesiumAssets(): void {
  if (typeof document === "undefined") return;
  if (!document.getElementById(CSS_LINK_ID)) {
    const link = document.createElement("link");
    link.id = CSS_LINK_ID;
    link.rel = "stylesheet";
    link.href = "/cesium/Widgets/widgets.css";
    document.head.appendChild(link);
  }
  if (!document.getElementById(STYLE_ID)) {
    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = `
      .cesium-widget, .cesium-widget canvas { width: 100% !important; height: 100% !important; }
      .cesium-viewer-bottom { display: none !important; }
      #three-d-credits { position: absolute; left: 10px; bottom: 8px; z-index: 5; display: flex; flex-wrap: wrap; align-items: center; gap: 4px; max-width: min(60%, 520px); pointer-events: auto; }
      #three-d-credits .cesium-credit-textContainer,
      #three-d-credits .cesium-credit-logoContainer { display: flex; flex-wrap: wrap; align-items: center; gap: 4px; }
      #three-d-credits .cesium-credit-text { color: rgba(245,239,226,0.42); font-size: 9px; line-height: 1.25; text-shadow: 0 1px 2px #000; }
      #three-d-credits a { color: rgba(245,239,226,0.55) !important; }
      #three-d-credits .cesium-credit-expand-link { color: rgba(245,239,226,0.45) !important; font-size: 9px; }
      #three-d-credits img { max-height: 14px; width: auto; }
    `;
    document.head.appendChild(style);
  }
}

function describirErrorGoogle(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error);
  const texto = raw.toLowerCase();
  if (texto.includes("403") || texto.includes("denied") || texto.includes("referer") || texto.includes("permission")) {
    return "Google ha rechazado la clave (403 REQUEST_DENIED). Revisa que la Map Tiles API esté habilitada, la facturación al día y los referrers HTTP permitidos.";
  }
  if (texto.includes("429") || texto.includes("quota") || texto.includes("exceeded")) {
    return "Se ha superado la cuota de la Map Tiles API (429). Revisa las cuotas y el presupuesto en Google Cloud.";
  }
  if (texto.includes("timeout") || texto.includes("network") || texto.includes("failed to fetch") || texto.includes("err_")) {
    return "No se pudo conectar con Google 3D Tiles (red, proxy o firewall). Se muestra la escena estilizada.";
  }
  return `No se pudieron cargar las Google 3D Tiles: ${raw.slice(0, 180)}`;
}

function flyDefault(C: CesiumRuntime, viewer: CesiumNS.Viewer, groundZ: number): void {
  viewer.camera.flyTo({
    destination: C.Cartesian3.fromDegrees(
      JEREZ_CENTRO.lon,
      JEREZ_CENTRO.lat - 0.0085,
      groundZ + 560,
    ),
    orientation: { heading: C.Math.toRadians(14), pitch: C.Math.toRadians(-37), roll: 0 },
    duration: 2.1,
  });
}

function flyOverview(
  C: CesiumRuntime,
  viewer: CesiumNS.Viewer,
  plan: StaticPlan,
  groundZ: number,
): void {
  const distancia = Math.max(plan.radiusM * 1.7, 520);
  const altura = distancia * 0.85;
  viewer.camera.flyTo({
    destination: C.Cartesian3.fromDegrees(
      plan.center.lon,
      plan.center.lat - distancia / M_PER_DEG_LAT,
      groundZ + altura,
    ),
    orientation: { heading: 0, pitch: C.Math.toRadians(-52), roll: 0 },
    duration: 1.6,
  });
}

function followView(
  C: CesiumRuntime,
  viewer: CesiumNS.Viewer,
  head: { lat: number; lon: number; angle: number },
  groundZ: number,
): void {
  const rad = C.Math.toRadians(head.angle);
  const distancia = 26;
  const lat = head.lat - (Math.cos(rad) * distancia) / M_PER_DEG_LAT;
  const lon =
    head.lon - (Math.sin(rad) * distancia) / (M_PER_DEG_LAT * Math.cos((head.lat * Math.PI) / 180));
  viewer.camera.setView({
    destination: C.Cartesian3.fromDegrees(lon, lat, groundZ + 9),
    orientation: { heading: rad, pitch: C.Math.toRadians(-13), roll: 0 },
  });
}

/** Llegada cinematográfica al cortejo: cámara detrás y por encima del paso. */
function flyToCortejo(
  C: CesiumRuntime,
  viewer: CesiumNS.Viewer,
  head: { lat: number; lon: number; angle: number },
  groundZ: number,
): void {
  const rad = C.Math.toRadians(head.angle);
  const distancia = 72;
  const lat = head.lat - (Math.cos(rad) * distancia) / M_PER_DEG_LAT;
  const lon =
    head.lon - (Math.sin(rad) * distancia) / (M_PER_DEG_LAT * Math.cos((head.lat * Math.PI) / 180));
  viewer.camera.flyTo({
    destination: C.Cartesian3.fromDegrees(lon, lat, groundZ + 28),
    orientation: { heading: rad, pitch: C.Math.toRadians(-24), roll: 0 },
    duration: 2.6,
  });
}

export function CesiumScene(props: CesiumSceneProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const creditsRef = useRef<HTMLDivElement | null>(null);
  const propsRef = useRef(props);
  const onStatusRef = useRef(props.onStatus);

  useEffect(() => {
    propsRef.current = props;
    onStatusRef.current = props.onStatus;
  });

  useEffect(() => {
    let disposed = false;
    let viewer: CesiumNS.Viewer | null = null;
    let layerStatic: PartLayer | null = null;
    let layerNazarenos: PartLayer | null = null;
    let layerPasos: PartLayer | null = null;
    let routeEntity: CesiumNS.Entity | null = null;
    let tileset: CesiumNS.Cesium3DTileset | null = null;
    let staticPlan: StaticPlan | null = null;
    let ticker: number | null = null;
    let resizeObserver: ResizeObserver | null = null;

    let groundZ = STYLIZED_GROUND_Z;
    let lastCofradiaId = "";
    let lastAppliedGroundZ = Number.NaN;
    let lastCameraMode: CameraMode | "inicial" = "inicial";
    let lastResetToken = propsRef.current.resetToken;
    let lastActive = true;
    let lastNazarenos = -1;
    let lastPasos = -1;
    let lastInstances = -1;
    let lastFollowAvailable = false;
    let pendingArrival = false;

    let googleActive = false;
    let googleTileLoaded = false;
    let googleStartedAt = 0;
    let googleGroundProbes = 0;
    let stylizedBaseAdded = false;
    let baseImagery: CesiumNS.ImageryLayer | null = null;

    const initialStatus: SceneStatus = {
      mode: "inicializando",
      googleError: null,
      webglError: null,
      tilesLoading: false,
      instances: 0,
      nazarenos: 0,
      pasos: 0,
      groundZ: STYLIZED_GROUND_Z,
      followAvailable: false,
    };
    let status: SceneStatus = initialStatus;

    const emit = (patch: Partial<SceneStatus>) => {
      status = { ...status, ...patch };
      if (!disposed) onStatusRef.current(status);
    };
    emit({});

    const addStylizedBase = (C: CesiumRuntime) => {
      if (stylizedBaseAdded || !viewer) return;
      stylizedBaseAdded = true;
      try {
        const provider = new C.OpenStreetMapImageryProvider({
          url: "https://tile.openstreetmap.org/",
        });
        const layer = viewer.imageryLayers.addImageryProvider(provider);
        // Estética "noche de cirios": mapa oscuro, contrastado y con la
        // temperatura cálida de las farolas.
        layer.brightness = 0.3;
        layer.contrast = 1.2;
        layer.saturation = 0.32;
        layer.gamma = 1.15;
        layer.hue = 0;
        baseImagery = layer;
      } catch {
        // Sin imagery se ve el color base oscuro del globo: la escena sigue.
      }
    };

    const clearRoute = () => {
      if (routeEntity && viewer) {
        viewer.entities.remove(routeEntity);
        routeEntity = null;
      }
    };

    const rebuildRoute = (C: CesiumRuntime) => {
      if (!viewer || !staticPlan) return;
      clearRoute();
      const positions = staticPlan.route.map((p) =>
        C.Cartesian3.fromDegrees(p.lon, p.lat, groundZ + 0.5),
      );
      routeEntity = viewer.entities.add({
        polyline: {
          positions,
          width: 3,
          arcType: C.ArcType.GEODESIC,
          clampToGround: false,
          material: new C.PolylineGlowMaterialProperty({
            glowPower: 0.28,
            color: C.Color.fromCssColorString("#e8c766").withAlpha(0.9),
          }),
        },
      });
      routeEntity.show = propsRef.current.layers.recorrido;
    };

    const rebuildStatic = (C: CesiumRuntime) => {
      if (!staticPlan || !layerStatic) return;
      layerStatic.update(staticPlan.parts, groundZ);
      layerStatic.setVisible(!googleActive && propsRef.current.layers.edificios);
      rebuildRoute(C);
    };

    const fallbackToStylized = (C: CesiumRuntime, message: string) => {
      if (tileset && viewer) {
        try {
          viewer.scene.primitives.remove(tileset);
        } catch {
          // La primitiva ya podría estar eliminada.
        }
        tileset = null;
      }
      googleActive = false;
      groundZ = STYLIZED_GROUND_Z;
      if (baseImagery) baseImagery.show = true;
      else addStylizedBase(C);
      rebuildStatic(C);
      pendingArrival = true;
      emit({
        mode: "estilizado",
        googleError: message,
        tilesLoading: false,
        groundZ,
      });
    };

    const loadGoogleTiles = async (C: CesiumRuntime) => {
      const key = propsRef.current.googleKey.trim();
      if (!key || !viewer) return;
      googleStartedAt = Date.now();
      try {
        C.GoogleMaps.defaultApiKey = key;
        const timeout = new Promise<never>((_, reject) => {
          window.setTimeout(
            () => reject(new Error("timeout: Google 3D Tiles no respondió")),
            GOOGLE_TIMEOUT_MS,
          );
        });
        const cargado = await Promise.race([
          C.createGooglePhotorealistic3DTileset(
            { key, onlyUsingWithGoogleGeocoder: true },
            {
              maximumScreenSpaceError: 12,
              dynamicScreenSpaceError: true,
              preloadFlightDestinations: true,
              // El valor por defecto de Cesium (1,5 GB) es excesivo para la calle:
              // limitamos la caché de teselas para no agotar memoria en móvil.
              cacheBytes: 256 * 1024 * 1024,
              maximumCacheOverflowBytes: 96 * 1024 * 1024,
            },
          ),
          timeout,
        ]);
        if (disposed || !viewer) {
          cargado.destroy();
          return;
        }
        tileset = cargado;
        googleActive = true;
        if (window.innerWidth < 768) tileset.maximumScreenSpaceError = 18;
        // Cota elipsoidal del casco urbano de Jerez: los modelos dejan de estar
        // a nivel del mar en cuanto las teselas reales están en escena. Luego se
        // afina con `tileset.getHeight` en el bucle.
        groundZ = JEREZ_GROUND_Z;
        if (baseImagery) baseImagery.show = false;
        viewer.scene.primitives.add(tileset);
        tileset.tileLoad.addEventListener(() => {
          googleTileLoaded = true;
        });
        tileset.tileFailed.addEventListener((error: { message?: string }) => {
          // Los 403 de la clave llegan como fallos de teselas: si se acumulan,
          // caemos al modo estilizado con un mensaje comprensible.
          if (!googleActive) return;
          const mensaje = error?.message ?? "";
          if (/403|denied|permission|referer|unauthorized/i.test(mensaje)) {
            fallbackToStylized(
              C,
              "Google ha rechazado la clave (403 REQUEST_DENIED). Se muestra la escena estilizada.",
            );
          }
        });
        tileset.initialTilesLoaded.addEventListener(() => {
          emit({ tilesLoading: false });
        });
        tileset.loadProgress.addEventListener((pendientes: number, procesando: number) => {
          const cargando = (pendientes ?? 0) + (procesando ?? 0) > 0;
          if (cargando !== status.tilesLoading) emit({ tilesLoading: cargando });
        });
        if (layerStatic) layerStatic.setVisible(false);
        emit({ mode: "google", googleError: null, tilesLoading: true });
      } catch (error) {
        if (!disposed) {
          fallbackToStylized(C, describirErrorGoogle(error));
        }
      }
    };

    const boot = async () => {
      if (typeof window !== "undefined") {
        window.CESIUM_BASE_URL = "/cesium/";
      }
      injectCesiumAssets();

      let C: CesiumRuntime;
      try {
        C = await import("cesium");
      } catch (error) {
        emit({
          mode: "estilizado",
          webglError: `No se pudo cargar el motor 3D: ${
            error instanceof Error ? error.message : String(error)
          }`,
        });
        return;
      }
      if (disposed) return;

      const container = containerRef.current;
      if (!container) return;

      // Cesium se inicializa aquí, ya en el navegador.
      const necesitaMenosResolucion = window.innerWidth < 640;
      try {
        viewer = new C.Viewer(container, {
          animation: false,
          baseLayerPicker: false,
          fullscreenButton: false,
          geocoder: false,
          homeButton: false,
          infoBox: false,
          sceneModePicker: false,
          selectionIndicator: false,
          timeline: false,
          navigationHelpButton: false,
          navigationInstructionsInitiallyVisible: false,
          scene3DOnly: true,
          shouldAnimate: false,
          baseLayer: false,
          useBrowserRecommendedResolution: necesitaMenosResolucion,
          showRenderLoopErrors: false,
          // En móvil: menos muestras y 30 fps para cuidar batería y GPU.
          msaaSamples: necesitaMenosResolucion ? 1 : 4,
          targetFrameRate: necesitaMenosResolucion ? 30 : undefined,
          creditContainer: creditsRef.current ?? undefined,
          contextOptions: {
            webgl: {
              alpha: false,
              antialias: necesitaMenosResolucion === false,
              powerPreference: "high-performance",
              failIfMajorPerformanceCaveat: false,
            },
          },
        });
      } catch (error) {
        emit({
          mode: "estilizado",
          webglError:
            "Tu navegador o dispositivo no puede iniciar WebGL, así que no se puede mostrar la escena 3D. Puedes consultar la hermandad y su recorrido en el mapa en vivo.",
        });
        if (error instanceof Error) {
          // Se registra para depuración, sin interrumpir la página.
          console.warn("[3d] WebGL no disponible:", error.message);
        }
        return;
      }

      const scene = viewer.scene;
      const C3 = C.Color;

      // --- Ambiente nocturno -------------------------------------------------
      scene.backgroundColor = C3.fromCssColorString("#06040c") ?? C3.BLACK;
      scene.globe.baseColor = C3.fromCssColorString("#0b0714") ?? C3.BLACK;
      scene.globe.show = true;
      scene.globe.enableLighting = false;
      scene.globe.showGroundAtmosphere = true;
      scene.globe.atmosphereLightIntensity = 0.35;
      scene.globe.maximumScreenSpaceError = 3;
      scene.globe.depthTestAgainstTerrain = false;

      scene.fog.enabled = true;
      scene.fog.density = 0.0002;
      scene.fog.minimumBrightness = 0.02;

      const atmosfera = scene.skyAtmosphere;
      if (atmosfera) {
        atmosfera.show = true;
        atmosfera.atmosphereLightIntensity = 0.4;
        atmosfera.hueShift = 0.02;
        atmosfera.saturationShift = -0.3;
        atmosfera.brightnessShift = -0.3;
      }

      scene.postProcessStages.fxaa.enabled = true;
      const bloom = scene.postProcessStages.bloom;
      const bloomActivo = window.innerWidth >= 768;
      bloom.enabled = bloomActivo;
      if (bloomActivo && bloom.uniforms) {
        bloom.uniforms.brightness = -0.22;
        bloom.uniforms.contrast = 128;
        bloom.uniforms.delta = 1;
        bloom.uniforms.sigma = 3.2;
        bloom.uniforms.stepSize = 1.2;
      }

      // Luz direccional cálida (luna + cirios) para que los modelos se lean.
      const arriba = C.Cartesian3.normalize(
        C.Cartesian3.fromDegrees(JEREZ_CENTRO.lon, JEREZ_CENTRO.lat, 0),
        new C.Cartesian3(),
      );
      const direccion = C.Cartesian3.multiplyByScalar(arriba, -1, new C.Cartesian3());
      C.Cartesian3.add(direccion, new C.Cartesian3(0.22, -0.16, 0.12), direccion);
      C.Cartesian3.normalize(direccion, direccion);
      scene.light = new C.DirectionalLight({
        direction: direccion,
        color: C3.fromCssColorString("#ffe7c4") ?? C3.WHITE,
        intensity: 2.2,
      });

      // --- Capas de piezas ---------------------------------------------------
      layerStatic = createPartLayer(C, scene);
      layerNazarenos = createPartLayer(C, scene);
      layerPasos = createPartLayer(C, scene);

      // --- Vista inicial cinematográfica ------------------------------------
      viewer.camera.setView({
        destination: C.Cartesian3.fromDegrees(JEREZ_CENTRO.lon, JEREZ_CENTRO.lat, 4200),
        orientation: { heading: 0, pitch: C.Math.toRadians(-89), roll: 0 },
      });
      flyDefault(C, viewer, groundZ);

      // La base estilizada se añade siempre: si Google tarda (o falla) la escena
      // nunca se queda en negro. Al cargar las 3D Tiles se oculta.
      addStylizedBase(C);
      if (!propsRef.current.googleKey.trim()) {
        emit({ mode: "estilizado" });
      } else {
        void loadGoogleTiles(C);
      }

      // --- Ticker propio -----------------------------------------------------
      const tick = () => {
        if (disposed || !viewer || !C || !layerStatic || !layerNazarenos || !layerPasos) return;
        if (viewer.isDestroyed()) return;
        const p = propsRef.current;

        if (p.active !== lastActive) {
          lastActive = p.active;
          viewer.useDefaultRenderLoop = p.active;
          if (p.active) viewer.resize();
        }
        if (!p.active) return;

        const cofradiaCambiada = p.cofradia.id !== lastCofradiaId;
        if (cofradiaCambiada) {
          lastCofradiaId = p.cofradia.id;
          staticPlan = buildStaticPlan(p.cofradia);
          rebuildStatic(C);
          pendingArrival = true;
        }

        if (groundZ !== lastAppliedGroundZ) {
          lastAppliedGroundZ = groundZ;
          rebuildStatic(C);
          emit({ groundZ });
        }

        // Altura real del terreno de las 3D Tiles (si Cesium puede leerla).
        if (googleActive && tileset) {
          if (googleGroundProbes < 60 && staticPlan) {
            googleGroundProbes++;
            try {
              const muestra =
                staticPlan.route[Math.floor(staticPlan.route.length / 2)] ?? staticPlan.center;
              const altura = tileset.getHeight(
                C.Cartographic.fromDegrees(muestra.lon, muestra.lat),
                scene,
              );
              if (
                typeof altura === "number" &&
                Number.isFinite(altura) &&
                altura > 5 &&
                altura < 300 &&
                Math.abs(altura - groundZ) > 1.5
              ) {
                groundZ = altura;
              }
            } catch {
              // El tileset aún no tiene teselas suficientes: se reintenta.
            }
          }
          if (!googleTileLoaded && Date.now() - googleStartedAt > GOOGLE_TIMEOUT_MS) {
            fallbackToStylized(
              C,
              "Las Google 3D Tiles no han cargado (clave sin permisos, cuota o red bloqueada). Se muestra la escena estilizada.",
            );
          }
        }

        // Edificios: en modo Google el toggle muestra/oculta el propio tileset.
        if (tileset) tileset.show = p.layers.edificios;
        layerStatic.setVisible(!googleActive && p.layers.edificios);
        if (routeEntity) routeEntity.show = p.layers.recorrido;

        const dynamic = buildDynamicPlan(p.cofradia, p.when, maxNazarenosPara(window.innerWidth));

        layerNazarenos.setVisible(p.layers.nazarenos);
        layerPasos.setVisible(p.layers.pasos);
        if (p.layers.nazarenos) layerNazarenos.update(dynamic.nazarenoParts, groundZ);
        if (p.layers.pasos) layerPasos.update(dynamic.pasoParts, groundZ);

        // Cámara. La primera llegada (y el cambio de hermandad) encuadra el
        // cortejo; a partir de ahí manda la elección del usuario.
        if (pendingArrival) {
          pendingArrival = false;
          if (p.cameraMode === "libre") {
            if (dynamic.head) flyToCortejo(C, viewer, dynamic.head, groundZ);
            else if (staticPlan) flyOverview(C, viewer, staticPlan, groundZ);
            else flyDefault(C, viewer, groundZ);
          }
        }
        if (p.resetToken !== lastResetToken) {
          lastResetToken = p.resetToken;
          lastCameraMode = p.cameraMode;
          if (p.cameraMode !== "aereo") {
            if (dynamic.head) flyToCortejo(C, viewer, dynamic.head, groundZ);
            else if (staticPlan) flyOverview(C, viewer, staticPlan, groundZ);
            else flyDefault(C, viewer, groundZ);
          }
        }
        if (p.cameraMode !== lastCameraMode) {
          lastCameraMode = p.cameraMode;
          if (p.cameraMode === "aereo" && staticPlan) flyOverview(C, viewer, staticPlan, groundZ);
        }
        if (p.cameraMode === "seguir" && dynamic.head) {
          followView(C, viewer, dynamic.head, groundZ);
        }

        // Estado para la UI (solo cuando cambia de verdad).
        const instancias =
          layerStatic.instances() + layerNazarenos.instances() + layerPasos.instances();
        if (
          dynamic.nazarenos !== lastNazarenos ||
          dynamic.pasos !== lastPasos ||
          instancias !== lastInstances ||
          Boolean(dynamic.head) !== lastFollowAvailable
        ) {
          lastNazarenos = dynamic.nazarenos;
          lastPasos = dynamic.pasos;
          lastInstances = instancias;
          lastFollowAvailable = Boolean(dynamic.head);
          emit({
            nazarenos: dynamic.nazarenos,
            pasos: dynamic.pasos,
            instances: instancias,
            followAvailable: lastFollowAvailable,
          });
        }
      };

      ticker = window.setInterval(tick, TICK_MS);
      tick();

      resizeObserver = new ResizeObserver(() => {
        if (viewer && !viewer.isDestroyed()) viewer.resize();
      });
      resizeObserver.observe(container);
    };

    void boot();

    return () => {
      disposed = true;
      if (ticker !== null) window.clearInterval(ticker);
      resizeObserver?.disconnect();
      try {
        layerStatic?.destroy();
        layerNazarenos?.destroy();
        layerPasos?.destroy();
      } catch {
        // La escena ya podría estar destruida.
      }
      if (viewer && !viewer.isDestroyed()) viewer.destroy();
      viewer = null;
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="cesium-container relative h-full w-full overflow-hidden bg-night-950"
      role="application"
      aria-label="Escena 3D de la Semana Santa de Jerez. Usa el ratón o los dedos para girar y acercar la vista."
    >
      <div ref={creditsRef} id="three-d-credits" />
    </div>
  );
}

export default CesiumScene;
