// Copies the web app's static export into www/ (what
// capacitor.config.ts points at). The shell holds NO app code.
//   node sync.mjs          use the existing ../labelguide-app/.next-app
//   node sync.mjs --prod   rebuild it first with the production snapshot
//   node sync.mjs --dev    live-reload: www/ gets a stub; capacitor.config
//                          reads CAP_SERVER_URL (see .env.example)
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { execSync } from "node:child_process";
import path from "node:path";

const HERE = path.dirname(new URL(import.meta.url).pathname);
const WEB = path.resolve(HERE, "..", "labelguide-app");
const EXPORT = path.join(WEB, ".next-app");
const WWW = path.join(HERE, "www");
const mode = process.argv.includes("--prod") ? "prod" : process.argv.includes("--dev") ? "dev" : "existing";

rmSync(WWW, { recursive: true, force: true });
mkdirSync(WWW, { recursive: true });

if (mode === "dev") {
  writeFileSync(path.join(WWW, "index.html"), "<!doctype html><title>LabelGuide dev</title>live-reload build: set CAP_SERVER_URL");
  console.log("sync: dev stub written — the shell loads CAP_SERVER_URL (next dev) instead of www/");
  process.exit(0);
}
if (mode === "prod") execSync("yarn build:app:prod", { cwd: WEB, stdio: "inherit" });
if (!existsSync(path.join(EXPORT, "index.html"))) {
  console.error(`sync: ${EXPORT} has no export — run \`yarn build:app\` in labelguide-app first`);
  process.exit(1);
}
cpSync(EXPORT, WWW, { recursive: true });
console.log(`sync: www/ ← ${path.relative(HERE, EXPORT)} (${mode})`);
