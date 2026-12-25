# Design

## Context

La app ya aplica preferencias de lectura antes del primer pintado (`data-texto`, `data-contraste`, `data-ahorro`, `prefers-reduced-motion`) y tiene E2E con axe-core. Los nuevos patrones de los cambios de pulido (hojas, diálogos, menús, avisos) no comparten aún una implementación común, y algunas pruebas manuales con lector de pantalla están pendientes.

## Goals / Non-Goals

**Goals:**
- Convertir las reglas de accesibilidad en comportamiento comprobable y reutilizable.
- Detectar regresiones con automatización y cerrar la brecha con prueba manual.

**Non-Goals:**
- No se promete certificación externa.
- No se cambia el sistema de preferencias de lectura ni sus claves.

## Decisions

- **Patrón común para overlays:** los diálogos, hojas y menús usan un hook o componente base que gestiona foco, Escape y retorno; los casos nativos de `dialog` se aceptan si cumplen las reglas. Alternativa descartada: arreglar cada overlay por separado, que ya ha producido inconsistencias.
- **Regiones de estado estables:** se define un componente de aviso con `role="status"` o `role="alert"` según urgencia y `aria-live`; los mensajes no se montan y desmontan con cada tick. Los cambios de reloj no se anuncian en cada minuto.
- **Pruebas por matriz:** se amplían los E2E de axe a las rutas principales en escritorio y móvil, y se añaden comprobaciones de foco y teclado para los patrones nuevos. Complementan, no sustituyen, la prueba manual.
- **Tema día y alto contraste como casos obligatorios:** las capturas y la auditoría incluyen ambos; los tokens existentes se ajustan antes de añadir excepciones por componente.
- **Reflujo a 320 px y 200 %:** se prueba con zoom de navegador o `data-texto="grande"` y se documenta la limitación de herramientas de zoom en Playwright.

## Risks / Trade-offs

- [Cambiar componentes compartidos puede afectar a muchas pantallas] → introducir el patrón de forma incremental y ejecutar la suite completa de accesibilidad tras cada bloque.
- [Los anuncios `aria-live` pueden volverse ruidosos] → solo se anuncian cambios iniciados por la persona o errores relevantes, no cada actualización del reloj.
- [La prueba manual depende de disponer de dispositivo y lector] → planificarla como tarea explícita y no marcarla como hecha si no se ejecuta.

## Migration Plan

Introducir los patrones en los componentes base, migrar los overlays existentes y después los nuevos de cada cambio. Reversión por componente; no hay migración de datos.
