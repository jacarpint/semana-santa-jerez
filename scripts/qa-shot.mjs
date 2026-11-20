/**
 * Capturas y QA visual vía Chrome DevTools Protocol.
 *
 * Requiere un Chrome headless con --remote-debugging-port=9333 abierto
 * (ver README / scripts). Para cada URL crea una pestaña, fija el viewport,
 * espera a que cargue, guarda la captura y recoge errores de consola.
 *
 * Uso: node scripts/qa-shot.mjs shots.json
 *   [{ "url": "http://127.0.0.1:3150/", "out": ".shots/home.png", "width": 1440, "height": 2400, "wait": 8000 }]
 */
import { writeFileSync } from "node:fs";
import { readFileSync } from "node:fs";

const PORT = Number(process.env.CDP_PORT ?? 9333);
const specs = JSON.parse(readFileSync(process.argv[2], "utf8"));

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function openTarget() {
  const res = await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: "PUT" });
  return res.json();
}

function createClient(wsUrl) {
  const ws = new WebSocket(wsUrl);
  let id = 0;
  const pending = new Map();
  const logs = [];
  const errors = [];
  const failed = [];

  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const messageId = ++id;
      pending.set(messageId, { resolve, reject });
      ws.send(JSON.stringify({ id: messageId, method, params }));
    });

  ws.addEventListener("message", (event) => {
    const msg = JSON.parse(event.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(JSON.stringify(msg.error)));
      else resolve(msg.result);
      return;
    }
    if (msg.method === "Runtime.consoleAPICalled" && ["error", "warning"].includes(msg.params.type)) {
      logs.push(
        msg.params.args
          .map((a) => a.value ?? a.description ?? "")
          .join(" ")
          .slice(0, 300),
      );
    }
    if (msg.method === "Runtime.exceptionThrown") {
      errors.push(
        (msg.params.exceptionDetails.exception?.description ?? msg.params.exceptionDetails.text ?? "").slice(0, 400),
      );
    }
    if (msg.method === "Network.loadingFailed" && msg.params.type !== "Image") {
      failed.push(`${msg.params.type}: ${msg.params.errorText}`);
    }
  });

  return { ws, send, logs, errors, failed, opened: new Promise((r) => ws.addEventListener("open", r)) };
}

const results = [];

for (const spec of specs) {
  const target = await openTarget();
  const client = createClient(target.webSocketDebuggerUrl);
  await client.opened;

  try {
    await client.send("Page.enable");
    await client.send("Runtime.enable");
    await client.send("Network.enable");
    await client.send("Emulation.setDeviceMetricsOverride", {
      width: spec.width ?? 1440,
      height: spec.height ?? 900,
      deviceScaleFactor: 1,
      mobile: Boolean(spec.mobile),
    });
    await client.send("Page.navigate", { url: spec.url });
    await sleep(spec.wait ?? 8000);

    const shot = await client.send("Page.captureScreenshot", { format: "png" });
    writeFileSync(spec.out, Buffer.from(shot.data, "base64"));

    const info = await client.send("Runtime.evaluate", {
      expression: `JSON.stringify({
        title: document.title,
        canvas: [...document.querySelectorAll('canvas')].map(c => ({w: c.width, h: c.height})),
        bodyLen: document.body.innerText.length,
        text: document.body.innerText.replace(/\\s+/g,' ').slice(0, 240)
      })`,
      returnByValue: true,
    });

    results.push({
      url: spec.url,
      out: spec.out,
      info: JSON.parse(info.result.value),
      errors: client.errors,
      console: client.logs,
      failed: [...new Set(client.failed)].slice(0, 10),
    });
  } catch (error) {
    results.push({ url: spec.url, out: spec.out, error: String(error) });
  } finally {
    await client.send("Page.close").catch(() => {});
    client.ws.close();
  }
}

console.log(JSON.stringify(results, null, 2));
