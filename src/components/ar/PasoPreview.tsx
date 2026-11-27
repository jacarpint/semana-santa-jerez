"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";

/**
 * Previsualización 3D del paso con three.js. No necesita WebXR: sirve como
 * alternativa en escritorio, iOS o navegadores sin AR.
 */
export function PasoPreview({
  modeloUrl = "/models/paso-demo.gltf",
  etiqueta,
}: {
  modeloUrl?: string;
  etiqueta?: string;
}) {
  const contenedor = useRef<HTMLDivElement>(null);
  const [estado, setEstado] = useState<"cargando" | "listo" | "error">("cargando");

  useEffect(() => {
    let disposed = false;
    let cleanup: (() => void) | null = null;

    void (async () => {
      try {
        const THREE = await import("three");
        const { GLTFLoader } = await import("three/examples/jsm/loaders/GLTFLoader.js");
        const { OrbitControls } = await import(
          "three/examples/jsm/controls/OrbitControls.js"
        );
        const { prepararPaso } = await import("@/lib/ar/modelo");

        const nodo = contenedor.current;
        if (disposed || !nodo) return;

        const ancho = nodo.clientWidth || 640;
        const alto = nodo.clientHeight || 380;

        const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        renderer.setSize(ancho, alto, false);
        renderer.domElement.style.width = "100%";
        renderer.domElement.style.height = "100%";
        renderer.domElement.style.display = "block";
        renderer.domElement.setAttribute("role", "img");
        renderer.domElement.setAttribute(
          "aria-label",
          `${etiqueta ? `${etiqueta}. ` : ""}Previsualización 3D del paso de demostración. Arrastra para girar.`,
        );
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        nodo.appendChild(renderer.domElement);

        const escena = new THREE.Scene();
        const camara = new THREE.PerspectiveCamera(38, ancho / Math.max(1, alto), 0.1, 100);
        camara.position.set(4.6, 2.9, 6.4);

        const controls = new OrbitControls(camara, renderer.domElement);
        controls.target.set(0, 1.45, 0);
        controls.enablePan = false;
        controls.enableDamping = true;
        controls.dampingFactor = 0.08;
        controls.autoRotate = true;
        controls.autoRotateSpeed = 0.7;
        controls.minDistance = 3.6;
        controls.maxDistance = 12;
        controls.maxPolarAngle = Math.PI / 2 - 0.04;

        escena.add(new THREE.HemisphereLight(0xffffff, 0x2a2035, 1.6));
        const direccional = new THREE.DirectionalLight(0xffe7c4, 2.4);
        direccional.position.set(4, 7, 5);
        direccional.castShadow = true;
        direccional.shadow.mapSize.set(1024, 1024);
        escena.add(direccional);

        const suelo = new THREE.Mesh(
          new THREE.CircleGeometry(5, 48),
          new THREE.MeshStandardMaterial({ color: 0x0b0712, roughness: 0.95 }),
        );
        suelo.rotation.x = -Math.PI / 2;
        suelo.receiveShadow = true;
        escena.add(suelo);

        const gltf = await new GLTFLoader().loadAsync(modeloUrl);
        if (disposed) {
          renderer.dispose();
          return;
        }
        const { plantilla } = prepararPaso(gltf.scene, 3.2);
        plantilla.traverse((objeto) => {
          if (objeto instanceof THREE.Mesh) {
            objeto.castShadow = true;
            objeto.receiveShadow = true;
          }
        });
        escena.add(plantilla);

        renderer.setAnimationLoop(() => {
          controls.update();
          renderer.render(escena, camara);
        });

        const observer = new ResizeObserver(() => {
          const w = nodo.clientWidth || ancho;
          const h = nodo.clientHeight || alto;
          renderer.setSize(w, h, false);
          camara.aspect = w / Math.max(1, h);
          camara.updateProjectionMatrix();
        });
        observer.observe(nodo);

        cleanup = () => {
          observer.disconnect();
          renderer.setAnimationLoop(null);
          controls.dispose();
          escena.traverse((objeto) => {
            if (objeto instanceof THREE.Mesh) {
              objeto.geometry.dispose();
              const materiales = Array.isArray(objeto.material)
                ? objeto.material
                : [objeto.material];
              for (const material of materiales) material.dispose();
            }
          });
          renderer.dispose();
          renderer.domElement.remove();
        };

        setEstado("listo");
      } catch {
        if (!disposed) setEstado("error");
      }
    })();

    return () => {
      disposed = true;
      cleanup?.();
      contenedor.current?.replaceChildren();
    };
  }, [modeloUrl, etiqueta]);

  return (
    <div
      data-modelo={modeloUrl}
      className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[radial-gradient(60%_60%_at_50%_10%,rgba(91,42,134,0.28),transparent_70%)]"
    >
      <div ref={contenedor} className="h-[22rem] w-full sm:h-[26rem]" />
      {estado === "cargando" && (
        <p className="absolute inset-0 grid place-items-center gap-2 text-sm text-cream/55" role="status">
          <Loader2 className="h-5 w-5 animate-spin text-gold-300" aria-hidden />
          Cargando el modelo…
        </p>
      )}
      {estado === "error" && (
        <p className="absolute inset-0 grid place-items-center px-6 text-center text-sm text-cream/60">
          No se pudo cargar la previsualización. Prueba a recargar la página.
        </p>
      )}
      <p className="border-t border-white/[0.06] px-4 py-2 text-[0.6875rem] text-cream/45">
        {etiqueta ? `${etiqueta} · ` : ""}Modelo glTF de demostración · arrastra para girar y pellizca para acercar
      </p>
    </div>
  );
}
