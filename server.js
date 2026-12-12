// Paw Town home server. No packages to install: it only uses what comes with Node.js.
// Run with:  node server.js   (or double-click start.bat on Windows)
const http = require("http"), fs = require("fs"), path = require("path"), os = require("os");

const PORT = Number(process.env.PORT) || 8080;
const PUB = path.join(__dirname, "public");
const CONTENT = path.join(__dirname, "content");
const DATA = path.join(__dirname, "data");
const SAVE = path.join(DATA, "save.json");
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".ico": "image/x-icon", ".mp3": "audio/mpeg", ".woff2": "font/woff2" };

fs.mkdirSync(DATA, { recursive: true });
function readSave() { try { return JSON.parse(fs.readFileSync(SAVE, "utf8")); } catch (e) { return {}; } }
function writeSave(obj) {
  const day = new Date().toISOString().slice(0, 10), backup = path.join(DATA, "backup-" + day + ".json");
  if (fs.existsSync(SAVE) && !fs.existsSync(backup)) fs.copyFileSync(SAVE, backup);   // one backup per day
  const tmp = SAVE + ".tmp"; fs.writeFileSync(tmp, JSON.stringify(obj, null, 1)); fs.renameSync(tmp, SAVE);
}
function send(res, code, body, type) { res.writeHead(code, { "Content-Type": type || "text/plain; charset=utf-8", "Cache-Control": "no-store" }); res.end(body); }

http.createServer((req, res) => {
  const url = new URL(req.url, "http://x");
  if (url.pathname === "/api/save" && req.method === "GET") return send(res, 200, JSON.stringify(readSave()), TYPES[".json"]);
  const m = url.pathname.match(/^\/api\/save\/(a|b|settings)$/);
  if (m && req.method === "POST") {
    let body = "", tooBig = false;
    req.on("data", c => { body += c; if (body.length > 2e6) { tooBig = true; req.destroy(); } });
    req.on("end", () => {
      if (tooBig) return;
      let part; try { part = JSON.parse(body); } catch (e) { return send(res, 400, "bad json"); }
      if (!part || typeof part !== "object" || Array.isArray(part)) return send(res, 400, "bad save");
      const all = readSave(); all[m[1]] = part; writeSave(all); send(res, 200, '{"ok":true}', TYPES[".json"]);
    });
    return;
  }
  if (req.method !== "GET" && req.method !== "HEAD") return send(res, 405, "method not allowed");
  let rel; try { rel = decodeURIComponent(url.pathname); } catch (e) { return send(res, 400, "bad path"); }
  if (rel.endsWith("/")) rel += "index.html";
  // game content lives in content/ (outside public/); serve it at /content/ too
  const base = rel.startsWith("/content/") ? CONTENT : PUB;
  const file = path.join(base, base === CONTENT ? rel.slice("/content".length) : rel);
  if (file !== base && !file.startsWith(base + path.sep)) return send(res, 403, "forbidden");
  fs.readFile(file, (err, buf) => err ? send(res, 404, "not found") : send(res, 200, buf, TYPES[path.extname(file).toLowerCase()] || "application/octet-stream"));
}).listen(PORT, "0.0.0.0", () => {
  console.log("\n  Paw Town is running.\n\n  On this computer:   http://localhost:" + PORT);
  for (const list of Object.values(os.networkInterfaces())) for (const n of list || [])
    if (n.family === "IPv4" && !n.internal) console.log("  On the iPad/phone:  http://" + n.address + ":" + PORT + "   (same wifi)");
  console.log("\n  Saves are kept in the data folder. Close this window to stop.\n");
}).on("error", e => { console.error(e.code === "EADDRINUSE" ? "Port " + PORT + " is already in use. Is Paw Town already running?" : e.message); process.exit(1); });
