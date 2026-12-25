# saved-week Specification

## Purpose

Define cómo se presenta y se mantiene el plan personal de cofradías guardado en el dispositivo.

## Requirements

### Requirement: Agenda primero cuando hay cofradías

Cuando Mi Semana contiene al menos una cofradía, la página SHALL mostrar el resumen y la próxima cita antes que cualquier imagen grande de bienvenida, y SHALL agrupar las cofradías por día con su estado y próximo hito en el momento representado.

#### Scenario: Plan con una cofradía

- **WHEN** una persona guarda una cofradía y abre `/plan`
- **THEN** ve el resumen y la próxima cita de esa cofradía en la primera pantalla, sin una cabecera fotográfica que los desplace
- **AND** la cofradía aparece bajo su día con su línea de control

#### Scenario: Varias cofradías en días distintos

- **WHEN** el plan contiene cofradías de varios días
- **THEN** la agenda las agrupa por día en orden cronológico y dentro de cada día por hora de salida

### Requirement: Estados con salida clara

Mi Semana SHALL explicar y ofrecer una acción en los estados vacío, con una sola cofradía, con el plan ya pasado en el momento representado y sin conexión.

#### Scenario: Semana ya pasada

- **WHEN** el reloj representado es posterior a todas las cofradías guardadas
- **THEN** la página lo indica con claridad y ofrece cambiar de momento o explorar hermandades

#### Scenario: Estado vacío

- **WHEN** no hay ninguna cofradía guardada
- **THEN** se explica cómo añadir una y la acción principal lleva al directorio de hermandades

### Requirement: Acciones agrupadas y consistentes

Guardar, quitar, compartir, guardar offline, exportar calendario e imprimir SHALL estar disponibles desde Mi Semana con una jerarquía estable. Quitar una cofradía SHALL actualizar la agenda sin recargar y SHALL persistir al recargar la página.

#### Scenario: Quitar una cofradía

- **WHEN** una persona quita una cofradía desde Mi Semana
- **THEN** desaparece de la agenda y del resumen, y al recargar sigue sin estar

#### Scenario: Dos pestañas abiertas

- **WHEN** se quita una cofradía en una pestaña y se vuelve a otra abierta de Mi Semana
- **THEN** la segunda pestaña refleja el cambio sin recargar manualmente
