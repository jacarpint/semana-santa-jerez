# directory-and-search Specification

## Purpose

Define cómo se encuentra una cofradía o una página desde el directorio y desde el buscador global.

## Requirements

### Requirement: Directorio con filtros comprensibles

El directorio SHALL mostrar el número de hermandades que cumplen los filtros, SHALL indicar cuándo no hay resultados y SHALL ofrecer una acción para limpiar los filtros. Los filtros y la búsqueda SHALL reflejarse en la URL y restaurarse al volver atrás o recargar.

#### Scenario: Filtro sin resultados

- **WHEN** se combinan un día y una búsqueda que no coinciden con ninguna hermandad
- **THEN** se muestra un estado vacío con el motivo y un botón «Limpiar filtros»

#### Scenario: Compartir un filtro

- **WHEN** se comparte la URL con un día y término de búsqueda aplicados
- **THEN** la otra persona ve el directorio filtrado en el mismo estado

### Requirement: Tarjetas de hermandad escaneables

Cada tarjeta SHALL mostrar el nombre, el templo, el día y el estado en el momento representado. La pertenencia a Mi Semana, el día y el estado SHALL distinguirse con texto o símbolo además de color.

#### Scenario: Cofradía guardada en el directorio

- **WHEN** una cofradía está en Mi Semana
- **THEN** su tarjeta lo indica con texto y la acción permite reconocerlo sin depender del color

### Requirement: Búsqueda con entrada y salida claras

La página Buscar SHALL enfocar el campo al entrar cuando no haya otro foco intencionado, SHALL agrupar los resultados por tipo y SHALL explicar qué hacer cuando no hay coincidencias. El atajo de búsqueda desde cualquier pantalla SHALL seguir funcionando con teclado.

#### Scenario: Búsqueda sin coincidencias

- **WHEN** una persona busca un término que no coincide con nada
- **THEN** se muestra un estado sin resultados que conserva el término y sugiere probar con nombre de hermandad, templo, día o punto

#### Scenario: Navegación por teclado

- **WHEN** una persona usa el buscador solo con teclado
- **THEN** puede escribir, recorrer las sugerencias, abrir un resultado y volver al campo sin perder el foco

### Requirement: Cabecera de búsqueda compacta

La cabecera de Buscar no SHALL ser una fotografía de altura completa. El campo de búsqueda y el comienzo de las sugerencias o resultados SHALL ser visibles en la primera pantalla de un móvil de 390×844.

#### Scenario: Abrir Buscar en móvil

- **WHEN** se abre `/buscar` en un viewport de 390×844
- **THEN** el campo de búsqueda es visible y enfocable sin desplazarse, y comienzan a verse las sugerencias o el inicio de los resultados
