# Diseño · Dos luces: noche de cirios y día de cal

Guía visual y de implementación del rediseño aplicado a todas las rutas de Carrera Oficial. Se puede leer desde la propia app en `/docs/DISENO.md`.

## Principios

1. **Legible en la calle.** Cuerpo de texto ≥ 16 px en móvil, secundario ≥ 14 px, etiquetas ≥ 12 px (`globals.css` fija un suelo para las clases heredadas de 11/12/13 px). Ningún texto importante por debajo del 80 % de opacidad sobre el fondo oscuro. Todos los botones y enlaces táctiles tienen al menos 44 px de alto y foco visible.
2. **Una acción principal por pantalla.** El resto de acciones son secundarias o se agrupan en `Herramientas`.
3. **La hora y la posición mandan.** Cada tarjeta de cortejo responde, en este orden, a «dónde va», «cuál es el próximo control», «a qué hora llega» y «cuánto tarda en pasar». La identidad editorial acompaña; nunca tapa el dato.
4. **Fotografía con sentido.** La imagen acompaña y da contexto; nunca sustituye a un dato. Siempre lleva crédito visible y se identifica como ilustración.
5. **Datos por encima de la decoración.** El degradado de las fotos existe para que el texto se lea, no al revés.
6. **Coherencia.** Se cambia el sistema, no cada página: los mismos tokens, componentes y ritmo en las rutas públicas, incluido el panel de administración.

## Tokens

Definidos en `src/app/globals.css` bajo `@theme`:

| Grupo | Tokens | Uso |
|---|---|---|
| Fondo | `night-950` … `night-600` | Superficies nocturnas cálidas (`#08060d` → `#3b2a58`), más contrastadas que en la primera iteración |
| Acento | `plum-*`, `wine` | Identidad cofrade y estados |
| Oro | `gold-500` … `gold-200` | Acciones, eyebrow, datos protagonistas (`#c8a052` → `#fdf0cf`) |
| Texto | `cream` | Crema de papel (`#faf5ec`) |
| Tipografía | `font-display` (Cormorant Garamond), `font-sans` (Manrope) | Títulos editoriales / texto de interfaz |
| Radio | `radius-4xl` | Tarjetas grandes y heroes |

No se han cambiado los nombres de los tokens: cambiaron los valores. Los componentes heredan el nuevo aspecto sin reescribir su lógica.

## Componentes compartidos

| Clase / componente | Para qué |
|---|---|
| `.card`, `.card-hover`, `.surface`, `.surface-strong`, `.glass` | Superficies y agrupaciones |
| `.stat-tile` | Cifras compactas |
| `.eyebrow`, `.label`, `.display`, `.section-title` | Jerarquía tipográfica |
| `.text-lead`, `.text-body`, `.text-small`, `.text-muted` | Texto de lectura |
| `.btn-primary`, `.btn-outline`, `.btn-ghost` | Acciones (mínimo 44 px) |
| `.chip`, `.field`, `.focus-ring` | Controles |
| `.photo-frame`, `.photo-hero`, `.photo-credit` | Fotografía con degradado de lectura |
| `HeroFoto` (`src/components/ui/HeroFoto.tsx`) | Cabecera de página con foto, título, descripción y una acción principal |
| `FotoEditorial`, `CreditoFoto` (`src/components/ui/Foto.tsx`) | Imagen optimizada con blur-up y atribución |

`HeroFoto` usa `next/image` con `fill`, `sizes="100vw"`, `placeholder="blur"` y prioridad. Todas las fotos son locales (`public/fotos`), así que funcionan sin red y no dependen de claves ni de hotlinking.

## Fotografía y licencias

- Origen: **Wikimedia Commons**, licencias **CC BY-SA 4.0 / 3.0** verificadas archivo por archivo mediante la API de Commons.
- Autoría mayoritaria: **El Pantera**; una imagen de **PEPE GADEIRAS**.
- Proceso reproducible: `node scripts/diseno/descargar-fotos.mjs` descarga las miniaturas, comprueba la licencia, convierte a WebP (máx. 1600 px, calidad 80), genera el blur placeholder y reescribe `src/lib/data/fotos.ts`.
- Manifiesto: `src/lib/data/fotos.ts` contiene `src`, `alt`, `autor`, `licencia`, `licenciaUrl`, `pagina` y `blurDataURL` de cada foto.
- Atribución: visible en cada imagen y centralizada en **`/creditos`**, enlazada desde el pie. La conversión a WebP es una modificación técnica y no cambia la licencia.
- Uso: las fotos son **ilustraciones de ambiente de la Semana Santa de Jerez**. No documentan horarios, recorridos ni resultados de 2027 y no implican relación con las hermandades.

