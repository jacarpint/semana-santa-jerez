/** Evalúa un fichero JS en una URL mediante CDP y devuelve el resultado. */
import { readFileSync } from "node:fs";

const url = process.argv[2];
const expressionFile = process.argv[3];
const waitMs = Number(process.argv[4] ?? 8000);
const width = Number(process.argv[5] ?? 0);
const height = Number(process.argv[6] ?? 0);
const PORT = 9333;

if (!url || !expressionFile) {
  console.error("Uso: node scripts/qa-eval.mjs <url> <fichero-expresion.js> [esperaMs] [ancho] [alto]");
  process.exit(1);
}

const expression = readFileSync(expressionFile, "utf8");
const target = await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: "PUT" }).then((r) => r.json());
const ws = new WebSocket(target.webSocketDebuggerUrl);
let id = 0;
const pending = new Map();
const errors = [];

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
  if (msg.method === "Runtime.exceptionThrown") {
    errors.push(msg.params.exceptionDetails.exception?.description ?? msg.params.exceptionDetails.text);
  }
});

await send("Page.enable");
await send("Runtime.enable");
if (width > 0 && height > 0) {
  await send("Emulation.setDeviceMetricsOverride", {
    width,
    height,
    deviceScaleFactor: 1,
    mobile: width < 600,
  });
}
await send("Page.navigate", { url });
await new Promise((r) => setTimeout(r, waitMs));

const result = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
console.log(
  JSON.stringify(
    { value: result?.result?.value, exception: result?.exceptionDetails?.exception?.description ?? null, errors },
    null,
    2,
  ),
);
await send("Page.close").catch(() => {});
ws.close();
