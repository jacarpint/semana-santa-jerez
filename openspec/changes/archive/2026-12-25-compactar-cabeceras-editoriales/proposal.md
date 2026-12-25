# Proposal

## Why

La variante compacta de `HeroFoto` sigue ocupando entre 240 y 400 px y, sumada a la cabecera fija y al aviso de datos, deja el contenido útil fuera del primer viewport en Cofradías, Mi Semana, Guía, Programa, Buscar y Accesible. Todas esas páginas se leen igual aunque tengan propósitos muy distintos.

## What Changes

- Reducir la altura de la cabecera compacta a una banda breve en móvil y limitar la foto grande a portadas donde aporte contexto.
- Crear un patrón de cabecera de página sin foto obligatoria: título, descripción corta y acción principal; la fotografía pasa a miniatura o banda opcional.
- Aplicar el patrón de forma gradual a Cofradías, Mi Semana, Guía, Programa, Buscar, Accesible, Rutas y rutas temáticas.
- Mantener los créditos de todas las fotos y su licencia, visibles cuando la imagen aparezca.
- Ajustar el espacio superior para que el contenido empiece antes y no quede tapado por la cabecera fija.

## Capabilities

### New Capabilities

- `page-headers`: composición, altura y contenido de las cabeceras de las páginas públicas.

### Modified Capabilities

Ninguna.

## Impact

Afecta a `src/components/ui/HeroFoto.tsx`, `src/components/ui/PageHeader.tsx`, `src/app/globals.css` y las páginas que usan `HeroFoto`. Los cambios específicos de cada flujo se limitan aquí a la cabecera; el resto del contenido se aborda en sus cambios propios.

**Fuera de alcance:** eliminar todas las fotos, rediseñar las secciones de contenido, cambiar la portada (cambio `priorizar-portada-ahora`) y modificar créditos o licencias.

**Aceptación verificable:** `npm run check`; capturas a 390×844 y 1440×900 donde el título y el inicio del contenido útil aparecen en el primer viewport en todas las rutas afectadas; E2E de axe sin regresiones.
