# Despliegue en producción

La app está pensada para un **VPS o servidor propio con Docker** y un volumen
persistente. Para producción completa no encaja en serverless: PGlite es un
Postgres embebido con un único escritor y el panel publica ficheros en disco.
Hay un modo **demo para Vercel Hobby** (sección 0) que excluye el panel y
mantiene el resto de la web dentro del límite de 12 Serverless Functions.

## 0. Vercel Hobby (demo pública)

El despliegue de Vercel está pensado para enseñar la app, no para sustituir al
servidor con Docker. `vercel.json` usa `npm run build:vercel`, que:

1. Retira temporalmente `src/app/admin` y `src/components/admin` del build.
   El panel depende de PGlite y de un filesystem persistente; en Vercel no
   puede funcionar y además añadiría 11 funciones.
2. Compila la app con una única función de API (`/api/[...ruta]`), que
   despacha las rutas de `src/lib/api/rutas/`.
3. Restaura las carpetas aunque el build falle.

Resultado: **7 Serverless Functions** (la API y seis páginas dinámicas), por
debajo del límite de 12 de Hobby:

| Ruta | Motivo |
|---|---|
| `/api/[...ruta]` | Toda la API pública |
| `/` | Portada con meteo real |
| `/guia` | Guía con meteo real |
| `/meteo` | Previsión real |
| `/buscar` | Lee `?q=` en servidor |
| `/cofradias/[slug]` | Ficha de hermandad |
| `/cofradias/[slug]/imprimir` | Ficha de bolsillo |

El resto de páginas se genera estáticamente en el build (incluidos
`/cofradias`, `/plan`, `/programa`, `/en`, `/fr` y `/sitemap.xml`).

**Qué no persiste en Vercel**

- El panel `/admin` no existe en el despliegue (404).
- Las publicaciones del panel no se aplican: al no haber `latest.json`, la app
  usa el dataset compilado de `src/lib/data/cofradias.ts` y lo indica como
  datos demo.
- Las suscripciones push y los reportes usan PGlite en `/tmp` (se pierde al
  reciclar la instancia). El secreto de push debe configurarse en Vercel si se
  quiere usar `/api/push/*`; sin él devuelve 503.
- Las rutas calculadas con ORS/Valhalla dependen de las claves y del servicio
  externo.

**Pasos**

1. Importa el repositorio en Vercel. `vercel.json` ya fija el build.
2. No hace falta configurar `PGLITE_DATA_DIR`: en Vercel se usa `/tmp/pglite`.
3. Opcional: `NEXT_PUBLIC_SITE_URL`, `ORS_API_KEY`/`VALHALLA_URL`, claves VAPID
   y `PUSH_CRON_SECRET` si quieres push.
4. Tras desplegar, comprueba `/api/salud`, `/api/mapa` y `/mapa`.

Para actualizar contenido en producción, usa el despliegue Docker con volumen
persistente; en Vercel el contenido cambia al reconstruir.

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
> imagen**. Si cambias el dominio o la clave VAPID pública, reconstruye con
> `--build`.

La vista 3D no necesita claves ni tokens: usa los edificios de OpenStreetMap
del propio estilo y modelos GLB locales de `public/models`.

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
- **Estado de los datos:** `GET /api/estado` (fuente, versión y número de fichas).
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
  sonda falla para que la monitorización lo detecte. `temporada.anio` debe
  coincidir con `SEASON_YEAR`. Tras publicar la temporada real, activa
  `EXIGIR_DATOS_PUBLICADOS=true`: desde ese momento la sonda devuelve `503` si
  la app vuelve al dataset de demostración.

- **Caché del mapa:** `GET /api/mapa` responde con un `ETag` fuerte que combina
  la versión publicada, el margen de cortes, el build y el día
  (`"v123-m10-babc123-sabado-santo"`). Si el cliente envía `If-None-Match` con
  ese valor recibe `304` sin cuerpo. El `Cache-Control` es
  `public, max-age=30, must-revalidate`: el contenido solo cambia al publicar o
  al cambiar el margen, y entonces el `ETag` apunta a la versión nueva.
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
- **Verificación externa:** `SALUD_URL=https://tu-dominio/api/salud npm run salud`
  comprueba salud, base, configuración, temporada y coherencia con
  `/api/estado`. Para cron cada 5 minutos:

  ```cron
  */5 * * * * cd /srv/carrera-oficial && SALUD_URL=https://tu-dominio/api/salud npm run salud >> /var/log/carrera-salud.log 2>&1
  ```

## 7. Proxy inverso y TLS

Ejemplo listo para usar en [`deploy/Caddyfile`](../deploy/Caddyfile):

```caddyfile
carrera-oficial-jerez.es {
  encode zstd gzip
  header {
    Strict-Transport-Security "max-age=31536000; includeSubDomains"
    X-Content-Type-Options nosniff
    Referrer-Policy strict-origin-when-cross-origin
    -Server
  }
  reverse_proxy carrera:3000
}
```

Caddy termina TLS y comprime, pero **no cachea HTML**. Para absorber picos de
la Semana Santa, pon un CDN delante (Cloudflare/Fastly) o un proxy con caché:
las páginas públicas principales ya responden con
`Cache-Control: public, max-age=0, s-maxage=30, stale-while-revalidate=60`, así
que el CDN puede cachearlas 30 s sin purgas manuales. `/api/mapa` añade su
propio ETag y `Cache-Control`. Sin esa capa, la medición de referencia del §8
(~200 req/s por instancia) es el techo real.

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
- **No serverless para producción con estado.** Un filesystem efímero pierde
  la base de datos, las publicaciones y las suscripciones push. El modo demo de
  Vercel (sección 0) excluye el panel y asume esas limitaciones.
- **Medición de referencia (sandbox, 7/12/2026).** Con `npm run carga` sobre el
  servidor standalone y el límite anónimo elevado: 20 concurrentes →
  206 req/s (p50 22 ms, p95 217 ms); 40 concurrentes → 207 req/s (p50 48 ms,
  p95 408 ms). Sin 5xx, pero la latencia se dispara al saturar el único
  proceso. **No es un certificado de capacidad**: sirve para justificar que
  miles de usuarios simultáneos requieren CDN/ISR delante y, probablemente,
  más de una instancia con estado externalizado.
- **Motor de rutas.** Sin `ORS_API_KEY` se usa Valhalla público, sin SLA. Para
  producción, autoaloja ORS/Valhalla y apunta `ORS_BASE_URL` o `VALHALLA_URL`.
- **Push.** Requiere HTTPS, claves VAPID y que el usuario conceda permiso. En
  iOS, Web Push solo funciona con la PWA instalada en la pantalla de inicio.
  Los endpoints deben ser de un servicio push conocido (ver arriba).
- **Modelos 3D.** Los GLB viven en `public/models` y deben copiarse en la
  imagen; no hay teselas externas ni dependencia de red para la 3D. El
  planificador interno de push asume una sola instancia (cerrojo en proceso).

## 9. Comprobación rápida tras desplegar

```bash
curl -fsS https://tu-dominio/api/salud
curl -fsS https://tu-dominio/api/estado
curl -fsS https://tu-dominio/api/configuracion
curl -fsS -o /dev/null -w "%{http_code}\n" https://tu-dominio/
```

Y en el navegador: portada, `/mapa`, `/rutas`, `/admin` y una publicación de
prueba desde el panel.
