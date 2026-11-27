"use client";

/**
 * Modelos 3D reales sobre el mapa en vivo.
 *
 * MapLibre dibuja las calles con WebGL; esta capa personalizada comparte ese
 * contexto con three.js para colocar el nazareno en la cruz de guía y el paso
 * en su posición, con coordenadas mercator reales. Solo se instala en la vista
 * 3D y se retira al volver al plano 2D.
 */

import { useEffect, useRef } from "react";
import { MercatorCoordinate, type Map as MapLibreMap, type CustomLayerInterface } from "maplibre-gl";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import type { CofradiaEnVivo } from "@/lib/types";
import { getPosicionesPasos } from "@/lib/simulator";
import { prepararPaso } from "@/lib/ar/modelo";

const CAPA_ID = "modelos-3d-cortejos";

interface Instancia {
  tipo: "nazareno" | "paso";
  lon: number;
  lat: number;
  /** Rumbo del cortejo en grados (0 = norte). */
  angulo: number;
  color: string;
  acento: string;
}

async function cargarModelo(url: string, alturaM: number): Promise<THREE.Object3D> {
  const gltf = await new GLTFLoader().loadAsync(url);
  const { plantilla } = prepararPaso(gltf.scene, alturaM);
  return plantilla;
}

export function useModelos3D({
  map,
  vivos,
  now,
  activo,
  visible,
}: {
  map: MapLibreMap | null;
  vivos: CofradiaEnVivo[];
  now: Date;
  activo: boolean;
  visible: boolean;
}) {
  const instanciasRef = useRef<Instancia[]>([]);

  instanciasRef.current = vivos.flatMap((vivo) => {
    const instancias: Instancia[] = [];
    if (vivo.posicion) {
      instancias.push({
        tipo: "nazareno",
        lon: vivo.posicion.lon,
        lat: vivo.posicion.lat,
        angulo: 0,
        color: vivo.cofradia.colores.tunica,
        acento: vivo.cofradia.colores.acento,
      });
    }
    for (const paso of getPosicionesPasos(vivo.cofradia, now)) {
      instancias.push({
        tipo: "paso",
        lon: paso.lon,
        lat: paso.lat,
        angulo: paso.angulo,
        color: vivo.cofradia.colores.acento,
        acento: vivo.cofradia.colores.acento,
      });
    }
    return instancias;
  });

  useEffect(() => {
    if (!map || !activo || !visible) return;
    let cancelado = false;

    const equipo = {
      escena: new THREE.Scene(),
      camara: new THREE.Camera(),
      renderer: null as THREE.WebGLRenderer | null,
      grupos: {
        nazareno: null as THREE.Object3D | null,
        paso: null as THREE.Object3D | null,
      },
      grupo: new THREE.Group(),
    };

    equipo.escena.add(equipo.grupo);
    equipo.escena.add(new THREE.HemisphereLight(0xf6e4bd, 0x1a1024, 2.2));
    const direccional = new THREE.DirectionalLight(0xffe6a8, 1.4);
    direccional.position.set(0, 1, 0.4);
    equipo.escena.add(direccional);

    Promise.all([
      cargarModelo("/models/nazareno-lite.glb", 2.6),
      cargarModelo("/models/paso-lite.glb", 3.8),
    ])
      .then(([nazareno, paso]) => {
        if (cancelado) return;
        equipo.grupos.nazareno = nazareno;
        equipo.grupos.paso = paso;
      })
      .catch(() => {
        // Sin modelos, el mapa sigue funcionando con las huellas procedurales.
      });

    let ultimaClave = "";
    const reconstruir = (lista: Instancia[]) => {
      // No marcar la clave como construida hasta que los GLB estén listos:
      // llegan de forma asíncrona después del primer render del mapa.
      if (!equipo.grupos.nazareno || !equipo.grupos.paso) return;
      const clave = lista
        .map((entrada) => `${entrada.tipo}:${entrada.lon.toFixed(6)}:${entrada.lat.toFixed(6)}:${Math.round(entrada.angulo)}:${entrada.color}`)
        .join("|");
      if (clave === ultimaClave) return;
      ultimaClave = clave;
      equipo.grupo.clear();
      for (const instancia of lista) {
        const plantilla = (instancia.tipo === "nazareno" ? equipo.grupos.nazareno : equipo.grupos.paso).clone(true);
        // Teñimos cada copia (material propio) con el color de la cofradía.
        const tono = new THREE.Color(instancia.color);
        const brillo = new THREE.Color(instancia.acento);
        plantilla.traverse((objeto) => {
          if (!(objeto instanceof THREE.Mesh)) return;
          const material = objeto.material as THREE.MeshStandardMaterial;
          if (!material?.clone) return;
          const copia = material.clone();
          if (copia.color) copia.color.lerp(tono, 0.7);
          if (copia.emissive) {
            copia.emissive.copy(brillo).multiplyScalar(0.25);
            copia.emissiveIntensity = 0.9;
          }
          objeto.material = copia;
          objeto.castShadow = true;
        });
        const mercator = MercatorCoordinate.fromLngLat([instancia.lon, instancia.lat], 0);
        const escala = mercator.meterInMercatorCoordinateUnits();
        // MapLibre usa +x este, -y norte, +z arriba: el modelo Y-up de three.js
        // hay que girarlo +90° sobre X para que quede sobre el suelo.
        const giroZ = new THREE.Matrix4().makeRotationZ((-instancia.angulo * Math.PI) / 180);
        const giroX = new THREE.Matrix4().makeRotationX(Math.PI / 2);
        plantilla.applyMatrix4(
          new THREE.Matrix4()
            .makeTranslation(mercator.x, mercator.y, mercator.z)
            .multiply(giroZ)
            .multiply(giroX)
            .scale(new THREE.Vector3(escala, escala, escala)),
        );
        equipo.grupo.add(plantilla);
      }
    };

    const capa: CustomLayerInterface = {
      id: CAPA_ID,
      type: "custom",
      renderingMode: "3d",
      onAdd(_mapa, gl) {
        equipo.renderer = new THREE.WebGLRenderer({ canvas: map.getCanvas(), context: gl, antialias: true });
        equipo.renderer.autoClear = false;
        equipo.renderer.outputColorSpace = THREE.SRGBColorSpace;
      },
      render(_gl, args) {
        if (!equipo.renderer) return;
        const datos = args as unknown as {
          defaultProjectionData?: { mainMatrix?: number[] };
          matrix?: number[];
        };
        const matriz = datos.defaultProjectionData?.mainMatrix ?? datos.matrix;
        if (!matriz) return;
        equipo.camara.projectionMatrix.fromArray(matriz);
        equipo.camara.matrixWorldInverse.identity();
        reconstruir(instanciasRef.current);
        equipo.renderer.resetState();
        equipo.renderer.render(equipo.escena, equipo.camara);
        map.triggerRepaint();
      },
      onRemove() {
        equipo.renderer?.dispose();
        equipo.grupo.clear();
      },
    };

    const instalar = () => {
      if (map.getLayer(CAPA_ID)) return;
      try {
        map.addLayer(capa);
      } catch {
        // El estilo aún no está listo: los eventos lo reintentarán.
      }
    };
    map.on("style.load", instalar);
    map.on("load", instalar);
    instalar();

    return () => {
      cancelado = true;
      map.off("style.load", instalar);
      map.off("load", instalar);
      if (map.getLayer(CAPA_ID)) map.removeLayer(CAPA_ID);
      equipo.grupo.clear();
    };
  }, [map, activo, visible]);
}
