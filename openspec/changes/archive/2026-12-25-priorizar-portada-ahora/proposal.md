# Proposal

## Why

La portada es la pantalla más usada, pero en móvil el primer viewport se consume en cabecera, estado, aviso, botones y bienvenida. El panel que responde «quién está en la calle y cuándo pasa» queda debajo. Cuando no hay cofradías en la calle, el estado vacío tampoco ofrece una lectura tan clara como debería.

## What Changes

- Colocar el estado en vivo inmediatamente después de una cabecera mínima: cofradías en la calle, próximo control, hora y acceso al mapa.
- Unificar el bloque temporal para que no compita con avisos ni botones duplicados.
- Definir estados explícitos para la vista previa, un día con cortejos, un intervalo sin cortejos y una semana ya terminada, siempre con la próxima cita o una acción útil.
- Mover calendario, cuenta atrás, tiempo y recomendaciones después del estado en vivo.
- Revisar las tarjetas en vivo para que mantengan el orden «dónde va → próximo control → hora → tiempo de paso».
- Mantener el simulador determinista y los enlaces profundos existentes.

## Capabilities

### New Capabilities

- `now-overview`: portada «Ahora», jerarquía de la información en vivo y estados sin cortejos.

### Modified Capabilities

Ninguna.

## Impact

Afecta a `src/app/page.tsx`, `src/components/home/AhoraPanel.tsx`, `WeatherCard.tsx`, `Countdown.tsx`, `src/components/live/*` y estilos asociados. No toca datos ni cálculo de posiciones.

**Fuera de alcance:** rediseñar la tarjeta de cofradía en el mapa, cambiar el algoritmo de línea de control, modificar la cabecera global y la primera visita (cambios propios).

**Aceptación verificable:** `npm run check`; E2E de portada en estado con cortejos, sin cortejos y fuera de la semana; captura a 390×844 con al menos un cortejo o la próxima cita visible antes de la barra inferior.
