"""Genera los modelos de paso de la escena 3D del mapa.

Los pasos son piezas de demostración autorales (CC0), modeladas a escala real
en metros y con materiales con nombre para que la capa 3D del mapa pueda teñir
la tela con los colores de cada hermandad en tiempo de ejecución:

    Tela   → faldón, palio y bambalinas (se tiñe con la hermandad)
    Oro    → anda, varales, molduras, corona
    Cera   → imágenes y cirios
    Madera → cruz del paso de Cristo
    Llama  → remates luminosos de la candelería

Salidas (en `public/models/`):

    paso-palio.glb   → paso de Virgen con palio, candelería e imagen
    paso-cristo.glb  → paso de Cristo con cruz y candelería

Uso:
    python scripts/3d/generar-pasos.py

Requiere trimesh y numpy. No sustituye a un modelo escaneado de una hermandad:
es la maqueta esquemática con la que el mapa enseña la silueta y el color.
"""

from __future__ import annotations

import os

import numpy as np
import trimesh
from trimesh.visual.material import PBRMaterial

RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SALIDA = os.path.join(RAIZ, "public", "models")

MATERIALES: dict[str, dict] = {
    "Tela": {"color": [0.42, 0.20, 0.52, 1.0], "metal": 0.02, "rugosidad": 0.85},
    "Oro": {"color": [0.83, 0.69, 0.30, 1.0], "metal": 0.65, "rugosidad": 0.32},
    "Cera": {"color": [0.94, 0.90, 0.82, 1.0], "metal": 0.02, "rugosidad": 0.62},
    "Madera": {"color": [0.36, 0.23, 0.15, 1.0], "metal": 0.04, "rugosidad": 0.78},
    "Llama": {"color": [1.0, 0.82, 0.42, 1.0], "metal": 0.0, "rugosidad": 0.4},
}


def material(nombre: str) -> PBRMaterial:
    datos = MATERIALES[nombre]
    malla = PBRMaterial(
        name=nombre,
        baseColorFactor=np.array(datos["color"], dtype=float),
        metallicFactor=datos["metal"],
        roughnessFactor=datos["rugosidad"],
    )
    return malla


def caja(centro, tamanos, nombre_material, giro_z: float = 0.0) -> trimesh.Trimesh:
    malla = trimesh.creation.box(extents=tamanos)
    if giro_z:
        # Giro en el plano XY (alrededor de Z), para los rayos del resplandor.
        malla.apply_transform(trimesh.transformations.rotation_matrix(giro_z, [0, 0, 1]))
    malla.apply_translation(centro)
    malla.visual.material = material(nombre_material)
    return malla


def cilindro(centro, radio, altura, nombre_material, secciones: int = 16, radio_sup=None) -> trimesh.Trimesh:
    if radio_sup is not None and abs(radio_sup - radio) > 1e-6:
        malla = trimesh.creation.cone(radius=radio, height=altura, sections=secciones)
        factor = radio_sup / radio
        vertices = malla.vertices.copy()
        # Estrecha solo la tapa superior (y > 0) para lograr un tronco de cono.
        vertices[vertices[:, 2] > 0] *= np.array([factor, factor, 1.0])
        malla = trimesh.Trimesh(vertices=vertices, faces=malla.faces, process=False)
    else:
        malla = trimesh.creation.cylinder(radius=radio, height=altura, sections=secciones)
    # trimesh crea los cilindros con el eje Z: los apoyamos en vertical (Y).
    malla.apply_transform(trimesh.transformations.rotation_matrix(-np.pi / 2, [1, 0, 0]))
    malla.apply_translation(centro)
    malla.visual.material = material(nombre_material)
    return malla


def esfera(centro, radio, nombre_material, subdiv=3) -> trimesh.Trimesh:
    malla = trimesh.creation.icosphere(subdivisions=subdiv, radius=radio)
    malla.apply_translation(centro)
    malla.visual.material = material(nombre_material)
    return malla


def cono(centro, radio, altura, nombre_material, secciones: int = 16) -> trimesh.Trimesh:
    malla = trimesh.creation.cone(radius=radio, height=altura, sections=secciones)
    malla.apply_transform(trimesh.transformations.rotation_matrix(-np.pi / 2, [1, 0, 0]))
    malla.apply_translation(centro)
    malla.visual.material = material(nombre_material)
    return malla


# --------------------------------------------------------------------------- #
# Piezas comunes: anda, faldón, molduras, varales y candelería                #
# --------------------------------------------------------------------------- #

ANCHO = 2.30
LARGO = 3.50
ALTURA_ANDA = 1.02


