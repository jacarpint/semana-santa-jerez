# Proposal

## Why

El panel de administración comparte tokens con la app pública, pero no su acabado: las páginas internas no siempre tienen la misma jerarquía de cabecera, los formularios y acciones destructivas no muestran estados consistentes de guardado, error y confirmación, y las tablas y menús se usan a menudo desde el móvil durante la semana. Un error en el panel afecta a lo que ve todo el mundo.

## What Changes

- Unificar cabeceras, superficies, avisos y espaciados del panel con el lenguaje de la app pública, sin convertirlo en una página de marketing.
- Definir estados visibles de guardado, error y éxito en formularios y acciones, con anuncio para lectores de pantalla y bloqueo del botón mientras la operación está en curso.
- Asociar errores de validación a sus campos y enfocar el primer campo inválido.
- Añadir confirmación accesible antes de acciones destructivas o restauraciones, explicando qué va a cambiar.
- Gestionar el foco después de crear, guardar o borrar, y revisar la navegación del panel en móvil.
- Mantener intactos autenticación, persistencia, publicación versionada, auditoría y límites de API.

## Capabilities

### New Capabilities

- `admin-panel`: interfaz del panel de administración para editar, importar, publicar y revisar la temporada.

### Modified Capabilities

Ninguna.

## Impact

Afecta a `src/components/admin/AdminUI.tsx`, `AdminNav.tsx`, `CofradiaEditor.tsx`, `RouteEditor.tsx`, páginas de `src/app/admin/(protected)/*`, acciones asociadas y E2E de panel, operación y tokens.

**Fuera de alcance:** cambiar reglas de autenticación o permisos, el formato de publicación, el esquema de base de datos, la API pública o la lógica de importación y exportación.

**Aceptación verificable:** `npm run check`; E2E de panel con guardado correcto, error de validación, confirmación de restauración y uso en móvil; axe sin regresiones; ninguna operación cambia su resultado en base de datos.