Si se retira una foto, hay que quitarla de la selección en `scripts/diseno/descargar-fotos.mjs`, volver a ejecutar el script y regenerar `/creditos` (que lee el manifiesto automáticamente).

## Accesibilidad y preferencias

- `prefers-reduced-motion` y el modo ahorro (`data-ahorro="1"`) desactivan animaciones y fondos decorativos.
- Texto grande (`data-texto="grande"`) y alto contraste (`data-contraste="1"`) se aplican antes del primer pintado desde `src/lib/display-prefs.ts`. En alto contraste, cualquier texto atenuado pasa a blanco o a oro claro.
- Tema (`data-tema="dia"`) desde `src/lib/tema.ts`: **automático por hora** («Día de cal» de 08:00 a 20:00 y «Noche de cirios» el resto), con elección manual que manda sobre el automático. Se aplica antes del primer pintado, así que no hay parpadeo, y el mapa cambia al estilo claro «Día de cal» u oscuro «Noche cofrade» con él.
- Objetivo: WCAG 2.2 AA. Verificación con axe en E2E y Lighthouse en móvil y escritorio.

## Arquitectura de información

La app se organiza en **cuatro destinos y un menú**. «Ahora» es la portada en vivo; el
mapa es un modo de esa misma pantalla y conserva su ruta para enlaces profundos.

| Nivel | Rutas | Para qué |
|---|---|---|
| Navegación principal | `/` (Ahora), `/horarios`, `/plan`, `/guia` | Ver dónde está cada cortejo y cuándo pasa, guardar tu semana y entender la calle |
| Modo de «Ahora» / enlace profundo | `/mapa` | La misma información sobre el mapa a pantalla completa; acepta `?cofradia=`, `?point=`, `?dia=`, `?hora=` y `?vista=3d` |
| Directorio | `/cofradias`, `/cofradias/[slug]` | Las 46 hermandades y su ficha, con «Dónde está ahora» y horarios de paso |
| Buscador | `/buscar` (`Ctrl/Cmd+K`) | Llegar a una hermandad o a una página en dos toques |
| Herramientas (cabecera) | `/rutas`, `/programa`, `/plano`, `/meteo`, `/accesible`, `/en`, `/fr`, `/creditos` | Planificar la salida, imprimir, accesibilidad e idiomas |
| Pie | `/api`, `/creditos`, navegación secundaria | Datos abiertos y transparencia |
| Panel | `/admin/*` | Edición y publicación (no es público) |

Horarios ofrece **tres vistas** del mismo modelo: «por punto» (línea de tiempo del día en
Aladro, Asunción, Catedral, Arenal y Larga), «tablón» (matriz cofradías × controles) y
«por día» (programa completo). El tablón reproduce la tabla del programa oficial, pero en
vivo y con la hora actual marcada.

Reglas que se derivan de esto:

1. **La barra inferior solo existe en móvil y tiene cuatro destinos.** La cabecera
   ofrece los mismos destinos en escritorio; las herramientas secundarias se
   abren desde un único botón en la cabecera, no desde una quinta pestaña.
2. **Un héroe compacto por página.** `HeroFoto` con `compacta` en las páginas
   interiores: el contenido empieza a la vista en un móvil de 390 px. La portada
   no usa héroe fotográfico: abre con el momento y los cortejos en la calle.
3. **Las cifras van en Manrope.** La serif editorial (Cormorant) confunde los
   dígitos a tamaños grandes (`1` se lee como `I`, `0` como `O`): cualquier dato
   numérico usa `.kpi`, `.num` o `font-sans tabular-nums`.
4. **Nada por debajo del 70 % de opacidad si es información.** Los textos
   atenuados son solo decorativos o de apoyo.
5. **Las funciones retiradas dejan redirección permanente** (`next.config.ts`)
   para no romper enlaces compartidos, QR impresos ni marcadores.

