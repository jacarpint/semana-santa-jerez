# Despliegue en producción

La app está pensada para un **VPS o servidor propio con Docker** y un volumen
persistente. No encaja en serverless: PGlite es un Postgres embebido con un
único escritor y el panel publica ficheros en disco.

## 1. Requisitos

- Docker 24+ con Compose v2.
- Un dominio y HTTPS (Caddy, Nginx o Traefik). **Web Push y las notificaciones
  del navegador exigen HTTPS**; en `localhost` funcionan sin certificado.
- 1 GB de RAM y 1 GB de disco libres, además de los datos.

## 2. Secretos

Copia la plantilla y rellena los valores:

```bash
cp .env.production.example .env.production
```

Genera el secreto de sesión y el hash del administrador:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
npm run auth:hash -- "tu contraseña"
```

Si no tienes Node en el host, construye la imagen y usa el propio contenedor
(no uses `docker compose run`, porque Compose exige los secretos antes de
arrancar):

```bash
docker build -t carrera-oficial:local .
docker run --rm carrera-oficial:local npm run auth:hash -- "tu contraseña"
docker run --rm carrera-oficial:local npm run push:keys
```

Obligatorios: `AUTH_SECRET` y `ADMIN_PASSWORD_HASH`. Recomendados:
`ADMIN_PUBLISH_SECRET` (para publicar desde cron), `NEXT_PUBLIC_SITE_URL` y,
si quieres avisos del sistema, el par VAPID.

> Las variables `NEXT_PUBLIC_*` se incrustan en el bundle **al construir la
> imagen**. Si cambias el dominio, la clave de Google, el token de Cesium ion o la
> clave VAPID pública, reconstruye con `--build`.

### Ciudad 3D gratis (opcional)

Para ver el Jerez en 3D sin pagar, crea una cuenta gratuita en
<https://ion.cesium.com/signup> y define el token al construir:

```bash
NEXT_PUBLIC_CESIUM_ION_TOKEN=eyJhbGciOi...
docker compose --env-file .env.production up -d --build
```

Sin token ni clave de Google, la vista 3D usa la escena estilizada y el mapa
sigue ofreciendo «Ciudad en 3D» (extrusión sin cuenta).

## 3. Arranque

```bash
docker compose --env-file .env.production up -d --build
docker compose --env-file .env.production ps
curl -fsS http://localhost:3000/api/salud
```

El contenedor incluye un `HEALTHCHECK` que consulta `/api/salud` cada 30 s
(ver más abajo). La primera vez la app sirve el dataset de demostración; abre
`/admin`, inicia sesión y pulsa **Publicar** para servir los datos del panel.

Si cambias el puerto en `.env.production` (`PORT=8080`), Compose publica ese
puerto en el host.

## 4. Volumen persistente

Todo el estado vive en el volumen `carrera-oficial_datos`, montado en `/data`:

- `/data/pglite`: base de datos del panel (cofradías, ajustes, suscripciones,
  publicaciones y auditoría).
- `/data/temporada/2027`: `latest.json` y las versiones publicadas.

El contenedor corre como usuario `nextjs` (UID 1001). Si usas un *bind mount*,
dale permisos de escritura a ese UID.

### Copia de seguridad

```bash
mkdir -p backups
docker compose exec -T carrera tar czf - -C /data . > backups/carrera-$(date +%F).tgz
```

Automatízalo con un cron en el host y conserva al menos siete copias:

```cron
15 3 * * * cd /srv/carrera-oficial && /usr/bin/docker compose exec -T carrera tar czf - -C /data . > backups/carrera-$(date +\%F).tgz && find backups -name 'carrera-*.tgz' -mtime +7 -delete
```

Verifica `/api/salud` después de cada copia: en producción debe devolver `ok: true`
y `configuracion.trustProxyHops >= 1`.

### Restauración

```bash
docker compose --env-file .env.production stop carrera
docker compose exec -T carrera sh -c 'rm -rf /data/*'
docker compose exec -T carrera tar xzf - -C /data < backups/carrera-2026-11-22.tgz
docker compose --env-file .env.production start carrera
```

Haz copia antes de actualizar la imagen y prueba la restauración en un entorno
de staging.

## 5. Actualizar

```bash
git pull
docker compose --env-file .env.production up -d --build
```

Las tablas se crean con `CREATE TABLE IF NOT EXISTS` al arrancar. Los datos
publicados y la base de datos se conservan en el volumen.

## 6. Operación

- **Panel:** `https://tu-dominio/admin`.
- **Estado:** `GET /api/estado` (fuente, versión y número de fichas).
- **Salud:** `GET /api/salud` (sin autenticación). Devuelve `200 {"ok":true,…}`
  cuando la base PGlite responde, el esquema está completo, `latest.json` es
  legible y la configuración de push es coherente; si algo falla responde
  `503 {"ok":false,"problemas":[…]}` con `Cache-Control: no-store`. No expone
  rutas, secretos ni datos de usuarios. Es la sonda del `HEALTHCHECK`:

  ```bash
  curl -fsS https://tu-dominio/api/salud
  docker inspect --format '{{json .State.Health.Status}}' \
    "$(docker compose ps -q carrera)"
  ```

  Un despliegue recién creado sin `latest.json` sale `ok: true`: sirve el
  dataset de demostración. Si `PUSH_ENABLED=true` y faltan las claves VAPID, la
  sonda falla para que la monitorización lo detecte.

