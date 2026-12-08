# Licencias y permisos de la experiencia 3D

**Proyecto:** Carrera Oficial · Semana Santa de Jerez
**Estado:** Fase 3 (3D real y AR)
**Última revisión:** 22/11/2026

---

## Modelos 3D: estado actual (07/12/2026)

La vista 3D usa **maquetas esquemáticas del proyecto** (`nazareno-demo.gltf`,
`paso-palio.glb`, `paso-cristo.glb`), publicadas como CC0-1.0. No se
redistribuye ningún STL ni ZIP de terceros: los archivos de origen se han
retirado de `public/` y del repositorio.

La figura de nazareno derivada de un modelo de MakerWorld (`nazareno-lite.glb`)
se ha retirado del repositorio y del despliegue mientras no exista un permiso
escrito que cubra su distribución. Para recuperarla:

1. Obtener y archivar la autorización del autor (Chris Raider, MakerWorld
   2240911) para distribuir la versión derivada.
2. Documentarla en este fichero y en `LICENSE-DATOS.md`.
3. Volver a incluir el GLB y apuntar el cargador a él.

Las licencias de MakerWorld prohíben alojar o derivar los archivos fuera de la
plataforma sin autorización; por eso no se publican.

---

## 1. Qué cubre este documento

La vista 3D de `/mapa` combina capas con reglas distintas:

| Capa | Qué es | Licencia / permiso |
|---|---|---|
| **Edificios** | Huellas de OpenStreetMap extruidas por el estilo base | © colaboradores de OSM, ODbL |
| **Nazarenos** | `public/models/nazareno-demo.gltf` | Maqueta del proyecto, CC0-1.0 |
| **Pasos** | `public/models/paso-palio.glb` y `paso-cristo.glb` | Maquetas del proyecto a partir de referencias; no son los pasos reales |
| **Huellas de respaldo** | Extrusiones GeoJSON generadas por el código | Autoría del proyecto (CC0-1.0) |

No hay teselas fotogramétricas ni escena de un proveedor externo.

---

## 2. Inventario actual

| Recurso | Ruta | Autor | Licencia | Estado |
|---|---|---|---|---|
| Paso de Virgen (palio) | `public/models/paso-demo.gltf` | Equipo Carrera Oficial · Jerez | CC0-1.0 | **Demo**, no es un paso real |
| Paso de Cristo (cruz) | `public/models/paso-cristo-demo.gltf` | Equipo Carrera Oficial · Jerez | CC0-1.0 | **Demo**, no es un paso real |
| Paso de misterio | `public/models/paso-misterio-demo.gltf` | Equipo Carrera Oficial · Jerez | CC0-1.0 | **Demo**, varias figuras |
| Nazareno | `public/models/nazareno-demo.gltf` | Equipo Carrera Oficial · Jerez | CC0-1.0 | **Demo**, hábito cónico y cirio |
| LOD bajo de todos | `public/models/*-lod.gltf` | Equipo Carrera Oficial · Jerez | CC0-1.0 | **Demo**, 3–9 nodos |
| Generador de modelos | `scripts/3d/generar-paso-demo.mjs` | Equipo Carrera Oficial · Jerez | CC0-1.0 | Reproducible |
| Nazarenos y edificios | `src/lib/three-d/plan.ts` | Equipo Carrera Oficial · Jerez | CC0-1.0 | Procedural |
| Paso de palio | `public/models/paso-palio.glb` | Equipo Carrera Oficial · Jerez | CC0-1.0 | Maqueta demo |
| Paso de Cristo | `public/models/paso-cristo.glb` | Equipo Carrera Oficial · Jerez | CC0-1.0 | Maqueta demo |

El modelo de demostración **no representa ningún paso real**. Se usa para validar el pipeline técnico y debe sustituirse antes de asociarlo a una hermandad.

En la vista 3D del mapa, nazarenos y pasos se dibujan con modelos glTF locales colocados por `src/components/map/useModelos3D.ts`: el nazareno de demostración en una `InstancedMesh` por hermandad y los pasos `paso-palio.glb` / `paso-cristo.glb` según el tipo. Las huellas `fill-extrusion` de `src/lib/live/geojson.ts` quedan solo como respaldo mientras cargan los modelos. **No se incrustan fotografías ni escudos de terceros**: las imágenes de pasos se usan solo como referencia para la geometría esquemática. Dos hermandades (`las-almas`, `la-caridad`) no tienen fuente fiable y conservan el color aproximado, marcado como `sinFuente` en el fichero.

---

## 3. Permiso con la hermandad (plantilla)

Antes de publicar un modelo real hay que firmar o registrar por escrito:

