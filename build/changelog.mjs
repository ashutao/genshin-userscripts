// Universal release & changelog helper for genshin-userscripts.
//
// Release heading format in CHANGELOG.md:
//   ## v1.1.0                           (" - <title>" is optional)
//   ## v1.1.0 - Optional release title
//
// Script subheading format inside a release section:
//   ### GODQS @version - Fix Teams import   (" - <title>" is optional)
//   ### GTEQS @version
//
// - Script names are matched case-insensitively (GODQS -> meta/godqs.json).
// - "@version" is replaced with the live version from meta/<script>.json when
//   generating GitHub release notes. Past releases can use explicit versions
//   (e.g. "### GODQS 1.0.0") so historical entries stay frozen.
// - When generating release notes, "## New Contributors" (first-time only) and
//   "**Full Changelog**: ..." are appended from GitHub's generate-notes API.
//
// Commands:
//   check                                               validate CHANGELOG.md
//   tag                                                 print universal tag v<package.json version>
//   entry <tag> <title-file> <notes-file> [gh-notes]    write title and notes; exit 3 if missing
//   check-bumps <base-ref>                              validate version bumps and CHANGELOG entry
//   backfill                                            fetch older GitHub releases not in CHANGELOG.md
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const RELEASE_HEADING = /^## (v\d+\.\d+\.\d+)(?: - (.*))?$/;
const SCRIPT_HEADING = /^### ([A-Za-z0-9_-]+) (@version|\d+\.\d+\.\d+)(?: - (.*))?$/;
const SEMVER = /^\d+\.\d+\.\d+$/;

function readJson(path) {
  return JSON.parse(readFileSync(path, "utf8"));
}

function normalizeRepoUrl(repo) {
  if (process.env.GITHUB_REPOSITORY) {
    return `https://github.com/${process.env.GITHUB_REPOSITORY}`;
  }
  const raw = typeof repo === "string" ? repo : repo?.url;
  return raw ? raw.replace(/^git\+/, "").replace(/\.git$/, "").replace(/\/$/, "") : "";
}

