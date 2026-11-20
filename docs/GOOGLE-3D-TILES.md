# Google Photorealistic 3D Tiles en Carrera Oficial

Guía práctica para activar el Jerez fotorrealista en la página `/3d` de la app.

> **Resumen:** la app funciona **sin clave** en «modo estilizado». Si añades una clave
> de **Map Tiles API** en `.env.local` como `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`, la página
> `/3d` intenta cargar las *Photorealistic 3D Tiles* de Google y coloca encima los
> nazarenos y pasos. Si la clave falla (403, cuota, red…), la escena cae sola al modo
> estilizado con un aviso claro y un botón de reintento.

---

## 1. Qué es y qué cobertura tiene

- **Map Tiles API** es el producto de Google Maps Platform que sirve, entre otras cosas,
  las **Photorealistic 3D Tiles**: una malla 3D fotogramétrica del mundo, en formato
  OGC 3D Tiles, que CesiumJS puede consumir directamente.
- Es distinto de Ion (el servicio de Cesium): aquí **no** se usa Cesium Ion ni ningún
  token de Cesium. Solo la clave de Google.
- Cobertura: Google la amplía por ciudades y temporadas. **Comprueba Jerez antes de
  dar por hecha la experiencia**:
  1. Abre Google Maps en el navegador y activa la vista 3D (o Google Earth) sobre el
     centro de Jerez (`36.6845, -6.1385`). Si el casco histórico tiene edificios en 3D,
     hay probabilidad alta de que las 3D Tiles también los tengan.
  2. Con la clave ya configurada, abre `/3d` y vuela al Arenal/Catedral. Si ves volumen
     fotogramétrico, la cobertura está activa; si ves una base plana en esa zona, Google
     aún no ha publicado esa tesela y no hay nada que arreglar en el código.
- Documentación oficial:
  - Visión general de 3D Tiles: <https://developers.google.com/maps/documentation/tile/3d-tiles>
  - Configuración en Google Cloud: <https://developers.google.com/maps/documentation/tile/cloud-setup>

---

## 2. Crear la clave paso a paso

### 2.1. Proyecto y facturación

1. Entra en <https://console.cloud.google.com/> con tu cuenta de Google.
2. Crea un proyecto nuevo (por ejemplo `carrera-oficial-jerez`) o selecciona uno
   existente. Anota el **ID del proyecto**.
3. Activa la **facturación** para ese proyecto en <https://console.cloud.google.com/billing>.
   Google Maps Platform exige una cuenta de facturación activa aunque tengas crédito
   de prueba: sin facturación, las tiles devuelven error 403.

### 2.2. Habilitar la API

1. Ve a **APIs y servicios → Biblioteca**:
   <https://console.cloud.google.com/apis/library>
2. Busca **«Map Tiles API»** y pulsa **Habilitar**.
   - No confundir con «Maps JavaScript API» ni con «Maps Static API»: la que sirve las
     3D Tiles es **Map Tiles API**.
3. Espera uno o dos minutos a que la habilitación se propague.

### 2.3. Crear y restringir la clave

1. Ve a **APIs y servicios → Credenciales**:
   <https://console.cloud.google.com/apis/credentials>
2. **Crear credenciales → Clave de API**. Copia la clave.
3. Pulsa **Editar clave** y restringe:
   - **Restricciones de aplicación → Sitios web (referentes HTTP)**:
     - `http://localhost:3000/*` (desarrollo)
     - `https://TU-DOMINIO/*` (producción; cambia por el dominio real)
   - **Restricciones de API → Restringir clave → Map Tiles API** (solo esa API).
   - Guarda. Los cambios tardan unos minutos en aplicarse.

> La clave de la app es `NEXT_PUBLIC_…`, es decir, **viaja al navegador**. No es un
> secreto: por eso es imprescindible restringirla por referente y por API, y poner
> cuotas. No la uses para nada de servidor ni la compartas fuera del proyecto.

### 2.4. Cuotas y presupuesto (importante)

