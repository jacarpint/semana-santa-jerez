# performance-and-offline Specification

## Purpose

Define las garantías de velocidad percibida, consumo razonable y funcionamiento sin conexión de la aplicación instalable.

## Requirements

### Requirement: Presupuesto de rendimiento móvil

Las rutas principales portada, Horarios y ficha SHALL cumplir en una prueba Lighthouse móvil reproducible LCP ≤ 2,5 s, CLS ≤ 0,1 e INP de laboratorio ≤ 200 ms, sin empeorar el tamaño de JavaScript inicial respecto a la línea base del cambio. Las imágenes de cabecera SHALL servirse en el tamaño adecuado al viewport y solo la imagen candidata a LCP SHALL cargarse con prioridad alta.

#### Scenario: Portada en móvil con red simulada

- **WHEN** se ejecuta Lighthouse móvil sobre la portada con la línea base de red configurada
- **THEN** el informe cumple los umbrales y no hay imágenes de hero sobredimensionadas en la primera carga

#### Scenario: Mapa en modo ahorro

- **WHEN** el modo ahorro está activo y se abre una pantalla que no es el mapa
- **THEN** el código del mapa y del 3D no se descarga hasta que la persona lo solicita

### Requirement: La PWA explica su estado sin conexión

Cuando la red no está disponible, la app SHALL mostrar un aviso discreto y SHALL permitir abrir al menos la agenda guardada de Mi Semana y la información ya cacheada. Al recuperar la conexión, el aviso SHALL desaparecer y los datos disponibles SHALL actualizarse.

#### Scenario: Abrir Mi Semana sin conexión

- **WHEN** se guarda una cofradía con conexión, se corta la red y se abre `/plan`
- **THEN** la app carga y muestra la cofradía guardada con un aviso de que no hay conexión

#### Scenario: Volver la conexión

- **WHEN** la red vuelve estando la app abierta
- **THEN** el aviso de sin conexión desaparece sin recargar manualmente la página

### Requirement: Actualización de la PWA controlada

Cuando haya una versión nueva del service worker, la app SHALL avisar y ofrecer actualizar cuando la persona lo decida. La actualización no SHALL interrumpir una acción en curso ni dejar la app en una versión mezclada.

#### Scenario: Nueva versión disponible

- **WHEN** el service worker detecta una versión nueva mientras la app está abierta
- **THEN** aparece un aviso con la acción de actualizar y la opción de posponer
- **AND** al aceptar, la página se recarga una sola vez en la versión nueva

### Requirement: Trabajo innecesario con la pestaña oculta

El reloj de simulación, las animaciones y las actualizaciones periódicas SHALL pausarse o reducirse cuando la pestaña no es visible y SHALL reanudarse con el estado correcto al volver. El modo ahorro SHALL desactivar animaciones decorativas sin cambiar la información mostrada.

#### Scenario: Pestaña en segundo plano

- **WHEN** la pestaña queda oculta durante varios minutos y se vuelve a abrir
- **THEN** el reloj y las posiciones son coherentes con el tiempo transcurrido y no se ha ejecutado trabajo de render mientras estaba oculta
