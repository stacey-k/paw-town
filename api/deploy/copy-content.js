// Deploy step: the game loads /content/*.json, but content/ sits outside public/ (the folder
// Cloudflare serves). wrangler runs this before every deploy (wrangler.toml [build]), copying
// content/ to public/content/. public/content/ is in .gitignore: never edit the copy.
import { cpSync, rmSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const from = path.join(root, "content"), to = path.join(root, "public/content");
rmSync(to, { recursive: true, force: true });
cpSync(from, to, { recursive: true });
console.log("Copied content/ to public/content/ for Cloudflare");