1. **Objeto:** autorización para escanear, modelar y publicar en 3D el paso o la imagen.
2. **Uso:** app ciudadana, web, prensa y prototipo de AR. Especificar si se permite uso comercial o patrocinado.
3. **Territorio y duración:** España / mundial; temporada 2027 y prórrogas.
4. **Autoría y crédito:** nombre del autor del modelo y de la hermandad, visibles en la ficha y en `/3d`.
5. **Modificaciones:** si se puede reducir detalle, cambiar materiales o adaptar para AR.
6. **Revocación:** cómo se retira el modelo si la hermandad lo pide.
7. **Contraprestación:** gratuita o acordada; nunca implícita.
8. **Imagen de personas:** no se escanean nazarenos ni costaleros identificables.
9. **Datos:** el modelo no debe permitir identificar a personas ni revelar interiores privados.

**Contacto y archivo:** guardar el permiso firmado en el expediente de la temporada, junto al `autor` y `licencia` del registro técnico.

---

## 4. Registro técnico de modelos

Los modelos reales se declaran en `src/lib/three-d/models.ts`:

```ts
export const MODELOS_REALES: Record<string, ModeloPaso> = {
  "la-entrega-paso-1": {
    url: "/models/la-entrega-paso-1.glb",
    escala: 1,
    alturaM: 0,
    giro: 0,
    autor: "Nombre del modelador",
    licencia: "CC BY-NC-SA 4.0 · permiso de la hermandad",
    demo: false,
  },
};
```

Reglas:

- `url`: ruta local o CDN propio; nunca un enlace temporal.
- `escala`: metros reales; el modelo debe estar a escala 1:1.
- `alturaM`: ajuste fino sobre el suelo.
- `giro`: corrección si el modelo no mira al norte.
- `autor` y `licencia`: obligatorios; se muestran en la UI.
- `demo: false`: solo cuando el permiso esté archivado.

---

## 5. Requisitos del archivo 3D

- Formato **glTF 2.0** o **GLB**; preferible GLB con texturas embebidas.
- Origen en el **centro de la base** del paso, a nivel del suelo.
- Ejes: Y arriba, −Z hacia delante (convención glTF).
- Unidades: **metros**.
- Presupuesto: **≤ 8 MB** por modelo, **2 LOD** (alto y bajo).
- Texturas: ≤ 2048 px, comprimidas; Draco/meshopt si el visor lo soporta.
- Sin animaciones obligatorias; si las hay, documentar el clip y el bucle.
- Sin luces, cámaras ni elementos de escena ajenos al paso.
- Nombres de nodos y materiales legibles.

---

## 6. Sin teselas fotogramétricas externas

La vista 3D **no usa Google 3D Tiles, Cesium ion ni ninguna escena de un proveedor
externo**. El botón «Ciudad en 3D» extruye las huellas de edificio de las teselas
vectoriales del mapa base (OpenFreeMap, esquema OpenMapTiles) y los cortejos se dibujan
con modelos GLB locales. Por tanto:

- No hay token de Cesium ni clave de Google Maps que configurar.
- No se descargan ni se cachean teselas de terceros.
- La atribución necesaria es la de OpenStreetMap (© colaboradores, ODbL), visible en el
  propio mapa, más la de los modelos y fotografías en `/creditos`.

La nota histórica sobre la vía descartada está en
[`GOOGLE-3D-TILES.md`](./GOOGLE-3D-TILES.md). El detalle de licencias de datos, en
[`DATOS.md`](./DATOS.md) §10.

---

## 7. AR (WebXR)

- El prototipo de AR solo se activa en dispositivos compatibles y con permiso de cámara.
- No se envía vídeo ni profundidad a ningún servidor.
- No se usa reconocimiento facial ni de personas.
- El modelo debe tener un permiso que cubra **AR** explícitamente.
- En iOS, WebXR puede no estar disponible: ofrecer una vista 3D normal como alternativa.
- Si el modelo se coloca en la calle, avisar de que es una **previsualización** y no una guía de seguridad.

---

## 8. Checklist antes de publicar

- [ ] Permiso de la hermandad firmado y archivado.
- [ ] Autoría y licencia rellenadas en `MODELOS_REALES`.
- [ ] `demo: false`.
- [ ] Modelo a escala, con origen en la base y orientación correcta.
- [ ] Peso ≤ 8 MB y LOD probado en móvil.
- [ ] Crédito visible en `/3d` y en la ficha del paso.
- [ ] Probado en 2D y 3D sin claves de terceros.
- [ ] Probado en Android; iOS con alternativa.
- [ ] Revisado por la hermandad antes de publicar.
- [ ] Plan de retirada si se revoca el permiso.

---

## 9. Pendiente

- Firmar los primeros permisos de modelado (2–3 pasos).
- Incorporar un modelo real al registro y retirar la demo de esa ficha.
- Validar el prototipo de AR en dispositivos reales (Android Chrome y iOS).
- Revisión legal de los términos de Google y de la licencia elegida para cada modelo.
