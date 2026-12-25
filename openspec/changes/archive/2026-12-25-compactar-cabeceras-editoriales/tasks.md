# Tasks

## 1. Componente de cabecera

- [x] 1.1 Redefinir las variantes de `HeroFoto` y `PageHeader` (banda, tarjeta, texto), con límites de altura, una sola acción primaria y crédito legible en tema día y noche. Verificación: `npm run typecheck` y captura de cada variante.
- [x] 1.2 Añadir estilos o tokens necesarios en `globals.css` sin duplicar los existentes. Verificación: `npm run lint`.

## 2. Migración por páginas

- [x] 2.1 Migrar `/cofradias` como piloto y medir que el listado empieza dentro del primer viewport a 390×844. Verificación: captura y auditoría visual.
- [x] 2.2 Migrar `/plan` (estado vacío), `/guia`, `/programa`, `/buscar` y `/accesible` a la variante adecuada, eliminando alturas heredadas. Verificación: capturas a 390 y 1440 px.
- [x] 2.3 Migrar `/rutas` y `/rutas/tematicas` y revisar el resto de usos de `HeroFoto` para que ninguna página de consulta conserve la cabecera alta. Verificación: búsqueda de usos y auditoría visual.

## 3. Cierre

- [x] 3.1 Revisar con texto grande y tema día todas las cabeceras migradas. Verificación: casos `texto-grande` y `tema-dia` de la auditoría.
- [x] 3.2 Ejecutar `npx playwright test e2e/accesibilidad.spec.ts e2e/visitantes.spec.ts e2e/imprimible.spec.ts` y `npm run check`. Verificación: resultados reales adjuntados.
