# Tasks

## 1. Guía práctica

- [x] 1.1 Migrar la cabecera de `/guia` a la variante compacta y convertir el contenido en secciones con índice o filtro accesible, conservando los `id`. Verificación: captura a 390×844 y navegación por teclado entre secciones.
- [x] 1.2 Revisar `PuntosGrid` y las recomendaciones para que cada punto enlace a su horario de paso y al mapa con el momento representado. Verificación: E2E `e2e/guia.spec.ts` (o spec de visitantes) con ida y vuelta.

## 2. Planificador de rutas

- [x] 2.1 Reordenar el formulario de `RutasView` en móvil, asociar errores a cada campo y enfocar el primer inválido sin lanzar la petición. Verificación: tests de validación y E2E de formulario vacío.
- [x] 2.2 Hacer explícitos los estados de cálculo, resultado, sin ruta y error, incluyendo la caída al grafo local y la nota del perfil de silla de ruedas. Verificación: tests unitarios de estados y E2E con proveedor simulado fallido.
- [x] 2.3 Revisar `RouteResult` para que el resumen, los pasos y las alternativas no queden tapados por la barra inferior y se lean en tema día y noche. Verificación: captura a 390 px y `npx playwright test e2e/rutas.spec.ts` si existe, o el spec de rutas correspondiente.

## 3. Rutas temáticas y cierre

- [x] 3.1 Presentar cada ruta temática con duración, distancia, dificultad y puntos de interés y conservar sus parámetros al abrir el planificador. Verificación: E2E de apertura de una ruta temática.
- [x] 3.2 Ejecutar `npx playwright test e2e/accesibilidad.spec.ts e2e/visitantes.spec.ts` y `npm run check`. Verificación: resultados reales adjuntados.
