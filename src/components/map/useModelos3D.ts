"use client";

/**
 * Modelos 3D reales sobre el mapa en vivo.
 *
 * MapLibre dibuja las calles con WebGL; esta capa personalizada comparte ese
 * contexto con three.js para colocar los nazarenos y los pasos del cortejo con
 * coordenadas mercator reales. Solo se instala en la vista 3D.
 *
 * Tres detalles que costaron encontrar y conviene no romper:
 *
 * 1. Ejes: el mercator de MapLibre tiene +x al este, +y al sur y +z arriba, así
 *    que un glTF con Y arriba se tumba 90° sobre X para quedar de pie.
 * 2. Precisión: la matriz de proyección tiene magnitudes de ~1e7 y las
 *    coordenadas mercator de ~0.5. Si la GPU multiplica ambas en float32, la
 *    geometría sale deformada (figuras planas y estiradas). Por eso cada ancla
 *    se precalcula en JavaScript —float64— como `proyección × ancla` y la
 *    cámara se deja en identidad.
 * 3. Geometría: el GLB del nazareno llega en varias mallas (cuerpo, capirote,
 *    capa, farol y vela); hay que fusionarlas y usar `DoubleSide`, porque el
 *    STL original no es watertight.
 */

import { useEffect, useMemo, useRef, useState } from "react";
import { MercatorCoordinate, type Map as MapLibreMap, type CustomLayerInterface } from "maplibre-gl";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { CofradiaEnVivo } from "@/lib/types";
import { getNazarenoPositions, getPosicionesPasos } from "@/lib/simulator";
import { motivo, registrar } from "@/lib/log";

const CAPA_ID = "modelos-3d-cortejos";

/** Nazarenos dibujados con modelo por cortejo en escritorio. */
const NAZARENOS_POR_CORTEJO = 40;
/** En móvil se reduce el número de figuras: es lo que más pesa en la GPU. */
const NAZARENOS_MOVIL = 14;
const NAZARENOS_AHORRO = 8;

/** Filas en que marcha el cortejo y separación entre ellas, en metros. */
const FILAS = 2;
const SEPARACION_FILAS = 1.3;

const ALTURA_NAZARENO = 2.55;

type TipoPaso = "palio" | "cristo";

interface Instancia {
  lon: number;
  lat: number;
  angulo: number;
}

interface CortejoInstancias {
  tunica: string;
  capirote: string;
  acento: string;
  nazarenos: Instancia[];
  pasos: (Instancia & { tipo: TipoPaso })[];
}

interface Modelos {
  nazareno: { tunica: THREE.BufferGeometry; capirote: THREE.BufferGeometry };
  pasoPalio: THREE.Object3D;
  pasoCristo: THREE.Object3D;
}

/**
 * Convierte la escena glTF en una geometría única, en metros, con la base en
 * y = 0. El modelo del nazareno llega en varias mallas (cuerpo, capirote, capa,
 * farol, vela): hay que fusionarlas o solo se dibujaría la primera.
 */
function geometriaEnMetros(raiz: THREE.Object3D, alturaM: number): THREE.BufferGeometry {
  raiz.updateMatrixWorld(true);
  const partes: THREE.BufferGeometry[] = [];
  raiz.traverse((objeto) => {
    if (!(objeto instanceof THREE.Mesh)) return;
    const geometria = objeto.geometry.clone();
    geometria.applyMatrix4(objeto.matrixWorld);
    for (const atributo of Object.keys(geometria.attributes)) {
      if (atributo !== "position" && atributo !== "normal") geometria.deleteAttribute(atributo);
    }
    if (!geometria.getAttribute("normal")) geometria.computeVertexNormals();
    partes.push(geometria);
  });
  if (partes.length === 0) throw new Error("El glTF no tiene mallas");

  const fusionada = partes.length === 1 ? partes[0] : mergeGeometries(partes, false);
  if (!fusionada) throw new Error("No se han podido fusionar las mallas del glTF");

  const caja = new THREE.Box3().setFromBufferAttribute(
    fusionada.getAttribute("position") as THREE.BufferAttribute,
  );
  const tam = caja.getSize(new THREE.Vector3());
  const centro = caja.getCenter(new THREE.Vector3());
  const factor = alturaM / Math.max(tam.y, 1e-6);

  fusionada.applyMatrix4(
    new THREE.Matrix4()
      .makeTranslation(-centro.x, -caja.min.y, -centro.z)
      .premultiply(new THREE.Matrix4().makeScale(factor, factor, factor)),
  );
  fusionada.computeVertexNormals();
  fusionada.computeBoundingSphere();
  return fusionada;
}