- **Caché del mapa:** `GET /api/mapa` responde con un `ETag` fuerte que combina
  la versión publicada y el día (`"v123-sabado-santo"`). Si el cliente envía
  `If-None-Match` con ese valor recibe `304` sin cuerpo, así que los navegadores
  y la CDN pueden revalidar barato. El `Cache-Control` es
  `public, max-age=30, stale-while-revalidate=300`: el contenido solo cambia al
  publicar, cuando el `ETag` pasa a apuntar a la versión nueva.
- **Publicar desde cron:**

  ```bash
  curl -fsS -X POST https://tu-dominio/api/admin/publicar \
    -H "x-carrera-secret: $ADMIN_PUBLISH_SECRET" \
    -H "content-type: application/json" \
    -d '{"nota":"revisión semanal"}'
  ```

- **Avisos push desde cron:** `GET /api/push/enviar?secret=$PUSH_CRON_SECRET`
  (o activa `PUSH_ENABLED=true` en un proceso persistente).
- **Logs:** `docker compose logs -f carrera`.

## 7. Proxy inverso y TLS

Ejemplo mínimo con Caddy:

```caddyfile
carrera-oficial-jerez.es {
  encode zstd gzip
  reverse_proxy 127.0.0.1:3000
}
```

Con Nginx, reenvía `Host`, `X-Forwarded-For` y `X-Forwarded-Proto` y permite
subidas de hasta 6 MB si vas a importar JSON/CSV desde el panel.

### Zona horaria e IP real

La imagen fija `TZ=Europe/Madrid`: todos los horarios del dominio (salidas,
cortes, recogidas, «faltan 20 min») se calculan en hora local de Jerez. Si
despliegas fuera de Docker, define `TZ` tú mismo; en UTC los estados y los
cortes se desplazan una o dos horas.

El límite de peticiones usa `X-Forwarded-For`. Para que un cliente no pueda
falsearlo, declara cuántos proxies de confianza hay delante:

```env
# 1 con Caddy/Nginx en el mismo host o en la misma red
TRUST_PROXY_HOPS=1
```

Con `0` (por defecto) la cabecera se usa como partición best-effort y la app
acota el número de cubos en memoria, pero un atacante puede rotarla.

### Push

Solo se aceptan endpoints HTTPS de servicios push conocidos (FCM, Mozilla,
WNS y Apple); así el servidor no puede usarse como proxy hacia hosts internos.
Si usas un servicio push propio, añade su dominio en `PUSH_ENDPOINT_HOSTS`.

## 8. Límites conocidos

- **Una sola réplica.** PGlite no soporta varios escritores. No escales el
  servicio con `--scale` ni pongas varias instancias contra el mismo volumen.
- **No serverless.** Un filesystem efímero pierde la base de datos y las
  publicaciones.
- **Motor de rutas.** Sin `ORS_API_KEY` se usa Valhalla público, sin SLA. Para
  producción, autoaloja ORS/Valhalla y apunta `ORS_BASE_URL` o `VALHALLA_URL`.
- **Push.** Requiere HTTPS, claves VAPID y que el usuario conceda permiso. En
  iOS, Web Push solo funciona con la PWA instalada en la pantalla de inicio.
  Los endpoints deben ser de un servicio push conocido (ver arriba).
- **Teselas 3D.** Sin `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` la vista 3D usa la
  escena estilizada; no hay teselas offline. El planificador interno de push
  asume una sola instancia (cerrojo en proceso).

## 9. Comprobación rápida tras desplegar

```bash
curl -fsS https://tu-dominio/api/salud
curl -fsS https://tu-dominio/api/estado
curl -fsS https://tu-dominio/api/configuracion
curl -fsS -o /dev/null -w "%{http_code}\n" https://tu-dominio/
```

Y en el navegador: portada, `/mapa`, `/rutas`, `/admin` y una publicación de
prueba desde el panel.
