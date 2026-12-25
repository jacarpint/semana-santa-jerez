# Design

## Context

El panel usa `AdminUI.tsx` como kit propio y `AdminNav.tsx` para la navegación. Los formularios emplean acciones de servidor con `useActionState` en algunos casos (`NuevoTokenForm`) y llamadas directas en otros. La publicación versionada, auditoría y autenticación tienen sus propias pruebas y no deben cambiar de comportamiento.

## Goals / Non-Goals

**Goals:**
- Consistencia visual y de interacción en todas las pantallas del panel.
- Estados, confirmaciones y foco accesibles sin tocar la lógica de negocio.

**Non-Goals:**
- No se cambia el esquema de base de datos, los endpoints, la autenticación ni el formato de publicación.
- No se añade un sistema de componentes externo.

## Decisions

- **Extender `AdminUI`:** se añaden o completan los componentes de aviso, estado vacío, diálogo de confirmación y campo con error, reutilizando los tokens de la app. Se evita duplicar botones y tarjetas con estilos locales.
- **Estados de acción homogéneos:** se define una forma común de `estado` (`idle`, `pending`, `success`, `error`) para formularios y acciones; las acciones de servidor existentes se adaptan sin cambiar lo que hacen. El anuncio se hace en una región `aria-live` estable.
- **Diálogo nativo o componente accesible:** se usa un diálogo con captura de foco, cierre con Escape y restauración al elemento de origen. No se usa `window.confirm`, que impide explicar la consecuencia y no es consistente.
- **Foco tras la acción:** las páginas que crean o guardan identifican un destino de foco (aviso, encabezado de la entidad o primer campo); los tests de Playwright lo comprueban con `toHaveFocused`.
- **Tablas y navegación móvil:** las tablas se envuelven en regiones desplazables con etiqueta, y la navegación del panel usa un patrón compacto ya existente en la app pública.

## Risks / Trade-offs

- [Una confirmación añade un paso a operaciones frecuentes] → solo se aplica a acciones destructivas o restauraciones, no a guardados normales.
- [Cambiar formularios puede alterar el estado de los `useActionState`] → se conservan las firmas de las acciones y se prueba el flujo real contra PGlite de test.
- [El panel no tiene cobertura E2E de todas las pantallas] → ampliar `e2e/panel.spec.ts` y `e2e/operacion.spec.ts` antes de refactorizar.

## Migration Plan

Por página: primero componentes compartidos y una página piloto, luego el resto. Reversión por commit. Sin migración de datos.
