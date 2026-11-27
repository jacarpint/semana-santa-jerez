"""Convierte los STL de MakerWorld a GLB ligeros para la app.

Uso:
    python scripts/3d/convertir-modelos.py

Entrada: los ZIP descargados en public/models/ (nazareno multipartes y paso).
Salida: public/models/nazareno-lite.glb y public/models/paso-lite.glb.

Requiere trimesh, numpy y fast-simplification. Los archivos originales se usan
con autorización expresa de sus autores; consulta docs/3D-LICENCIAS.md.
"""
import os
import trimesh
import numpy as np
from fast_simplification import simplify

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
MODELOS = os.path.join(ROOT, "public", "models")
TRABAJO = os.path.join(ROOT, ".tmp", "modelos")


def cargar(ruta, caras_objetivo, color):
    malla = trimesh.load_mesh(ruta, force="mesh")
    if len(malla.faces) > caras_objetivo:
        reduccion = 1 - caras_objetivo / len(malla.faces)
        vertices, caras = simplify(
            malla.vertices.view(np.ndarray),
            malla.faces.view(np.ndarray),
            target_reduction=reduccion,
        )
        malla = trimesh.Trimesh(vertices=vertices, faces=caras, process=False)
    malla.visual.material = trimesh.visual.material.PBRMaterial(
        baseColorFactor=np.array(color, dtype=float),
        metallicFactor=0.05,
        roughnessFactor=0.75,
    )
    return malla


def guardar(nombre, mallas):
    escena = trimesh.Scene()
    for i, malla in enumerate(mallas):
        escena.add_geometry(malla, node_name=f"parte-{i}")
    ruta = os.path.join(MODELOS, nombre)
    escena.export(ruta)
    print(f"guardado {ruta}: {os.path.getsize(ruta) / 1024 / 1024:.2f} MB")


nazareno = os.path.join(TRABAJO, "nazareno")
guardar("nazareno-lite.glb", [
    cargar(os.path.join(nazareno, "cuerpo.stl"), 6000, [0.16, 0.13, 0.25, 1.0]),
    cargar(os.path.join(nazareno, "capirote.stl"), 5000, [0.16, 0.13, 0.25, 1.0]),
    cargar(os.path.join(nazareno, "Capa.stl"), 5000, [0.90, 0.85, 0.74, 1.0]),
    cargar(os.path.join(nazareno, "farol.stl"), 1200, [0.85, 0.65, 0.25, 1.0]),
    cargar(os.path.join(nazareno, "vela.stl"), 800, [0.98, 0.94, 0.80, 1.0]),
])

guardar("paso-lite.glb", [
    cargar(os.path.join(TRABAJO, "paso", "obj_1_single_color (8).stl"), 24000, [0.82, 0.70, 0.45, 1.0]),
])