def base_del_paso(piezas: list[trimesh.Trimesh]) -> None:
    """Anda dorada con faldón bordado, varales y candelería delantera."""
    # Faldón: cae desde el borde del anda hasta casi el suelo.
    piezas.append(caja([0, 0.52, 0], [ANCHO, 0.90, LARGO], "Tela"))
    # Moldura inferior y remate del borde (dos finas bandas doradas).
    piezas.append(caja([0, 0.11, 0], [ANCHO + 0.06, 0.10, LARGO + 0.06], "Oro"))
    piezas.append(caja([0, 0.96, 0], [ANCHO + 0.08, 0.10, LARGO + 0.08], "Oro"))
    # Anda.
    piezas.append(caja([0, ALTURA_ANDA, 0], [ANCHO + 0.14, 0.18, LARGO + 0.14], "Oro"))
    # Varales de carga que sobresalen por los costados.
    for z in (-LARGO / 2 + 0.35, 0.0, LARGO / 2 - 0.35):
        for x in (-ANCHO / 2 - 0.18, ANCHO / 2 + 0.18):
            piezas.append(caja([x, ALTURA_ANDA + 0.02, z], [0.42, 0.09, 0.09], "Oro"))
    # Candelería: tres alturas escalonadas al frente.
    for fila, (z, altura, y) in enumerate(
        [(LARGO / 2 - 0.30, 0.46, ALTURA_ANDA + 0.18), (LARGO / 2 - 0.52, 0.38, ALTURA_ANDA + 0.10)]
    ):
        cuantos = 7 - fila
        ancho_util = ANCHO - 0.34
        for i in range(cuantos):
            x = -ancho_util / 2 + i * (ancho_util / max(cuantos - 1, 1))
            piezas.append(cilindro([x, y + altura / 2, z], 0.028, altura, "Cera", secciones=8))
            piezas.append(cono([x, y + altura + 0.045, z], 0.022, 0.09, "Llama", secciones=8))
            piezas.append(cilindro([x, y + altura - 0.02, z], 0.038, 0.03, "Oro", secciones=8))
    # Cuatro remates en las esquinas del anda.
    for x in (-ANCHO / 2, ANCHO / 2):
        for z in (-LARGO / 2, LARGO / 2):
            piezas.append(esfera([x, ALTURA_ANDA + 0.14, z], 0.075, "Oro", subdiv=1))


def imagen(piezas: list[trimesh.Trimesh], y: float, altura: float = 1.0) -> None:
    """Imagen de la Virgen: manto acampanado, cuerpo, rostro, corona y resplandor."""
    # Manto: cono abierto que cae hasta el anda.
    piezas.append(cono([0, y + altura * 0.40, -0.02], 0.46, altura * 0.82, "Tela", secciones=14))
    # Cuerpo y hombros por delante del manto.
    piezas.append(
        cilindro([0, y + altura * 0.52, 0.10], 0.21, altura * 0.62, "Cera", secciones=12, radio_sup=0.24)
    )
    piezas.append(esfera([0, y + altura * 0.86, 0.10], 0.125, "Cera", subdiv=2))
    # Corona y resplandor.
    piezas.append(cilindro([0, y + altura * 0.96, 0.10], 0.16, 0.06, "Oro", secciones=12))
    piezas.append(esfera([0, y + altura * 1.01, 0.10], 0.045, "Oro", subdiv=1))
    for i in range(9):
        angulo = -np.pi / 2 + (i - 4) * 0.26
        piezas.append(
            caja(
                [np.sin(angulo) * 0.30, y + altura * 0.96 + np.cos(angulo) * 0.30, -0.02],
                [0.035, 0.16, 0.02],
                "Oro",
                giro_z=angulo,
            )
        )


# --------------------------------------------------------------------------- #
# Paso de palio                                                               #
# --------------------------------------------------------------------------- #

