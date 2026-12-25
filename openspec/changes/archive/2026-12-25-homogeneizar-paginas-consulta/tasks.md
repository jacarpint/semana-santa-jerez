# Tasks

## 1. Cabeceras y páginas de referencia

- [x] 1.1 Migrar Programa, Plano, Accesible, EN, FR y créditos a la cabecera compacta y revisar que el contenido principal empieza en la primera pantalla a 390×844. Verificación: capturas y `npm run typecheck`.
- [x] 1.2 Crear o ajustar la página 404 con explicación y enlaces a Ahora, Horarios y Buscar. Verificación: E2E de ruta inexistente y captura.
- [x] 1.3 Revisar las páginas legales y la lectura de configuración de contacto sin cambiar los textos sustantivos. Verificación: `e2e/lectura.spec.ts` y axe.

## 2. Programa, Plano, Meteo y Accesible

- [x] 2.1 Separar consulta e impresión en Programa y Plano: ocultar cabecera, barra y controles al imprimir, conservar el aviso de datos y dejar una acción de imprimir explícita. Verificación: `e2e/imprimible.spec.ts e2e/programa.spec.ts e2e/plano.spec.ts` y captura de impresión.
- [x] 2.2 Reordenar Meteo para priorizar lluvia y viento y añadir estados de carga, sin datos y error con reintento. Verificación: tests de estados y `e2e/meteo.spec.ts`.
- [x] 2.3 Reorganizar Accesible por necesidades prácticas, con encabezados y enlaces directos al mapa y al planificador. Verificación: captura, navegación por teclado y `e2e/accesible.spec.ts`.

## 3. Cierre

- [x] 3.1 Ejecutar `npx playwright test e2e/programa.spec.ts e2e/plano.spec.ts e2e/meteo.spec.ts e2e/accesible.spec.ts e2e/accesibilidad.spec.ts e2e/tematicas.spec.ts`. Verificación: resultados reales adjuntados.
- [x] 3.2 Ejecutar `npm run check` y confirmar que no se han modificado datos, traducciones ni textos legales. Verificación: salida real y diff acotado.