export function scripts() {
  return readdirSync(resolve(root, "src"), { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .map((e) => e.name)
    .sort();
}

export function pkgAt(ref = null) {
  try {
    const text = ref
      ? execFileSync("git", ["show", `${ref}:package.json`], {
          cwd: root,
          encoding: "utf8",
          stdio: ["ignore", "pipe", "ignore"],
        })
      : readFileSync(resolve(root, "package.json"), "utf8");
    return JSON.parse(text);
  } catch {
    if (ref) return null;
    throw new Error("cannot read package.json");
  }
}

export function metaAt(name, ref = null) {
  const path = `meta/${name}.json`;
  try {
    const text = ref
      ? execFileSync("git", ["show", `${ref}:${path}`], {
          cwd: root,
          encoding: "utf8",
          stdio: ["ignore", "pipe", "ignore"],
        })
      : readFileSync(resolve(root, path), "utf8");
    return JSON.parse(text);
  } catch {
    if (ref) return null;
    throw new Error(`cannot read ${path}`);
  }
}

const newer = (a, b) => {
  const [x, y] = [a, b].map((v) => v.split(".").map(Number));
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i];
  return false;
};

const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim();

export function parseReleases(text) {
  const releases = [];
  let cur = null;
  let inFence = false;
  for (const line of text.split(/\r?\n/)) {
    if (/^```/.test(line.trim())) {
      inFence = !inFence;
      if (cur) cur.lines.push(line);
      continue;
    }
    if (!inFence && line.startsWith("## ")) {
      const m = line.trim().match(RELEASE_HEADING);
      cur = m ? { tag: m[1], title: (m[2] || "").trim(), lines: [] } : null;
      if (cur) releases.push(cur);
      continue;
    }
    if (cur) cur.lines.push(line);
  }
  return releases.map(({ lines, ...r }) => ({ ...r, body: lines.join("\n").trim() }));
}

export function resolveBody(body, known) {
  const knownLower = new Set(known.map((s) => s.toLowerCase()));
  return body
    .split(/\r?\n/)
    .map((line) => {
      const m = line.trim().match(SCRIPT_HEADING);
      if (!m) return line;
      const [, label, verToken, optTitle] = m;
      const scriptName = label.toLowerCase();
      if (!knownLower.has(scriptName)) return line;
      const ver = verToken === "@version" ? metaAt(scriptName).version : verToken;
      return `### ${label} ${ver}` + (optTitle?.trim() ? ` - ${optTitle.trim()}` : "");
    })
    .join("\n")
    .trim();
}

export function extractNewContributors(ghNotes) {
  if (!ghNotes) return "";
  const lines = ghNotes.split(/\r?\n/);
  const start = lines.findIndex((l) => /^##\s+New Contributors\s*$/i.test(l.trim()));
  if (start === -1) return "";
  const out = [];
  for (let i = start; i < lines.length; i++) {
    const line = lines[i];
    if (i > start && (/^##\s+/.test(line) || /^\*\*Full Changelog\*\*:/i.test(line.trim()))) break;
    out.push(line);
  }
  const block = out.join("\n").trim();
  // Require at least one bullet line so an empty heading is never emitted.
  return /^[\s]*[*-]\s+/m.test(block) ? block : "";
}

export function extractFullChangelog(ghNotes) {
  if (!ghNotes) return "";
  const line = ghNotes.split(/\r?\n/).find((l) => /^\*\*Full Changelog\*\*:/i.test(l.trim()));
  return line ? line.trim() : "";
}

// Pick the highest release tag strictly below `tag`, preferring tags reachable from HEAD
// so a patch on an older line does not compare against a newer line's release.
export function previousTag(tag) {
  const ver = String(tag || "").replace(/^v/, "");
  if (!SEMVER.test(ver)) return "";
  const candidates = (merged) => {
    try {
      return git("tag", ...(merged ? ["--merged", "HEAD"] : []), "--list", "v*", "--sort=-v:refname")
        .split("\n")
        .filter((t) => t && t !== tag && SEMVER.test(t.slice(1)) && newer(ver, t.slice(1)));
    } catch {
      return [];
    }
  };
  return candidates(true)[0] || candidates(false)[0] || "";
}

function buildCompareLine(tag) {
  try {
    const prev = previousTag(tag);
    const repoUrl = normalizeRepoUrl(pkgAt().repository);
    if (prev && repoUrl) {
      return `**Full Changelog**: ${repoUrl}/compare/${prev}...${tag}`;
    }
  } catch {
    // Ignore when git tags are unavailable.
  }
  return "";
}

export function checkChangelog(text, known) {
  const problems = [];
  const seenTags = new Set();
  const knownLower = new Set(known.map((s) => s.toLowerCase()));
  let inRelease = false;
  let inFence = false;

  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (/^```/.test(trimmed)) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    if (trimmed.startsWith("## ")) {
      inRelease = false;
      if (trimmed === "## Unreleased") continue;
      if (!/^## v?\d/.test(trimmed)) continue;
      const m = trimmed.match(RELEASE_HEADING);
      if (!m) {
        problems.push(`malformed release heading (expected "## v<x.y.z>" or "## v<x.y.z> - <title>"): ${line}`);
        continue;
      }
      if (seenTags.has(m[1])) problems.push(`duplicate release section for ${m[1]}`);
      seenTags.add(m[1]);
      inRelease = true;
      continue;
    }

    if (inRelease && trimmed.startsWith("### ")) {
      const m = trimmed.match(SCRIPT_HEADING);
      if (!m) {
        if (/^### \S+ (@version|v?\d)/.test(trimmed)) {
          problems.push(`malformed script heading (expected "### <SCRIPT> @version - <title>" or "### <SCRIPT> <x.y.z>"): ${line}`);
        }
        continue;
      }
      if (!knownLower.has(m[1].toLowerCase())) {
        problems.push(`unknown script "${m[1]}" in heading: ${line}`);
      }
    }
  }
  return problems;
}

function main() {
  const [cmd, ...args] = process.argv.slice(2);
  const changelogPath = resolve(root, "CHANGELOG.md");
  const text = () => readFileSync(changelogPath, "utf8");

  if (cmd === "check") {
    const problems = checkChangelog(text(), scripts());
    if (problems.length) {
      console.error(problems.map((p) => `CHANGELOG.md: ${p}`).join("\n"));
      process.exit(1);
    }
    console.log("CHANGELOG.md is valid.");
    return;
  }

  if (cmd === "tag") {
    const ver = String(pkgAt().version ?? "");
    if (!SEMVER.test(ver)) {
      console.error(`package.json needs "version" in x.y.z form (got "${ver}").`);
      process.exit(1);
    }
    console.log(`v${ver}`);
    return;
  }

  if (cmd === "prev-tag") {
    console.log(previousTag(args[0] || `v${pkgAt().version}`));
    return;
  }

  if (cmd === "entry") {
    const [tag, titleFile, notesFile, ghNotesFile] = args;
    const rel = parseReleases(text()).find((r) => r.tag === tag);
    if (!rel) process.exit(3);

    const title = rel.title ? `${rel.tag} - ${rel.title}` : rel.tag;
    let notes = resolveBody(rel.body, scripts());

    const ghNotes = ghNotesFile && existsSync(ghNotesFile) ? readFileSync(ghNotesFile, "utf8") : "";
    const newContrib = extractNewContributors(ghNotes);
    if (newContrib && !/^##\s+New Contributors\b/im.test(notes)) {
      notes += `\n\n${newContrib}`;
    }
    if (!/\*\*Full Changelog\*\*:/i.test(notes)) {
      const compareLine = extractFullChangelog(ghNotes) || buildCompareLine(tag);
      if (compareLine) notes += `\n\n${compareLine}`;
    }

    writeFileSync(titleFile, title);
    writeFileSync(notesFile, `${notes.trim()}\n`);
    return;
  }

  if (cmd === "check-bumps") {
    const [baseRef] = args;
    const problems = [];
    const curPkgVer = String(pkgAt().version ?? "");
    const basePkg = pkgAt(baseRef);
    const basePkgVer = basePkg?.version ? String(basePkg.version) : "";
    const pkgBumped = basePkgVer ? newer(curPkgVer, basePkgVer) : true;

    if (!SEMVER.test(curPkgVer)) {
      problems.push(`package.json version "${curPkgVer}" is not valid x.y.z semver.`);
    } else if (basePkgVer && curPkgVer !== basePkgVer && !pkgBumped) {
      problems.push(`package.json version went down from ${basePkgVer} to ${curPkgVer}.`);
    }

    const bumpedScripts = [];
    for (const name of scripts()) {
      const cur = String(metaAt(name).version ?? "");
      if (!SEMVER.test(cur)) {
        problems.push(`meta/${name}.json version "${cur}" is not valid x.y.z semver.`);
        continue;
      }
      const base = metaAt(name, baseRef);
      if (base && base.version === cur) {
        const changed = execFileSync("git", ["diff", "--name-only", baseRef, "--", `src/${name}`, `meta/${name}.json`], {
          cwd: root,
          encoding: "utf8",
        });
        if (changed.trim()) {
          console.log(`::warning::src/${name} or meta/${name}.json changed but its version is still ${cur}; users will not get this update.`);
        }
        continue;
      }
      if (base?.version && !newer(cur, base.version)) {
        problems.push(`${name} version went down from ${base.version} to ${cur}; installed scripts never downgrade.`);
        continue;
      }
      bumpedScripts.push(`${name} ${cur}`);
    }

    if (bumpedScripts.length && !pkgBumped) {
      problems.push(
        `Script version(s) changed (${bumpedScripts.join(", ")}) but package.json is still ${curPkgVer}. Bump package.json to trigger a universal release.`
      );
    }

    if (pkgBumped && basePkgVer) {
      const tag = `v${curPkgVer}`;
      const hasEntry = parseReleases(text()).some((r) => r.tag === tag);
      if (!hasEntry) {
        problems.push(`package.json bumped to ${curPkgVer} (was ${basePkgVer}) but CHANGELOG.md has no "## ${tag}" section.`);
      }
    }

    if (problems.length) {
      console.error(problems.join("\n"));
      process.exit(1);
    }
    console.log("Version changes are valid.");
    return;
  }

  if (cmd === "backfill") {
    const existing = new Set(parseReleases(text()).map((r) => r.tag));
    const raw = execFileSync(
      "gh",
      ["api", "repos/:owner/:repo/releases", "--paginate", "--jq", '.[] | {tag_name, name, body, published_at} | @json'],
      { cwd: root, encoding: "utf8" }
    ).trim();
    const lines = raw ? raw.split("\n").map((l) => JSON.parse(l)) : [];
    const missing = lines.filter((r) => r.tag_name && !existing.has(r.tag_name));
    if (!missing.length) {
      console.log("All GitHub releases are already in CHANGELOG.md.");
      return;
    }
    for (const r of missing) {
      const escapedTag = r.tag_name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const cleanTitle = (r.name || "").replace(new RegExp(`^${escapedTag}\\s*-?\\s*`), "").trim();
      console.log(`## ${r.tag_name}${cleanTitle ? ` - ${cleanTitle}` : ""}\n`);
      console.log((r.body || "").trim() + "\n");
    }
    return;
  }

  console.error(
    "usage: node build/changelog.mjs check | tag | prev-tag [tag] | entry <tag> <title-file> <notes-file> [gh-notes-file] | check-bumps <base-ref> | backfill"
  );
  process.exit(2);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