def paso_de_palio() -> trimesh.Scene:
    piezas: list[trimesh.Trimesh] = []
    base_del_paso(piezas)

    # Varales del palio: suben desde el anda hasta el techo.
    alto_varal = 2.24
    for x in (-ANCHO / 2 + 0.10, -ANCHO / 6, ANCHO / 6, ANCHO / 2 - 0.10):
        for z in (-LARGO / 2 + 0.10, LARGO / 2 - 0.10):
            piezas.append(
                cilindro([x, ALTURA_ANDA + alto_varal / 2, z], 0.032, alto_varal, "Oro", secciones=8)
            )

    # Imagen y candelería del centro.
    imagen(piezas, ALTURA_ANDA + 0.18, 1.15)

    # Techo de palio, con caída de tela en los cuatro lados.
    techo_y = ALTURA_ANDA + alto_varal
    piezas.append(caja([0, techo_y + 0.05, 0], [ANCHO + 0.34, 0.10, LARGO + 0.34], "Tela"))
    piezas.append(caja([0, techo_y + 0.12, 0], [ANCHO + 0.10, 0.06, LARGO + 0.10], "Oro"))
    caida = 0.46
    for z in (-(LARGO + 0.34) / 2, (LARGO + 0.34) / 2):
        piezas.append(caja([0, techo_y - caida / 2, z], [ANCHO + 0.34, caida, 0.06], "Tela"))
    for x in (-(ANCHO + 0.34) / 2, (ANCHO + 0.34) / 2):
        piezas.append(caja([x, techo_y - caida / 2, 0], [0.06, caida, LARGO + 0.34], "Tela"))
    # Remates de las esquinas del palio.
    for x in (-(ANCHO + 0.34) / 2, (ANCHO + 0.34) / 2):
        for z in (-(LARGO + 0.34) / 2, (LARGO + 0.34) / 2):
            piezas.append(cono([x, techo_y + 0.22, z], 0.075, 0.30, "Oro", secciones=10))

    escena = trimesh.Scene()
    for i, pieza in enumerate(piezas):
        escena.add_geometry(pieza, node_name=f"pieza-{i}")
    return escena


# --------------------------------------------------------------------------- #
# Paso de Cristo                                                              #
# --------------------------------------------------------------------------- #

def paso_de_cristo() -> trimesh.Scene:
    piezas: list[trimesh.Trimesh] = []
    base_del_paso(piezas)

    # Cruz sobre el anda.
    alto_cruz = 2.30
    base_cruz = ALTURA_ANDA + 0.20
    piezas.append(caja([0, base_cruz + alto_cruz / 2, -0.20], [0.16, alto_cruz, 0.16], "Madera"))
    piezas.append(caja([0, base_cruz + alto_cruz * 0.78, -0.20], [1.55, 0.16, 0.16], "Madera"))
    # Potencia e INRI.
    piezas.append(caja([0, base_cruz + alto_cruz + 0.18, -0.20], [0.44, 0.24, 0.06], "Oro"))
    # Imagen: torso, paño de pureza, brazos, piernas, cabeza y corona de espinas.
    piezas.append(
        cilindro([0, base_cruz + 1.08, -0.06], 0.16, 0.74, "Cera", secciones=12, radio_sup=0.14)
    )
    piezas.append(caja([0, base_cruz + 0.70, -0.04], [0.38, 0.32, 0.22], "Tela"))
    for x in (-0.30, 0.30):
        piezas.append(
            cilindro([x, base_cruz + 1.40, -0.06], 0.045, 0.34, "Cera", secciones=8)
        )
    piezas.append(
        cilindro([0, base_cruz + 0.30, -0.06], 0.13, 0.50, "Cera", secciones=10, radio_sup=0.08)
    )
    piezas.append(esfera([0, base_cruz + 1.55, -0.06], 0.135, "Cera", subdiv=2))
    piezas.append(cilindro([0, base_cruz + 1.68, -0.06], 0.15, 0.05, "Oro", secciones=10))

    # Dos candeleros delanteros, más bajos que en el palio.
    for x in (-0.85, 0.85):
        piezas.append(cilindro([x, ALTURA_ANDA + 0.52, LARGO / 2 - 0.34], 0.03, 0.42, "Cera", secciones=8))
        piezas.append(cono([x, ALTURA_ANDA + 0.77, LARGO / 2 - 0.34], 0.024, 0.09, "Llama", secciones=8))

    escena = trimesh.Scene()
    for i, pieza in enumerate(piezas):
        escena.add_geometry(pieza, node_name=f"pieza-{i}")
    return escena


def guardar(nombre: str, escena: trimesh.Scene) -> None:
    ruta = os.path.join(SALIDA, nombre)
    escena.export(ruta)
    caja = escena.bounds
    tam = np.round(caja[1] - caja[0], 2)
    print(
        f"{nombre}: {len(escena.geometry)} piezas · "
        f"{os.path.getsize(ruta) / 1024:.0f} KB · {tam[0]} x {tam[1]} x {tam[2]} m"
    )


if __name__ == "__main__":
    os.makedirs(SALIDA, exist_ok=True)
    guardar("paso-palio.glb", paso_de_palio())
    guardar("paso-cristo.glb", paso_de_cristo())