/**
 * Separa la figura en dos prendas por altura: el capirote es la parte alta del
 * modelo (por encima de la nuca) y el resto es túnica y capa. Permite pintar
 * cada prenda con su color real de hermandad sin trocear el STL a mano.
 */
function dividirPorAltura(
  geometria: THREE.BufferGeometry,
  corte: number,
): { baja: THREE.BufferGeometry; alta: THREE.BufferGeometry } {
  const sinIndices = geometria.index ? geometria.toNonIndexed() : geometria;
  const posiciones = sinIndices.getAttribute("position") as THREE.BufferAttribute;
  const normales = sinIndices.getAttribute("normal") as THREE.BufferAttribute | undefined;

  const baja: number[] = [];
  const alta: number[] = [];
  const normalesBaja: number[] = [];
  const normalesAlta: number[] = [];

  for (let i = 0; i < posiciones.count; i += 3) {
    const y = (posiciones.getY(i) + posiciones.getY(i + 1) + posiciones.getY(i + 2)) / 3;
    const destino = y >= corte ? alta : baja;
    const destinoNormal = y >= corte ? normalesAlta : normalesBaja;
    for (let v = 0; v < 3; v++) {
      destino.push(posiciones.getX(i + v), posiciones.getY(i + v), posiciones.getZ(i + v));
      if (normales) destinoNormal.push(normales.getX(i + v), normales.getY(i + v), normales.getZ(i + v));
    }
  }

  const construir = (valores: number[], valoresNormales: number[]) => {
    const resultado = new THREE.BufferGeometry();
    resultado.setAttribute("position", new THREE.Float32BufferAttribute(valores, 3));
    if (valoresNormales.length > 0) {
      resultado.setAttribute("normal", new THREE.Float32BufferAttribute(valoresNormales, 3));
    } else {
      resultado.computeVertexNormals();
    }
    resultado.computeBoundingSphere();
    return resultado;
  };

  return { baja: construir(baja, normalesBaja), alta: construir(alta, normalesAlta) };
}

/** Copia teñida: la tela toma el color de la hermandad y el oro, su acento. */
function tenido(modelo: THREE.Object3D, tunica: string, acento: string): THREE.Object3D {
  const copia = modelo.clone(true);
  const colorTela = new THREE.Color(tunica);
  const colorAcento = new THREE.Color(acento);
  copia.traverse((objeto) => {
    if (!(objeto instanceof THREE.Mesh)) return;
    const materiales = Array.isArray(objeto.material) ? objeto.material : [objeto.material];
    const aplicados = materiales.map((material) => {
      const original = material as THREE.MeshStandardMaterial;
      const nuevo = original.clone();
      nuevo.side = THREE.DoubleSide;
      const nombre = (original.name ?? "").toLowerCase();
      if (nombre.includes("tela")) {
        nuevo.color.copy(colorTela).lerp(new THREE.Color(0xffffff), 0.32);
        nuevo.emissive = colorTela.clone().multiplyScalar(0.28);
      } else if (nombre.includes("llama")) {
        nuevo.emissive = new THREE.Color(0xffc46b);
        nuevo.emissiveIntensity = 1.4;
        nuevo.toneMapped = false;
      } else if (nombre.includes("oro")) {
        nuevo.emissive = colorAcento.clone().multiplyScalar(0.1);
      }
      return nuevo;
    });
    objeto.material = Array.isArray(objeto.material) ? aplicados : aplicados[0];
  });
  return copia;
}

