# Design

## Context

`CofradiasExplorer` gestiona búsqueda, filtros por día y por estado, y ordenación en cliente. `Buscador` consulta el índice existente y agrupa resultados por tipo. `/buscar` usa una cabecera `HeroFoto` grande. Las URLs actuales de Cofradías usan parámetros que deben conservarse si ya existen.

## Goals / Non-Goals

**Goals:**
- Encontrar una cofradía con menos toques y entender siempre por qué aparece o no en la lista.
- Un buscador que se siente inmediato y accesible.

**Non-Goals:**
- No se cambia el índice ni el algoritmo de coincidencia.
- No se añaden resultados de nuevas entidades.

## Decisions

- **Estado de filtros en URL:** se leen y escriben los parámetros existentes con los helpers de navegación; los valores por defecto no ensucian la URL. El buscador de texto puede usar `replace` para no llenar el historial en cada tecla.
- **Estado vacío con explicación:** se muestra el término y los filtros activos, con botón para restablecer; no se oculta el buscador.
- **Tarjeta con jerarquía fija:** nombre, templo, día y estado; las etiquetas de color de la hermandad se acompañan de texto. Se reutiliza `CofradiaCard` y `StatusChip`.
- **Cabecera de Buscar:** se aplica la variante compacta del cambio `compactar-cabeceras-editoriales`; el foco inicial se gestiona con un ref y se respeta si la navegación llega con un resultado abierto.
- **Sugerencias por teclado:** se mantiene el patrón de lista enlazada al campo (`combobox`/`listbox` o enlaces) y se prueba con teclado; no se introduce una librería de autocompletado.

## Risks / Trade-offs

- [Sincronizar la URL en cada tecla puede provocar saltos de foco] → usar `replace` y no remontar el campo; el estado local sigue siendo inmediato.
- [Cambiar la tarjeta puede afectar al filtro «En la calle»] → el estado se deriva de las mismas fuentes actuales y se cubre con E2E.
- [El foco automático al entrar en Buscar puede molestar a lectores de pantalla] → solo se enfoca cuando no hay hash ni foco previo y se documenta en accesibilidad.

## Migration Plan

Despliegue directo en Cofradías y Buscar. Reversión restaurando páginas y componentes; no hay migración de datos.
