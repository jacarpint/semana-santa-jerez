# Proposal

## Why

Mi Semana es el plan personal guardado en el dispositivo y la razón principal para volver a la app. Cuando ya hay cofradías guardadas, la página sigue abriendo con una foto grande y una tarjeta de bienvenida, de modo que la agenda y la próxima cita quedan lejos. Las acciones de compartir, offline, calendario e imprimir no tienen una jerarquía común, y el estado «ya ha pasado toda la semana» necesita una salida más clara.

## What Changes

- Cuando hay cofradías guardadas, empezar por el resumen, la próxima cita y la agenda agrupada por día; retirar el hero grande en ese estado.
- Unificar las tarjetas guardadas con la línea de control de la portada y agrupar las acciones secundarias: quitar, compartir, guardar offline, exportar calendario e imprimir.
- Revisar los estados vacío, con una cofradía, con varios días, semana terminada y modo sin conexión, cada uno con una acción útil.
- Mantener la sincronización entre pestañas, la persistencia local y la exportación ICS existentes; añadir pruebas de que quitar una cofradía actualiza la agenda.
- Mantener el aviso de que el plan usa datos simulados sin repetirlo en cada tarjeta.

## Capabilities

### New Capabilities

- `saved-week`: plan personal «Mi Semana», su resumen, agenda, estados y acciones.

### Modified Capabilities

Ninguna.

## Impact

Afecta a `src/components/plan/PlanView.tsx`, `CalendarSubscribe.tsx`, `MiPuntoCard.tsx`, `CercaDeMi.tsx`, `PlanToggle.tsx`, `src/app/plan/page.tsx`, almacenamiento de plan y E2E de plan, enlaces, offline, ICS e impresión.

**Fuera de alcance:** cambiar el formato de almacenamiento, añadir cuentas de usuario o sincronización en la nube, modificar el calendario ICS o rediseñar la ficha de cofradía.

**Aceptación verificable:** `npm run check`; E2E de Mi Semana vacía, con una cofradía, con varias, tras recargar y tras quitarla; captura a 390×844 con la próxima cita y el inicio de la agenda visibles en la primera pantalla cuando hay datos.
