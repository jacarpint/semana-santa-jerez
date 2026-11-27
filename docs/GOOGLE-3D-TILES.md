# Ciudad 3D de Jerez: Cesium ion, Google y alternativas gratuitas

Guía práctica para activar el Jerez en 3D en la página `/3d` (y en `/mapa`) sin pagar.

> **Resumen:** la app funciona **sin nada configurado** en «modo estilizado» (callejero
> de OpenStreetMap + edificios esquemáticos). Hay tres formas de ver edificios reales:
>
> | Vía | Coste | Tarjeta | Cuota | Calidad |
> | --- | --- | --- | --- | --- |
> | **Cesium ion** (`NEXT_PUBLIC_CESIUM_ION_TOKEN`) | Gratis (plan Community) | **No** | 1.000 root tiles/mes de Google 3D + 15 GB/mes de streaming | Fotogrametría de Google; si se agota, cae a OSM Buildings |
> | **Google Maps Platform** (`NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`) | Cuota gratuita mensual | **Sí** (exige facturación) | Según Google | Fotogrametría de Google |
> | **Mapa 3D sin clave** (botón «Ciudad en 3D» en `/mapa`) | Gratis | No | Limitada por las teselas del estilo | Huellas de OSM extruidas (estilo OSM Buildings) |
>
> **Recomendación para un proyecto ciudadano sin ánimo de lucro:** Cesium ion. Es la
> única vía que da fotogrametría de Google sin cuenta de facturación.
>
> En `/3d` la prioridad es: clave de Google → token de ion (Google 3D) → OSM Buildings
> (ion) → escena estilizada. Si una fuente falla o se agota la cuota, la app baja de
> nivel sola y lo explica en pantalla, con botón de reintento.

---

## 1. Qué es cada cosa y qué cobertura tiene

- **Google Photorealistic 3D Tiles**: malla fotogramétrica del mundo en formato OGC 3D
  Tiles. Google la sirve desde su **Map Tiles API**, que exige un proyecto con
  facturación activa (aunque el consumo quede dentro de la cuota gratuita).
- **Cesium ion**: servicio de Cesium que revende y sirve datos 3D con su propio token.
  Su plan **Community** es gratuito para uso personal y no comercial, **sin tarjeta**, e
  incluye Google Photorealistic 3D Tiles (1.000 *root tiles* al mes) y **Cesium OSM
  Buildings** (huellas de OpenStreetMap extruidas, dentro de los 15 GB/mes de streaming).
  CesiumJS usa el tile de ion automáticamente cuando no se le pasa una clave de Google.
- **OSM Buildings** (la capa de `/mapa`): extrusión de las huellas de edificio que ya
  traen las teselas vectoriales del mapa base (Carto u OpenFreeMap, esquema
  OpenMapTiles). No hay servicio ni clave: la altura sale de `render_height`/`height`.
  Es la versión «2,5D» que se ve en <https://osmbuildings.org>, sin fotogrametría.
- Documentación oficial:
  - 3D Tiles de Google: <https://developers.google.com/maps/documentation/tile/3d-tiles>
  - Cesium ion (precios y cuotas): <https://cesium.com/platform/cesium-ion/pricing/>
  - Contenido 3D de ion: <https://cesium.com/platform/cesium-ion/content/>
  - CesiumJS + Photorealistic 3D Tiles: <https://cesium.com/learn/cesiumjs-learn/cesiumjs-photorealistic-3d-tiles/>

**Comprueba la cobertura de Jerez antes de dar la experiencia por hecha:** abre Google
Maps en 3D (o Google Earth) sobre el centro (`36.6845, -6.1385`). Si el casco histórico
tiene volumen, hay muchas probabilidades de que las 3D Tiles también. Si no, ninguna vía
lo arregla: usa OSM Buildings o la escena estilizada.

---

## 2. La vía gratuita y recomendada: Cesium ion

1. Crea una cuenta en <https://ion.cesium.com/signup/>. Elige el plan **Community**
   (gratis, uso personal y no comercial). No pide tarjeta.
2. En **Access Tokens**, copia el token por defecto (o crea uno nuevo con permiso de
   lectura de assets: `assets:read`). El token es público en el navegador: trátalo como
   una clave restringida por cuota, no como un secreto.
3. Añádelo a `.env.local`:

   ```bash
   NEXT_PUBLIC_CESIUM_ION_TOKEN=eyJhbGciOi...tu-token...
   ```

4. Reinicia `npm run dev` y abre `/3d`. El indicador de la esquina dirá **«Google 3D ·
   ion»**; si la cuota de Google está agotada o el asset no está disponible, cambiará a
   **«OSM Buildings»** y, si tampoco, a «Modo estilizado» con un aviso.

**Qué controla el plan gratuito** (consulta la página de precios, las cifras cambian):

- **1.000 root tiles/mes** de Google Photorealistic 3D Tiles. Una sesión normal de demo
  consume unas pocas; si se agota, la app cae a OSM Buildings el resto del mes.
