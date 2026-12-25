# event-reference-pages Specification

## Purpose

Define cómo se presentan las páginas públicas de consulta y referencia que no forman parte de los flujos principales de la Semana Santa.

## Requirements

### Requirement: Coherencia visual y de navegación

Las páginas de Programa, Plano, Meteo, Accesible, idiomas, créditos, legales y 404 SHALL usar la cabecera compacta común y SHALL ofrecer al menos un enlace visible para volver a la portada o a la sección relacionada. En un viewport de 390×844 el contenido principal SHALL empezar dentro de la primera pantalla.

#### Scenario: Página 404

- **WHEN** se visita una ruta inexistente
- **THEN** la página explica en una frase qué ha pasado y ofrece enlaces a Ahora, Horarios y Buscar

#### Scenario: Página legal en móvil

- **WHEN** se abre `/aviso-legal` en un móvil de 390×844
- **THEN** el título y el primer apartado son visibles sin atravesar una cabecera fotográfica alta

### Requirement: Consulta e impresión separadas

Programa y Plano SHALL distinguirse visualmente de su versión imprimible. La acción de imprimir SHALL ser explícita, y la versión impresa SHALL conservar el aviso de procedencia y no incluir controles de navegación ni tarjetas interactivas.

#### Scenario: Imprimir el programa

- **WHEN** una persona pulsa la acción de imprimir el programa
- **THEN** la vista de impresión contiene el aviso de datos, los días y las cofradías, sin cabecera fija ni barra inferior

### Requirement: Estados de la información meteorológica

Meteo SHALL mostrar primero el riesgo de lluvia y el viento en las próximas horas. Debe explicar los estados de carga, sin datos disponibles y error de red, y permitir reintentar sin recargar toda la aplicación.

#### Scenario: Fallo del servicio meteorológico

- **WHEN** la previsión no se puede cargar
- **THEN** la página muestra un aviso comprensible con la opción de reintentar y no un panel vacío

### Requirement: Accesibilidad práctica

Accesible SHALL presentar sus recursos como información utilizable en la calle, con encabezados claros, enlaces reconocibles y texto legible. El planificador de silla de ruedas y la guía práctica SHALL estar a un toque desde esta página.

#### Scenario: Consultar una zona reservada

- **WHEN** una persona busca una zona reservada o un punto de accesibilidad
- **THEN** encuentra el recurso por su nombre y puede abrir su ubicación o verla en el mapa
