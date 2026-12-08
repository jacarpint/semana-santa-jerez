"""Convierte los STL de MakerWorld a GLB ligeros para la escena 3D del mapa.

AVISO DE LICENCIA: la salida de este script no se distribuye en el repositorio
ni en la imagen. Las licencias de MakerWorld prohíben alojar o derivar los
archivos fuera de la plataforma sin autorización escrita. Se conserva como
documentación del pipeline para cuando exista ese permiso (ver
`docs/3D-LICENCIAS.md`).

Entrada (no versionada en el repositorio, se descarga aparte):

    public/models/Nazareno+Penitente+Multipartes.zip
        → «Nazareno penitente completo.stl» (figura ensamblada, la que se usa)

Salidas:

    public/models/nazareno-lite.glb   figura decimada, Y arriba, escala real
    public/models/paso-palio.glb      paso de Virgen (script generar-pasos.py)
    public/models/paso-cristo.glb     paso de Cristo (script generar-pasos.py)

El paso de MakerWorld que venía en el otro ZIP es una única pieza en bruto (la
caja del anda, sin imagen ni palio), así que los pasos se generan a escala real
con `scripts/3d/generar-pasos.py`.

Uso:
    python scripts/3d/convertir-modelos.py

Requiere trimesh, numpy y fast-simplification. Los archivos originales se usan
con autorización expresa de sus autores; consulta docs/3D-LICENCIAS.md.
"""

from __future__ import annotations

import os
import subprocess
import sys
import zipfile

import numpy as np
import trimesh
from fast_simplification import simplify
from trimesh.visual.material import PBRMaterial

RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
MODELOS = os.path.join(RAIZ, "public", "models")
TRABAJO = os.path.join(RAIZ, ".tmp", "modelos")
ZIP_NAZARENO = os.path.join(MODELOS, "Nazareno+Penitente+Multipartes.zip")
STL_NAZARENO = "Nazareno penitente completo.stl"

# La figura completa tiene ~973 k caras: 25 k es suficiente a la distancia a la
# que se ve en el mapa y deja el GLB en menos de medio megabyte.
CARAS_OBJETIVO = 15_000


def extraer_nazareno() -> str:
    destino = os.path.join(TRABAJO, "nazareno-ensamblado")
    os.makedirs(destino, exist_ok=True)
    ruta = os.path.join(destino, STL_NAZARENO)
    if os.path.exists(ruta):
        return ruta
    if not os.path.exists(ZIP_NAZARENO):
        raise SystemExit(
            f"Falta {os.path.relpath(ZIP_NAZARENO, RAIZ)}. "
            "Descarga el modelo original antes de convertir."
        )
    with zipfile.ZipFile(ZIP_NAZARENO) as zip_archivo:
        zip_archivo.extract(STL_NAZARENO, destino)
    return ruta


def convertir_nazareno() -> None:
    ruta = extraer_nazareno()
    malla = trimesh.load_mesh(ruta, force="mesh")
    caras_originales = len(malla.faces)
    # `fast_simplification` no siempre alcanza el objetivo en una pasada: se
    # repite hasta bajar del umbral (con un tope de intentos por seguridad).
    for _ in range(4):
        if len(malla.faces) <= CARAS_OBJETIVO:
            break
        vertices, caras = simplify(
            malla.vertices.view(np.ndarray),
            malla.faces.view(np.ndarray),
            target_reduction=1 - CARAS_OBJETIVO / len(malla.faces),
            agg=8,
        )
        malla = trimesh.Trimesh(vertices=vertices, faces=caras, process=False)

    # La figura viene en vertical (Y arriba) y sin colores: un marfil cálido
    # que la capa 3D tiñe en tiempo de ejecución con la túnica de cada hermandad.
    malla.visual.material = PBRMaterial(
        name="Nazareno",
        baseColorFactor=np.array([0.88, 0.84, 0.74, 1.0]),
        metallicFactor=0.04,
        roughnessFactor=0.78,
    )
    salida = os.path.join(MODELOS, "nazareno-lite.glb")
    malla.export(salida)
    tam = np.round(malla.extents, 2)
    print(
        f"nazareno-lite.glb: {len(malla.faces)} caras de {caras_originales} · "
        f"{os.path.getsize(salida) / 1024:.0f} KB · {tam[0]} x {tam[1]} x {tam[2]} (unidades del STL)"
    )


if __name__ == "__main__":
    os.makedirs(TRABAJO, exist_ok=True)
    convertir_nazareno()
    subprocess.run([sys.executable, os.path.join(RAIZ, "scripts", "3d", "generar-pasos.py")], check=True)