export function useModelos3D({
  map,
  vivos,
  now,
  activo,
  visible,
  ahorro = false,
  onListo,
  onError,
}: {
  map: MapLibreMap | null;
  vivos: CofradiaEnVivo[];
  now: Date;
  activo: boolean;
  visible: boolean;
  /** Modo ahorro: todavía menos figuras y sin repintados continuos. */
  ahorro?: boolean;
  /** Avisa cuando los modelos están cargados (para retirar el respaldo extruido). */
  onListo?: () => void;
  /** Avisa si los GLB no se han podido cargar, para informar al usuario. */
  onError?: () => void;
}) {
  /** Función publicada por el efecto de MapLibre para reconstruir al cambiar la hora. */
  const reconstruirRef = useRef<((cortejos: CortejoInstancias[]) => void) | null>(null);
  const [modelosListos, setModelosListos] = useState(false);
  // Los callbacks que pasa LiveMap son closures nuevas en cada render: si
  // entraran en las dependencias del efecto se recargarían los GLB cada vez.
  const onListoRef = useRef(onListo);
  const onErrorRef = useRef(onError);
  useEffect(() => {
    onListoRef.current = onListo;
    onErrorRef.current = onError;
  });

  const maxNazarenos = ahorro
    ? NAZARENOS_AHORRO
    : typeof window !== "undefined" && window.matchMedia("(max-width: 767px)").matches
      ? NAZARENOS_MOVIL
      : NAZARENOS_POR_CORTEJO;

  const cortejos = useMemo(() => vivos.map((vivo) => {
    const tipos = new Map(vivo.cofradia.pasos.map((paso) => [paso.id, paso.tipo]));
    return {
      tunica: vivo.cofradia.colores.tunica,
      capirote: vivo.cofradia.colores.capirote,
      acento: vivo.cofradia.colores.acento,
      nazarenos: getNazarenoPositions(vivo.cofradia, now, maxNazarenos).map(
        (posicion) => ({ lon: posicion.lon, lat: posicion.lat, angulo: posicion.angulo }),
      ),
      pasos: getPosicionesPasos(vivo.cofradia, now).map((paso) => ({
        lon: paso.lon,
        lat: paso.lat,
        angulo: paso.angulo,
        tipo: ((tipos.get(paso.pasoId) ?? "palio") === "palio" ? "palio" : "cristo") as TipoPaso,
      })),
    };
  }), [vivos, now, maxNazarenos]);

  useEffect(() => {
    if (!map || !activo || !visible) return;
    let cancelado = false;

    const equipo = {
      escena: new THREE.Scene(),
      camara: new THREE.Camera(),
      renderer: null as THREE.WebGLRenderer | null,
      modelos: null as Modelos | null,
      grupo: new THREE.Group(),
      materialesTela: new Map<string, THREE.MeshStandardMaterial>(),
      figurasPaso: new Map<string, THREE.Object3D>(),
      /** Anclas con su matriz mercator; la proyección se aplica cada fotograma. */
      anclas: [] as { grupo: THREE.Group; base: THREE.Matrix4 }[],
    };

    equipo.escena.add(equipo.grupo);
    // Luz cálida de calle, contenida: con intensidades altas la túnica de cada
    // hermandad se quemaba hacia el crema y todas parecían iguales.
    equipo.escena.add(new THREE.HemisphereLight(0xf6e4bd, 0x1a1024, 1.7));
    const direccional = new THREE.DirectionalLight(0xffe6a8, 0.85);
    direccional.position.set(0.6, 1, 0.4);
    equipo.escena.add(direccional);
    equipo.escena.add(new THREE.AmbientLight(0x6a5878, 0.8));

    const cargador = new GLTFLoader();
    Promise.all([
      cargador.loadAsync("/models/nazareno-lite.glb"),
      cargador.loadAsync("/models/paso-palio.glb"),
      cargador.loadAsync("/models/paso-cristo.glb"),
    ])
      .then(([nazareno, palio, cristo]) => {
        if (cancelado) return;
        const cuerpo = geometriaEnMetros(nazareno.scene, ALTURA_NAZARENO);
        const prendas = dividirPorAltura(cuerpo, ALTURA_NAZARENO * 0.7);
        equipo.modelos = {
          nazareno: { tunica: prendas.baja, capirote: prendas.alta },
          pasoPalio: palio.scene,
          pasoCristo: cristo.scene,
        };
        setModelosListos(true);
        onListoRef.current?.();
      })
      .catch((error) => {
        // Sin modelos, el mapa sigue funcionando con la simbología plana.
        registrar("mapa.modelos3d.error", "warn", { motivo: motivo(error) });
        onErrorRef.current?.();
      });

    /** Material de una prenda: `rol` decide si es túnica (mate) o capirote. */
    const materialPrenda = (colorHex: string, rol: "tunica" | "capirote") => {
      const clave = `${rol}|${colorHex}`;
      const cacheado = equipo.materialesTela.get(clave);
      if (cacheado) return cacheado;
      const color = new THREE.Color(colorHex).lerp(new THREE.Color(0xfdf6e8), 0.18);
      const material = new THREE.MeshStandardMaterial({
        color,
        // Un poco de emisión: sobre el asfalto nocturno las túnicas oscuras
        // (morado, negro) desaparecían por completo.
        emissive: color.clone().multiplyScalar(rol === "tunica" ? 0.22 : 0.32),
        roughness: rol === "tunica" ? 0.86 : 0.7,
        metalness: 0.02,
        // El STL no es watertight: con `FrontSide` se pierden caras y la figura
        // se ve a trozos.
        side: THREE.DoubleSide,
      });
      equipo.materialesTela.set(clave, material);
      return material;
    };

    const figuraPaso = (tipo: TipoPaso, tunica: string, acento: string, modelos: Modelos) => {
      const clave = `${tipo}|${tunica}|${acento}`;
      const cacheada = equipo.figurasPaso.get(clave);
      if (cacheada) return cacheada;
      const figura = tenido(tipo === "palio" ? modelos.pasoPalio : modelos.pasoCristo, tunica, acento);
      figura.traverse((objeto) => {
        if (objeto instanceof THREE.Mesh) objeto.frustumCulled = false;
      });
      equipo.figurasPaso.set(clave, figura);
      return figura;
    };

    let ultimaClave = "";
    const reconstruir = (cortejos: CortejoInstancias[]) => {
      const modelos = equipo.modelos;
      if (!modelos) return;
      const clave = cortejos
        .map(
          (cortejo) =>
            `${cortejo.tunica}:${cortejo.capirote}:${cortejo.acento}:` +
            `${cortejo.nazarenos.map((n) => `${n.lon.toFixed(5)},${n.lat.toFixed(5)},${Math.round(n.angulo)}`).join(";")}|` +
            cortejo.pasos
              .map((p) => `${p.tipo},${p.lon.toFixed(5)},${p.lat.toFixed(5)},${Math.round(p.angulo)}`)
              .join(";"),
        )
        .join("||");
      if (clave === ultimaClave) return;
      ultimaClave = clave;

      for (const hijo of [...equipo.grupo.children]) {
        equipo.grupo.remove(hijo);
        if (hijo instanceof THREE.InstancedMesh) hijo.dispose();
      }
      equipo.anclas.length = 0;

      for (const cortejo of cortejos) {
        const todas = [...cortejo.nazarenos, ...cortejo.pasos];
        if (todas.length === 0) continue;

        // Ancla del cortejo: lleva la conversión metros → mercator UNA sola vez.
        // Dentro del ancla las coordenadas son metros puros (x este, y arriba,
        // z norte), así que cada figura solo necesita una traslación y un giro.
        const lat0 = todas.reduce((total, p) => total + p.lat, 0) / todas.length;
        const lon0 = todas.reduce((total, p) => total + p.lon, 0) / todas.length;
        const centro = MercatorCoordinate.fromLngLat([lon0, lat0], 0);
        const metros = centro.meterInMercatorCoordinateUnits();

        const ancla = new THREE.Group();
        ancla.matrixAutoUpdate = false;
        const baseAncla = new THREE.Matrix4()
          .makeTranslation(centro.x, centro.y, centro.z)
          .scale(new THREE.Vector3(metros, metros, metros))
          .multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2));
        equipo.grupo.add(ancla);
        equipo.anclas.push({ grupo: ancla, base: baseAncla });

        const dentro = (lon: number, lat: number) => {
          const punto = MercatorCoordinate.fromLngLat([lon, lat], 0);
          return {
            x: (punto.x - centro.x) / metros,
            // El mercator de MapLibre crece hacia el sur; dentro del ancla el
            // eje Z apunta al norte.
            z: -(punto.y - centro.y) / metros,
          };
        };

        // Nazarenos en dos filas paralelas: cada posición se duplica a ambos
        // lados del eje del cortejo, a media separación de filas.
        if (cortejo.nazarenos.length > 0 && modelos.nazareno) {
          const total = cortejo.nazarenos.length * FILAS;
          const tunica = new THREE.InstancedMesh(
            modelos.nazareno.tunica,
            materialPrenda(cortejo.tunica, "tunica"),
            total,
          );
          const capirote = new THREE.InstancedMesh(
            modelos.nazareno.capirote,
            materialPrenda(cortejo.capirote, "capirote"),
            total,
          );
          const matriz = new THREE.Matrix4();
          const giro = new THREE.Matrix4();
          let indice = 0;
          for (const nazareno of cortejo.nazarenos) {
            const { x, z } = dentro(nazareno.lon, nazareno.lat);
            const rad = (nazareno.angulo * Math.PI) / 180;
            // Perpendicular al rumbo: reparte izquierda y derecha.
            const lateralX = Math.cos(rad);
            const lateralZ = -Math.sin(rad);
            for (let fila = 0; fila < FILAS; fila++) {
              const lado = (fila === 0 ? -1 : 1) * (SEPARACION_FILAS / 2);
              giro.makeRotationY(rad);
              matriz
                .makeTranslation(x + lateralX * lado, 0, z + lateralZ * lado)
                .multiply(giro);
              tunica.setMatrixAt(indice, matriz);
              capirote.setMatrixAt(indice, matriz);
              indice += 1;
            }
          }
          tunica.instanceMatrix.needsUpdate = true;
          capirote.instanceMatrix.needsUpdate = true;
          tunica.frustumCulled = false;
          capirote.frustumCulled = false;
          ancla.add(tunica, capirote);
        }

        for (const paso of cortejo.pasos) {
          const plantilla = figuraPaso(paso.tipo, cortejo.tunica, cortejo.acento, modelos);
          const { x, z } = dentro(paso.lon, paso.lat);
          const figura = plantilla.clone(true);
          figura.position.set(x, 0, z);
          figura.rotation.y = (paso.angulo * Math.PI) / 180;
          ancla.add(figura);
        }
      }
    };

    reconstruirRef.current = reconstruir;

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

        // La geometría solo se reconstruye cuando cambia el momento (ver el
        // efecto más abajo). Aquí solo se actualizan las matrices de anclas,
        // que es lo que tiene que acompañar a la cámara en cada fotograma.

        // La matriz de MapLibre tiene magnitudes de ~1e7 y las coordenadas
        // mercator de ~0.5: multiplicarlas en la GPU (float32) deforma la
        // geometría. Se precalcula `proyección × ancla` en JavaScript (float64)
        // y se deja la cámara en identidad: el producto ya está en clip space
        // con magnitudes pequeñas y bien condicionadas.
        const proyeccion = new THREE.Matrix4().fromArray(matriz);
        equipo.camara.projectionMatrix.identity();
        equipo.camara.matrixWorldInverse.identity();
        for (const ancla of equipo.anclas) {
          ancla.grupo.matrix.multiplyMatrices(proyeccion, ancla.base);
        }

        equipo.renderer.resetState();
        equipo.renderer.render(equipo.escena, equipo.camara);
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
      reconstruirRef.current = null;
      setModelosListos(false);
      map.off("style.load", instalar);
      map.off("load", instalar);
      if (map.getLayer(CAPA_ID)) map.removeLayer(CAPA_ID);
      equipo.grupo.clear();
      for (const material of equipo.materialesTela.values()) material.dispose();
      equipo.materialesTela.clear();
      equipo.figurasPaso.clear();
    };
  }, [map, activo, visible]);

  // Solo reconstruimos la geometría cuando cambia el momento, no en cada
  // fotograma: antes la clave se calculaba 60 veces por segundo y era la
  // principal causa de consumo en móvil. Un único repintado basta para que
  // MapLibre dibuje la nueva posición; el movimiento de cámara ya repinta solo.
  useEffect(() => {
    if (!map || !activo || !visible || !modelosListos) return;
    reconstruirRef.current?.(cortejos);
    map.triggerRepaint();
  }, [map, activo, visible, modelosListos, cortejos]);
}
