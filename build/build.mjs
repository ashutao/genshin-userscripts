// Builds every userscript. A script is a folder src/<name>/ with a start.js,
// plus its header in meta/<name>.json. The output is dist/<name>.user.js.
import { readdirSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import * as esbuild from "esbuild";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function renderHeader(meta) {
  const lines = ["// ==UserScript=="];
  for (const [key, value] of Object.entries(meta)) {
    for (const v of [value].flat()) {
      if (v === true) lines.push(`// @${key}`);
      else if (v !== false && v != null) lines.push(`// @${key.padEnd(12)} ${v}`);
    }
  }
  lines.push("// ==/UserScript==");
  return lines.join("\n") + "\n";
}

const scripts = readdirSync(resolve(root, "src"), { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name);

for (const name of scripts) {
  const meta = JSON.parse(readFileSync(resolve(root, `meta/${name}.json`), "utf8"));
  await esbuild.build({
    entryPoints: [resolve(root, `src/${name}/start.js`)],
    bundle: true,
    format: "iife",
    minify: false,
    charset: "utf8",
    target: "es2022",
    legalComments: "inline",
    banner: { js: renderHeader(meta) },
    outfile: resolve(root, `dist/${name}.user.js`),
  });
  console.log(`Built dist/${name}.user.js`);
}
