/**
 * Inspector de QA: abre una URL en un Chrome headless ya arrancado con
 * --remote-debugging-port y recoge errores de consola, excepciones y
 * peticiones fallidas. Útil para validar MapLibre/Cesium sin interfaz.
 *
 * Uso:
 *   chrome --headless=new --remote-debugging-port=9333 --user-data-dir=... about:blank
 *   node scripts/qa-check.mjs http://127.0.0.1:3150/mapa [segundos]
 */

const url = process.argv[2];
const waitSeconds = Number(process.argv[3] ?? 12);
const PORT = Number(process.env.CDP_PORT ?? 9333);

if (!url) {
  console.error("Uso: node scripts/qa-check.mjs <url> [segundos]");
  process.exit(1);
}

const created = await fetch(
  `http://127.0.0.1:${PORT}/json/new?${encodeURIComponent("about:blank")}`,
  { method: "PUT" },
).then((r) => r.json());

const ws = new WebSocket(created.webSocketDebuggerUrl);
let id = 0;
const pending = new Map();
const logs = [];
const exceptions = [];
const failedRequests = [];

const send = (method, params = {}) =>
  new Promise((resolve, reject) => {
    const messageId = ++id;
    pending.set(messageId, { resolve, reject });
    ws.send(JSON.stringify({ id: messageId, method, params }));
  });

await new Promise((resolve) => ws.addEventListener("open", resolve));

ws.addEventListener("message", (event) => {
  const msg = JSON.parse(event.data);
  if (msg.id && pending.has(msg.id)) {
    const { resolve, reject } = pending.get(msg.id);
    pending.delete(msg.id);
    if (msg.error) reject(new Error(JSON.stringify(msg.error)));
    else resolve(msg.result);
    return;
  }
  if (msg.method === "Runtime.consoleAPICalled") {
    logs.push({
      type: msg.params.type,
      text: msg.params.args
        .map((a) => a.value ?? a.description ?? a.unserializableValue ?? "")
        .join(" ")
        .slice(0, 500),
    });
  }
  if (msg.method === "Runtime.exceptionThrown") {
    exceptions.push(
      (msg.params.exceptionDetails.exception?.description ??
        msg.params.exceptionDetails.text ??
        "excepción")
        .slice(0, 800),
    );
  }
  if (msg.method === "Network.loadingFailed") {
    failedRequests.push({
      error: msg.params.errorText,
      type: msg.params.type,
      blocked: msg.params.blockedReason ?? null,
    });
  }
  if (msg.method === "Network.responseReceived") {
    const status = msg.params.response.status;
    if (status >= 400) {
      failedRequests.push({ error: `HTTP ${status}`, url: msg.params.response.url.slice(0, 180) });
    }
  }
});

await send("Page.enable");
await send("Runtime.enable");
await send("Log.enable");
await send("Network.enable");
await send("Page.navigate", { url });
await new Promise((resolve) => setTimeout(resolve, waitSeconds * 1000));

const evaluate = async (expression) => {
  const result = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
  return result?.result?.value;
};

const report = await evaluate(`(() => {
  const canvas = document.querySelector('canvas');
  const gl = canvas ? (canvas.getContext('webgl2') || canvas.getContext('webgl')) : null;
  const texto = document.body.innerText.replace(/\\s+/g, ' ').slice(0, 600);
  return JSON.stringify({
    title: document.title,
    canvases: [...document.querySelectorAll('canvas')].map((c) => ({ w: c.width, h: c.height })),
    webgl: !!gl,
    maplibregl: !!document.querySelector('.maplibregl-canvas'),
    cesium: !!document.querySelector('.cesium-widget canvas'),
    texto,
    url: location.href,
  });
})()`);

console.log(
  JSON.stringify(
    {
      url,
      report: report ? JSON.parse(report) : null,
      exceptions,
      failedRequests: failedRequests.slice(0, 25),
      console: logs.filter((l) => l.type === "error" || l.type === "warning").slice(0, 25),
    },
    null,
    2,
  ),
);

await send("Page.close").catch(() => {});
ws.close();