1. En **APIs y servicios → Cuotas** (<https://console.cloud.google.com/iam-admin/quotas>)
   filtra por «Map Tiles API» y revisa/limita las peticiones por minuto y por día.
2. En **Facturación → Presupuestos y alertas**
   (<https://console.cloud.google.com/billing>) crea un presupuesto con alertas al
   50 %, 90 % y 100 % (y, si quieres, un límite de gasto automático).
3. **Coste:** el precio de Map Tiles API varía y tiene niveles gratuitos mensuales con
   condiciones. No copies importes de esta guía: consulta siempre la página oficial de
   precios actualizada:
   - <https://developers.google.com/maps/documentation/tile/pricing>
   - Resumen de precios de Google Maps Platform: <https://mapsplatform.google.com/pricing/>

---

## 3. Configurarla en el proyecto

1. Copia el ejemplo y rellena la clave:

   ```bash
   # .env.local (no se sube al repositorio; está en .gitignore)
   NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=AIza...tu-clave...
   ```

   El archivo de referencia es `.env.example`.

2. Reinicia el servidor de desarrollo (las variables `NEXT_PUBLIC_*` se inyectan al
   arrancar/compilar):

   ```bash
   npm run dev
   ```

3. Abre <http://localhost:3000/3d>. Arriba a la derecha debe aparecer el indicador
   **«Google 3D Tiles»** (primero «Conectando…» y un spinner mientras cargan las
   teselas). Si aparece **«Modo estilizado»**, revisa el aviso de error que se muestra
   en pantalla y la sección de errores de esta guía.

4. Comprueba la consola del navegador: no debería haber peticiones a
   `tile.googleapis.com` fallando con 403.

---

## 4. Errores típicos y cómo resolverlos

| Síntoma | Causa probable | Solución |
| --- | --- | --- |
| Aviso **403 REQUEST_DENIED** | La clave no tiene habilitada la Map Tiles API, la facturación no está activa o la clave está restringida a otra API. | Habilita «Map Tiles API», activa facturación y revisa las restricciones de API de la clave. Espera unos minutos. |
| **RefererNotAllowedMapError** o 403 solo en el dominio publicado | El referente del sitio no está en la lista de la clave. | Añade `https://tudominio/*` (y `http://localhost:3000/*`) en «Restricciones de aplicación». Ojo con `www` y sin `www`: son referentes distintos. |
| La página carga pero las teselas no aparecen y la consola muestra errores de CORS | Extensión/proxy que bloquea `tile.googleapis.com`, o la clave rechazada. | Prueba en ventana de incógnito sin extensiones; revisa la pestaña Red para ver el código HTTP exacto. |
| Todo el rato «Conectando…» y luego cae a estilizado | Red corporativa/firewall o DNS que bloquea `tile.googleapis.com`. | Prueba con otra red o pide a IT que permita el dominio. El `fetch` con timeout de la app cae solo al modo estilizado a los 15 s. |
| Funciona en local y no en producción | Clave restringida solo a `localhost` o variable no configurada en el hosting. | Configura `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` en el panel del hosting, añade el dominio a los referentes y vuelve a desplegar. |
| Error 429 / cuota superada | Cuota diaria o por minuto agotada. | Ajusta cuotas y presupuesto; para demos grandes considera cachear/limitar la vista. |
| «No se pudo cargar el motor 3D» o escena en negro | WebGL deshabilitado, GPU en lista negra o Cesium sin assets. | Comprueba `public/cesium/` (Workers/Assets/Widgets) y que el navegador soporte WebGL2. La página muestra un aviso alternativo con enlaces al mapa. |
| Aviso de que las 3D Tiles «solo se pueden usar con el geocoder de Google» | Es una limitación de licencia de Google, no un fallo. | La app pasa `onlyUsingWithGoogleGeocoder: true` al crear el tileset para declararlo. No añadas un geocoder de otro proveedor junto a las tiles. |

> **Versión de Cesium:** el proyecto usa **Cesium 1.147** (dependencia fija en
> `package.json`). La firma usada es
> `createGooglePhotorealistic3DTileset({ key, onlyUsingWithGoogleGeocoder: true })`,
> disponible en esta versión. Si en el futuro se actualiza Cesium, revisa la API en
> `node_modules/cesium/Source/Cesium.d.ts` antes de tocar el código (puede cambiar a
> `GoogleMaps.defaultApiKey` o a un `Tileset.fromUrl`).

---

## 5. Cómo funciona en el código

| Pieza | Archivo | Qué hace |
| --- | --- | --- |
| Lectura de la clave | `src/components/three-d/ThreeDExperience.tsx` | `const GOOGLE_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ?? ""` (se inyecta en build por ser `NEXT_PUBLIC_`). |
| Carga de Cesium | `src/components/three-d/CesiumScene.tsx` | Fija `window.CESIUM_BASE_URL = "/cesium/"` y hace `await import("cesium")` dentro de un `useEffect`, así Cesium nunca entra en el render de servidor. |
| Carga de las 3D Tiles | `src/components/three-d/CesiumScene.tsx` | `createGooglePhotorealistic3DTileset({ key, onlyUsingWithGoogleGeocoder: true }, { maximumScreenSpaceError: 12, … })`, con `Promise.race` y timeout de 15 s. |
| Fallback | `src/components/three-d/CesiumScene.tsx` | `fallbackToStylized()`: quita el tileset, muestra el mapa OSM nocturno, recoloca los modelos a cota 0 y avisa con un mensaje comprensible. Se dispara con error de creación, con `tileFailed` 403 o si no llega ninguna tesela en 15 s. |
| Altura del suelo | `src/components/three-d/CesiumScene.tsx` | Tras cargar el tileset prueba `tileset.getHeight(cartographic, scene)` en un punto del recorrido para subir los modelos a la cota real (≈44 m en Jerez); si no hay dato, usa `JEREZ_GROUND_Z`. |
| Modelos procedurales | `src/lib/three-d/plan.ts` + `src/components/three-d/scene-primitives.ts` | Nazarenos, pasos, cirios y edificios generados con cajas, cilindros, conos y esferas agrupados en `Primitive` + `GeometryInstance`. |
| UI de estado | `src/components/three-d/SceneOverlay.tsx` | Indicador «Google 3D Tiles» / «Modo estilizado», aviso de error, botón de reintento y controles. |

Variables de entorno relevantes:

```env
# .env.local
NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=AIza...
```

Sin la variable, todo funciona (modo estilizado). No hay ninguna otra clave
obligatoria en la app: el tiempo usa Open-Meteo y el mapa 2D, MapLibre sin token.

---

## 6. Pasar de modelos procedurales a glTF reales

Los modelos actuales son **representaciones esquemáticas** pensadas para que la
experiencia funcione sin descargar assets. Para producción, el camino es:

1. **Dónde poner los assets.** Crea `public/models/` (por ejemplo
   `public/models/paso-nazareno.glb`, `public/models/nazareno.glb`) para que se sirvan
   como estáticos desde `/models/...`. Mantén los `.glb` pequeños (GLB binario, sin
   texturas enormes) y con las transformaciones aplicadas.
2. **Cargarlos con Cesium.** Para pocos pasos, `Entity` + `ModelGraphics` es lo más
   sencillo:

   ```ts
   viewer.entities.add({
     position: Cesium.Cartesian3.fromDegrees(lon, lat, altura),
     model: {
       uri: "/models/paso-esperanza.glb",
       minimumPixelSize: 24,
       scale: 1,
     },
   });
   ```

   Para cientos de nazarenos, mejor `Cesium.Model` dentro de `scene.primitives` y
   mutar `model.modelMatrix` en cada tick (no hay que recrear la primitiva):

   ```ts
   const model = await Cesium.Model.fromGltfAsync({
     url: "/models/nazareno.glb",
     modelMatrix: Cesium.Transforms.eastNorthUpToFixedFrame(origen),
   });
   viewer.scene.primitives.add(model);
   // En cada actualización:
   model.modelMatrix = nuevaMatriz;
   ```

   Encaja directamente con `src/lib/three-d/plan.ts`: este módulo ya calcula
   coordenada, rumbo, altura y color de cada nazareno; solo hay que sustituir
   `scene-primitives.ts` por el cargador de glTF (y respetar el tope de instancias).
3. **Rendimiento.** Cesium no instancia glTF por sí solo: 700 nazarenos = 700 modelos.
   Mantén un tope (la app ya limita a 170–320 según pantalla), usa LOD y, si se
   necesita escala real, valora `Cesium3DTileset` propio con los modelos convertidos a
   3D Tiles.
4. **Licencias y autoría.** No subas escaneos o modelos de pasos reales sin permiso
   expreso de la hermandad, del autor o del fotógrafo. Para modelos de terceros
   (Sketchfab, etc.) revisa la licencia (CC BY, CC BY-SA, CC0…), conserva el archivo
   `LICENSE` junto al modelo y añade la atribución visible en la página. Los modelos
   propios del proyecto deben documentar autoría y licencia en este mismo directorio.
5. **Colores por hermandad.** `cofradia.colores` (`tunica`, `capirote`, `acento`) ya
   está disponible en `src/lib/types.ts` para tintar materiales o elegir variantes de
   glTF por hermandad.

---

## 7. Comprobación rápida (checklist)

- [ ] `.env.local` con `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` y `npm run dev` reiniciado.
- [ ] Map Tiles API habilitada y facturación activa en el proyecto correcto.
- [ ] Clave restringida a Map Tiles API y a los referentes (`localhost:3000/*` y dominio).
- [ ] Cuotas y presupuesto con alertas configurados.
- [ ] `/3d` muestra el indicador «Google 3D Tiles» y se ven edificios en 3D en el Arenal.
- [ ] Al borrar la variable y reiniciar, `/3d` sigue funcionando en modo estilizado.
- [ ] La consola del navegador no muestra 403 ni errores de carga de teselas.