### Línea de control y tablón

Las piezas nuevas que concentran el producto:

- **`getLineaControl`** (`src/lib/live/linea-control.ts`) es la única fuente de la
  posición horaria: control anterior y siguiente, minutos y hora prevista de cruz
  y último paso, estado de cada parada, calle actual/siguiente y tiempo de paso.
  Acepta la cofradía completa o el resumen ligero y admite `retrasoMin` para el
  GPS futuro (las horas del programa no se reescriben).
- **`ControlStepper`** dibuja esa línea (Salida · Aladro · Asunción · Catedral ·
  Recogida) y se usa en la portada, el mapa, la ficha y el tablón. La salida de
  la Catedral se integra en la parada de la Catedral para no partir la lectura.
- **`PuntoTimeline`** muestra la ventana de cada cortejo en un punto sobre el
  mismo eje horario, con la línea del ahora; **`Tablon`** es la matriz
  cofradías × controles, con cabecera fija y celdas de cruz/último paso.
- La misma línea se reutiliza en **Mi Semana** (cada tarjeta guardada) y en la
  **Guía**, donde cada punto recomendado enlaza con su horario de paso.

Los puntos canónicos viven en `src/lib/control-points.ts` (Aladro, Asunción,
Catedral, Arenal y Larga, con su origen oficial o estimado).

### Rutas retiradas

`/pasaporte`, `/qr`, `/kiosco`, `/3d`, `/3d/ar`, `/calle` (sustituida por `/horarios`), `/cerca`,
`/reportes`, `/familia`, `/facil`, `/llegar`, `/kml` y `/docs/*` se retiraron en
la simplificación. Sus enlaces siguen funcionando con redirección 308 a la
sección equivalente (plan, programa, mapa, buscar, guía, accesible o API).

## Verificación visual

Con la app arrancada (`npm run dev` o `npm start`):

```bash
node scripts/diseno/captura.mjs --full / /cofradias   # capturas rápidas (escritorio y móvil)
node scripts/diseno/auditar-todo.mjs                  # barrido de todas las rutas + errores de consola
node scripts/diseno/captura-estados.mjs               # menús abiertos, reloj y 404
node scripts/diseno/capturas-readme.mjs               # regenera docs/capturas para el README
```

Las capturas quedan en `.tmp/vista` y `.tmp/auditoria`. El informe JSON del
barrido recoge código de estado, tiempo y errores de JavaScript de cada ruta.

La auditoría principal usa la matriz de `scripts/diseno/casos-auditoria.mjs`:
rutas públicas vigentes, cuatro viewports (320×568, 390×844, 768×1024 y
1440×900) y diez estados (`base`, `fuera-de-semana`, `sabado-noche`,
`mi-semana-vacia`, `mi-semana-llena`, `tema-dia`, `texto-grande`,
`alto-contraste`, `movimiento-reducido` y `sin-conexion`). Cada estado se
prepara antes del primer pintado —o con el control del reloj para
`sabado-noche`— y las capturas se guardan en
`.tmp/auditoria/<estado>/<viewport>/<ruta>.png`.

```bash
node scripts/diseno/auditar-todo.mjs                              # barrido completo
node scripts/diseno/auditar-todo.mjs --sin-geometria              # solo capturas y errores
node scripts/diseno/auditar-todo.mjs --solo-estado=tema-dia \
  --solo-ruta=/horarios --solo-viewport=390                       # un caso concreto
```

El script termina con código 1 si alguna ruta devuelve un estado HTTP no
esperado, hay errores de JavaScript o falla una comprobación geométrica
(desbordamiento de página, control fuera del viewport o control tapado por la
barra inferior). `--sin-geometria` desactiva solo las comprobaciones
geométricas; los errores HTTP y de JavaScript siguen haciendo fallar el
barrido. Los fallos geométricos son hallazgos para revisar: pueden deberse a un
control realmente tapado o a un carrusel que debería declarar su scroll.

## Modelos 3D del mapa

La vista 3D vive en `/mapa` y coloca el cortejo con modelos glTF reales desde
`src/components/map/useModelos3D.ts`:

