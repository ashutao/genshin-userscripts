# Genshin Userscripts (Violentmonkey)
A collection of Violentmonkey userscripts for Genshin-related websites.

| Script | Install |
|---|---|
| **[Genshin Optimizer](https://frzyc.github.io/genshin-optimizer/) + [Teyvat.me](https://teyvat.me/) Sync** | **[Install](https://github.com/ashutao/genshin-userscripts/releases/latest/download/godqs.user.js)** |
| **[Genshin True Exploration](https://genshinexploration.com/) Quick Sync** | **[Install](https://github.com/ashutao/genshin-userscripts/releases/latest/download/gteqs.user.js)** |

## Install
1. Install [Violentmonkey](https://violentmonkey.github.io/) (Tampermonkey also works).
2. Open an Install link above and confirm.
3. Updates are handled automatically by your userscript manager.

## Genshin Optimizer Database Quick Sync

Brings responsive UI tweaks to [Genshin Optimizer](https://frzyc.github.io/genshin-optimizer/) across desktop and mobile browsers, plus sync from your [Teyvat.me](https://teyvat.me/) account.

- **Account sync:** load your characters, weapons and artifacts from Teyvat.me into Genshin Optimizer's Database > Upload dialog.
- **Sync Teams:** a separate flow on the Teams page (Sync Teams > Refresh API > Import Selected).
- **Status pill:** a dot in the top bar shows whether an API token is saved (green) or not (amber). It does not show live sync status or errors. Turning it off removes status indicator access from the top bar, bottom nav bar, Nav bar style list, and popover (fallback mode is unchanged).
- **Updated UI:** on mobile, restyles the character and team tabs and hides the large character picture. Turn it off to keep the original look. The settings page and Sync Teams are not affected.
- **Fallback mode:** removes every UI change this script makes and shows one floating menu (Status, API, Teams, Account). It turns on automatically if the site layout is not recognised.
- **Bottom nav bar:** optional hide-on-scroll and an optional hidden title bar.

**Setup:** create a read-only token on Teyvat.me, then paste it under **`Genshin Optimizer > Settings > Genshin Optimizer Database Quick Sync > API`**.

**Privacy:** the token is stored by Violentmonkey and is sent only to `teyvat.me`. It is never part of the script source.

<details>
  <summary>Click to view screenshots</summary>
  <br>
  <table>
    <tr>
      <th align="center">Overview</th>
      <th align="center">Database</th>
    </tr>
    <tr>
      <td align="center" valign="top"><img width="260" alt="overview" src="https://github.com/user-attachments/assets/8ab37acd-861e-4ba4-a039-704a3d369a5c" /></td>
      <td align="center" valign="top"><img width="260" alt="db" src="https://github.com/user-attachments/assets/5840d595-e880-4891-906a-cd955394ddd3" /></td>
    </tr>
    <tr>
      <th align="center">Upload</th>
      <th align="center">Sync Teams</th>
    </tr>
    <tr>
      <td align="center" valign="top"><img width="260" alt="upload" src="https://github.com/user-attachments/assets/51373afe-1ce0-4a31-a527-2582348fdcc9" /></td>
      <td align="center" valign="top"><img width="260" alt="sync-teams" src="https://github.com/user-attachments/assets/e7bc5f3c-ce2b-41d2-8c7a-240741e2de28" /></td>
    </tr>
    <tr>
      <th align="center">Nav Style</th>
      <th align="center">API</th>
    </tr>
    <tr>
      <td align="center" valign="top"><img width="260" alt="nav-style" src="https://github.com/user-attachments/assets/a9e70d95-dd98-410b-93df-0a896f513ba1" /></td>
      <td align="center" valign="top"><img width="260" alt="api" src="https://github.com/user-attachments/assets/1ce325ba-8c08-4cf3-98c8-a7b64cbe8fbd" /></td>
    </tr>
  </table>
</details>

## Genshin True Exploration Quick Sync

Brings responsive UI tweaks to [Genshin True Exploration](https://genshinexploration.com/) across desktop and mobile browsers, plus a quick sync button that loads your HoYoLAB exploration progress or any public UID.

- **Profile banner:** shows the avatar, name, AR and UID · server, and links to your Enka.Network profile.
- **Live UID preview:** type a public UID in the refresh menu to see its profile before loading.
- **Floating dock:** refresh, scroll-to-top and a collapse handle.
- **Fallback mode:** removes the UI changes and keeps only a floating refresh dock. It turns on automatically if the site layout is not recognised.
- **Info icons:** every toggle has an (i) icon that explains it.

**Privacy:**
- Your HoYoLAB exploration data is requested from HoYoLAB directly from your browser, using your existing HoYoLAB login.
- Public UID lookups and the profile banner send that UID to [Enka.Network](https://enka.network/) to get the name, signature, AR and avatar.
- Avatar and icon lists are loaded from `raw.githubusercontent.com` (EnkaNetwork/API-docs) and cached in your browser.
- Nothing else is sent to any other server.

<details>
  <summary>Click to view screenshots</summary>
  <br>
  <table>
    <tr>
      <th align="center">Exploration</th>
      <th align="center">Totals</th>
    </tr>
    <tr>
      <td align="center" valign="top"><img width="260" alt="exploration" src="https://github.com/user-attachments/assets/1e8ddde6-ef8a-4ea0-b5a6-3446ce9db125" /></td>
      <td align="center" valign="top"><img width="260" alt="totals" src="https://github.com/user-attachments/assets/337a73b3-f4e5-415f-b230-35a6ee2211da" /></td>
    </tr>
    <tr>
      <th align="center" colspan="2">Preview</th>
    </tr>
    <tr>
      <td align="center" valign="top" colspan="2"><img width="260" alt="preview" src="https://github.com/user-attachments/assets/b692588a-1ac4-431e-9ca4-3218cf975390" /></td>
    </tr>
  </table>
</details>

## Development
`godqs` = Genshin Optimizer Database Quick Sync. `gteqs` = Genshin True Exploration Quick Sync.

Each script is a folder in `src/` with a `start.js`, and a header file in `meta/` with the same name.

| Script | Source | Header |
|---|---|---|
| Genshin Optimizer Database Quick Sync | `src/godqs/` | `meta/godqs.json` |
| Genshin True Exploration Quick Sync | `src/gteqs/` | `meta/gteqs.json` |

1. Run `npm ci` once.
2. Edit `src/` or `meta/`.
3. Run `npm run build` to verify the build. Output goes to `dist/`, which is git-ignored and not committed.
4. Run `npm run check:changelog` to validate `CHANGELOG.md`.

- **New feature:** add a module to the script's folder and `import` it.
- **New script:** add `src/<name>/start.js` and `meta/<name>.json` (including `version`). No build changes are needed.
- **New toggle:** give it an (i) info icon with its description.
- **Version & URLs:** set `version` in `meta/<script>.json`. `updateURL` and `downloadURL` are generated from `package.json`; do not put them in `meta/`.

See [CONTRIBUTING.md](CONTRIBUTING.md) for the full contributor guide and PR checklist.

## Releasing
Releases use universal tags (`v1.0.0`, `v1.1.0`, ...) tracked in `package.json`.

1. Raise `version` in each changed script's `meta/<script>.json`. Users only receive the update if this goes up.
2. Raise `version` in `package.json` (e.g. `1.1.0` -> creates tag `v1.1.0`).
3. Add a section to `CHANGELOG.md`:
   ```markdown
   ## v1.1.0

   ### GODQS @version - Fix Teams import
   Description of what changed.
   ```
   The ` - <title>` part is optional. `@version` is replaced with the version from `meta/<script>.json` automatically during release.
4. Merge to `main`. GitHub Actions creates the `v<version>` release with all built `dist/*.user.js` attached, appends `## New Contributors` (first-time contributors only), and adds the `**Full Changelog**` compare link.

Rules:
- A pull request that bumps a script version without bumping `package.json` or adding a matching `CHANGELOG.md` section fails the Check workflow.
- Downgrading any script or `package.json` version fails the Check workflow.
- Repo/docs-only changes need no version bump and create no release.

## License
MIT

> Unofficial userscripts. Not affiliated with Genshin Optimizer, Teyvat.me, genshinexploration.com, HoYoverse or Enka.Network.
