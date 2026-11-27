import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { prepararPaso } from "./modelo";

/**
 * Prototipo de AR WebXR: coloca el paso glTF a tamaño real sobre una superficie
 * detectada con hit-test. Solo se ejecuta en cliente y en navegadores con
 * `immersive-ar`; la página ofrece una previsualización 3D como alternativa.
 */

export interface IniciarAROpciones {
  contenedor: HTMLElement;
  modeloUrl: string;
  alturaM?: number;
  onFin?: () => void;
  onError?: (mensaje: string) => void;
}

export interface SesionAR {
  terminar: () => Promise<void>;
}

function mensajeDeError(error: unknown): string {
  const texto = error instanceof Error ? error.message : String(error);
  if (/not supported|not available|no compatible/i.test(texto)) {
    return "Este dispositivo o navegador no permite sesiones de AR inmersiva.";
  }
  if (/permission|denied|notallowed/i.test(texto)) {
    return "El navegador denegó el permiso de cámara o de AR.";
  }
  if (/secure|https/i.test(texto)) {
    return "La AR necesita HTTPS o localhost.";
  }
  return `No se pudo iniciar la AR: ${texto.slice(0, 160)}`;
}

export async function iniciarAR({
  contenedor,
  modeloUrl,
  alturaM = 3.2,
  onFin,
  onError,
}: IniciarAROpciones): Promise<SesionAR> {
  if (!navigator.xr) {
    throw new Error("WebXR no está disponible en este navegador.");
  }

  const session = await navigator.xr.requestSession("immersive-ar", {
    requiredFeatures: ["hit-test"],
  });

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.xr.enabled = true;
  renderer.xr.setReferenceSpaceType("local");
  const canvas = renderer.domElement;
  canvas.style.position = "fixed";
  canvas.style.inset = "0";
  canvas.style.width = "100%";
  canvas.style.height = "100%";
  canvas.style.zIndex = "60";
  canvas.style.pointerEvents = "auto";
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", "Paso de demostración colocado en realidad aumentada");
  contenedor.appendChild(canvas);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(
    70,
    window.innerWidth / Math.max(1, window.innerHeight),
    0.01,
    40,
  );

  scene.add(new THREE.HemisphereLight(0xffffff, 0x444444, 1.5));
  const direccional = new THREE.DirectionalLight(0xffe7c4, 2.2);
  direccional.position.set(3, 5, 2);
  scene.add(direccional);

  const reticle = new THREE.Mesh(
    new THREE.RingGeometry(0.16, 0.21, 32).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0xd4af37, transparent: true, opacity: 0.85 }),
  );
  reticle.matrixAutoUpdate = false;
  reticle.visible = false;
  scene.add(reticle);

  const colocados: THREE.Group[] = [];
  let hitSource: XRHitTestSource | null = null;
  let limpiado = false;

  const limpiar = () => {
    if (limpiado) return;
    limpiado = true;
    renderer.setAnimationLoop(null);
    try {
      hitSource?.cancel();
    } catch {
      // La sesión ya puede estar cerrada.
    }
    session.removeEventListener("select", alSeleccionar);
    session.removeEventListener("end", limpiar);
    for (const objeto of colocados) scene.remove(objeto);
    colocados.length = 0;
    scene.traverse((objeto) => {
      if (objeto instanceof THREE.Mesh) {
        objeto.geometry.dispose();
        const materiales = Array.isArray(objeto.material)
          ? objeto.material
          : [objeto.material];
        for (const material of materiales) material.dispose();
      }
    });
    try {
      renderer.xr.setSession(null);
    } catch {
      // Ignorado al cerrar.
    }
    renderer.dispose();
    canvas.remove();
    onFin?.();
  };

  const alSeleccionar = () => {
    if (!reticle.visible) return;
    const copia = plantilla.clone(true);
    copia.matrixAutoUpdate = false;
    copia.matrix.copy(reticle.matrix);
    scene.add(copia);
    colocados.push(copia);
    while (colocados.length > 3) {
      const viejo = colocados.shift();
      if (viejo) scene.remove(viejo);
    }
  };

  let plantilla: THREE.Group;
  try {
    await renderer.xr.setSession(session);
    const gltf = await new GLTFLoader().loadAsync(modeloUrl);
    plantilla = prepararPaso(gltf.scene, alturaM).plantilla;
    plantilla.traverse((objeto) => {
      if (objeto instanceof THREE.Mesh) objeto.castShadow = true;
    });

    const viewerSpace = await session.requestReferenceSpace("viewer");
    hitSource = await session.requestHitTestSource?.({ space: viewerSpace }) ?? null;
    if (!hitSource) {
      throw new Error("Este dispositivo no permite detectar superficies (hit-test).");
    }

    session.addEventListener("select", alSeleccionar);
    session.addEventListener("end", limpiar);

    renderer.setAnimationLoop((_time, frame) => {
      const referencia = renderer.xr.getReferenceSpace();
      if (frame && referencia && hitSource) {
        const resultados = frame.getHitTestResults(hitSource);
        if (resultados.length > 0) {
          const pose = resultados[0].getPose(referencia);
          if (pose) {
            reticle.visible = true;
            reticle.matrix.fromArray(pose.transform.matrix);
          }
        } else {
          reticle.visible = false;
        }
      }
      renderer.render(scene, camera);
    });
  } catch (error) {
    limpiar();
    const mensaje = mensajeDeError(error);
    onError?.(mensaje);
    throw new Error(mensaje);
  }

  return {
    terminar: async () => {
      try {
        await session.end();
      } finally {
        limpiar();
      }
    },
  };
}