| Pieza | Archivo | Escala | Notas |
|---|---|---|---|
| Nazareno | `public/models/nazareno-demo.gltf` | 2,55 m | Maqueta CC0 del proyecto; el modelo derivado de MakerWorld se retiró hasta archivar su permiso |
| Paso de palio | `public/models/paso-palio.glb` | 3,72 m | Anda, varales, candelería, imagen con manto y resplandor, techo y bambalinas |
| Paso de Cristo | `public/models/paso-cristo.glb` | 3,76 m | Cruz, potencia, imagen y candeleros |

Cada cortejo cuelga de un **ancla** que lleva la conversión metros → mercator una
sola vez; dentro, cada figura se sitúa en metros con una traslación y un giro.

Los nazarenos marchan en **dos filas paralelas** (1,3 m entre filas) y cada
figura se pinta con **dos prendas**: el capirote (la parte alta del modelo, por
encima del 70 % de su altura) y la túnica, cada una con el color documentado de
la hermandad. Los pasos usan su palio o su cruz según el tipo real del paso.

La cámara se puede orientar desde el propio mapa: girar ±25°, volver al norte e
inclinar o poner el plano (además de arrastrar con dos dedos o con el botón
derecho). En móvil **todos** los controles (capas, estilo, leyenda y cámara) se
agrupan en la pestaña «Capas» de la hoja inferior, con acceso rápido «Capas N»
sobre el mapa cuando la hoja está plegada; en escritorio siguen en una columna a
la derecha, con el panel de capas flotante.

Para que el terminal no se sobrecargue, la geometría del cortejo solo se
reconstruye cuando cambia el momento, no en cada fotograma, y MapLibre repinta
una sola vez tras ese cambio. En móvil se dibujan 14 nazarenos por cortejo (40
en escritorio, 8 en modo ahorro).

Tres cosas que no hay que romper:

1. **Precisión.** La matriz de proyección de MapLibre tiene magnitudes de ~1e7 y
   las coordenadas mercator de ~0,5. Si la GPU las multiplica en float32 la
   geometría sale deformada (figuras planas y estiradas). Cada ancla se
   precalcula en JavaScript como `proyección × ancla` (float64) y la cámara se
   deja en identidad. Con `InstancedMesh` el problema reaparece: por eso los
   nazarenos se clonan en lugar de instanciarse.
2. **Ejes.** El glTF es Y arriba y el mercator Z arriba: dentro del ancla se
   gira 90° sobre X.
3. **Geometría.** El GLB del nazareno llega en varias mallas y el STL no es
   watertight: hay que fusionar (`mergeGeometries`) y usar `DoubleSide`.

Los modelos se regeneran con `python scripts/3d/convertir-modelos.py`.

## Mapa y tiempo en móvil

La vista `/mapa` es el modo de mapa de «Ahora» y debe dejar ver la ciudad. Reglas:

1. **Una sola hoja con tres alturas.** El tirador se arrastra de verdad: la
   hoja sigue al dedo, resiste en los extremos y encaja por posición y
   velocidad (un tirón rápido puede saltar un nivel). El toque alterna
   resumen/desplegado; el botón de ampliar lleva a «completa» y el mismo botón
   minimiza a «media». X, Escape y el toque en el mapa pliegan a resumen. La
   barra de momento vive **dentro** de la hoja: no hay otra barra flotante
   sobre el mapa. El panel del reloj (`ClockBar`) sigue siendo el modal de
   controles avanzados.
2. **Un único acceso a herramientas, pero visible.** La pestaña «Capas» de la
   hoja reúne capas, estilos, 3D, cofradías y cámara. Mientras la hoja está
   plegada, una píldora «Capas N» sobre el mapa da acceso directo y muestra
   cuántas capas están activas; al abrirla desaparece. En escritorio, la
   columna derecha mantiene los chips 3D/Capas y el panel flota sin empujar la
   cámara.
3. **Capas agrupadas.** Cortejos, calles y cortes, puntos y servicios, meteo.
   Cada fila es un interruptor de 44 px con su símbolo, contador de activas y
   «Restablecer capas». Las capas van primero en su pestaña; la meteo queda
   debajo y se lleva a la vista al llegar con `?capa=`.
4. **Mapa despejado por defecto.** En móvil se dibujan cortejos y recorridos;
   puntos recomendados y templos se activan bajo demanda. Solo se rotulan la
   cofradía seleccionada y las dos más avanzadas; las demás son un punto con su
   color.
