// Local stand-in for Cloudflare: serves public/ and runs the Worker for /api/* against a SQLite
// file (or memory). For trying the online sign-in at home before the Cloudflare account exists.
//   node api/dev/serve.js            -> http://localhost:8787, data in api/dev/dev-api.sqlite
//   PORT=8090 DB=:memory: node api/dev/serve.js
import http from "node:http";
import { readFile } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { handle } from "../index.js";
import { fakeD1 } from "./fake-d1.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const PUB = path.join(root, "public");
const PORT = Number(process.env.PORT) || 8787;
const env = { DB: fakeD1(process.env.DB || path.join(root, "api/dev/dev-api.sqlite")), SETUP_CODE: process.env.SETUP_CODE || "" };
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".json": "application/json", ".png": "image/png", ".webp": "image/webp", ".svg": "image/svg+xml" };

http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  if (url.pathname.startsWith("/api/")) {
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const body = ["GET", "HEAD"].includes(req.method) ? undefined : Buffer.concat(chunks);
    const r = await handle(new Request(url, { method: req.method, headers: req.headers, body }), env);
    res.writeHead(r.status, Object.fromEntries(r.headers));
    return res.end(Buffer.from(await r.arrayBuffer()));
  }
  let rel; try { rel = decodeURIComponent(url.pathname); } catch (e) { res.writeHead(400); return res.end(); }
  if (rel.endsWith("/")) rel += "index.html";
  const base = rel.startsWith("/content/") ? root : PUB;          // content/ lives outside public/
  const file = path.join(base, rel);
  if (!file.startsWith(base + path.sep)) { res.writeHead(403); return res.end(); }
  readFile(file, (err, buf) => {
    if (err) { res.writeHead(404); return res.end("not found"); }
    res.writeHead(200, { "Content-Type": TYPES[path.extname(file)] || "application/octet-stream" });
    res.end(buf);
  });
}).listen(PORT, () => console.log(`Paw Town with the save API: http://localhost:${PORT}`));
