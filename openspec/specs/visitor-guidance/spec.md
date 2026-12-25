# visitor-guidance Specification

## Purpose

Define cómo la app ayuda a decidir dónde ver los cortejos y cómo llegar, tanto en la guía como en el planificador de rutas.

## Requirements

### Requirement: Guía escaneable con accesos directos

La Guía SHALL organizar su contenido en secciones identificables y accesibles desde un índice o filtro. Cada punto recomendado SHALL enlazar con su horario de paso y con el mapa en el momento representado.

#### Scenario: Consultar un punto recomendado

- **WHEN** una persona abre la Guía en móvil y elige un punto recomendado
- **THEN** ve su horario de paso del día y puede abrir el mapa centrado en ese punto

#### Scenario: Navegar a una sección concreta

- **WHEN** la persona elige una sección desde el índice o filtro
- **THEN** el foco y la vista se sitúan en esa sección sin atravesar antes una cabecera fotográfica alta

### Requirement: Formulario de ruta claro en móvil

El planificador SHALL presentar origen, destino y perfil en un orden comprensible, con etiquetas visibles, validación asociada a cada campo y una única acción principal para calcular. Los campos y resultados no SHALL quedar tapados por la barra inferior.

#### Scenario: Falta el destino

- **WHEN** se intenta calcular una ruta sin destino
- **THEN** se muestra un error junto al campo, el foco se mueve al primer campo inválido y no se lanza la petición

### Requirement: Estados de cálculo y alternativas

El planificador SHALL distinguir «calculando», «resultado», «sin ruta», «error del proveedor con caída al grafo local» y «error sin alternativa». Cuando use el grafo local o el perfil de silla de ruedas, SHALL explicar qué implica para el recorrido.

#### Scenario: Proveedor externo no disponible

- **WHEN** el proveedor de rutas falla y la app calcula con el grafo local
- **THEN** se muestra el resultado con una nota visible de que es una estimación local y no un error genérico

#### Scenario: Ruta en silla de ruedas

- **WHEN** se calcula una ruta con el perfil de silla de ruedas
- **THEN** el resultado indica que se han evitado escalones, bordillos altos y pendientes fuertes cuando existía alternativa

### Requirement: Alternativas temáticas sin perder el planificador

Las rutas temáticas SHALL presentar cada propuesta con duración, distancia, dificultad y puntos de interés, y SHALL permitir abrirla en el planificador sin perder el origen elegido.

#### Scenario: Abrir una ruta temática

- **WHEN** una persona elige una ruta temática y pulsa «Planificar»
- **THEN** el planificador recibe sus puntos y conserva la posibilidad de editar el origen
