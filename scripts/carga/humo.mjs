/**
 * Prueba de humo de carga sin dependencias.
 *
 * No demuestra capacidad: sirve para detectar errores 5xx, latencias
 * desbocadas y el efecto de los límites por IP antes de un ensayo serio con
 * k6. Lanza peticiones concurrentes durante unos segundos y resume resultados.
 *
 * Uso:
 *   npm run carga
 *   CARGA_URL=http://127.0.0.1:3000 CARGA_CONCURRENCIA=40 CARGA_SEGUNDOS=20 npm run carga
 *
 * Si aparecen 429, sube LIMITE_ANONIMO_POR_MINUTO en el servidor de pruebas;
 * en producción el límite debe quedarse bajo y cachearse en CDN.
 */

const BASE = (process.env.CARGA_URL ?? "http://127.0.0.1:3000").replace(/\/$/, "");
const SEGUNDOS = Math.max(1, Number(process.env.CARGA_SEGUNDOS ?? 10));
const CONCURRENCIA = Math.max(1, Number(process.env.CARGA_CONCURRENCIA ?? 20));
const RUTAS = (
  process.env.CARGA_RUTAS ??
  "/,/api/mapa?day=domingo-ramos,/api/cofradias,/api/estado,/horarios"
)
  .split(",")
  .map((ruta) => ruta.trim())
  .filter(Boolean);

const latencias = [];
const estados = new Map();
let erroresRed = 0;

const fin = Date.now() + SEGUNDOS * 1000;

async function trabajador(inicial) {
  let indice = inicial;
  while (Date.now() < fin) {
    const ruta = RUTAS[indice % RUTAS.length];
    indice++;
    const t0 = performance.now();
    try {
      const respuesta = await fetch(`${BASE}${ruta}`, {
        signal: AbortSignal.timeout(15_000),
        headers: { "user-agent": "carrera-oficial-carga-humo" },
      });
      const ms = performance.now() - t0;
      latencias.push(ms);
      estados.set(respuesta.status, (estados.get(respuesta.status) ?? 0) + 1);
      // Consumir el cuerpo para liberar el socket.
      await respuesta.arrayBuffer();
    } catch {
      erroresRed++;
      estados.set("red", (estados.get("red") ?? 0) + 1);
    }
  }
}

function percentil(valor) {
  if (latencias.length === 0) return 0;
  const ordenadas = [...latencias].sort((a, b) => a - b);
  const posicion = Math.min(ordenadas.length - 1, Math.ceil((valor / 100) * ordenadas.length) - 1);
  return ordenadas[Math.max(0, posicion)];
}

console.log(
  `Carga: ${CONCURRENCIA} concurrentes · ${SEGUNDOS}s · ${BASE} · rutas: ${RUTAS.join(", ")}`,
);

const inicio = Date.now();
await Promise.all(
  Array.from({ length: CONCURRENCIA }, (_, indice) => trabajador(indice)),
);
const transcurrido = (Date.now() - inicio) / 1000;
const total = latencias.length + erroresRed;

const porEstado = [...estados.entries()]
  .sort(([a], [b]) => String(a).localeCompare(String(b)))
  .map(([estado, veces]) => `${estado}: ${veces}`)
  .join(" · ");

console.log(`Peticiones: ${total} en ${transcurrido.toFixed(1)}s (${(total / transcurrido).toFixed(1)} req/s)`);
console.log(
  `Latencia ms: p50 ${percentil(50).toFixed(0)} · p95 ${percentil(95).toFixed(0)} · p99 ${percentil(99).toFixed(0)} · máx ${Math.max(0, ...latencias).toFixed(0)}`,
);
console.log(`Estados: ${porEstado || "sin datos"}`);

const cinco = [...estados.entries()]
  .filter(([estado]) => typeof estado === "number" && estado >= 500)
  .reduce((suma, [, veces]) => suma + veces, 0);
const cuatros = estados.get(429) ?? 0;

if (cuatros > 0) {
  console.warn(
    `Aviso: ${cuatros} respuestas 429. Sube LIMITE_ANONIMO_POR_MINUTO en el servidor de pruebas o prueba desde otra IP.`,
  );
}

if (total === 0 || cinco > 0 || erroresRed / Math.max(1, total) > 0.01) {
  console.error("Fallo: hay peticiones sin respuesta, 5xx o demasiados errores de red.");
  process.exit(1);
}

console.log("OK: sin 5xx ni errores de red relevantes.");
