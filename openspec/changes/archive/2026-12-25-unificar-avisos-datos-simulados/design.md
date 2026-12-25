# Design

## Context

`DemoNotice` vive en `src/components/ui/index.tsx` y admite variantes `compact`. `Bienvenida` es un componente cliente que usa la clave `carrera-oficial:bienvenida:v1` y se inserta en la portada. El aviso legal completo ya existe en la ficha y en el programa, con redacciones ligeramente distintas.

## Goals / Non-Goals

**Goals:**
- Una sola fuente de redacción y un solo aviso por pantalla.
- Primera visita secundaria, persistente y recuperable, sin bloquear la navegación.
- Mantener el aviso en impresión y en estados con `estado: "oficial"` cuando corresponda.

**Non-Goals:**
- No se cambia el modelo de temporada ni el panel de publicación.
- No se alteran las páginas legales.

## Decisions

- **Ampliar `DemoNotice` en vez de crear otro componente:** se añade una variante compacta con detalle desplegable y un modo `solo-impresion` si hace falta; las páginas dejan de repetir textos propios. Alternativa descartada: mantener varios textos y solo esconderlos con CSS, que sigue produciendo mensajes contradictorios.
- **Primera visita como hoja inferior en móvil y tarjeta lateral en escritorio:** se conserva `Bienvenida` y su lógica de instalación, pero se cambia su ubicación y se evita que sea un bloque a ancho completo en la portada. Se puede reabrir con un evento o enlace desde ayuda.
- **Un texto base centralizado:** la redacción vive en una constante exportada para que la ficha, el programa y la impresión la reutilicen. Los datos de la temporada se leen del runtime existente; si el estado es oficial, el aviso lo refleja.
- **No bloquear el primer render:** el estado de si ya se vio se lee tras montar; el servidor no decide por el usuario. Se mantiene el patrón actual para evitar parpadeos.

## Risks / Trade-offs

- [Ocultar demasiado el aviso puede debilitar la honestidad] → el resumen siempre está visible en portada y el detalle está a un toque; en impresión nunca se oculta.
- [La clave de `localStorage` cambia y vuelve a mostrarse la bienvenida a usuarios existentes] → mantener `carrera-oficial:bienvenida:v1` y no cambiar su semántica.
- [El componente cliente de primera visita puede producir layout shift] → reservar espacio o usar un elemento flotante fuera del flujo principal.

## Migration Plan

Despliegue directo. Reversión restaurando `DemoNotice`, `Bienvenida` y las llamadas en las páginas afectadas.