- **15 GB/mes** de streaming total (incluye OSM Buildings y cualquier asset subido).
- **10 GB** de almacenamiento y 50.000 geocodificaciones/mes.
- Uso **personal y no comercial**. Un proyecto ciudadano sin ánimo de lucro encaja; una
  empresa con más de 50.000 USD de ingresos anuales necesita plan comercial.

**Si agotas la cuota**, no hay que tocar código: la escena baja automáticamente a OSM
Buildings y avisa. Puedes forzarlo antes quitando el token y usando solo el botón
«Ciudad en 3D» de `/mapa`.

---

## 3. La alternativa: clave propia de Google paso a paso

### 3.1. Proyecto y facturación

1. Entra en <https://console.cloud.google.com/> con tu cuenta de Google.
2. Crea un proyecto nuevo (por ejemplo `carrera-oficial-jerez`) o selecciona uno
   existente. Anota el **ID del proyecto**.
3. Activa la **facturación** para ese proyecto en <https://console.cloud.google.com/billing>.
   Google Maps Platform exige una cuenta de facturación activa aunque tengas crédito
   de prueba: sin facturación, las tiles devuelven error 403.

### 3.2. Habilitar la API

1. Ve a **APIs y servicios → Biblioteca**:
   <https://console.cloud.google.com/apis/library>
2. Busca **«Map Tiles API»** y pulsa **Habilitar**.
   - No confundir con «Maps JavaScript API» ni con «Maps Static API»: la que sirve las
     3D Tiles es **Map Tiles API**.
3. Espera uno o dos minutos a que la habilitación se propague.

### 3.3. Crear y restringir la clave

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

### 3.4. Cuotas y presupuesto (importante)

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

## 4. Configurarla en el proyecto

1. Copia el ejemplo y rellena la variable que uses:

   ```bash
   # .env.local (no se sube al repositorio; está en .gitignore)
   # Recomendado, gratis y sin tarjeta:
   NEXT_PUBLIC_CESIUM_ION_TOKEN=eyJhbGciOi...tu-token...
   # Alternativa (requiere facturación en Google); tiene prioridad si está:
   NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=AIza...tu-clave...
   ```

   El archivo de referencia es `.env.example`.

2. Reinicia el servidor de desarrollo (las variables `NEXT_PUBLIC_*` se inyectan al
   arrancar/compilar):

   ```bash
   npm run dev
   ```

3. Abre <http://localhost:3000/3d>. Arriba a la derecha verás uno de estos indicadores:
   **«Google 3D Tiles»** (clave propia), **«Google 3D · ion»** (token de ion),
   **«OSM Buildings»** (edificios de OSM servidos por ion) o **«Modo estilizado»**.
   Mientras carga, un spinner y el texto «Conectando…».

4. Comprueba la consola del navegador: no debería haber peticiones fallando con 401/403
   a `tile.googleapis.com`, `assets.cesium.com` ni `ion.cesium.com`.

5. **Mapa 2D en 3D:** en `/mapa`, abre «Capas» y activa «Ciudad en 3D». Extruye los
   edificios del mapa base sin cuenta ni clave. Si el estilo activo es «Noche cofrade»
   (fondo propio sin edificios), la app te pedirá cambiar a Carto u OpenFreeMap.

---

## 5. Errores típicos y cómo resolverlos

| Síntoma | Causa probable | Solución |
| --- | --- | --- |
| Aviso **403 REQUEST_DENIED** | La clave no tiene habilitada la Map Tiles API, la facturación no está activa o la clave está restringida a otra API. | Habilita «Map Tiles API», activa facturación y revisa las restricciones de API de la clave. Espera unos minutos. |
| **RefererNotAllowedMapError** o 403 solo en el dominio publicado | El referente del sitio no está en la lista de la clave. | Añade `https://tudominio/*` (y `http://localhost:3000/*`) en «Restricciones de aplicación». Ojo con `www` y sin `www`: son referentes distintos. |
| La página carga pero las teselas no aparecen y la consola muestra errores de CORS | Extensión/proxy que bloquea `tile.googleapis.com`, o la clave rechazada. | Prueba en ventana de incógnito sin extensiones; revisa la pestaña Red para ver el código HTTP exacto. |
| Todo el rato «Conectando…» y luego cae a estilizado | Red corporativa/firewall o DNS que bloquea `tile.googleapis.com` / `assets.cesium.com`. | Prueba con otra red o pide a IT que permita los dominios. La app cae sola al modo estilizado a los 20 s. |
| Funciona en local y no en producción | Clave restringida solo a `localhost` o variable no configurada en el hosting. | Configura la variable en el panel del hosting, añade el dominio a los referentes y vuelve a desplegar (son variables de build). |
| Error 429 / cuota superada | Cuota diaria, por minuto o del plan de ion agotada. | Si usas ion, la app cambia sola a OSM Buildings; si usas clave propia, ajusta cuotas y presupuesto. |
| Con ion: **«Cesium ion ha rechazado el token»** | Token incompleto, revocado o sin permiso `assets:read`. | Copia el token por defecto de <https://ion.cesium.com/tokens> y reinicia el servidor. |
| Con ion: **«Se ha agotado la cuota gratuita…»** | Se han consumido las 1.000 root tiles de Google 3D del mes. | No hay que tocar código: la escena baja a OSM Buildings. La cuota se renueva el día 1. |
| «No se pudo cargar el motor 3D» o escena en negro | WebGL deshabilitado, GPU en lista negra o Cesium sin assets. | Comprueba `public/cesium/` (Workers/Assets/Widgets) y que el navegador soporte WebGL2. La página muestra un aviso alternativo con enlaces al mapa. |
| Aviso de que las 3D Tiles «solo se pueden usar con el geocoder de Google» | Es una limitación de licencia de Google, no un fallo. | La app pasa `onlyUsingWithGoogleGeocoder: true` al crear el tileset para declararlo. No añadas un geocoder de otro proveedor junto a las tiles. |

