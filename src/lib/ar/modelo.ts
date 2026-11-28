import * as THREE from "three";

/**
 * Proporción entre la altura real de un modelo y la altura a la que se quiere
 * colocar en la escena (un paso, a tamaño creíble). Devuelve 1 si los datos no
 * son válidos para no romper el render.
 */
export function factorEscalaModelo(alturaModeloM: number, alturaDeseadaM = 3.2): number {
  if (!Number.isFinite(alturaModeloM) || alturaModeloM <= 0) return 1;
  if (!Number.isFinite(alturaDeseadaM) || alturaDeseadaM <= 0) return 1;
  return alturaDeseadaM / alturaModeloM;
}

/**
 * Normaliza un glTF de paso: lo escala a una altura real aproximada, lo centra
 * en horizontal y deja su base a y = 0. Devuelve un grupo listo para colocar
 * en el suelo de la escena 3D.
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
  objeto.position.set(-centro.x * factor, -caja.min.y * factor, -centro.z * factor);

  const plantilla = new THREE.Group();
  plantilla.add(objeto);
  return { plantilla, factor };
}
