import { FALLBACK_KEY, isManualFallback, readStore, writeStore } from './saved-settings.js';
import { LITE_CSS } from './styles.js';
import { toast } from './page-helpers.js';
import { fetchTmGood } from './teyvat-connection.js';
import { importGoodIntoModal } from './account-upload.js';
import { state } from './state.js';
import { openApiSettingsModal, openModal, openTeamsSyncModal } from './popups.js';
import { getDbSavedAccount, lastClickedDbName, restoreAdoptedButtons } from './sync-buttons.js';
import { openDotPopover } from './top-bar.js';
import { applyPrefs } from './apply-settings.js';
import { schedule } from './page-updates.js';

/* ---------------- fallback mode: independent floating menu ---------------- */
export const setFallback = (on) => {
  writeStore(FALLBACK_KEY, Boolean(on));
  location.reload();
};

// One toggle row with the compact (i) description (same look as the settings sync card)
const makeInfoToggleRow = (label, desc, checked, onChange) => {
  const wrap = document.createElement("div");
  wrap.className = "gl-ctrl-toggles";
  const row = document.createElement("label");
  row.className = "gl-ctrl-row";
  const txt = document.createElement("span");
  txt.textContent = label;
  const info = document.createElement("span");
  info.className = "gl-ctrl-info";
  info.textContent = "i";
  info.setAttribute("role", "button");
  info.setAttribute("tabindex", "0");
  info.setAttribute("aria-label", "About " + label);
  info.title = desc;
  const tip = document.createElement("div");
  tip.className = "gl-ctrl-tip";
  tip.textContent = desc;
  const toggleTip = (e) => {
    e.preventDefault();
    e.stopPropagation();
    tip.classList.toggle("is-open");
  };
  info.addEventListener("click", toggleTip);
  info.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") toggleTip(e); });
  txt.appendChild(info);
  const sw = document.createElement("input");
  sw.type = "checkbox";
  sw.className = "gl-ctrl-sw";
  sw.checked = checked;
  sw.addEventListener("change", () => onChange(sw.checked));
  row.append(txt, sw, tip);
  wrap.appendChild(row);
  return wrap;
};
export const buildFallbackRow = () =>
  makeInfoToggleRow(
    "Fallback mode",
    "Removes every UI change this script makes to Genshin Optimizer and shows only an independent floating menu (Status, API, Teams, Account). Reloads the page.",
    isManualFallback(),
    (on) => setFallback(on)
  );

export let fbShadow = null;
export const getFbRoot = () => {
  if (fbShadow) return fbShadow;
  let host = document.getElementById("gl-fb-host");
  if (!host) {
    host = document.createElement("div");
    host.id = "gl-fb-host";
    host.style.cssText = "all:initial;position:fixed;top:0;left:0;width:0;height:0;z-index:2147483647;";
    (document.body || document.documentElement).appendChild(host);
  }
  fbShadow = host.shadowRoot || host.attachShadow({ mode: "open" });
  const st = document.createElement("style");
  st.textContent =
    ":host{all:initial;font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;font-size:14px;line-height:1.4;color:#e2e8f0;}\n" +
    LITE_CSS.replace(":root {", ":host {");
  fbShadow.appendChild(st);
  return fbShadow;
};

// Removes everything this script injected into the site (used when fallback kicks in after the UI already started)
const removeInjectedUi = () => {
  restoreAdoptedButtons();
  ["gl-nav", "gl-sync-pill", "gl-help-card", "gl-tm-db-status", "gl-tm-teams-btn", "gl-tm-upload-bar", "gl-tm-action-block", "gl-tm-backdrop", "gl-color-overlay", "gl-dot-overlay"].forEach((id) => {
    const n = document.getElementById(id);
    if (n) n.remove();
  });
  const fbDotOv = fbShadow && fbShadow.getElementById("gl-dot-overlay");
  if (fbDotOv) fbDotOv.remove();
  document.querySelectorAll(".gl-s-caret").forEach((el) => el.remove());
  document.querySelectorAll('[data-gl-s-collapsed="1"]').forEach((card) => {
    Array.from(card.children).forEach((el) => {
      if (el.getAttribute("data-gl-s-head") !== "1" && el.style.display === "none") {
        el.style.display = "";
      }
    });
  });
  document
    .querySelectorAll("[data-gl-s],[data-gl-c-init],[data-gl-s-head],[data-gl-s-collapsed],[data-gl-topbar-spacer],[data-gl-upd]")
    .forEach((n) => ["data-gl-s", "data-gl-c-init", "data-gl-s-head", "data-gl-s-collapsed", "data-gl-topbar-spacer", "data-gl-upd"].forEach((a) => n.removeAttribute(a)));
};

// Fills GO's own open "Database Upload" dialog with your Teyvat.me data (no changes to the dialog's layout).
const findUploadDialog = () =>
  Array.from(document.querySelectorAll(".MuiDialog-root, .MuiModal-root")).find((m) => {
    if (m.getAttribute("aria-hidden") === "true" || m.closest("#gl-tm-backdrop")) return false;
    const t = (m.textContent || "").toLowerCase();
    return (
      t.includes("database upload") ||
      t.includes("load your json file") ||
      t.includes("update database") ||
      t.includes("or paste your data below") ||
      (m.querySelector('input[type="file"]') && m.querySelector("textarea"))
    );
  });

const runFallbackUploadSync = async (modal, accountId) => {
  try {
    toast("Fetching from teyvat.me...", 2000);
    const { good, accountId: usedId } = await fetchTmGood({ accountId: accountId || null });
    const mode = await importGoodIntoModal(modal, good, usedId);
    toast(mode === "clipboard" ? "Copied GOOD JSON - paste into the box" : "Synced via " + mode, 2600);
  } catch (err) {
    toast((err && err.message) || "Teyvat.me sync failed", 3000);
  }
};

