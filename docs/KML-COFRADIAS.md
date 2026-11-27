# KML de las cofradías de Jerez 2026

KML de los itinerarios publicados por **Diario de Jerez** en su guía de la
Semana Santa de Jerez 2026. No es un KML oficial de la Unión de Hermandades:
la geometría procede de los mapas Leaflet que el diario incrusta en cada ficha.

## Ficheros

- `public/kml/jerez-2026/cofradias-jerez-2026.kml`: todas las cofradías en un
  único documento (una carpeta por hermandad).
- `public/kml/jerez-2026/<slug>.kml`: un KML por hermandad, con los nombres
  cortos que usa la app (`las-angustias`, `el-consuelo`, `la-trinidad`...).
- `scripts/data/ddj-mapas-2026.json`: datos intermedios (tramos, hitos, POIs y
  URL de la ficha de origen).

## En la app

- `/kml` lista todos los recorridos agrupados por jornada, con descarga
  individual y un botón para el KML conjunto.
- Cada ficha de hermandad (`/cofradias/<slug>`) tiene un botón **KML** en sus
  acciones.
- Los ficheros se sirven desde `public/kml/jerez-2026/` con el MIME
  `application/vnd.google-earth.kml+xml`.
- El enlace a `/kml` está en el pie de página y en el `sitemap.xml`.

## Contenido

Cada ficha del diario incluye un mapa con tres tramos y una lista de hitos:

| Elemento | Color en el mapa | Color en KML |
|---|---|---|
| Ida | `#0097A7` | azul |
| Carrera Oficial | `#A52714` | rojo |
| Vuelta | `#F57C00` | naranja |
| Hitos (salida, Aladro, Asunción, Catedral, entrada...) | puntos | chinchetas rojas |
| Puntos de interés | puntos pequeños | chinchetas grises |

Los hitos llevan en la descripción la hora de la cruz de guía y la del último
paso. La mayoría de las fichas trae 6 hitos; La Entrega, La Santa Cruz y La Viga
traen 4, y la Agrupación de Humildad de Barbadillo, 3.

## Cobertura

47 recorridos: las **46 hermandades** del programa de 2026 más la
**Agrupación Parroquial de Humildad de Barbadillo**, que también publica mapa.
El reparto por jornadas coincide con el programa oficial:

| Jornada | Recorridos |
|---|---:|
| Sábado de Pasión | 2 (La Entrega + Humildad de Barbadillo) |
| Domingo de Ramos | 6 |
| Lunes Santo | 6 |
| Martes Santo | 7 |
| Miércoles Santo | 5 |
| Jueves Santo | 6 |
| Madrugada del Viernes Santo | 6 |
| Viernes Santo | 4 |
| Sábado Santo | 4 |
| Domingo de Resurrección | 1 |

La Agrupación Parroquial del Cautivo de El Portal tiene ficha en el diario pero
**no incluye mapa**, así que no se puede reconstruir su geometría desde esta
fuente.

## Regenerar

```bash
npm run datos:kml        # descarga y reconstruye los KML desde el diario
npm run datos:kml-merge  # fusiona los KML con el dataset de la app
npm run datos            # generate + kml-merge + validate
npm run datos:todo       # datos:kml + datos
```

El script `scripts/ddj-kml.mjs`:

1. recorre las páginas de cada jornada y descubre las fichas;
2. descarga cada ficha (caché en `.tmp/ddj-cache/`);
3. extrae los arrays `rIda` / `rCO` / `rVuelta` (o `rutaCompleta`) y los hitos
   del embed `nx-body-embed`;
4. empareja el nombre oficial con `src/lib/data/cofradias.ts` para reutilizar
   los nombres cortos de la app;
5. genera los KML y el JSON intermedio.

Opciones:

- `node scripts/ddj-kml.mjs --force`: ignora la caché y vuelve a descargar.

## Integración con la app

`scripts/datos/kml-merge.mjs` usa el KML como **geometría principal** del
recorrido:

- concatena los tramos Ida / Carrera Oficial / Vuelta;
- si falta un tramo (por ejemplo, El Soberano Poder no publica la ida), rellena
  el hueco con el trazado de Valhalla;
- ancla los tiempos a los hitos del diario (cruz de guía y último paso), que
  coinciden con los controles oficiales;
- conserva los nombres de calle del trazado anterior por proximidad y
  sobreescribe los controles con nombres legibles;
- actualiza el punto del templo (`templos-2026.ts`) para que coincida con el
  inicio real del recorrido;
- escribe un informe en `scripts/data/kml-merge-report.json`.

La validación posterior (`npm run datos:validate`) comprueba que los tiempos
siguen siendo coherentes y que el trazado no tiene saltos graves. Después de
regenerar, ejecuta `npm run datos:seed-admin` para que el panel PGlite vea los
nuevos trazados (sobrescribe las cofradías editadas en la base; conserva
publicaciones y auditoría).

## Límites

- Las coordenadas son las que publica el diario, no una traza GPS oficial.
- Los tramos vienen separados en ida / carrera oficial / vuelta; los extremos
  pueden no estar unidos en algunos puntos.
- La orientación de los tramos se normaliza con el script: alguna ficha, como
  La Borriquita, publica la vuelta en sentido inverso.
- Las horas de los hitos son las de la ficha de 2026. Para otro año hay que
  volver a ejecutar el script cuando el diario publique las fichas nuevas.