> **Versión de Cesium:** el proyecto usa **Cesium 1.147** (dependencia fija en
> `package.json`). Sin `key`, `createGooglePhotorealistic3DTileset` usa el asset
> **2275207** de Cesium ion (`requestCachedIonTileset`); es la vía gratuita. Si en el
> futuro se actualiza Cesium, revisa la API en `node_modules/cesium/Source/Cesium.d.ts`
> y el código de `createGooglePhotorealistic3DTileset` antes de tocar nada.

---

## 6. Cómo funciona en el código

| Pieza | Archivo | Qué hace |
| --- | --- | --- |
| Lectura del token | `src/components/three-d/ThreeDExperience.tsx` | `const ION_TOKEN = process.env.NEXT_PUBLIC_CESIUM_ION_TOKEN ?? ""` y `GOOGLE_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ?? ""`. |
| Carga de Cesium | `src/components/three-d/CesiumScene.tsx` | Fija `window.CESIUM_BASE_URL = "/cesium/"` y hace `await import("cesium")` dentro de un `useEffect`, así Cesium nunca entra en el render de servidor. |
| Cadena de carga | `src/components/three-d/CesiumScene.tsx` | `cargarCapa3D()`: clave de Google → `createGooglePhotorealistic3DTileset({ onlyUsingWithGoogleGeocoder: true })` con ion → `createOsmBuildingsAsync()` → estilizado. Cada paso tiene timeout de 20 s. |
| Fallback | `src/components/three-d/CesiumScene.tsx` | `fallbackToStylized()`: quita el tileset, vuelve al callejero OSM nocturno, recoloca los modelos a cota 0 y avisa con un mensaje comprensible. |
| Altura del suelo | `src/components/three-d/CesiumScene.tsx` | Solo con Google: prueba `tileset.getHeight(...)` en un punto del recorrido para subir los modelos a la cota real (≈44 m en Jerez). Con OSM Buildings el suelo es el elipsoide. |
| OSM Buildings | `src/components/three-d/CesiumScene.tsx` | `createOsmBuildingsAsync({ defaultColor: "#332a45", showOutline: true })`, servido por ion dentro de los 15 GB/mes del plan gratuito. |
| Ciudad 3D del mapa | `src/components/map/LiveMap.tsx` | Capa `fill-extrusion` sobre la fuente vectorial del estilo (`source-layer: building`, `render_height`) con la cámara a 50°. Sin clave ni servicio. |
| Modelos procedurales | `src/lib/three-d/plan.ts` + `src/components/three-d/scene-primitives.ts` | Nazarenos, pasos, cirios y edificios generados con cajas, cilindros, conos y esferas agrupados en `Primitive` + `GeometryInstance`. |
| UI de estado | `src/components/three-d/SceneOverlay.tsx` | Indicadores «Google 3D Tiles» / «Google 3D · ion» / «OSM Buildings» / «Modo estilizado», aviso de error, botón de reintento y controles. |

Variables de entorno relevantes:

```env
# .env.local
NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=AIza...
```

Sin la variable, todo funciona (modo estilizado). No hay ninguna otra clave
obligatoria en la app: el tiempo usa Open-Meteo y el mapa 2D, MapLibre sin token.

---

## 7. Pasar de modelos procedurales a glTF reales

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

## 8. Comprobación rápida (checklist)

- [ ] `.env.local` con `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` y `npm run dev` reiniciado.
- [ ] Map Tiles API habilitada y facturación activa en el proyecto correcto.
- [ ] Clave restringida a Map Tiles API y a los referentes (`localhost:3000/*` y dominio).
- [ ] Cuotas y presupuesto con alertas configurados.
- [ ] `/3d` muestra el indicador «Google 3D Tiles» y se ven edificios en 3D en el Arenal.
- [ ] Al borrar la variable y reiniciar, `/3d` sigue funcionando en modo estilizado.
- [ ] La consola del navegador no muestra 403 ni errores de carga de teselas.
