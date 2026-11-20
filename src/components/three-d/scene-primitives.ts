/**
 * Capa de piezas procedurales sobre Cesium.
 *
 * Agrupa las piezas de `src/lib/three-d/plan.ts` por FORMA (caja, cilindro,
 * cono, esfera) y las dibuja con un único `Primitive` por grupo, compartiendo
 * la geometría base y usando `GeometryInstance` + `PerInstanceColorAppearance`
 * para el color de cada pieza. Así 300 nazarenos con 5 piezas cada uno no
 * generan 1.500 entidades: solo 4-5 primitivas (una por forma), y cada forma
 * se batica en una sola llamada de dibujo.
 *
 * Reconstruir las instancias es la forma de mover los modelos: Cesium no
 * permite mutar `GeometryInstance.modelMatrix` una vez creado el `Primitive`.
 * Se hace a 2-4 Hz (ver `CesiumScene`), no por fotograma.
 */

import type * as Cesium from "cesium";
import type { Part, PartShape } from "@/lib/three-d/plan";

/** Módulo de Cesium cargado dinámicamente (evita importarlo en SSR). */
export type CesiumRuntime = typeof import("cesium");

const SHAPES: readonly PartShape[] = ["box", "cylinder", "cone", "sphere"];

interface Bucket {
  primitive: Cesium.Primitive | null;
  geometry: Cesium.Geometry;
  appearance: Cesium.PerInstanceColorAppearance;
}

export interface PartLayer {
  /** Reconstruye la capa con las piezas indicadas y la cota de suelo. */
  update(parts: Part[], groundZ: number): void;
  setVisible(visible: boolean): void;
  destroy(): void;
  /** Instancias dibujadas en la última actualización (para la UI). */
  instances(): number;
}

function buildGeometries(C: CesiumRuntime) {
  const box = C.BoxGeometry.createGeometry(
    C.BoxGeometry.fromDimensions({ dimensions: new C.Cartesian3(1, 1, 1) }),
  );
  const cylinder = C.CylinderGeometry.createGeometry(
    new C.CylinderGeometry({ length: 1, topRadius: 1, bottomRadius: 1, slices: 10 }),
  );
  const cone = C.CylinderGeometry.createGeometry(
    new C.CylinderGeometry({ length: 1, topRadius: 0, bottomRadius: 1, slices: 10 }),
  );
  const sphere = C.EllipsoidGeometry.createGeometry(
    new C.EllipsoidGeometry({
      radii: new C.Cartesian3(1, 1, 1),
      stackPartitions: 6,
      slicePartitions: 8,
    }),
  );
  if (!box || !cylinder || !cone || !sphere) {
    throw new Error("Cesium no pudo crear las geometrías base de la escena 3D");
  }
  return { box, cylinder, cone, sphere } as const;
}

export function createPartLayer(C: CesiumRuntime, scene: Cesium.Scene): PartLayer {
  const geometries = buildGeometries(C);
  const geometryFor = (shape: PartShape): Cesium.Geometry => geometries[shape];
  const makeAppearance = (alpha: boolean) =>
    new C.PerInstanceColorAppearance({ flat: false, translucent: alpha, closed: !alpha });

  const buckets = new Map<string, Bucket>();
  for (const shape of SHAPES) {
    buckets.set(`${shape}:0`, {
      primitive: null,
      geometry: geometryFor(shape),
      appearance: makeAppearance(false),
    });
    buckets.set(`${shape}:1`, {
      primitive: null,
      geometry: geometryFor(shape),
      appearance: makeAppearance(true),
    });
  }

  const colorCache = new Map<string, Cesium.Color>();
  const origin = new C.Cartesian3();
  const offset = new C.Cartesian3();
  const scale = new C.Cartesian3();
  const enu = new C.Matrix4();
  const rot3 = new C.Matrix3();
  const rot = new C.Matrix4();
  const trans = new C.Matrix4();
  const scl = new C.Matrix4();
  const tmp = new C.Matrix4();

  let visible = true;
  let instanceCount = 0;

  function colorFor(part: Part): Cesium.Color {
    const opacity = part.opacity ?? 1;
    const key = `${part.color}|${opacity}`;
    const cached = colorCache.get(key);
    if (cached) return cached;
    let color = C.Color.fromCssColorString(part.color) ?? C.Color.WHITE;
    if (opacity < 1) color = color.withAlpha(opacity);
    colorCache.set(key, color);
    return color;
  }

  function modelMatrixFor(part: Part, groundZ: number): Cesium.Matrix4 {
    C.Cartesian3.fromDegrees(part.lon, part.lat, groundZ, undefined, origin);

    offset.x = part.offset[0];
    offset.y = part.offset[1];
    offset.z = part.offset[2];
    scale.x = part.scale[0];
    scale.y = part.scale[1];
    scale.z = part.scale[2];

    C.Transforms.eastNorthUpToFixedFrame(origin, undefined, enu);
    C.Matrix3.fromRotationZ(-C.Math.toRadians(part.angle), rot3);
    C.Matrix4.fromRotationTranslation(rot3, undefined, rot);
    C.Matrix4.fromTranslation(offset, trans);
    C.Matrix4.fromScale(scale, scl);

    C.Matrix4.multiply(enu, rot, tmp);
    C.Matrix4.multiply(tmp, trans, tmp);
    return C.Matrix4.multiply(tmp, scl, new C.Matrix4());
  }

  function removeBucketPrimitive(bucket: Bucket): void {
    if (bucket.primitive) {
      scene.primitives.remove(bucket.primitive);
      bucket.primitive = null;
    }
  }

  function update(parts: Part[], groundZ: number): void {
    const grouped = new Map<string, Part[]>();
    for (const part of parts) {
      const key = `${part.shape}:${(part.opacity ?? 1) < 1 ? 1 : 0}`;
      const list = grouped.get(key);
      if (list) list.push(part);
      else grouped.set(key, [part]);
    }

    instanceCount = 0;
    for (const [key, bucket] of buckets) {
      const list = grouped.get(key) ?? [];
      if (list.length === 0) {
        removeBucketPrimitive(bucket);
        continue;
      }
      const instances: Cesium.GeometryInstance[] = list.map((part) => {
        instanceCount++;
        return new C.GeometryInstance({
          geometry: bucket.geometry,
          modelMatrix: modelMatrixFor(part, groundZ),
          attributes: {
            color: C.ColorGeometryInstanceAttribute.fromColor(colorFor(part)),
          },
        });
      });
      const primitive = new C.Primitive({
        geometryInstances: instances,
        appearance: bucket.appearance,
        asynchronous: false,
        allowPicking: false,
        cull: true,
        compressVertices: false,
        interleave: false,
        vertexCacheOptimize: false,
        show: visible,
      });
      removeBucketPrimitive(bucket);
      scene.primitives.add(primitive);
      bucket.primitive = primitive;
    }
  }

  function setVisible(next: boolean): void {
    visible = next;
    for (const bucket of buckets.values()) {
      if (bucket.primitive) bucket.primitive.show = next;
    }
  }

  function destroy(): void {
    for (const bucket of buckets.values()) removeBucketPrimitive(bucket);
    colorCache.clear();
  }

  return {
    update,
    setVisible,
    destroy,
    instances: () => instanceCount,
  };
}
