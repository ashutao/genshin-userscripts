// Builds every userscript. A script is a folder src/<name>/ with a start.js,
// plus its header fields in meta/<name>.json. The output is dist/<name>.user.js.
// Each script's version is set in its meta file. Update URLs are generated from package.json.
import { existsSync, mkdirSync, readdirSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import * as esbuild from "esbuild";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const pkg = JSON.parse(readFileSync(resolve(root, "package.json"), "utf8"));

const FORBIDDEN_META = ["updateURL", "downloadURL"];
const REQUIRED_META = ["name", "namespace", "version", "match"];
const SEMVER = /^\d+\.\d+\.\d+$/;

function normalizeRepoUrl(repo) {
  if (process.env.GITHUB_REPOSITORY) {
    return `https://github.com/${process.env.GITHUB_REPOSITORY}`;
  }
  const raw = typeof repo === "string" ? repo : repo?.url;
  if (!raw || typeof raw !== "string") {
    throw new Error('package.json needs a "repository" URL (string or { url }).');
  }
  return raw.replace(/^git\+/, "").replace(/\.git$/, "").replace(/\/$/, "");
}

const repoUrl = normalizeRepoUrl(pkg.repository);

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

function buildHeader(name, meta) {
  for (const key of FORBIDDEN_META) {
    if (key in meta) {
      throw new Error(`meta/${name}.json must not set "${key}". It is generated from package.json.`);
    }
  }
  for (const key of REQUIRED_META) {
    const val = meta[key];
    if (val === undefined || val === null || val === "" || (Array.isArray(val) && val.length === 0)) {
      throw new Error(`meta/${name}.json is missing required field "${key}".`);
    }
  }
  if (!SEMVER.test(String(meta.version ?? ""))) {
    throw new Error(`meta/${name}.json needs "version" in x.y.z form.`);
  }
  const matches = [meta.match].flat();
  if (matches.some((m) => typeof m !== "string" || !m.trim())) {
    throw new Error(`meta/${name}.json has an invalid @match entry.`);
  }
  // Stable URL: always points at the newest universal GitHub release asset.
  const url = `${repoUrl}/releases/latest/download/${name}.user.js`;
  return renderHeader({ ...meta, updateURL: url, downloadURL: url });
}

const scripts = readdirSync(resolve(root, "src"), { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .sort();

if (scripts.length === 0) {
  throw new Error("No script directories found under src/");
}

mkdirSync(resolve(root, "dist"), { recursive: true });

for (const name of scripts) {
  const entryPath = resolve(root, `src/${name}/start.js`);
  const metaPath = resolve(root, `meta/${name}.json`);

  if (!existsSync(entryPath)) {
    throw new Error(`Missing entry point: src/${name}/start.js`);
  }
  if (!existsSync(metaPath)) {
    throw new Error(`Missing metadata header: meta/${name}.json`);
  }

  const meta = JSON.parse(readFileSync(metaPath, "utf8"));
  await esbuild.build({
    entryPoints: [entryPath],
    bundle: true,
    format: "iife",
    minify: false,
    charset: "utf8",
    target: "es2022",
    legalComments: "inline",
    banner: { js: buildHeader(name, meta) },
    outfile: resolve(root, `dist/${name}.user.js`),
  });
  console.log(`Built dist/${name}.user.js (v${meta.version})`);
}
