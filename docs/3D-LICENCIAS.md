# Licencias y permisos de la experiencia 3D

**Proyecto:** Carrera Oficial · Semana Santa de Jerez
**Estado:** Fase 3 (3D real y AR)
**Última revisión:** 22/11/2026

---

## Modelos de MakerWorld incorporados (27/11/2026)

Los archivos STL originales están en `public/models/` y se usan con **autorización expresa de sus autores**:

| Modelo | Autor | Fuente | Uso en la app |
|---|---|---|---|
| Nazareno penitente | Chris Raider | MakerWorld 2240911 | GLB `nazareno-lite.glb` (14 999 caras), usado en la vista 3D del mapa |
| Paso de Semana Santa | PP3D | MakerWorld 2678002 | Solo se aprovechó como referencia: el ZIP traía una única pieza (la caja del anda), así que los pasos se modelan a escala real (`paso-palio.glb`, `paso-cristo.glb`) |

Las licencias originales de MakerWorld (*Standard Digital File License* y *MakerWorld Exclusive License*) prohíben alojar o derivar los archivos fuera de la plataforma; la autorización del autor permite su uso en este proyecto. El GLB del nazareno es una versión decimada generada con `python scripts/3d/convertir-modelos.py` (de 972 953 caras a 14 999), con materiales asignados por el proyecto. Los pasos se modelan con `python scripts/3d/generar-pasos.py` a partir de primitivas (CC0). No se redistribuyen los STL originales como contenido de la web: solo los GLB optimizados.

---

## 1. Qué cubre este documento

La escena `/3d` combina tres capas con reglas distintas:

| Capa | Qué es | Licencia / permiso |
|---|---|---|
| **Escena base** | Google Photorealistic 3D Tiles (opcional) o globo estilizado | Google Maps Platform / Map Tiles API |
| **Paso glTF** | Modelo 3D del paso o de la imagen | Permiso de la hermandad + licencia del autor del modelo |
| **Nazarenos y edificios** | Primitivas procedurales generadas por el código | Autoría del proyecto (CC0-1.0) |

También cubre el prototipo de **AR** (WebXR), que reutiliza el mismo modelo del paso.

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
| Google 3D Tiles | Servicio externo | Google | Términos de Maps Platform | Opcional, con clave y presupuesto |

El modelo de demostración **no representa ningún paso real**. Se usa para validar el pipeline técnico y debe sustituirse antes de asociarlo a una hermandad.

En la vista 3D del mapa, nazarenos y pasos se dibujan con modelos glTF reales colocados por `src/components/map/useModelos3D.ts`: el nazareno decimado de MakerWorld en una `InstancedMesh` por hermandad y los pasos `paso-palio.glb` / `paso-cristo.glb` según el tipo. Las huellas `fill-extrusion` de `src/lib/live/geojson.ts` quedan solo como respaldo mientras cargan los modelos. **No se incrustan fotografías ni escudos de terceros**: las imágenes de pasos se usan solo como referencia para la geometría esquemática. Dos hermandades (`las-almas`, `la-caridad`) no tienen fuente fiable y conservan el color aproximado, marcado como `sinFuente` en el fichero.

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

## 6. Google 3D Tiles, Cesium ion y OSM Buildings

**Vía gratuita (recomendada): Cesium ion.** El plan Community permite usar Google
Photorealistic 3D Tiles (1.000 *root tiles* al mes) y Cesium OSM Buildings dentro de los
15 GB/mes de streaming, para uso **personal y no comercial**, sin tarjeta:

- El token `NEXT_PUBLIC_CESIUM_ION_TOKEN` viaja al navegador: no es un secreto, pero
  conviene **restringirlo** y vigilar la cuota de la cuenta.
- Cesium ion actúa como revendedor de las teselas de Google: se aplican **sus** términos
  (los de Google Maps Platform) y su atribución. No se pueden extraer ni redistribuir.
- **Cesium OSM Buildings** deriva de OpenStreetMap (© colaboradores, ODbL): atribución
  obligatoria, que Cesium muestra en los créditos del visor.
- Si se agota la cuota de Google, la app **baja a OSM Buildings** automáticamente; no hay
  que cambiar el código ni la licencia.

**Vía con clave propia:** requiere **Map Tiles API** habilitada y facturación con tarjeta
en Google Cloud. La clave debe restringirse por **referrer HTTP** y por API. Poner un
**tope de gasto** y revisar cuotas. No se permite extraer ni redistribuir las teselas.

**Sin ninguna de las dos,** la app usa la escena estilizada (callejero OSM + edificios
esquemáticos, obra del proyecto): la experiencia sigue siendo válida y la licencia es la
del propio proyecto.

**Mapa 3D (`/mapa`, botón «Ciudad en 3D»):** extrusión de las huellas de edificio de las
teselas vectoriales del mapa base (Carto u OpenFreeMap, esquema OpenMapTiles). La
atribución del mapa base cubre el requisito; no se introducen datos nuevos.

La atribución de Google, Cesium ion y OpenStreetMap se muestra en los créditos del visor.

Ver [`GOOGLE-3D-TILES.md`](./GOOGLE-3D-TILES.md) para la configuración técnica y
[`DATOS.md`](./DATOS.md) §10 para el detalle de licencias de datos.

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
- [ ] Probado con y sin clave de Google.
- [ ] Probado en Android; iOS con alternativa.
- [ ] Revisado por la hermandad antes de publicar.
- [ ] Plan de retirada si se revoca el permiso.

---

## 9. Pendiente

- Firmar los primeros permisos de modelado (2–3 pasos).
- Incorporar un modelo real al registro y retirar la demo de esa ficha.
- Validar el prototipo de AR en dispositivos reales (Android Chrome y iOS).
- Revisión legal de los términos de Google y de la licencia elegida para cada modelo.