5. **Posiciones calculadas.** Nada de `top-[286px]` ni `bottom-[168px]`: se
   usan `env(safe-area-inset-bottom)` y la altura real de la hoja. El padding
   de cámara se limita para que sumar arriba y abajo nunca supere el viewport.
6. **Atajos.** Espacio reproduce/pausa; las flechas mueven ±5 minutos.
7. **Hoja con tarjetas en vivo.** «En la calle» usa `LiveCofradiaCard`: calle
   actual, próximo control con hora y cuenta atrás, tiempo de paso y stepper.
   «Puntos» abre los próximos pasos por los cinco puntos canónicos. El botón
   «Ver todos los horarios» lleva a `/horarios`.
8. **Procedencia honesta.** Una única insignia distingue «Posición estimada»,
   «En directo», «Dato antiguo» y «Sin conexión». El reloj habla de «Ahora» o
   «Vista previa», no de «demo». `src/lib/live/positions-source.ts` prepara la
   interfaz para conectar un backend GPS sin cambiar el mapa.
9. **Meteo observada, no simulada.** El radar es el compuesto de AEMET
   (proxy propio, recoloreado en el cliente) y muestra la última hora real con
   su marca temporal; el viento son partículas interpoladas de Open-Meteo con
   caída a flechas si se pide menos movimiento o hay poca batería.


### Vocabulario cofrade

| Término | Uso |
|---|---|
| **Recogida de la cruz** | Hora en que entra la cruz de guía (`recogidaCruz`). |
| **Recogida del último paso** | Hora en que termina el cortejo (`recogida`). Antes se decía «encierro». |
| **Carrera oficial** | Tramo Plaza Aladro → Asunción → Catedral. Se conserva. |

En datos y API el campo es `recogida`. Los snapshots históricos que aún traen
`encierro` se normalizan al leer (`src/lib/horario-legado.ts`); no se reescriben.

## Interacción: clics que deben llegar siempre a su destino

- `EscudoCofradia` dibuja el blasón vectorial en el servidor. No se pide
  `/escudos/<slug>.svg` salvo que el slug esté en
  `src/lib/data/escudos-oficiales.ts`: así no aparece el icono de imagen rota
  al abrir ninguna ficha.
- `CofradiaCard` es un único `<Link>` con `aria-label` con el nombre de la
  hermandad: toda la tarjeta es clicable y el estado muestra su tooltip.
- La barra de filtros de `/cofradias` deja de ser fija en móvil para no tapar
  las tarjetas; en escritorio sigue pegada arriba.
- En el mapa, la cabeza del cortejo se resuelve antes que las rutas y los
  popups; si varias rutas se solapan gana la de un cortejo en la calle. La hoja
  móvil se abre al llegar con `?cofradia=`, y «Ver en 3D» enlaza directamente a
  `/mapa?vista=3d&cofradia=…` (el redirect `/3d` también añade `vista=3d`).
- Los códigos QR de las fichas imprimibles contienen URLs absolutas construidas
  con el origen de la petición.
- Al publicar se guarda un mapa `aliases` (slug anterior → slug actual) en
  `latest.json`. La ficha, la API y `/mapa?cofradia=` resuelven ese alias, así
  que los enlaces compartidos o impresos sobreviven a un renombrado.
- El reloj cierra al tocar fuera mediante un listener de documento con el fondo
  sin `pointer-events`: el clic no se pierde y llega al enlace de debajo.
- La caché offline de planes se limpia cuando cambia la versión publicada, y
  el service worker refresca las páginas del plan al visitarlas con red.
- La ficha muestra «Llegar a tiempo» con los controles horarios y enlaza con
  el planificador ya calculado para un punto recomendado. El mapa lleva una
  mini-leyenda permanente de cortejo, recorrido, corte y punto.

## Cómo extender el sistema

1. Usa los componentes/clases de arriba en lugar de crear estilos nuevos.
2. Si hace falta una foto nueva, añádela al script de descarga con su licencia verificada y regenera el manifiesto.
3. Mantén una sola acción principal y el crédito de la foto visible.
4. Comprueba el resultado en 390 px y 1440 px, con texto grande y con alto contraste.
5. Antes de cerrar: `npm run typecheck`, `npm test`, `npm run build`, E2E y Lighthouse.
