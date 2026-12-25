# page-headers Specification

## Purpose

Define cómo empieza cada página pública para que la persona vea rápido dónde está y qué puede hacer, sin que una fotografía desplace el contenido.

## Requirements

### Requirement: Cabecera compacta por defecto

Las páginas públicas de consulta SHALL usar una cabecera de altura limitada con título, descripción breve y, como máximo, una acción principal. En un viewport de 390×844 el inicio del contenido principal SHALL quedar visible en la primera pantalla, por debajo de la cabecera fija y antes del final del viewport.

#### Scenario: Cofradías en móvil

- **WHEN** se abre `/cofradias` en un móvil de 390×844
- **THEN** son visibles el título, la acción principal y el comienzo del listado o de sus filtros antes de la barra inferior

#### Scenario: Página sin fotografía

- **WHEN** una página no necesita imagen de contexto
- **THEN** su cabecera se compone sin foto y mantiene la misma jerarquía tipográfica que el resto

### Requirement: Fotografía con crédito y sin competir con el contenido

Cuando una cabecera incluya fotografía, esta SHALL actuar como banda o fondo secundario, no podrá reducir la legibilidad del texto y mantendrá el crédito visible y enlazado a `/creditos`.

#### Scenario: Banda fotográfica en escritorio

- **WHEN** una página con foto se abre en escritorio
- **THEN** la cabecera no supera el 30 % de la altura del viewport y el crédito sigue siendo legible

#### Scenario: Tema día

- **WHEN** la app está en tema «Día de cal»
- **THEN** el texto y el crédito sobre la foto mantienen contraste suficiente o la foto se presenta fuera del área de texto

### Requirement: Acción principal única

La cabecera SHALL destacar una sola acción principal. Las acciones secundarias SHALL quedar como enlaces o botones de menor énfasis y no SHALL apilarse hasta desplazar el contenido.

#### Scenario: Varias acciones de cabecera

- **WHEN** una página necesita dos acciones en la cabecera
- **THEN** solo una usa el estilo primario y la otra se muestra como secundaria
