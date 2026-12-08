# Runbook · Semana Santa

Guía de operación para la semana real. No sustituye a la monitorización: sirve
para que cualquier persona de guardia sepa qué hacer sin improvisar.

**Antes de abrir:** revisa la lista [GO-NO-GO](../../.opencode/plan/GO-NO-GO.md)
y confirma que todos los bloqueantes están marcados.

---

## 1. Roles

| Rol | Responsabilidad |
|---|---|
| **Publicador** | Carga y publica horarios/recorridos desde el panel. |
| **Guardia técnica** | Vigila salud, errores, tráfico y upstreams. |
| **Enlace con el Consejo** | Confirma cambios oficiales y autoriza correcciones. |
| **Comunicación** | Nota pública y respuestas en redes/medios. |

Rellena nombres y teléfonos antes de la semana:

```
Publicador: ______________________
Guardia técnica: __________________
Consejo: _________________________
Comunicación: _____________________
```

---

## 2. Antes de la semana (T-7 a T-1)

- [ ] `SALUD_URL=https://tu-dominio/api/salud npm run salud` → OK.
- [ ] Temporada publicada; `EXIGIR_DATOS_PUBLICADOS=true` en producción.
- [ ] Backup reciente y **restauración probada** en staging.
- [ ] CDN delante, hit ratio medido y TTL de 30 s comprobado.
- [ ] Alertas de 5xx, caída de salud y errores de upstream a una persona.
- [ ] `ERROR_WEBHOOK_URL` configurado (Sentry o webhook).
- [ ] Rotación de `AUTH_SECRET`, `ADMIN_PUBLISH_SECRET` y tokens de API.
- [ ] Feature freeze: solo correcciones críticas y datos.

---

## 3. Operación diaria

1. **08:00** · `npm run salud` y revisar el panel de errores.
2. **08:15** · Comprobar que la temporada del día es la correcta y que el
   número de cofradías coincide con el programa.
3. **Durante el día** · Vigilar 5xx, p95 y 429; si hay picos, revisar CDN.
4. **Tras cada publicación** · Verificar `/api/estado` (versión nueva) y una
   ficha al azar.
5. **Cierre** · Anotar incidencias y cambios en el registro de guardia.

---

## 4. Publicar un cambio

### Desde el panel

1. `/admin/cofradias` o `/admin/importar`.
2. Revisar el diff y publicar con una nota clara.
3. Comprobar `/api/estado`: `version` debe haber subido.
4. Abrir `/`, `/horarios` y una ficha; el CDN tarda como máximo 30 s.

### Desde cron o script

```bash
curl -X POST https://tu-dominio/api/admin/publicar \
  -H "x-carrera-secret: $ADMIN_PUBLISH_SECRET" \
  -H "content-type: application/json" \
  -d '{"nota":"corrección oficial 21:10"}'
```

---

## 5. Revertir una publicación

1. `/admin/publicaciones` → elegir la versión anterior.
2. **Restaurar**: crea una versión nueva con el contenido anterior y auditoría.
3. Verificar `/api/estado` y una ficha.
4. Comunicar el cambio si afecta a horarios ya difundidos.

No se borra historial: restaurar nunca destruye versiones.

---

## 6. Backup y restauración

### Backup consistente (con parada breve)

```bash
mkdir -p backups
docker compose stop carrera
docker run --rm \
  -v carrera-oficial_datos:/data \
  -v "$PWD/backups":/backup \
  alpine tar czf "/backup/carrera-$(date +%F-%H%M).tgz" -C /data .
docker compose start carrera
```

### Restauración

```bash
docker compose stop carrera
docker run --rm \
  -v carrera-oficial_datos:/data \
  -v "$PWD/backups":/backup \
  alpine sh -c 'rm -rf /data/* && tar xzf /backup/carrera-AAAA-MM-DD-HHMM.tgz -C /data'
docker compose start carrera
SALUD_URL=https://tu-dominio/api/salud npm run salud
```

**Nunca** copies los ficheros de PGlite con el contenedor en marcha: el backup
puede quedar inconsistente y solo lo descubrirás al restaurar.

---

## 7. Incidentes

### Salud en 503

1. `docker compose logs --tail=200 carrera`.
2. Si el problema es la base: comprobar espacio en disco y permisos de `/data`.
3. Si es `latest.json`: validar con `npm run datos:validate` y, si está
   corrupto, restaurar la última versión desde `/admin/publicaciones`.
4. Si no se recupera: reiniciar el contenedor; si persiste, restaurar backup.

### 5xx o latencia disparada

1. Revisar CDN y origen por separado.
2. Si el origen está saturado: confirmar que el CDN está cacheando HTML
   (`s-maxage=30`) y `/api/mapa`.
3. Si un upstream (meteo, radar, Valhalla) está caído, la app degrada sola;
   comprobar que no hay timeouts en cadena.
4. Si hay que reducir carga: desactivar capas caras (3D/radar) desde el panel
   de capas o comunicar el modo ahorro.

### Push no llega

1. `/api/salud` → `push.habilitado` y `vapidConfigurado`.
2. `/api/push/enviar` con el secreto de cron y revisar el resultado.
3. Si hay muchos 410, las suscripciones caducaron: es normal, se eliminan.
4. En iOS, confirmar que la PWA está instalada en la pantalla de inicio.

### Ataque o abuso

1. Revisar 429 y IPs repetidas en el proxy/CDN.
2. Subir temporalmente el límite solo si es tráfico legítimo (CGNAT).
3. Bloquear en el CDN/proxy, no en la app.
4. Rotar `ADMIN_PUBLISH_SECRET` y tokens si hay indicios de filtración.

---

## 8. Congelación y cierre

- **Feature freeze:** 8 de marzo de 2027. Solo P0/P1 y datos.
- **Último cambio de datos:** 24 h antes de cada jornada, salvo corrección
  oficial urgente.
- **Después de la semana:** congelar la temporada, exportar backups, revisar
  métricas y escribir el informe de incidencias.

---

## 9. Comandos de referencia

```bash
SALUD_URL=https://tu-dominio/api/salud npm run salud
npm run datos:validate
npm run carga
docker compose logs -f carrera
docker compose ps
curl -fsS https://tu-dominio/api/estado
```
