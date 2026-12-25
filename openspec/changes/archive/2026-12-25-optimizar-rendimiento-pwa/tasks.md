# Tasks

## 1. Línea base y presupuesto

- [x] 1.1 Ejecutar Lighthouse móvil sobre portada, Horarios y ficha con el servidor de producción y anotar LCP, CLS, INP de laboratorio y tamaño de JS inicial. Verificación: informes guardados fuera de git o resumen con fecha, commit y entorno.
- [x] 1.2 Revisar el tamaño de bundles con `npm run bundles:analizar` e identificar qué componentes pesados se cargan en rutas que no los usan. Verificación: informe antes/después.

## 2. Imágenes, fuentes y carga diferida

- [x] 2.1 Ajustar `HeroFoto`/`FotoEditorial` para servir imágenes del tamaño adecuado, usar prioridad solo en la candidata a LCP y evitar descargas de mapa/3D fuera de sus rutas o en modo ahorro. Verificación: Lighthouse y `npm run bundles:analizar`.
- [x] 2.2 Revisar fuentes y estilos críticos para reducir bloqueo y cambio de layout; no añadir dependencias nuevas. Verificación: medición de LCP/CLS y comparación con la línea base.

## 3. PWA y segundo plano

- [x] 3.1 Revisar `public/sw.js` y los avisos de sin conexión y actualización: abrir la agenda guardada offline, ocultar el aviso al recuperar red y aplicar la actualización una sola vez sin interrumpir acciones en curso. Verificación: E2E con service workers permitidos o prueba manual documentada.
- [x] 3.2 Verificar la pausa del reloj, animaciones y render con la pestaña oculta y al volver, y el comportamiento en modo ahorro. Verificación: tests de temporizadores y revisión manual.

## 4. Cierre

- [x] 4.1 Ejecutar Lighthouse móvil final en las tres rutas y comprobar LCP ≤ 2,5 s, CLS ≤ 0,1 e INP de laboratorio ≤ 200 ms, sin empeorar el JS inicial. Verificación: informes reales adjuntados o motivo documentado si el entorno no lo permite.
- [x] 4.2 Ejecutar `npm run build`, `npm run check` y las pruebas E2E de PWA y móvil disponibles. Verificación: resultados reales adjuntados.