// With several linked accounts a short picker asks which one to load; with one (or none) it just syncs.
const fallbackUploadSync = () => {
  if (!state.tmConfig.token) {
    openApiSettingsModal();
    return;
  }
  const modal = findUploadDialog();
  if (!modal) {
    toast("Open Settings > Database > Upload first", 2800);
    return;
  }
  const accounts = Array.isArray(state.tmConfig.accounts) ? state.tmConfig.accounts : [];
  if (accounts.length <= 1) {
    const only = accounts[0] ? accounts[0].id : getDbSavedAccount(String(lastClickedDbName || "default").trim()) || state.tmConfig.accountId;
    runFallbackUploadSync(modal, only);
    return;
  }
  const note = document.createElement("p");
  note.className = "gl-tm-note";
  note.textContent = "Choose the Teyvat.me account to load into the open Upload dialog.";
  const btns = accounts.map((a) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "gl-tm-btn";
    b.style.cssText = "width:100%;margin-bottom:8px;";
    b.textContent =
      (a.name || "Account #" + a.id) + (a.uid ? " · UID " + a.uid : "") + (String(a.id) === String(state.tmConfig.accountId) ? " (default)" : "");
    b.addEventListener("click", () => {
      picker.close();
      const stillOpen = findUploadDialog();
      if (!stillOpen) toast("The Upload dialog was closed", 2600);
      else runFallbackUploadSync(stillOpen, a.id);
    });
    return b;
  });
  const picker = openModal({ title: "Sync which account?", bodyNodes: [note, ...btns] });
};

const FB_COLLAPSED_KEY = "goLiteFbCollapsed";
const FB_ICONS = {
  key: '<circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6"/><path d="m15.5 7.5 3 3L22 7l-3-3"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>',
  power: '<path d="M12 2v10"/><path d="M18.4 6.6a9 9 0 1 1-12.77.04"/>',
  right: '<polyline points="9 18 15 12 9 6"/>',
  left: '<polyline points="15 18 9 12 15 6"/>',
};
const fbIcon = (name) =>
  '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  FB_ICONS[name] +
  "</svg>";

const applyFbCollapsed = (dock, collapsed) => {
  dock.dataset.collapsed = collapsed ? "1" : "0";
  const h = dock.querySelector(".gl-fb-handle");
  if (!h) return;
  h.innerHTML = fbIcon(collapsed ? "left" : "right");
  h.title = collapsed ? "Show menu" : "Hide menu";
  h.setAttribute("aria-label", h.title);
};

// Bottom-centre dock like the GTE one: icons on mobile, larger with labels on desktop, "<" / ">" handle to tuck it away.
export const ensureFallbackMenu = () => {
  const root = getFbRoot();
  let dock = root.getElementById("gl-fb-dock");
  if (!dock) {
    dock = document.createElement("div");
    dock.id = "gl-fb-dock";
    const mk = (icon, label, title, fn) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "gl-fb-btn";
      b.title = title;
      b.setAttribute("aria-label", title);
      b.innerHTML = fbIcon(icon) + '<span class="gl-fb-lbl">' + label + "</span>";
      b.addEventListener("click", () => fn());
      return b;
    };
    const status = document.createElement("button");
    status.type = "button";
    status.className = "gl-fb-btn gl-fb-status";
    status.title = "Teyvat.me status";
    status.setAttribute("aria-label", "Teyvat.me status");
    status.innerHTML = '<span class="gl-tm-dot"></span><span class="gl-fb-lbl">Status</span>';
    status.addEventListener("click", () => {
      if (!state.tmConfig.token) openApiSettingsModal();
      else openDotPopover(status);
    });
    const handle = document.createElement("button");
    handle.type = "button";
    handle.className = "gl-fb-handle";
    handle.addEventListener("click", () => {
      const next = dock.dataset.collapsed !== "1";
      writeStore(FB_COLLAPSED_KEY, next);
      applyFbCollapsed(dock, next);
    });
    dock.append(
      status,
      mk("key", "API", "API settings", () => openApiSettingsModal()),
      mk("users", "Teams", "Sync Teams", () => openTeamsSyncModal()),
      mk("upload", "Account", "Sync account into the open Upload dialog", () => fallbackUploadSync()),
      mk("power", isManualFallback() ? "Fallback off" : "Retry", isManualFallback() ? "Turn off fallback mode" : "Retry full UI (reload)", () => setFallback(false)),
      handle
    );
    root.appendChild(dock);
    applyFbCollapsed(dock, readStore(FB_COLLAPSED_KEY, false) === true);
  }
  const dot = dock.querySelector(".gl-tm-dot");
  if (dot) dot.classList.toggle("is-ready", Boolean(state.tmConfig.token));
};

// Auto-fallback: if the site's key MUI elements never show up, our layout hooks have nothing to attach to.
export const startHealthCheck = () => {
  if (isManualFallback()) return;
  const t0 = Date.now();
  const timer = setInterval(() => {
    if (document.querySelector(".MuiAppBar-root") && document.querySelector(".MuiButton-root, .MuiCard-root, .MuiPaper-root")) {
      clearInterval(timer);
      return;
    }
    if (Date.now() - t0 < 20000) return;
    clearInterval(timer);
    const rootEl = document.getElementById("root");
    if (!rootEl || rootEl.children.length === 0) return; // app did not render at all: nothing to fall back from
    state.autoFallback = true;
    removeInjectedUi();
    applyPrefs();
    schedule();
    toast("Site layout not recognised: fallback mode (basic features only). Reload to retry.", 5000);
  }, 500);
};
