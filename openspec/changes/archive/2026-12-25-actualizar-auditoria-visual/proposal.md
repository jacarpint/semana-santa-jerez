# Proposal

## Why

La auditoría visual actual recorre rutas retiradas y no cubre los estados que importan durante la Semana Santa (fuera de la semana, día en curso, Mi Semana vacía o llena, tema día, texto grande, sin conexión). Sin una línea base fiable y repetible no se pueden revisar con seguridad los cambios de pulido posteriores.

## What Changes

- Actualizar `scripts/diseno/auditar-todo.mjs` para recorrer solo las rutas públicas y del panel que existen hoy.
- Añadir una matriz de estados y tamaños de viewport que fije el reloj, el plan guardado, el tema y las preferencias de lectura antes de capturar.
- Registrar en el informe desbordamientos horizontales, errores de consola, elementos fuera del viewport y controles tapados por la barra inferior.
- Mantener los scripts de captura existentes y documentar en `docs/DISENO.md` cómo ejecutar la auditoría.
- No se modifica ningún dato, ruta, API ni comportamiento visible de la aplicación.

## Capabilities

### New Capabilities

Ninguna. Es una mejora de herramientas de desarrollo sin cambio de comportamiento del producto, por lo que el cambio declara `skip_specs: true`.

### Modified Capabilities

Ninguna.

## Impact

Afecta a `scripts/diseno/auditar-todo.mjs`, `scripts/diseno/auditar.mjs`, `docs/DISENO.md` y, si hiciera falta, a un test unitario del generador de la matriz de casos. No afecta a producción ni a los datos.

**Fuera de alcance:** implants automáticos de screenshot-diff, dependencias nuevas de navegador, auditar el panel con credenciales reales y corregir los defectos visuales encontrados; esos defectos se resolverán en los cambios de pulido correspondientes.

**Aceptación verificable:** `npm run check` en verde; ejecutar `node scripts/diseno/auditar-todo.mjs` contra la app arrancada genera un informe sin rutas retiradas y con los estados declarados.
