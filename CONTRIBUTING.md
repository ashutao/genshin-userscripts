# Contributing

Thanks for contributing to `genshin-userscripts`!

## Setup

1. Install Node.js 22+.
2. Run `npm ci` once to install dependencies (`esbuild`).

## Making Changes

- Edit source files in `src/<name>/` and header metadata in `meta/<name>.json`.
- **Do not commit `dist/`.** It is git-ignored and built automatically during CI and releases. Run `npm run build` locally to verify your changes compile.
- Keep `meta/<name>.json` valid (`name`, `namespace`, `version`, `match`). Do **not** add `updateURL` or `downloadURL`; `build/build.mjs` generates them from `package.json`.
- Do not change an existing script's `namespace`, because Violentmonkey uses it to identify existing installs.

## Adding a New Script

1. Create `src/<name>/start.js`.
2. Create `meta/<name>.json` with the required header fields (including `version`).
3. Run `npm run build` (no changes to `build/build.mjs` are needed).

## Versioning & Releases

Releases use universal repo tags (`v1.0.0`, `v1.1.0`, ...) tracked in `package.json`.

- **Repo/workflow-only fixes:** Leave versions unchanged—no GitHub release is created.
- **Script updates:**
  1. Bump `version` in each changed script's `meta/<name>.json` (so Violentmonkey delivers the update).
  2. Bump `version` in `package.json` to set the next universal release tag (e.g. `1.1.0` -> `v1.1.0`).
  3. Add a section to `CHANGELOG.md` using `@version` so the script version stays synced with `meta/`:

     ```markdown
     ## v1.1.0

     ### GODQS @version - Short title (optional)
     Description of what changed.
     ```

  4. Run `npm run check:changelog` to validate `CHANGELOG.md`.
- Once merged to `main`, the `release` workflow creates the `v<version>` GitHub release with all built `dist/*.user.js` attached, resolves `@version`, appends `## New Contributors` (first-time contributors only), and adds the `**Full Changelog**` compare link.

## Pull Requests

- CI (`Check`) runs `npm run build`, verifies syntax with `node --check dist/*.user.js`, validates `CHANGELOG.md`, and checks version bumps against the base branch.
- Please keep PRs focused and fill out the PR checklist.
