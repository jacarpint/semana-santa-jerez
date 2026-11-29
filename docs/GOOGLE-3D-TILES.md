# Ciudad 3D de Jerez: estado actual

> **Nota histórica.** Este documento describía la vista 3D construida con
> Cesium ion y Google Photorealistic 3D Tiles. Esa vía **ya no se usa**: se
> retiró Cesium del proyecto y la vista 3D actual no necesita claves, tokens ni
> servicios externos.

## Qué se usa hoy

La vista 3D vive dentro de la misma instancia de MapLibre que el mapa 2D:

- **Edificios:** `fill-extrusion` sobre las huellas de OpenStreetMap del estilo
  «Noche cofrade» (`src/components/map/estilo-noche.ts`,
  `src/components/map/capas.ts`).
- **Cortejos:** capa personalizada de Three.js con modelos GLB locales
  (`public/models/`) para nazarenos y pasos
  (`src/components/three-d/useModelos3D.ts`).
- **Respaldo:** huellas extruidas del cortejo mientras cargan los GLB
  (`src/lib/live/geojson.ts`).
- **Densidad:** compartida entre 2D, extrusiones y GLB
  (`src/lib/live/detalle.ts`).
- **Cámara:** el `pitch` vive en el reducer del mapa
  (`src/lib/map-view/store.ts`) y `LiveMap` lo aplica y sincroniza.

No hay `NEXT_PUBLIC_CESIUM_ION_TOKEN`, `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`,
`public/cesium`, `scripts/copy-cesium.mjs` ni cabeceras `/cesium/*`.

## Por qué se retiró

1. **No se usaba en runtime.** No había ningún `import` de Cesium en `src/`;
   el 3D real ya era MapLibre + Three.js.
2. **Peso y mantenimiento.** La dependencia añadía decenas de paquetes y el
   `postinstall` copiaba ~100 MB de assets a `public/cesium`.
3. **Coste y privacidad.** Las teselas fotogramétricas exigían cuentas,
   facturación o cuotas, y añadían dependencias externas a un proyecto
   ciudadano sin ánimo de lucro.
4. **Coherencia.** Una sola instancia de mapa, un solo modelo mental y una sola
   cámara para 2D y 3D.

## Licencias

- Geografía y edificios: © colaboradores de OpenStreetMap, ODbL.
- Modelos GLB: propios o con licencia compatible; ver `/creditos`.
- No se distribuyen teselas de Google ni assets de Cesium.

Si en el futuro se quiere fotogrametría real, debería evaluarse como una
dependencia opcional y separada, con su propio presupuesto, licencias y
degradación; no como base del mapa.
