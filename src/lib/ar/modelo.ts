import * as THREE from "three";
import { factorEscalaModelo } from "./support";

/**
 * Normaliza un glTF de paso: lo escala a una altura real aproximada, lo centra
 * en horizontal y deja su base a y = 0. Devuelve un grupo listo para colocar
 * en el suelo de la AR o en la previsualización.
 */
export function prepararPaso(
  objeto: THREE.Object3D,
  alturaM = 3.2,
): { plantilla: THREE.Group; factor: number } {
  const caja = new THREE.Box3().setFromObject(objeto);
  const tamano = caja.getSize(new THREE.Vector3());
  const centro = caja.getCenter(new THREE.Vector3());
  const factor = factorEscalaModelo(tamano.y, alturaM);

  objeto.scale.setScalar(factor);
  objeto.position.set(
    -centro.x * factor,
    -caja.min.y * factor,
    -centro.z * factor,
  );

  const plantilla = new THREE.Group();
  plantilla.add(objeto);
  return { plantilla, factor };
}
