// ==UserScript==
// @name         Genshin Optimizer Database Quick Sync (GODQS)
// @namespace    godqs
// @author       ashutao
// @license      MIT
// @homepageURL  https://github.com/ashutao/genshin-userscripts
// @supportURL   https://github.com/ashutao/genshin-userscripts/issues
// @updateURL    https://raw.githubusercontent.com/ashutao/genshin-userscripts/main/dist/godqs.user.js
// @downloadURL  https://raw.githubusercontent.com/ashutao/genshin-userscripts/main/dist/godqs.user.js
// @version      1.0.0
// @description  Adaptive desktop & mobile UI for Genshin Optimizer with Teyvat.me API sync (status pill, per-DB account sync, Teams sync, collapsible floating nav bar, and hide-on-scroll). Updated UI toggle for the page restyles (tabs, character art) and a fallback mode with an independent floating menu.
// @match        https://frzyc.github.io/genshin-optimizer/*
// @run-at       document-start
// @noframes
// @grant        GM_addStyle
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_deleteValue
// @grant        GM_setClipboard
// @grant        GM_xmlhttpRequest
// @grant        GM_registerMenuCommand
// @connect      teyvat.me
// ==/UserScript==

(() => {
  // src/godqs/state.js
  var state = {
    autoFallback: false,
    tmConfig: void 0,
    tmCache: void 0,
    lastPointerAt: 0,
    lastPointerTarget: null
  };

  // src/godqs/saved-settings.js
  var TEYVAT_API_BASE = "https://teyvat.me/api/v1";
  var PREFS_KEY = "goLitePrefs";
  var TM_KEY = "goLiteTeyvatConfig";
  var TM_CACHE_KEY = "goLiteTeyvatCache";
  var readStore = (key, fallback) => {
    try {
      if (typeof GM_getValue === "function") {
        const v = GM_getValue(key, null);
        return v !== null && v !== void 0 ? v : fallback;
      }
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_) {
      return fallback;
    }
  };
  var writeStore = (key, value) => {
    try {
      if (typeof GM_setValue === "function") GM_setValue(key, value);
      else localStorage.setItem(key, JSON.stringify(value));
    } catch (_) {
    }
  };
  var clearStore = (key) => {
    try {
      if (typeof GM_deleteValue === "function") GM_deleteValue(key);
      else localStorage.removeItem(key);
    } catch (_) {
    }
  };
  var DEFAULT_NAV_ORDER = ["characters", "artifacts", "teams", "weapons", "settings", "status"];
  var DEFAULTS = { enabled: true, nav: true, autoHideNav: true, navCollapsed: false, hideArt: true, noKeyboard: true, navPos: "bottom", navSize: "normal", navAccent: "", navBg: "", navOrder: DEFAULT_NAV_ORDER, navHidden: ["status"], hideTopBar: false, updatedUi: true, showPill: true, collapsed: { silly: false, storage: false, help: true } };
  var prefs = { ...DEFAULTS, ...readStore(PREFS_KEY, {}) || {} };
  prefs.enabled = true;
  var savePrefs = () => writeStore(PREFS_KEY, prefs);
  var FALLBACK_KEY = "goLiteFallback";
  var isManualFallback = () => readStore(FALLBACK_KEY, false) === true;
  var isFallback = () => isManualFallback() || state.autoFallback;
  var loadTmConfig = () => {
    const cfg = readStore(TM_KEY, {}) || {};
    return {
      token: typeof cfg.token === "string" ? cfg.token.trim() : "",
      accountId: cfg.accountId ? String(cfg.accountId).trim() : "",
      accounts: Array.isArray(cfg.accounts) ? cfg.accounts : [],
      dbAccounts: cfg.dbAccounts && typeof cfg.dbAccounts === "object" ? cfg.dbAccounts : {}
    };
  };
  state.tmConfig = loadTmConfig();
  var saveTmConfig = () => writeStore(TM_KEY, state.tmConfig);
  var TM_CACHE_MAX = 3;
  var loadTmCache = () => {
    const c = readStore(TM_CACHE_KEY, {}) || {};
    return { byAccount: c.byAccount && typeof c.byAccount === "object" ? c.byAccount : {} };
  };
  state.tmCache = loadTmCache();
  var saveTmCache = () => {
    const ids = Object.keys(state.tmCache.byAccount);
    if (ids.length > TM_CACHE_MAX) {
      const ts = (id) => String(state.tmCache.byAccount[id] && state.tmCache.byAccount[id].fetchedAt || "");
      ids.sort((a, b) => ts(b).localeCompare(ts(a)));
      ids.slice(TM_CACHE_MAX).forEach((id) => delete state.tmCache.byAccount[id]);
    }
    writeStore(TM_CACHE_KEY, state.tmCache);
  };
  var commitTmCreds = (token, accountId) => {
    if (token !== state.tmConfig.token) {
      state.tmConfig.accounts = [];
      state.tmConfig.dbAccounts = {};
      state.tmCache = { byAccount: {} };
      clearStore(TM_CACHE_KEY);
    }
    state.tmConfig.token = token;
    state.tmConfig.accountId = accountId;
    saveTmConfig();
  };

  // src/godqs/page-helpers.js
  var setAttr = (n, v) => {
    if (document.documentElement.getAttribute(n) !== v) document.documentElement.setAttribute(n, v);
  };
  var toast = (msg, duration = 1800) => {
    let t = document.getElementById("gl-toast");
    if (!t) {
      t = document.createElement("div");
      t.id = "gl-toast";
      t.style.cssText = "position:fixed;left:50%;bottom:74px;transform:translateX(-50%);z-index:2147483000;background:#0f172a;color:#e2e8f0;border:1px solid rgba(56,189,248,0.65);border-radius:8px;padding:7px 14px;font:600 12.5px/1.2 system-ui,-apple-system,sans-serif;pointer-events:none;opacity:0;transition:opacity .15s;max-width:min(92vw,440px);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-align:center;box-shadow:0 6px 18px rgba(0,0,0,0.45)";
      (document.body || document.documentElement).appendChild(t);
    }
    t.textContent = msg;
    t.style.opacity = "1";
    clearTimeout(t._h);
    t._h = setTimeout(() => t.style.opacity = "0", duration);
  };
  var getRoute = () => {
    const path = window.location.hash.replace(/^#/, "").split("?")[0].toLowerCase();
    const parts = path.split("/").filter(Boolean);
    const head = parts[0] || "";
    if (head === "teams") return parts.length >= 2 ? "team-detail" : "teams";
    if (["characters", "artifacts", "weapons"].includes(head)) return head;
    if (head === "setting" || head === "settings") return "settings";
    return "home";
  };
  var setReactTextareaValue = (el, val) => {
    const proto = window.HTMLTextAreaElement.prototype;
    const setter = Object.getOwnPropertyDescriptor(proto, "value")?.set;
    if (setter) setter.call(el, val);
    else el.value = val;
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
  };
  var sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  var waitFor = async (fn, ms = 2500, step = 50) => {
    const t0 = Date.now();
    for (; ; ) {
      const v = fn();
      if (v) return v;
      if (Date.now() - t0 >= ms) return null;
      await sleep(step);
    }
  };
  var closeMuiModal = (modal) => {
    const bd = modal.querySelector(".MuiBackdrop-root");
    if (bd) bd.click();
    const esc = () => (modal.querySelector('[role="dialog"]') || modal).dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true })
    );
    if (!bd) esc();
    else setTimeout(() => {
      if (modal.isConnected) esc();
    }, 350);
  };

  // src/godqs/style-buttons-and-popups.js
  var BUTTON_AND_POPUP_CSS = `/* =========================================================================
   Genshin Optimizer Database Quick Sync
   ========================================================================= */

:root {
  --gl-accent: #4a90e2;
  --gl-nav-h: 54px;
  --gl-tm-bg: #0f172a;
  --gl-tm-surface: #1e293b;
  --gl-tm-border: rgba(148, 163, 184, 0.25);
  --gl-tm-text: #e2e8f0;
  --gl-tm-muted: #94a3b8;
  --gl-tm-ok: #22c55e;
  --gl-tm-warn: #f59e0b;
  --gl-tm-err: #ef4444;
}

#gl-nav {
  display: none;
}
/* ---------------- Teyvat.me injected controls ---------------- */
.gl-tm-btn {
  appearance: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 6px 12px;
  border-radius: 6px;
  border: 1px solid rgba(56, 189, 248, 0.5);
  background: rgba(56, 189, 248, 0.14);
  color: #e0f2fe;
  font: 600 13px/1.2 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  cursor: pointer;
  white-space: nowrap;
  touch-action: manipulation;
  transition: background 120ms ease, border-color 120ms ease, opacity 120ms ease;
}

.gl-tm-btn:hover {
  background: rgba(56, 189, 248, 0.24);
  border-color: rgba(56, 189, 248, 0.8);
}

.gl-tm-btn:disabled {
  opacity: 0.55;
  cursor: wait;
}

.gl-tm-btn.is-primary {
  background: #0284c7;
  border-color: #38bdf8;
  color: #ffffff;
}

.gl-tm-btn.is-primary:hover {
  background: #0369a1;
}

.gl-tm-btn.is-danger {
  background: rgba(239, 68, 68, 0.14);
  border-color: rgba(239, 68, 68, 0.55);
  color: #fecaca;
}

.gl-tm-btn.is-danger:hover {
  background: rgba(239, 68, 68, 0.26);
}

.gl-tm-btn.is-ghost {
  background: rgba(148, 163, 184, 0.1);
  border-color: rgba(148, 163, 184, 0.35);
  color: #e2e8f0;
}

.gl-tm-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--gl-tm-warn);
  flex-shrink: 0;
}

.gl-tm-dot.is-ready {
  background: var(--gl-tm-ok);
  box-shadow: 0 0 6px rgba(34, 197, 94, 0.7);
}

[data-gl-s="db-section"] > .MuiCardHeader-root {
  padding: 10px 10px !important;
  box-sizing: border-box !important;
}
[data-gl-s="db-hdr"] {
  display: grid !important;
  grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
  align-items: stretch !important;
  gap: 0 !important;
  width: 100% !important;
  max-width: 100% !important;
  margin: 0 !important;
  padding: 0 !important;
  border-radius: 10px 10px 0 0 !important;
  background: rgba(15, 23, 42, 0.55) !important;
  border: 1px solid rgba(148, 163, 184, 0.22) !important;
  border-bottom: 0 !important;
  overflow: hidden !important;
  box-sizing: border-box !important;
}
[data-gl-s="db-hdr"] > :first-child {
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
  padding: 6px 10px !important;
  margin: 0 !important;
  min-width: 0 !important;
  white-space: nowrap !important;
  overflow: hidden !important;
  text-overflow: ellipsis !important;
  box-sizing: border-box !important;
}
.gl-tm-db-status {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 6px 10px;
  border-left: 1px solid rgba(148, 163, 184, 0.24);
  font-family: inherit;
  font-size: inherit;
  font-weight: inherit;
  line-height: inherit;
  color: rgba(255, 255, 255, 0.72);
  white-space: nowrap;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  box-sizing: border-box;
}
.gl-tm-db-status.is-ready {
  color: #86efac;
}

.gl-tm-upload-bar {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 8px;
  margin: 10px 0 10px;
  padding: 10px 12px;
  border-radius: 8px;
  background: rgba(15, 23, 42, 0.8);
  border: 1px solid rgba(56, 189, 248, 0.32);
}

.gl-tm-upload-meta {
  font: 400 12px/1.35 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  color: var(--gl-tm-muted);
  min-width: 0;
  flex: 1 1 160px;
}

.gl-tm-teams-btn {
  flex: 1 1 120px;
  min-height: 36px;
  font-size: 13px;
}

/* ---------------- Teyvat.me modals ---------------- */
.gl-tm-backdrop {
  position: fixed;
  inset: 0;
  z-index: 2147482000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  background: rgba(2, 6, 23, 0.76);
  backdrop-filter: blur(4px);
  box-sizing: border-box;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
}

.gl-tm-modal {
  width: 100%;
  max-width: 460px;
  max-height: calc(100vh - 32px);
  max-height: calc(100dvh - 32px);
  display: flex;
  flex-direction: column;
  background: var(--gl-tm-bg);
  color: var(--gl-tm-text);
  border: 1px solid var(--gl-tm-border);
  border-radius: 12px;
  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.55);
  overflow: hidden;
}

.gl-tm-modal-hdr {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 13px 16px;
  background: var(--gl-tm-surface);
  border-bottom: 1px solid var(--gl-tm-border);
}

.gl-tm-modal-title {
  font-size: 15px;
  font-weight: 700;
  margin: 0;
  color: #f8fafc;
}

.gl-tm-close {
  appearance: none;
  background: transparent;
  border: none;
  color: var(--gl-tm-muted);
  font-size: 20px;
  line-height: 1;
  padding: 4px 8px;
  cursor: pointer;
  border-radius: 6px;
}

.gl-tm-close:hover {
  color: #fff;
  background: rgba(255, 255, 255, 0.08);
}

.gl-tm-modal-body {
  padding: 14px 16px;
  overflow-y: auto;
  overscroll-behavior: contain;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.gl-tm-field {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.gl-tm-label {
  font-size: 12px;
  font-weight: 600;
  color: #cbd5e1;
}

.gl-tm-row {
  display: flex;
  gap: 6px;
  align-items: center;
  flex-wrap: wrap;
}

.gl-tm-input,
.gl-tm-select {
  width: 100%;
  min-width: 0;
  box-sizing: border-box;
  padding: 8px 10px;
  border-radius: 7px;
  border: 1px solid var(--gl-tm-border);
  background: #020617;
  color: #f1f5f9;
  font: 400 13px/1.35 ui-monospace, SFMono-Regular, Menlo, monospace;
}


.gl-tm-input:focus,
.gl-tm-select:focus {
  outline: none;
  border-color: var(--gl-accent);
  box-shadow: 0 0 0 2px rgba(56, 189, 248, 0.2);
}

.gl-tm-note {
  font-size: 12px;
  line-height: 1.45;
  color: var(--gl-tm-muted);
  margin: 0;
}

.gl-tm-status {
  padding: 8px 10px;
  border-radius: 7px;
  font-size: 12px;
  line-height: 1.4;
  border: 1px solid rgba(148, 163, 184, 0.25);
  background: rgba(30, 41, 59, 0.7);
  color: #e2e8f0;
  white-space: pre-wrap;
}

.gl-tm-status.is-ok {
  border-color: rgba(34, 197, 94, 0.5);
  background: rgba(34, 197, 94, 0.12);
  color: #bbf7d0;
}

.gl-tm-status.is-err {
  border-color: rgba(239, 68, 68, 0.55);
  background: rgba(239, 68, 68, 0.14);
  color: #fecaca;
}

.gl-tm-status.is-warn {
  border-color: rgba(245, 158, 11, 0.55);
  background: rgba(245, 158, 11, 0.12);
  color: #fde68a;
}


.gl-tm-teams-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.gl-tm-team-card {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 10px;
  border-radius: 8px;
  border: 1px solid var(--gl-tm-border);
  background: rgba(30, 41, 59, 0.55);
  cursor: pointer;
}

.gl-tm-team-card:hover {
  border-color: rgba(56, 189, 248, 0.55);
}

.gl-tm-team-card input[type="checkbox"] {
  margin-top: 2px;
  width: 16px;
  height: 16px;
  accent-color: var(--gl-accent);
  flex-shrink: 0;
}

.gl-tm-team-info {
  flex: 1 1 auto;
  min-width: 0;
}

.gl-tm-team-name {
  font-size: 13.5px;
  font-weight: 700;
  color: #f8fafc;
  margin-bottom: 3px;
}

.gl-tm-team-chars {
  font-size: 12px;
  color: var(--gl-tm-muted);
  word-break: break-word;
}

.gl-tm-modal-ftr {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  padding: 12px 16px;
  background: var(--gl-tm-surface);
  border-top: 1px solid var(--gl-tm-border);
  flex-wrap: wrap;
}

`;

  // src/godqs/style-settings-page.js
  var SETTINGS_PAGE_CSS = `/* ---------------- Collapsible Settings Cards & Help Card ---------------- */
[data-gl-s-head="1"] {
  cursor: pointer !important;
  user-select: none !important;
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  gap: 8px !important;
}
[data-gl-c-init="1"],
[data-gl-s-collapsed="1"] {
  width: 100% !important;
  align-self: stretch !important;
  margin-top: 0 !important;
  margin-bottom: 8px !important;
  box-sizing: border-box !important;
}
.gl-s-caret {
  font-size: 11px;
  opacity: 0.75;
  margin-left: auto;
  padding-left: 8px;
  transition: transform 150ms ease;
}
[data-gl-s-collapsed="1"] .gl-s-caret,
#gl-help-card.is-collapsed .gl-s-caret {
  transform: rotate(-90deg);
}
#gl-help-card {
  margin: 0 0 8px 0 !important;
  width: 100% !important;
  box-sizing: border-box !important;
  border-radius: 8px !important;
  background: #24334d !important;
  border: 1px solid rgba(148, 163, 184, 0.14) !important;
  overflow: hidden !important;
  font-family: inherit !important;
  color: rgba(255, 255, 255, 0.92) !important;
}
#gl-help-head {
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  padding: 10px 14px !important;
  background: transparent !important;
  font-family: inherit !important;
  font-weight: 400 !important;
  font-size: 1.25rem !important;
  line-height: 1.4 !important;
  letter-spacing: 0.0075em !important;
  color: inherit !important;
  cursor: pointer !important;
  user-select: none !important;
}
#gl-help-head-title {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}
#gl-help-body {
  padding: 10px 14px 12px !important;
  border-top: 1px solid rgba(255, 255, 255, 0.12) !important;
  display: flex !important;
  flex-direction: column !important;
  gap: 8px !important;
  font-family: inherit !important;
  font-size: 0.875rem !important;
  line-height: 1.43 !important;
  color: rgba(255, 255, 255, 0.87) !important;
}
#gl-help-card.is-collapsed #gl-help-body {
  display: none !important;
}
.gl-ctrl-actions {
  display: grid;
  grid-template-columns: 1fr;
  gap: 8px;
}
.gl-ctrl-actions .gl-tm-btn {
  padding: 7px 10px;
  font-family: inherit;
  font-size: 0.875rem;
  font-weight: 500;
  min-height: 36px;
  gap: 6px;
  border-radius: 6px;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
}
.gl-ctrl-toggles {
  display: flex;
  flex-direction: column;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 10px;
  background: rgba(15, 23, 42, 0.38);
  overflow: hidden;
}
.gl-ctrl-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 6px 10px;
  cursor: pointer;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
  font-family: inherit;
  font-size: 0.875rem;
  color: rgba(255, 255, 255, 0.9);
  min-height: 34px;
  box-sizing: border-box;
}
.gl-ctrl-row + .gl-ctrl-row {
  border-top: 1px solid rgba(148, 163, 184, 0.1);
}
.gl-ctrl-row:active {
  background: rgba(56, 189, 248, 0.08);
}
.gl-ctrl-sw {
  -webkit-appearance: none;
  appearance: none;
  position: relative;
  flex-shrink: 0;
  width: 32px;
  height: 18px;
  margin: 0;
  border: 0;
  border-radius: 999px;
  background: rgba(148, 163, 184, 0.35);
  cursor: pointer;
  transition: background 140ms ease;
}
.gl-ctrl-sw::after {
  content: "";
  position: absolute;
  top: 2px;
  left: 2px;
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background: #f8fafc;
  transition: transform 140ms ease;
}
.gl-ctrl-sw:checked {
  background: #0ea5e9;
}
.gl-ctrl-sw:checked::after {
  transform: translateX(14px);
}
.gl-ctrl-help {
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 10px;
  background: rgba(15, 23, 42, 0.3);
  padding: 7px 10px;
  font-family: inherit;
  font-size: 0.875rem;
  line-height: 1.43;
  color: rgba(255, 255, 255, 0.87);
}
.gl-ctrl-help > summary {
  cursor: pointer;
  user-select: none;
  font-weight: 500;
  color: rgba(255, 255, 255, 0.92);
  list-style: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 1px 2px;
}
.gl-ctrl-help > summary::-webkit-details-marker {
  display: none;
}
.gl-ctrl-help > summary::after {
  content: "▸";
  font-size: 10px;
  transition: transform 140ms ease;
}
.gl-ctrl-help[open] > summary::after {
  transform: rotate(90deg);
}
.gl-ctrl-help ul {
  margin: 4px 0 0 !important;
  padding-left: 16px !important;
  line-height: 1.38;
}
.gl-ctrl-help li {
  margin-bottom: 3px !important;
}
.gl-ctrl-help b {
  color: rgba(255, 255, 255, 0.94) !important;
  font-weight: 600 !important;
}
.gl-nav-opts {
  display: flex;
  flex-direction: column;
  gap: 7px;
  padding-top: 6px;
}
.gl-nav-opt-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  font-family: inherit;
  font-size: 0.875rem;
  color: rgba(255, 255, 255, 0.88);
}
#gl-help-card .gl-seg,
.gl-seg {
  display: flex !important;
  flex-direction: row !important;
  flex-wrap: nowrap !important;
  align-items: center !important;
  justify-content: stretch !important;
  background: rgba(15, 23, 42, 0.72) !important;
  border: 1px solid rgba(255, 255, 255, 0.14) !important;
  border-radius: 9px !important;
  padding: 3px !important;
  gap: 3px !important;
  width: 156px !important;
  max-width: 62% !important;
  flex-shrink: 0 !important;
  box-sizing: border-box !important;
}
#gl-help-card .gl-seg.gl-seg-2,
.gl-seg.gl-seg-2 {
  width: 156px !important;
}
#gl-help-card .gl-seg > button,
.gl-seg > button {
  appearance: none !important;
  flex: 1 1 0% !important;
  width: auto !important;
  min-width: 0 !important;
  max-width: none !important;
  border: 0 !important;
  border-radius: 6px !important;
  padding: 0 !important;
  margin: 0 !important;
  height: 30px !important;
  font-family: inherit !important;
  font-size: 0.76rem !important;
  font-weight: 500 !important;
  color: rgba(255, 255, 255, 0.72) !important;
  background: transparent !important;
  cursor: pointer !important;
  white-space: nowrap !important;
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  -webkit-tap-highlight-color: transparent !important;
}
#gl-help-card .gl-seg > button svg,
.gl-seg > button svg {
  width: 16px !important;
  height: 16px !important;
  display: block !important;
  flex-shrink: 0 !important;
}
#gl-help-card .gl-seg > button.is-active,
.gl-seg > button.is-active {
  background: rgba(144, 202, 249, 0.2) !important;
  color: #90caf9 !important;
}
.gl-nav-order-btns button:disabled {
  opacity: 0.32 !important;
  cursor: not-allowed !important;
}
.gl-seg-dot {
  width: 14px;
  height: 14px;
  border-radius: 50%;
  border: 1.5px solid rgba(255, 255, 255, 0.35);
  flex-shrink: 0;
}
html[data-gl="on"][data-gl-hide-topbar="true"] header.MuiAppBar-root,
html[data-gl="on"][data-gl-hide-topbar="true"] .MuiAppBar-root,
html[data-gl="on"][data-gl-hide-topbar="true"] header.MuiAppBar-root + .MuiToolbar-root,
html[data-gl="on"][data-gl-hide-topbar="true"] header.MuiAppBar-root + div:empty,
html[data-gl="on"][data-gl-hide-topbar="true"] [data-gl-topbar-spacer="1"] {
  display: none !important;
  height: 0 !important;
  min-height: 0 !important;
  margin: 0 !important;
  padding: 0 !important;
}
html[data-gl="on"][data-gl-hide-topbar="true"]:not([data-gl-nav-pos="top"]) body {
  padding-top: 0 !important;
}
/* ---------------- Smooth transitions for custom UI only ---------------- */
@keyframes glFadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}
@keyframes glPopIn {
  from { opacity: 0; transform: translateY(6px) scale(0.97); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}
@keyframes glSlideDown {
  from { opacity: 0; transform: translateY(-4px); }
  to { opacity: 1; transform: translateY(0); }
}
#gl-tm-backdrop,
#gl-color-overlay {
  animation: glFadeIn 150ms ease;
}
.gl-tm-modal,
.gl-cp-card {
  animation: glPopIn 180ms cubic-bezier(0.2, 0.8, 0.2, 1);
  will-change: opacity, transform;
}
#gl-help-card:not(.is-collapsed) #gl-help-body,
.gl-ctrl-help[open] > .gl-nav-opts,
.gl-ctrl-help[open] > ul {
  animation: glSlideDown 160ms cubic-bezier(0.2, 0.8, 0.2, 1);
}
#gl-help-card .gl-seg > button,
.gl-seg > button,
.gl-nav-order-btns button,
.gl-ctrl-row,
.gl-tm-btn,
.gl-tm-mini-btn,
.gl-dot-actions button,
.gl-dot-close {
  transition: background 140ms ease, color 140ms ease, border-color 140ms ease, opacity 140ms ease, transform 120ms ease;
}
#gl-help-card .gl-seg > button:active,
.gl-seg > button:active,
.gl-nav-order-btns button:not(:disabled):active,
.gl-dot-actions button:active,
.gl-tm-mini-btn:active {
  transform: scale(0.95);
}
#gl-nav {
  transition: transform 200ms cubic-bezier(0.2, 0.8, 0.2, 1), opacity 180ms ease, background 180ms ease, border-radius 180ms ease;
}
#gl-nav .gl-nav-item {
  transition: background 150ms ease, color 150ms ease, transform 120ms ease;
}
#gl-nav .gl-nav-item:active {
  transform: scale(0.94);
}
.gl-nav-status-ring {
  width: 20px;
  height: 20px;
  border-radius: 6px;
  border: 1px solid rgba(52, 211, 153, 0.45);
  background: rgba(52, 211, 153, 0.12);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.gl-nav-status-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #34d399;
  box-shadow: 0 0 6px rgba(52, 211, 153, 0.55);
}
.gl-nav-item.is-warn .gl-nav-status-ring {
  border-color: rgba(251, 191, 36, 0.5);
  background: rgba(251, 191, 36, 0.12);
}
.gl-nav-item.is-warn .gl-nav-status-dot {
  background: #fbbf24;
  box-shadow: 0 0 6px rgba(251, 191, 36, 0.55);
}
.gl-nav-order-item.is-hidden-tab {
  opacity: 0.45;
}
.gl-nav-order-item.is-hidden-tab > span:first-child {
  text-decoration: line-through;
}
.gl-nav-order-btns button.is-eye-on {
  color: #90caf9;
  border-color: rgba(144, 202, 249, 0.45);
  background: rgba(144, 202, 249, 0.12);
}
.gl-nav-order-btns button svg {
  width: 13px;
  height: 13px;
  stroke: currentColor;
  fill: none;
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
  display: block;
  margin: auto;
}
/* Top-bar status dot popover */
#gl-dot-overlay {
  position: fixed;
  inset: 0;
  z-index: 2147483635;
  background: rgba(2, 6, 23, 0);
  transition: background 160ms ease;
  font-family: "Roboto", "Helvetica", "Arial", sans-serif;
}
#gl-dot-overlay.is-open {
  background: rgba(2, 6, 23, 0.45);
}
.gl-dot-card {
  position: fixed;
  width: min(310px, calc(100vw - 20px));
  max-height: calc(100vh - 24px);
  background: #1b263b;
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 12px;
  padding: 11px 12px;
  display: flex;
  flex-direction: column;
  gap: 9px;
  color: rgba(255, 255, 255, 0.92);
  box-shadow: 0 14px 36px rgba(0, 0, 0, 0.55);
  box-sizing: border-box;
  opacity: 0;
  transform: translateY(var(--gl-dot-y, -8px)) scale(0.97);
  transition: opacity 150ms ease, transform 180ms cubic-bezier(0.2, 0.8, 0.2, 1);
  will-change: opacity, transform;
}
#gl-dot-overlay.is-open .gl-dot-card {
  opacity: 1;
  transform: translateY(0) scale(1);
}
.gl-dot-hdr {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 0.9rem;
  font-weight: 500;
}
.gl-dot-status {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  color: #86efac;
}
.gl-dot-close {
  appearance: none;
  border: 0;
  background: transparent;
  color: rgba(255, 255, 255, 0.6);
  font-size: 18px;
  line-height: 1;
  padding: 2px 5px;
  border-radius: 6px;
  cursor: pointer;
}
.gl-dot-lbl {
  font-size: 0.78rem;
  color: rgba(255, 255, 255, 0.68);
}
.gl-dot-accs {
  display: flex;
  flex-direction: column;
  gap: 5px;
  max-height: 180px;
  overflow-y: auto;
}
.gl-dot-acc {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 6px 9px;
  border-radius: 8px;
  background: rgba(15, 23, 42, 0.5);
  border: 1px solid rgba(148, 163, 184, 0.16);
  font-size: 0.83rem;
}
.gl-dot-acc-main {
  display: flex;
  flex-direction: column;
  min-width: 0;
}
.gl-dot-acc-name {
  font-weight: 500;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.gl-dot-acc-sub {
  font-size: 0.74rem;
  color: rgba(255, 255, 255, 0.58);
}
.gl-dot-badge {
  font-size: 0.7rem;
  font-weight: 600;
  color: #90caf9;
  background: rgba(144, 202, 249, 0.14);
  border: 1px solid rgba(144, 202, 249, 0.3);
  border-radius: 999px;
  padding: 2px 7px;
  flex-shrink: 0;
}
.gl-dot-actions {
  display: grid;
  grid-template-columns: 1fr 1fr;
  background: rgba(15, 23, 42, 0.72);
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 8px;
  padding: 3px;
  gap: 3px;
}
.gl-dot-actions button {
  appearance: none;
  border: 0;
  border-radius: 6px;
  padding: 7px 8px;
  font-family: inherit;
  font-size: 0.82rem;
  font-weight: 500;
  color: rgba(255, 255, 255, 0.86);
  background: transparent;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}
.gl-dot-actions button:active {
  background: rgba(255, 255, 255, 0.08);
}

/* Modern custom color picker sheet */
#gl-color-overlay {
  position: fixed;
  inset: 0;
  z-index: 2147483640;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  background: rgba(2, 6, 23, 0.72);
  font-family: "Roboto", "Helvetica", "Arial", sans-serif;
}
.gl-cp-card {
  width: min(320px, 100%);
  background: #141c2f;
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 14px;
  padding: 14px;
  box-shadow: 0 18px 44px rgba(0, 0, 0, 0.6);
  display: flex;
  flex-direction: column;
  gap: 12px;
  color: #f1f5f9;
  box-sizing: border-box;
}
.gl-cp-hdr {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 0.95rem;
  font-weight: 600;
}
.gl-cp-preview {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  border: 2px solid rgba(255, 255, 255, 0.25);
}
.gl-cp-sv {
  position: relative;
  width: 100%;
  height: 156px;
  border-radius: 10px;
  overflow: hidden;
  touch-action: none;
  cursor: crosshair;
  border: 1px solid rgba(255, 255, 255, 0.12);
}
.gl-cp-sv-white {
  position: absolute;
  inset: 0;
  background: linear-gradient(to right, #fff, rgba(255, 255, 255, 0));
}
.gl-cp-sv-black {
  position: absolute;
  inset: 0;
  background: linear-gradient(to top, #000, rgba(0, 0, 0, 0));
}
.gl-cp-thumb {
  position: absolute;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  border: 2px solid #fff;
  box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.6), 0 2px 6px rgba(0, 0, 0, 0.45);
  transform: translate(-50%, -50%);
  pointer-events: none;
}
.gl-cp-hue {
  -webkit-appearance: none;
  appearance: none;
  width: 100%;
  height: 14px;
  margin: 0;
  border-radius: 999px;
  background: linear-gradient(to right, #ff0000, #ffff00, #00ff00, #00ffff, #0000ff, #ff00ff, #ff0000);
  outline: none;
  cursor: pointer;
}
.gl-cp-hue::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: #fff;
  border: 2px solid rgba(0, 0, 0, 0.35);
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.5);
}
.gl-cp-hue::-moz-range-thumb {
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: #fff;
  border: 2px solid rgba(0, 0, 0, 0.35);
}
.gl-cp-presets {
  display: grid;
  grid-template-columns: repeat(8, 1fr);
  gap: 6px;
}
.gl-cp-preset {
  appearance: none;
  width: 100%;
  aspect-ratio: 1;
  border-radius: 50%;
  border: 1.5px solid rgba(255, 255, 255, 0.22);
  padding: 0;
  cursor: pointer;
}
.gl-cp-inputs {
  display: grid;
  grid-template-columns: 1fr 1.25fr;
  gap: 6px;
}
.gl-cp-inputs input {
  width: 100%;
  min-width: 0;
  box-sizing: border-box;
  background: rgba(15, 23, 42, 0.85);
  color: #f1f5f9;
  border: 1px solid rgba(255, 255, 255, 0.16);
  border-radius: 8px;
  padding: 6px 8px;
  font: 500 11.5px ui-monospace, SFMono-Regular, Menlo, monospace;
}
.gl-cp-ftr {
  display: grid;
  grid-template-columns: 1fr 1fr 1fr;
  gap: 6px;
}
.gl-nav-order-wrap {
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding-top: 4px;
  border-top: 1px solid rgba(255, 255, 255, 0.08);
}
.gl-nav-order-hdr {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 0.8rem;
  color: rgba(255, 255, 255, 0.75);
}
.gl-nav-order-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.gl-nav-order-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 4px 8px;
  border-radius: 6px;
  background: rgba(15, 23, 42, 0.48);
  border: 1px solid rgba(148, 163, 184, 0.16);
  font-size: 0.82rem;
  color: rgba(255, 255, 255, 0.9);
}
.gl-nav-order-btns {
  display: inline-flex;
  gap: 4px;
}
.gl-nav-order-btns button {
  appearance: none;
  width: 24px;
  height: 22px;
  padding: 0;
  border: 1px solid rgba(148, 163, 184, 0.28);
  border-radius: 5px;
  background: rgba(30, 41, 59, 0.7);
  color: #e2e8f0;
  font-size: 11px;
  cursor: pointer;
}
.gl-nav-order-btns button:disabled {
  opacity: 0.3;
  cursor: default;
}

@media (max-width: 768px) {
`;

  // src/godqs/style-mobile.js
  var MOBILE_CSS = `  /* ---------------- bottom nav bar ---------------- */
  html[data-gl-nav="true"]:not([data-gl-nav-pos="top"]) body {
    padding-bottom: calc(var(--gl-nav-h) + env(safe-area-inset-bottom));
  }
  html[data-gl-nav="true"][data-gl-nav-pos="floating"] body {
    padding-bottom: calc(var(--gl-nav-h) + 18px + env(safe-area-inset-bottom));
  }
  html[data-gl-nav="true"][data-gl-nav-pos="top"] body {
    padding-top: var(--gl-nav-h);
  }

  html[data-gl-nav="true"] #gl-nav {
    display: flex;
    flex-direction: row;
    align-items: center;
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: 1250;
    height: calc(var(--gl-nav-h) + env(safe-area-inset-bottom));
    padding: 4px 6px env(safe-area-inset-bottom) 6px;
    background: var(--gl-nav-bg, #141c2f);
    border-top: 1px solid rgba(255, 255, 255, 0.1);
    box-shadow: 0 -2px 12px rgba(0, 0, 0, 0.38);
    box-sizing: border-box;
    font-family: "Roboto", "Helvetica", "Arial", sans-serif;
    user-select: none;
    transition: transform .22s ease, opacity .22s ease;
    touch-action: manipulation;
  }

  #gl-nav .gl-nav-items {
    display: grid;
    grid-template-columns: repeat(var(--gl-nav-cols, 5), minmax(0, 1fr));
    align-items: stretch;
    flex: 1 1 auto;
    min-width: 0;
    height: 100%;
    gap: 2px;
  }


  html[data-gl-nav="true"][data-gl-nav-pos="top"] #gl-nav {
    top: 0;
    bottom: auto;
    height: var(--gl-nav-h);
    padding: 4px 6px;
    border-top: 0;
    border-bottom: 1px solid rgba(255, 255, 255, 0.12);
    box-shadow: 0 2px 12px rgba(0, 0, 0, 0.38);
  }

  html[data-gl-nav="true"][data-gl-nav-pos="floating"] #gl-nav {
    left: 50%;
    right: auto;
    transform: translateX(-50%);
    width: min(calc(100vw - 16px), 420px);
    bottom: calc(10px + env(safe-area-inset-bottom));
    height: var(--gl-nav-h);
    padding: 3px 4px 3px 6px;
    border: 1px solid rgba(255, 255, 255, 0.18);
    border-radius: 999px;
    box-shadow: 0 6px 22px rgba(0, 0, 0, 0.48);
  }
  /* Compact floating pill: icon-only tight dock (matches exploration.user.js) */
  html[data-gl-nav="true"][data-gl-nav-pos="floating"][data-gl-nav-size="compact"] #gl-nav:not([data-collapsed="1"]) {
    width: auto;
    height: auto;
    padding: 3px;
    gap: 2px;
  }
  html[data-gl-nav="true"][data-gl-nav-pos="floating"][data-gl-nav-size="compact"] #gl-nav .gl-nav-items {
    display: flex;
    flex-direction: row;
    align-items: center;
    gap: 2px;
    flex: 0 0 auto;
  }
  html[data-gl-nav="true"][data-gl-nav-pos="floating"][data-gl-nav-size="compact"] #gl-nav .gl-nav-item {
    width: 38px;
    height: 38px;
    padding: 0;
    gap: 0;
  }
  /* Compact: sleek icon-only bar */
  html[data-gl-nav="true"][data-gl-nav-size="compact"] #gl-nav .gl-nav-label {
    display: none;
  }
  html[data-gl-nav="true"][data-gl-nav-size="compact"] #gl-nav .gl-nav-item {
    gap: 0;
  }
  html[data-gl-nav="true"][data-gl-nav-size="compact"] #gl-nav .gl-nav-item svg {
    width: 21px;
    height: 21px;
  }
  html[data-gl-nav="true"][data-gl-nav-pos="floating"][data-gl-nav-size="compact"] #gl-nav .gl-nav-item svg {
    width: 19px;
    height: 19px;
  }

  /* Normal: clean Material 3 / iOS standard */
  html[data-gl-nav="true"][data-gl-nav-size="normal"] #gl-nav .gl-nav-item {
    gap: 3px;
    padding: 4px 3px;
  }
  html[data-gl-nav="true"][data-gl-nav-size="normal"] #gl-nav .gl-nav-item svg {
    width: 21px;
    height: 21px;
  }
  html[data-gl-nav="true"][data-gl-nav-size="normal"] #gl-nav .gl-nav-label {
    font-size: 0.7rem;
    font-weight: 500;
  }

  /* Large: spacious modern tab bar (larger icons, bolder labels, generous tap area) */
  html[data-gl-nav="true"][data-gl-nav-size="large"] #gl-nav .gl-nav-item {
    gap: 5px;
    padding: 7px 6px;
  }
  html[data-gl-nav="true"]:not([data-gl-nav-pos="floating"])[data-gl-nav-size="large"] #gl-nav .gl-nav-item {
    border-radius: 12px;
  }
  html[data-gl-nav="true"][data-gl-nav-size="large"] #gl-nav .gl-nav-item svg {
    width: 26px;
    height: 26px;
    stroke-width: 1.9;
  }
  html[data-gl-nav="true"][data-gl-nav-size="large"] #gl-nav .gl-nav-label {
    font-size: 0.78rem;
    font-weight: 600;
    letter-spacing: 0.015em;
  }
  html[data-gl-nav="true"][data-gl-nav-pos="floating"][data-gl-nav-size="large"] #gl-nav:not([data-collapsed="1"]) {
    width: min(calc(100vw - 12px), 460px);
    padding: 5px 6px 5px 8px;
  }

  /* Collapsible handle (shown on floating nav bar) */
  #gl-nav .gl-nav-handle {
    display: none;
    appearance: none;
    background: transparent;
    border: none;
    border-left: 1px solid rgba(255, 255, 255, 0.14);
    color: rgba(255, 255, 255, 0.72);
    width: 28px;
    height: 100%;
    min-height: 36px;
    padding: 0;
    margin: 0 0 0 2px;
    flex: 0 0 28px;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    border-radius: 0 999px 999px 0;
    transition: color .15s ease, transform .15s ease;
    -webkit-tap-highlight-color: transparent;
    touch-action: manipulation;
  }
  #gl-nav .gl-nav-handle:active {
    transform: scale(0.92);
    color: #fff;
  }
  #gl-nav .gl-nav-handle svg {
    width: 17px;
    height: 17px;
    display: block;
    fill: none;
    stroke: currentColor;
    stroke-width: 2.2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  html[data-gl-nav="true"][data-gl-nav-pos="floating"] #gl-nav .gl-nav-handle {
    display: flex;
  }

  /* Collapsed floating pill tucked to the right edge as a pull tab */
  html[data-gl-nav="true"][data-gl-nav-pos="floating"] #gl-nav[data-collapsed="1"] {
    left: auto;
    right: 0;
    transform: none;
    width: 24px;
    min-width: 24px;
    height: 46px;
    padding: 0;
    gap: 0;
    border-radius: 14px 0 0 14px;
    border-right: 0;
    justify-content: center;
    align-items: center;
    opacity: 0.92;
  }
  html[data-gl-nav="true"][data-gl-nav-pos="floating"] #gl-nav[data-collapsed="1"] .gl-nav-items {
    display: none !important;
  }
  html[data-gl-nav="true"][data-gl-nav-pos="floating"] #gl-nav[data-collapsed="1"] .gl-nav-handle {
    display: flex;
    border-left: 0;
    margin: 0;
    width: 100%;
    height: 100%;
    min-height: 0;
    flex: 1 1 auto;
    border-radius: 14px 0 0 14px;
  }

  html[data-gl-nav="true"][data-gl-typing="true"] #gl-nav,
  html[data-gl-nav="true"][data-gl-nav-hidden="true"] #gl-nav {
    transform: translate3d(0, 130%, 0);
    opacity: 0;
    pointer-events: none;
  }
  html[data-gl-nav="true"][data-gl-nav-pos="floating"][data-gl-typing="true"] #gl-nav,
  html[data-gl-nav="true"][data-gl-nav-pos="floating"][data-gl-nav-hidden="true"] #gl-nav:not([data-collapsed="1"]) {
    transform: translate(-50%, calc(100% + 26px));
    opacity: 0;
    pointer-events: none;
  }
  html[data-gl-nav="true"][data-gl-nav-pos="floating"][data-gl-nav-hidden="true"] #gl-nav[data-collapsed="1"] {
    transform: translate3d(110%, 0, 0);
    opacity: 0;
    pointer-events: none;
  }
  html[data-gl-nav="true"][data-gl-nav-pos="top"][data-gl-typing="true"] #gl-nav,
  html[data-gl-nav="true"][data-gl-nav-pos="top"][data-gl-nav-hidden="true"] #gl-nav {
    transform: translate3d(0, -130%, 0);
    opacity: 0;
    pointer-events: none;
  }

  #gl-nav .gl-nav-item {
    appearance: none;
    background: transparent;
    border: none;
    color: rgba(255, 255, 255, 0.62);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 2px;
    padding: 3px 2px;
    border-radius: 999px;
    touch-action: manipulation;
    cursor: pointer;
    position: relative;
    min-width: 0;
    outline: none;
    -webkit-tap-highlight-color: transparent;
    transition: none;
  }
  html:not([data-gl-nav-pos="floating"]) #gl-nav .gl-nav-item {
    border-radius: 8px;
  }

  #gl-nav .gl-nav-item svg {
    width: 20px;
    height: 20px;
    flex-shrink: 0;
    pointer-events: none;
  }

  #gl-nav .gl-nav-label {
    font-size: 0.68rem;
    font-weight: 500;
    line-height: 1.1;
    letter-spacing: 0.02em;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    max-width: 100%;
    pointer-events: none;
  }

  #gl-nav .gl-nav-item.is-active {
    color: var(--gl-nav-accent, #90caf9);
    background: color-mix(in srgb, var(--gl-nav-accent, #90caf9) 16%, transparent);
  }

  #gl-nav .gl-nav-item.is-active::before {
    content: "";
    position: absolute;
    top: -3px;
    left: 28%;
    right: 28%;
    height: 2px;
    border-radius: 999px;
    background: var(--gl-nav-accent, #90caf9);
  }
  html[data-gl-nav-pos="floating"] #gl-nav .gl-nav-item.is-active::before {
    display: none;
  }
  html[data-gl-nav-pos="top"] #gl-nav .gl-nav-item.is-active::before {
    top: auto;
    bottom: -3px;
  }

  #gl-nav .gl-nav-item:active {
    background: transparent;
  }
  #gl-nav .gl-nav-item.is-active:active {
    background: color-mix(in srgb, var(--gl-nav-accent, #90caf9) 16%, transparent);
  }

  /* ---------------- team page: the two top tab bars ---------------- */
  html[data-gl="on"][data-gl-ui="on"] [data-gl="chartabs"],
  html[data-gl="on"][data-gl-ui="on"] [data-gl="subtabs"] {
    min-height: 0 !important;
    height: auto !important;
    overflow: visible !important;
  }

  html[data-gl="on"][data-gl-ui="on"] [data-gl="chartabs"] .MuiTabs-scroller,
  html[data-gl="on"][data-gl-ui="on"] [data-gl="subtabs"] .MuiTabs-scroller {
    overflow: visible !important;
    height: auto !important;
    position: static !important;
  }

  html[data-gl="on"][data-gl-ui="on"] [data-gl="chartabs"] .MuiTabs-scrollButtons,
  html[data-gl="on"][data-gl-ui="on"] [data-gl="chartabs"] .MuiTabs-indicator,
  html[data-gl="on"][data-gl-ui="on"] [data-gl="subtabs"] .MuiTabs-scrollButtons,
  html[data-gl="on"][data-gl-ui="on"] [data-gl="subtabs"] .MuiTabs-indicator {
    display: none !important;
  }

  html[data-gl="on"][data-gl-ui="on"] [data-gl="chartabs"] .MuiTabs-flexContainer,
  html[data-gl="on"][data-gl-ui="on"] [data-gl="subtabs"] .MuiTabs-flexContainer {
    display: flex !important;
    flex-wrap: wrap !important;
    justify-content: center !important;
    align-items: stretch !important;
    width: 100% !important;
    min-width: 0 !important;
    gap: 4px !important;
    padding: 4px !important;
    border-radius: 10px !important;
    background: rgba(255, 255, 255, 0.025) !important;
    border: 1px solid rgba(148, 163, 184, 0.15) !important;
    box-sizing: border-box !important;
  }

  html[data-gl="on"][data-gl-ui="on"] [data-gl="chartabs"] .MuiTab-root,
  html[data-gl="on"][data-gl-ui="on"] [data-gl="subtabs"] .MuiTab-root {
    display: inline-flex !important;
    flex: 1 1 auto !important;
    min-width: 0 !important;
    max-width: 100% !important;
    min-height: 38px !important;
    height: auto !important;
    padding: 6px 10px !important;
    margin: 0 !important;
    font-size: 0.8rem !important;
    font-weight: 500 !important;
    line-height: 1.2 !important;
    justify-content: center !important;
    align-items: center !important;
    text-align: center !important;
    text-transform: none !important;
    border-radius: 8px !important;
    border: 1px solid rgba(255, 255, 255, 0.1) !important;
    background: rgba(15, 23, 42, 0.72) !important;
    gap: 5px !important;
    box-sizing: border-box !important;
  }

  html[data-gl="on"][data-gl-ui="on"] [data-gl="chartabs"] .MuiTab-root.Mui-selected,
  html[data-gl="on"][data-gl-ui="on"] [data-gl="subtabs"] .MuiTab-root.Mui-selected {
    color: #e0f2fe !important;
    background: rgba(56, 189, 248, 0.16) !important;
    border-color: rgba(56, 189, 248, 0.58) !important;
  }

  html[data-gl="on"][data-gl-ui="on"] [data-gl="chartabs"] .MuiTab-root img,
  html[data-gl="on"][data-gl-ui="on"] [data-gl="chartabs"] .MuiTab-root .MuiAvatar-root,
  html[data-gl="on"][data-gl-ui="on"] [data-gl="subtabs"] .MuiTab-root img,
  html[data-gl="on"][data-gl-ui="on"] [data-gl="subtabs"] .MuiTab-root .MuiAvatar-root {
    width: 20px !important;
    height: 20px !important;
    margin: 0 !important;
    flex-shrink: 0 !important;
    border-radius: 50% !important;
    object-fit: cover !important;
  }

  html[data-gl="on"][data-gl-ui="on"] [data-gl="chartabs"] .MuiTab-root .MuiSvgIcon-root,
  html[data-gl="on"][data-gl-ui="on"] [data-gl="subtabs"] .MuiTab-root .MuiSvgIcon-root {
    font-size: 15px !important;
    width: 15px !important;
    height: 15px !important;
    margin: 0 !important;
    flex-shrink: 0 !important;
  }


  /* ---------------- Settings page: compact unified mobile layout ---------------- */
  html[data-gl="on"][data-gl-route="settings"] #root .MuiContainer-root {
    max-width: 100% !important;
    overflow-x: hidden !important;
    box-sizing: border-box !important;
  }

  html[data-gl="on"][data-gl-route="settings"] #root .MuiCard-root,
  html[data-gl="on"][data-gl-route="settings"] #root .MuiPaper-root {
    max-width: 100% !important;
    box-sizing: border-box !important;
  }

  html[data-gl="on"][data-gl-route="settings"] #root .MuiCard-root {
    overflow: hidden !important;
    border-radius: 10px !important;
  }

  html[data-gl="on"][data-gl-route="settings"] #root .MuiCardContent-root {
    padding: 10px 10px !important;
    box-sizing: border-box !important;
    min-width: 0 !important;
    width: 100% !important;
    overflow-x: hidden !important;
  }

  html[data-gl="on"][data-gl-route="settings"] #root .MuiCardHeader-root {
    padding: 8px 12px !important;
  }

  html[data-gl="on"][data-gl-route="settings"] #root .MuiTypography-root {
    overflow-wrap: break-word !important;
    word-break: break-word !important;
    max-width: 100% !important;
  }

  /* 1) Top Settings row: Language + Let it snow side-by-side full width */
  html[data-gl="on"][data-gl-route="settings"] [data-gl-s="lang-row"] {
    display: grid !important;
    grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
    gap: 8px !important;
    width: 100% !important;
    align-items: stretch !important;
    box-sizing: border-box !important;
    margin: 0 !important;
  }

  html[data-gl="on"][data-gl-route="settings"] [data-gl-s="lang-row"] > * {
    width: 100% !important;
    max-width: 100% !important;
    min-width: 0 !important;
    margin: 0 !important;
    box-sizing: border-box !important;
  }

  html[data-gl="on"][data-gl-route="settings"] [data-gl-s="lang-row"] .MuiButton-root,
  html[data-gl="on"][data-gl-route="settings"] [data-gl-s="lang-row"] .MuiButtonBase-root {
    width: 100% !important;
    min-height: 36px !important;
    height: 100% !important;
    padding: 5px 8px !important;
    font-size: 12px !important;
    line-height: 1.2 !important;
    white-space: nowrap !important;
    display: inline-flex !important;
    align-items: center !important;
    justify-content: center !important;
    text-transform: none !important;
    border-radius: 8px !important;
    box-sizing: border-box !important;
  }

  /* Silly Optimizer button grid (2x2 clean) */
  html[data-gl="on"][data-gl-route="settings"] [data-gl-s="btnrow"] {
    display: grid !important;
    grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
    gap: 8px !important;
    width: 100% !important;
    box-sizing: border-box !important;
  }

  html[data-gl="on"][data-gl-route="settings"] [data-gl-s="btnrow"] > .MuiButton-root,
  html[data-gl="on"][data-gl-route="settings"] [data-gl-s="btnrow"] > .MuiButtonBase-root,
  html[data-gl="on"][data-gl-route="settings"] [data-gl-s="btnrow"] > .MuiBox-root {
    width: 100% !important;
    min-width: 0 !important;
    min-height: 36px !important;
    height: auto !important;
    padding: 6px 8px !important;
    font-size: 12px !important;
    line-height: 1.2 !important;
    white-space: normal !important;
    text-align: center !important;
    border-radius: 8px !important;
    box-sizing: border-box !important;
    margin: 0 !important;
  }

  /* 2) Storage Usage card: clean spacing, centered ring, crisp table */
  html[data-gl="on"][data-gl-route="settings"] [data-gl-s="storage-card"] {
    width: 100% !important;
    overflow: hidden !important;
  }

  html[data-gl="on"][data-gl-route="settings"] [data-gl-s="storage-card"] p,
  html[data-gl="on"][data-gl-route="settings"] [data-gl-s="storage-card"] .MuiTypography-body1,
  html[data-gl="on"][data-gl-route="settings"] [data-gl-s="storage-card"] .MuiTypography-body2 {
    font-size: 13px !important;
    line-height: 1.45 !important;
    max-width: 100% !important;
    overflow-wrap: break-word !important;
  }

  html[data-gl="on"][data-gl-route="settings"] [data-gl-s="storage-row"] {
    display: flex !important;
    flex-direction: column !important;
    align-items: center !important;
    gap: 14px !important;
    width: 100% !important;
    box-sizing: border-box !important;
  }

  html[data-gl="on"][data-gl-route="settings"] [data-gl-s="storage-table"] {
    width: 100% !important;
    max-width: 100% !important;
    border-collapse: collapse !important;
    font-size: 12.5px !important;
  }

  html[data-gl="on"][data-gl-route="settings"] [data-gl-s="storage-table"] th,
  html[data-gl="on"][data-gl-route="settings"] [data-gl-s="storage-table"] td {
    padding: 6px 6px !important;
    border-bottom: 1px solid rgba(148, 163, 184, 0.12) !important;
    white-space: nowrap !important;
  }

  html[data-gl="on"][data-gl-route="settings"] [data-gl-s="storage-table"] td:last-child,
  html[data-gl="on"][data-gl-route="settings"] [data-gl-s="storage-table"] th:last-child {
    text-align: right !important;
    font-variant-numeric: tabular-nums !important;
  }

  /* 3) Database section wrapper stays vertical full-width */
  html[data-gl="on"][data-gl-route="settings"] [data-gl-s="db-section"] {
    display: flex !important;
    flex-direction: column !important;
    align-items: stretch !important;
    width: 100% !important;
    gap: 0 !important;
  }

  html[data-gl="on"][data-gl-route="settings"] [data-gl-s="db-hdr"] .gl-tm-db-status {
    flex-shrink: 0 !important;
  }

  /* Each Database card: full width, zero clipping */
  html[data-gl="on"][data-gl-route="settings"] [data-gl-s="db-card"] {
    width: 100% !important;
    max-width: 100% !important;
    box-sizing: border-box !important;
    overflow: hidden !important;
    border-radius: 10px !important;
  }

  html[data-gl="on"][data-gl-route="settings"] [data-gl-s="db-card-top"] {
    display: flex !important;
    flex-wrap: wrap !important;
    align-items: center !important;
    gap: 8px !important;
    width: 100% !important;
    box-sizing: border-box !important;
    margin-bottom: 10px !important;
  }

  html[data-gl="on"][data-gl-route="settings"] [data-gl-s="db-card-top"] > * {
    min-width: 0 !important;
    box-sizing: border-box !important;
  }

  html[data-gl="on"][data-gl-route="settings"] [data-gl-s="db-card-top"] .MuiFormControl-root,
  html[data-gl="on"][data-gl-route="settings"] [data-gl-s="db-card-top"] .MuiTextField-root {
    flex: 1 1 100% !important;
    width: 100% !important;
    margin: 0 !important;
  }

  html[data-gl="on"][data-gl-route="settings"] [data-gl-s="db-card-top"] .MuiChip-root,
  html[data-gl="on"][data-gl-route="settings"] [data-gl-s="db-card-top"] .MuiButton-root {
    flex: 1 1 auto !important;
    min-height: 36px !important;
    white-space: nowrap !important;
    margin: 0 !important;
    border-radius: 8px !important;
  }

  /* Force the database body (stats + 4 buttons + timestamp) to stack vertically! */
  html[data-gl="on"][data-gl-route="settings"] [data-gl-s="db-card-body"] {
    display: flex !important;
    flex-direction: column !important;
    align-items: stretch !important;
    gap: 7px !important;
    width: 100% !important;
    max-width: 100% !important;
    box-sizing: border-box !important;
  }

  html[data-gl="on"][data-gl-route="settings"] [data-gl-s="db-card-body"] > * {
    width: 100% !important;
    max-width: 100% !important;
    min-width: 0 !important;
    flex: none !important;
    margin: 0 !important;
    box-sizing: border-box !important;
  }

  /* Stats block inside each Database card: crisp 2-column grid */
  html[data-gl="on"][data-gl-route="settings"] [data-gl-s="db-stats"] {
    display: grid !important;
    grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
    gap: 6px 12px !important;
    width: 100% !important;
    max-width: 100% !important;
    padding: 8px 10px !important;
    border-radius: 8px !important;
    background: rgba(15, 23, 42, 0.5) !important;
    border: 1px solid rgba(148, 163, 184, 0.18) !important;
    box-sizing: border-box !important;
  }

  html[data-gl="on"][data-gl-route="settings"] [data-gl-s="db-stats"] > * {
    font-size: 13px !important;
    line-height: 1.4 !important;
    white-space: nowrap !important;
    overflow: hidden !important;
    text-overflow: ellipsis !important;
    margin: 0 !important;
    min-width: 0 !important;
  }

  html[data-gl="on"][data-gl-route="settings"] [data-gl-s="db-right"] {
    display: flex !important;
    flex-direction: column !important;
    align-items: stretch !important;
    gap: 6px !important;
    width: 100% !important;
    max-width: 100% !important;
    min-width: 0 !important;
    flex: none !important;
    margin: 0 !important;
    padding: 0 !important;
    box-sizing: border-box !important;
  }

  html[data-gl="on"][data-gl-route="settings"] [data-gl-s="db-actions"] {
    display: grid !important;
    grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
    gap: 6px !important;
    width: 100% !important;
    max-width: 100% !important;
    margin: 0 !important;
    padding: 0 !important;
    box-sizing: border-box !important;
  }

  html[data-gl="on"][data-gl-route="settings"] [data-gl-s="db-actions"] > * {
    width: 100% !important;
    max-width: 100% !important;
    min-width: 0 !important;
    flex: none !important;
    margin: 0 !important;
    padding: 0 !important;
    box-sizing: border-box !important;
  }

  html[data-gl="on"][data-gl-route="settings"] [data-gl-s="db-actions"] .MuiButton-root,
  html[data-gl="on"][data-gl-route="settings"] [data-gl-s="db-actions"] button,
  html[data-gl="on"][data-gl-route="settings"] [data-gl-s="db-actions"] label {
    width: 100% !important;
    max-width: 100% !important;
    min-width: 0 !important;
    min-height: 36px !important;
    padding: 6px 8px !important;
    font-size: 12.5px !important;
    justify-content: center !important;
    border-radius: 8px !important;
    margin: 0 !important;
    white-space: nowrap !important;
    overflow: hidden !important;
    box-sizing: border-box !important;
  }

  /* Timestamp centered cleanly at bottom */
  html[data-gl="on"][data-gl-route="settings"] [data-gl-s="db-time"] {
    text-align: center !important;
    font-size: 12px !important;
    opacity: 0.78 !important;
    width: 100% !important;
  }
}

`;

  // src/godqs/style-sync-and-desktop.js
  var SYNC_AND_DESKTOP_CSS = `/* ---------------- Title bar live auto-sync indicator ---------------- */
#gl-sync-pill {
  appearance: none;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  margin-left: auto;
  margin-right: 8px;
  border-radius: 6px;
  border: 1px solid rgba(34, 197, 94, 0.55);
  background: rgba(20, 83, 45, 0.45);
  color: #86efac;
  font: 700 12px/1.2 ui-monospace, SFMono-Regular, Menlo, monospace;
  cursor: pointer;
  white-space: nowrap;
  flex-shrink: 0;
  touch-action: manipulation;
  transition: background 120ms ease, border-color 120ms ease;
}
#gl-sync-pill.is-visible {
  display: inline-flex;
}
#gl-sync-pill:hover {
  background: rgba(22, 101, 52, 0.65);
  border-color: #4ade80;
}
#gl-sync-pill .gl-sync-dot {
  width: 7px;
  height: 7px;
  border-radius: 999px;
  background: #4ade80;
  box-shadow: 0 0 6px rgba(74, 222, 128, 0.9);
  flex-shrink: 0;
}

/* ---------------- Upload modal auto-sync controls ---------------- */
.gl-tm-up-row {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}
.gl-tm-up-row label {
  font-size: 11.5px;
  font-weight: 600;
  color: #cbd5e1;
  white-space: nowrap;
}
.gl-tm-up-select {
  background: #0b1220;
  color: #e2e8f0;
  border: 1px solid rgba(148, 163, 184, 0.35);
  border-radius: 6px;
  padding: 5px 8px;
  font: 500 12px system-ui, sans-serif;
  min-width: 0;
}
.gl-tm-up-select {
  flex: 1;
}


/* ---------------- upload bar spacing + quick actions row ---------------- */
.gl-tm-upload-bar .gl-tm-upload-meta {
  flex: none !important;
  min-height: 0 !important;
  height: auto !important;
  margin: 0 !important;
  padding: 0 !important;
  line-height: 1.3 !important;
}
#gl-tm-action-block {
  display: flex !important;
  align-items: center !important;
  gap: 8px !important;
  width: 100% !important;
  max-width: 100% !important;
  margin: 0 !important;
  padding: 0 !important;
  box-sizing: border-box !important;
}
#gl-tm-action-block > button {
  height: 38px !important;
  min-height: 38px !important;
  padding: 0 12px !important;
  margin: 0 !important;
  font-size: 12.5px !important;
  font-weight: 600 !important;
  line-height: 1 !important;
  border-radius: 6px !important;
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  white-space: nowrap !important;
  box-sizing: border-box !important;
  min-width: 0 !important;
}
#gl-tm-action-block > [data-gl-upd="1"] {
  flex: 2 1 auto !important;
}
#gl-tm-action-block > #gl-tm-close-upload {
  flex: 1 0 auto !important;
}
#gl-sync-pill.is-warn {
  border-color: rgba(245, 158, 11, 0.55) !important;
  background: rgba(120, 53, 15, 0.38) !important;
  color: #fde68a !important;
}
#gl-sync-pill.is-warn .gl-sync-dot {
  background: #f59e0b !important;
  box-shadow: 0 0 6px rgba(245, 158, 11, 0.9) !important;
}
.gl-tm-mini-btn {
  appearance: none;
  padding: 5px 8px;
  border-radius: 6px;
  border: 1px solid rgba(148, 163, 184, 0.35);
  background: rgba(15, 23, 42, 0.7);
  color: #e2e8f0;
  font: 700 12px/1 system-ui, sans-serif;
  cursor: pointer;
  flex-shrink: 0;
}
.gl-tm-mini-btn:hover {
  border-color: #38bdf8;
  color: #e0f2fe;
}


/* ---------------- Compact Sync Teams modal (4 visible + scroll, no clipping) ---------------- */
.gl-tm-modal {
  max-height: 78vh !important;
  max-height: 78dvh !important;
  margin: auto !important;
  display: flex !important;
  flex-direction: column !important;
  overflow: hidden !important;
}
.gl-tm-modal-hdr {
  padding: 12px 14px !important;
  flex-shrink: 0 !important;
}
.gl-tm-modal-body {
  padding: 10px 14px !important;
  gap: 8px !important;
  overflow-y: auto !important;
  flex: 1 1 auto !important;
  min-height: 0 !important;
}
.gl-tm-teams-list {
  display: flex !important;
  flex-direction: column !important;
  gap: 6px !important;
  padding-right: 2px !important;
}
.gl-tm-team-card {
  flex: 0 0 auto !important;
  height: auto !important;
  min-height: 0 !important;
  padding: 8px 10px !important;
  align-items: flex-start !important;
  gap: 8px !important;
  overflow: hidden !important;
  box-sizing: border-box !important;
}
.gl-tm-team-card input[type="checkbox"] {
  margin-top: 2px !important;
  flex-shrink: 0 !important;
}
.gl-tm-team-info {
  min-width: 0 !important;
  flex: 1 1 auto !important;
  display: flex !important;
  flex-direction: column !important;
  gap: 4px !important;
}
.gl-tm-team-name {
  font-size: 13px !important;
  font-weight: 700 !important;
  line-height: 1.2 !important;
  white-space: nowrap !important;
  overflow: hidden !important;
  text-overflow: ellipsis !important;
}
.gl-tm-team-chars {
  display: flex !important;
  flex-wrap: wrap !important;
  gap: 4px !important;
  font-size: 10.5px !important;
  line-height: 1.2 !important;
}
.gl-tm-char-pill {
  padding: 2px 6px;
  border-radius: 999px;
  background: rgba(148, 163, 184, 0.14);
  border: 1px solid rgba(148, 163, 184, 0.22);
  color: #cbd5e1;
  white-space: nowrap;
}
.gl-tm-modal-ftr {
  display: grid !important;
  grid-template-columns: 1fr !important;
  gap: 8px !important;
  padding: 10px 14px !important;
  flex-shrink: 0 !important;
}
.gl-tm-modal-ftr > button {
  width: 100% !important;
  min-width: 0 !important;
  white-space: nowrap !important;
  font-size: 12.5px !important;
  padding: 8px 10px !important;
}


.gl-sync-label { display: none; }

/* ---------------- Desktop compatibility (min-width: 769px) ---------------- */
@media (min-width: 769px) {
  /* Always keep the top title bar visible on desktop (no nav bar there) */
  html[data-gl="on"][data-gl-hide-topbar="true"] header.MuiAppBar-root,
  html[data-gl="on"][data-gl-hide-topbar="true"] .MuiAppBar-root {
    display: flex !important;
    height: auto !important;
    min-height: 0 !important;
  }
  html[data-gl="on"][data-gl-hide-topbar="true"] header.MuiAppBar-root + .MuiToolbar-root,
  html[data-gl="on"][data-gl-hide-topbar="true"] [data-gl-topbar-spacer="1"] {
    display: block !important;
    height: auto !important;
    min-height: 0 !important;
  }
  /* Hide bottom/floating nav bar and mobile-only settings on desktop */
  #gl-nav {
    display: none !important;
  }
  html[data-gl-nav="true"] body {
    padding-top: 0 !important;
    padding-bottom: 0 !important;
  }
  [data-gl-mobile-only="1"] {
    display: none !important;
  }
  /* Desktop top-bar full status pill (left of Settings / Database) */
  #gl-sync-pill {
    display: inline-flex !important;
    visibility: visible !important;
    opacity: 1 !important;
    position: relative !important;
    z-index: 2 !important;
    align-items: center !important;
    gap: 6px !important;
    padding: 4px 10px !important;
    margin-left: 6px !important;
    margin-right: 6px !important;
    align-self: center !important;
    border-radius: 999px !important;
    border: 1px solid rgba(52, 211, 153, 0.45) !important;
    background: rgba(52, 211, 153, 0.12) !important;
    color: #a7f3d0 !important;
    font-size: 12px !important;
    font-weight: 600 !important;
    line-height: 1.2 !important;
    white-space: nowrap !important;
    flex-shrink: 0 !important;
    cursor: pointer !important;
    transition: background 140ms ease, border-color 140ms ease, transform 120ms ease !important;
  }
  #gl-sync-pill.is-warn {
    border-color: rgba(251, 191, 36, 0.42) !important;
    background: rgba(251, 191, 36, 0.12) !important;
    color: #fde68a !important;
  }
  #gl-sync-pill .gl-sync-label {
    display: inline !important;
  }
  #gl-sync-pill:hover {
    filter: brightness(1.1);
  }
  #gl-sync-pill:active {
    transform: scale(0.96);
  }
  /* Silly Optimizer: vertical list view on desktop instead of squeezed inline row */
  [data-gl-s="btnrow"] {
    display: flex !important;
    flex-direction: column !important;
    gap: 7px !important;
    width: 100% !important;
  }
  [data-gl-s="btnrow"] > .MuiButton-root,
  [data-gl-s="btnrow"] > .MuiButtonBase-root,
  [data-gl-s="btnrow"] > a,
  [data-gl-s="btnrow"] > button {
    width: 100% !important;
    min-width: 0 !important;
    margin: 0 !important;
    justify-content: center !important;
    box-sizing: border-box !important;
  }
  /* Desktop Sync Teams modal: wide & side-by-side 2-column grid (10 teams = 5 rows) */
  .gl-tm-modal {
    width: min(880px, calc(100vw - 48px)) !important;
    max-width: 880px !important;
  }
  .gl-tm-teams-list {
    display: grid !important;
    grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
    gap: 8px !important;
    align-items: stretch !important;
  }
  .gl-tm-team-card {
    height: 100% !important;
    box-sizing: border-box !important;
    transition: background 140ms ease, border-color 140ms ease, transform 120ms ease !important;
  }
  .gl-tm-modal-ftr {
    display: flex !important;
    flex-direction: row !important;
    flex-wrap: wrap !important;
    justify-content: flex-end !important;
    gap: 8px !important;
  }
  .gl-tm-modal-ftr > button {
    width: auto !important;
    min-width: 140px !important;
  }
}

/* ---------------- Overview: no character picture (mobile only, part of Updated UI) ---------------- */
@media (max-width: 768px) {
  html[data-gl="on"][data-gl-art="hide"] [data-gl="art"] {
    display: none !important;
  }

  /* keeps the name / level / heart overlays readable once the picture is gone */
  html[data-gl="on"][data-gl-art="hide"] [data-gl="artbox"] {
    min-height: 92px;
  }
}


/* (i) info icon + description under each toggle */
.gl-ctrl-row { flex-wrap: wrap; }
.gl-ctrl-info {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 14px;
  height: 14px;
  margin-left: 6px;
  border: 1px solid rgba(148, 163, 184, 0.7);
  border-radius: 50%;
  box-sizing: border-box;
  color: rgba(226, 232, 240, 0.85);
  font: 700 9px/1 system-ui, sans-serif;
  vertical-align: middle;
  cursor: pointer;
}
.gl-ctrl-tip {
  display: none;
  flex: 0 0 100%;
  font-size: 11.5px;
  line-height: 1.35;
  color: rgba(203, 213, 225, 0.85);
}
.gl-ctrl-tip.is-open { display: block; }

/* Fallback floating menu (rendered inside a shadow root, independent of the site's CSS) */
#gl-fb-dock {
  position: fixed;
  width: max-content;
  max-width: calc(100vw - 16px);
  box-sizing: border-box;
  white-space: nowrap;
  left: 50%;
  transform: translateX(-50%);
  bottom: calc(14px + env(safe-area-inset-bottom, 0px));
  display: flex;
  align-items: center;
  gap: 2px;
  padding: 3px;
  border-radius: 999px;
  background: #152136;
  border: 1px solid #3d5a80;
  color: #e8effc;
  font: 600 13px system-ui, sans-serif;
  box-shadow: 0 3px 14px rgba(0, 0, 0, 0.5);
}
#gl-fb-dock .gl-fb-btn,
#gl-fb-dock .gl-fb-status {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-width: 34px;
  height: 34px;
  padding: 0;
  margin: 0;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: inherit;
  font: inherit;
  cursor: pointer;
}
#gl-fb-dock .gl-fb-btn:hover { background: rgba(148, 163, 184, 0.18); }
#gl-fb-dock .gl-fb-btn { flex: 0 0 auto; white-space: nowrap; }
#gl-fb-dock .gl-fb-lbl { display: none; white-space: nowrap; }
#gl-fb-dock .gl-fb-handle {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 34px;
  padding: 0;
  margin: 0;
  border: 0;
  border-left: 1px solid #3d5a80;
  border-radius: 0 999px 999px 0;
  background: transparent;
  color: #7f96b8;
  cursor: pointer;
}
#gl-fb-dock[data-collapsed="1"] {
  left: auto;
  right: 0;
  transform: none;
  padding: 0;
  border-right: 0;
  border-radius: 12px 0 0 12px;
}
#gl-fb-dock[data-collapsed="1"] .gl-fb-btn,
#gl-fb-dock[data-collapsed="1"] .gl-fb-status { display: none; }
#gl-fb-dock[data-collapsed="1"] .gl-fb-handle {
  width: 26px;
  height: 38px;
  border-left: 0;
  border-radius: 12px 0 0 12px;
}
@media (min-width: 769px) {
  #gl-fb-dock { bottom: 22px; padding: 6px; gap: 4px; }
  #gl-fb-dock .gl-fb-btn,
  #gl-fb-dock .gl-fb-status { height: 52px; padding: 0 18px; font-size: 15px; }
  #gl-fb-dock .gl-fb-lbl { display: inline; }
  #gl-fb-dock .gl-fb-btn svg { width: 22px; height: 22px; }
  #gl-fb-dock .gl-fb-handle { width: 32px; height: 52px; }
  #gl-fb-dock[data-collapsed="1"] .gl-fb-handle { width: 32px; height: 52px; }
}
`;

  // src/godqs/styles.js
  var LITE_CSS = BUTTON_AND_POPUP_CSS + SETTINGS_PAGE_CSS + MOBILE_CSS + SYNC_AND_DESKTOP_CSS;
  function injectStyles() {
    if (typeof GM_addStyle === "function") GM_addStyle(LITE_CSS);
    else {
      const st = document.createElement("style");
      st.textContent = LITE_CSS;
      document.documentElement.appendChild(st);
    }
  }

  // src/godqs/top-bar.js
  var openDotPopover = (anchorEl) => {
    if (!isFallback() && prefs.showPill === false) return;
    const prev = fbShadow && fbShadow.getElementById("gl-dot-overlay") || document.getElementById("gl-dot-overlay");
    if (prev) {
      prev.remove();
      return;
    }
    const overlay = document.createElement("div");
    overlay.id = "gl-dot-overlay";
    const card = document.createElement("div");
    card.className = "gl-dot-card";
    const hdr = document.createElement("div");
    hdr.className = "gl-dot-hdr";
    const st = document.createElement("span");
    st.className = "gl-dot-status";
    st.innerHTML = '<span class="gl-tm-dot is-ready"></span><span>Connected to teyvat.me</span>';
    const xBtn = document.createElement("button");
    xBtn.type = "button";
    xBtn.className = "gl-dot-close";
    xBtn.textContent = "×";
    xBtn.setAttribute("aria-label", "Close");
    hdr.append(st, xBtn);
    const accounts = Array.isArray(state.tmConfig.accounts) ? state.tmConfig.accounts : [];
    const lbl = document.createElement("div");
    lbl.className = "gl-dot-lbl";
    lbl.textContent = accounts.length ? `Linked accounts (${accounts.length})` : "No accounts loaded yet — tap API to load.";
    const accList = document.createElement("div");
    accList.className = "gl-dot-accs";
    accounts.forEach((a) => {
      const row = document.createElement("div");
      row.className = "gl-dot-acc";
      const main = document.createElement("div");
      main.className = "gl-dot-acc-main";
      const nm = document.createElement("span");
      nm.className = "gl-dot-acc-name";
      nm.textContent = a.name || `Account #${a.id}`;
      const sub = document.createElement("span");
      sub.className = "gl-dot-acc-sub";
      sub.textContent = [a.uid ? `UID ${a.uid}` : "", a.server || ""].filter(Boolean).join(" · ") || `ID #${a.id}`;
      main.append(nm, sub);
      row.appendChild(main);
      if (isFallback()) {
        row.style.cursor = "pointer";
        row.title = "Make active and open Settings";
        row.addEventListener("click", () => {
          state.tmConfig.accountId = String(a.id);
          saveTmConfig();
          close();
          let opened = false;
          try {
            if (window.location.hash !== "#/setting") window.location.hash = "#/setting";
            else window.scrollTo({ top: 0, behavior: "auto" });
            opened = true;
          } catch (_) {
          }
          toast(opened ? "Active: " + (a.name || "#" + a.id) + ". Open Database > Upload, then tap Account." : "Open Settings > Database > Upload first", 3200);
        });
      }
      if (String(a.id) === String(state.tmConfig.accountId)) {
        const badge = document.createElement("span");
        badge.className = "gl-dot-badge";
        badge.textContent = "Active";
        row.appendChild(badge);
      }
      accList.appendChild(row);
    });
    const actions = document.createElement("div");
    actions.className = "gl-dot-actions";
    const apiBtn = document.createElement("button");
    apiBtn.type = "button";
    apiBtn.textContent = "API";
    const setBtn = document.createElement("button");
    setBtn.type = "button";
    setBtn.textContent = "Settings";
    actions.append(apiBtn, setBtn);
    let closing = false;
    const close = () => {
      if (closing) return;
      closing = true;
      overlay.classList.remove("is-open");
      setTimeout(() => overlay.remove(), 170);
    };
    xBtn.addEventListener("click", close);
    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) close();
    });
    apiBtn.addEventListener("click", () => {
      close();
      openApiSettingsModal();
    });
    setBtn.addEventListener("click", () => {
      close();
      if (window.location.hash !== "#/setting") window.location.hash = "#/setting";
      else window.scrollTo({ top: 0, behavior: "auto" });
    });
    card.append(hdr, lbl);
    if (accounts.length) card.appendChild(accList);
    if (!isFallback()) card.appendChild(actions);
    overlay.appendChild(card);
    (isFallback() ? getFbRoot() : document.body).appendChild(overlay);
    const margin = 10;
    const gap = 10;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const rect = anchorEl && typeof anchorEl.getBoundingClientRect === "function" ? anchorEl.getBoundingClientRect() : null;
    const cardRect = card.getBoundingClientRect();
    const cardW = cardRect.width || Math.min(310, vw - margin * 2);
    const cardH = cardRect.height || 180;
    if (rect && rect.width > 0 && rect.height > 0) {
      const anchorMidY = rect.top + rect.height / 2;
      const openAbove = anchorMidY > vh / 2;
      card.style.setProperty("--gl-dot-y", openAbove ? "8px" : "-8px");
      card.style.transformOrigin = openAbove ? "bottom center" : "top center";
      if (openAbove) {
        const bottomPx = Math.max(margin, Math.min(vh - cardH - margin, vh - rect.top + gap));
        card.style.bottom = `${Math.round(bottomPx)}px`;
        card.style.top = "auto";
      } else {
        const topPx = Math.max(margin, Math.min(vh - cardH - margin, rect.bottom + gap));
        card.style.top = `${Math.round(topPx)}px`;
        card.style.bottom = "auto";
      }
      const idealLeft = rect.left + rect.width / 2 - cardW / 2;
      const clampedLeft = Math.max(margin, Math.min(vw - cardW - margin, idealLeft));
      card.style.left = `${Math.round(clampedLeft)}px`;
    } else {
      card.style.top = "58px";
      card.style.right = "10px";
    }
    requestAnimationFrame(() => overlay.classList.add("is-open"));
  };
  var ensureSyncBar = () => {
    let pill = document.getElementById("gl-sync-pill");
    if (!pill) {
      pill = document.createElement("button");
      pill.id = "gl-sync-pill";
      pill.type = "button";
      pill.title = "Teyvat.me API settings";
      pill.innerHTML = '<span class="gl-sync-dot"></span><span class="gl-sync-label"></span>';
      pill.style.padding = "6px";
      pill.addEventListener("click", (e) => {
        e.stopPropagation();
        if (!state.tmConfig.token) {
          openApiSettingsModal();
          return;
        }
        openDotPopover(pill);
      });
    }
    if (!pill.querySelector(".gl-sync-label")) {
      const lbl = document.createElement("span");
      lbl.className = "gl-sync-label";
      pill.appendChild(lbl);
    }
    const isDesktop = window.innerWidth >= 769;
    if (isDesktop) {
      const isRightSide = (el) => /setting/i.test(el.getAttribute("href") || "") || /database/i.test(el.textContent || "");
      const scope = document.querySelector("header.MuiAppBar-root, .MuiAppBar-root") || document;
      const tabEls = Array.from(scope.querySelectorAll('a[href^="#/"], [role="tab"]')).filter((el) => {
        if (el === pill || pill.contains(el) || isRightSide(el)) return false;
        if (el.closest("#gl-nav, #gl-help-card, #gl-tm-backdrop, #gl-dot-overlay")) return false;
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0 && r.top >= -4 && r.top < 96;
      });
      const lastTab = tabEls[tabEls.length - 1];
      if (!lastTab) {
        pill.style.setProperty("display", "none", "important");
        return null;
      }
      const tabsRoot = lastTab.closest(".MuiTabs-root");
      const lr = lastTab.getBoundingClientRect();
      let flowAnchor = lastTab;
      if (tabsRoot) {
        const holdsRightSide = Array.from(tabsRoot.querySelectorAll("a, button, [role='tab']")).some(isRightSide);
        const tr = tabsRoot.getBoundingClientRect();
        flowAnchor = !holdsRightSide && tr.right - lr.right < 48 ? tabsRoot : null;
      }
      ["display", "position", "top", "left", "right", "z-index", "transform", "margin"].forEach((k) => pill.style.removeProperty(k));
      if (flowAnchor) {
        if (flowAnchor.nextElementSibling !== pill) flowAnchor.insertAdjacentElement("afterend", pill);
        return pill;
      }
      const host = scope === document ? document.body : scope;
      if (pill.parentElement !== host) host.appendChild(pill);
      const rightLefts = Array.from(scope.querySelectorAll("a, button, [role='tab']")).filter((el) => el !== pill && isRightSide(el)).map((el) => el.getBoundingClientRect()).filter((r) => r.width > 0 && r.height > 0 && r.top >= -4 && r.top < 96).map((r) => r.left);
      const rightEdge = rightLefts.length ? Math.min(...rightLefts) : window.innerWidth;
      const pw = pill.offsetWidth || 110;
      const ph = pill.offsetHeight || 28;
      if (rightEdge - lr.right < pw + 16) {
        pill.style.setProperty("display", "none", "important");
        return null;
      }
      pill.style.setProperty("position", "absolute", "important");
      const op = pill.offsetParent;
      const plain = !op || op === document.body || op === document.documentElement;
      const base = plain ? { left: -window.scrollX, top: -window.scrollY } : op.getBoundingClientRect();
      const left = lr.right - base.left + (plain ? 0 : op.scrollLeft) + 8;
      const top = lr.top - base.top + (plain ? 0 : op.scrollTop) + (lr.height - ph) / 2;
      pill.style.setProperty("left", `${Math.round(left)}px`, "important");
      pill.style.setProperty("top", `${Math.round(top)}px`, "important");
      pill.style.setProperty("right", "auto", "important");
      pill.style.setProperty("margin", "0", "important");
      pill.style.setProperty("z-index", "3", "important");
      return pill;
    }
    pill.style.removeProperty("display");
    pill.style.removeProperty("position");
    pill.style.removeProperty("top");
    pill.style.removeProperty("right");
    pill.style.removeProperty("z-index");
    pill.style.removeProperty("transform");
    pill.style.removeProperty("margin");
    const toolbar = document.querySelector("header .MuiToolbar-root, .MuiAppBar-root .MuiToolbar-root, header.MuiAppBar-root, header");
    if (!toolbar) return null;
    const menuBtn = Array.from(toolbar.querySelectorAll("button")).find((b) => {
      if (b === pill) return false;
      const lbl = (b.getAttribute("aria-label") || "").toLowerCase();
      return lbl.includes("menu") || lbl.includes("drawer");
    }) || Array.from(toolbar.querySelectorAll("button")).filter((b) => b !== pill).pop();
    if (menuBtn && menuBtn.parentElement) {
      if (pill.parentElement !== menuBtn.parentElement || pill.nextElementSibling !== menuBtn) {
        menuBtn.parentElement.insertBefore(pill, menuBtn);
      }
    } else if (pill.parentElement !== toolbar) {
      toolbar.appendChild(pill);
    }
    return pill;
  };
  var refreshSyncBar = () => {
    if (isFallback() || prefs.showPill === false) {
      const old = document.getElementById("gl-sync-pill");
      if (old) old.remove();
      const dotOv = document.getElementById("gl-dot-overlay");
      if (dotOv) dotOv.remove();
      return;
    }
    const noKey = !state.tmConfig.token;
    const tip = noKey ? "Teyvat.me API key not saved (tap to configure)" : "Teyvat.me API key saved (tap to manage)";
    const pill = ensureSyncBar();
    if (pill) {
      pill.classList.add("is-visible");
      pill.classList.toggle("is-warn", noKey);
      pill.title = tip;
      const lbl = pill.querySelector(".gl-sync-label");
      if (lbl) lbl.textContent = "teyvat.me";
    }
    const navSt = document.querySelector('#gl-nav .gl-nav-item[data-nav-id="status"]');
    if (navSt) {
      navSt.classList.toggle("is-warn", noKey);
      navSt.title = tip;
    }
  };

  // src/godqs/settings-page.js
  var syncHelpCardState = () => {
    const card = document.getElementById("gl-help-card");
    if (!card) return;
    const ready = Boolean(state.tmConfig.token);
    card.querySelectorAll(".gl-tm-dot").forEach((d) => d.classList.toggle("is-ready", ready));
    card.querySelectorAll("input.gl-ctrl-sw[data-gl-pref]").forEach((sw) => {
      const k = sw.dataset.glPref;
      if (k in prefs) sw.checked = Boolean(prefs[k]);
    });
  };
  var syncDbHeaderButtonState = () => {
    try {
      refreshSyncBar();
    } catch (_) {
    }
    syncHelpCardState();
    const teamsDot = document.querySelector("#gl-tm-teams-btn .gl-tm-dot");
    if (teamsDot) teamsDot.classList.toggle("is-ready", Boolean(state.tmConfig.token));
    const el = document.getElementById("gl-tm-db-status");
    if (!el) return;
    const ready = Boolean(state.tmConfig.token);
    el.classList.toggle("is-ready", ready);
    const dot = el.querySelector(".gl-tm-dot");
    if (dot) dot.classList.toggle("is-ready", ready);
    const lbl = el.querySelector(".gl-tm-db-text");
    const want = ready ? "Teyvat.me" : "Not Connected";
    if (lbl && lbl.textContent !== want) lbl.textContent = want;
  };
  var tagS = (el, v) => {
    if (el && el.getAttribute("data-gl-s") !== v) el.setAttribute("data-gl-s", v);
  };
  var enhanceSettingsMobileUI = () => {
    if (getRoute() !== "settings") return;
    const rootEl = document.getElementById("root");
    if (!rootEl) return;
    rootEl.querySelectorAll("button").forEach((btn) => {
      const txt = (btn.textContent || "").toLowerCase();
      if (!txt.includes("let it snow")) return;
      let row = btn.parentElement;
      for (let i = 0; i < 4 && row && row !== rootEl; i++) {
        const rTxt = (row.textContent || "").toLowerCase();
        if (rTxt.includes("language") && row.children.length === 2) {
          tagS(row, "lang-row");
          break;
        }
        row = row.parentElement;
      }
    });
    const makeCardCollapsible = (card, key, matchWord) => {
      if (!card) return;
      if (card.getAttribute("data-gl-c-init") === "1") {
        if (typeof card._glApply === "function") card._glApply();
        return;
      }
      const mw = matchWord.toLowerCase();
      const directChildren = Array.from(card.children).filter(
        (ch) => ch.nodeType === 1 && ch.tagName !== "SCRIPT" && ch.tagName !== "STYLE"
      );
      let head = directChildren.find((ch) => {
        const ct = (ch.textContent || "").trim().toLowerCase();
        return ct.includes(mw) && ct.length < 48;
      });
      if (!head) head = card.querySelector(".MuiCardHeader-root");
      if (!head) return;
      const fullText = (card.textContent || "").toLowerCase();
      if (fullText.includes("let it snow") || fullText.includes("clipboard")) return;
      card.setAttribute("data-gl-c-init", "1");
      head.setAttribute("data-gl-s-head", "1");
      if (!head.querySelector(".gl-s-caret")) {
        const caret = document.createElement("span");
        caret.className = "gl-s-caret";
        caret.textContent = "▼";
        head.appendChild(caret);
      }
      const getBodyEls = () => {
        const all = Array.from(card.children);
        const idx = all.indexOf(head);
        return idx >= 0 ? all.slice(idx + 1) : [];
      };
      if (!prefs.collapsed) prefs.collapsed = {};
      const applyState = (isCollapsed) => {
        card.setAttribute("data-gl-s-collapsed", isCollapsed ? "1" : "0");
        const v = isCollapsed ? "none" : "";
        getBodyEls().forEach((el) => {
          if (el.style.display !== v) el.style.display = v;
        });
      };
      card._glApply = () => applyState(Boolean(prefs.collapsed[key]));
      applyState(Boolean(prefs.collapsed[key]));
      head.addEventListener("click", (e) => {
        if (e.target.closest("button, a, input")) return;
        prefs.collapsed[key] = !prefs.collapsed[key];
        savePrefs();
        applyState(prefs.collapsed[key]);
      });
    };
    const allCards = Array.from(rootEl.querySelectorAll(".MuiCard-root, .MuiPaper-root"));
    const findInnermost = (pred) => allCards.filter(pred).find((c) => !allCards.some((o) => o !== c && c.contains(o) && pred(o)));
    const sillyCard = findInnermost((c) => {
      const tx = (c.textContent || "").toLowerCase();
      return tx.includes("silly optimizer") && tx.includes("discord") && !tx.includes("storage usage") && !tx.includes("let it snow");
    });
    if (sillyCard) makeCardCollapsible(sillyCard, "silly", "Silly Optimizer");
    const storageCard = findInnermost((c) => {
      const tx = (c.textContent || "").toLowerCase();
      return tx.includes("storage usage") && tx.includes("5 mb") && !tx.includes("silly optimizer") && !tx.includes("clipboard");
    });
    if (storageCard) makeCardCollapsible(storageCard, "storage", "Storage Usage");
    const ensureHelpBelowSettings = () => {
      if (document.getElementById("gl-help-card")) {
        syncHelpCardState();
        return;
      }
      const langBtn = Array.from(rootEl.querySelectorAll("button")).find(
        (b) => (b.textContent || "").toLowerCase().includes("language:")
      );
      let langRow = langBtn ? langBtn.parentElement : null;
      while (langRow && langRow !== rootEl && !(langRow.textContent || "").toLowerCase().includes("let it snow")) {
        langRow = langRow.parentElement;
      }
      if (!langRow || langRow === rootEl || !langRow.parentNode) return;
      const card = document.createElement("div");
      card.id = "gl-help-card";
      if (!prefs.collapsed) prefs.collapsed = {};
      if (prefs.collapsed.help !== false) card.classList.add("is-collapsed");
      const head = document.createElement("div");
      head.id = "gl-help-head";
      head.innerHTML = '<span id="gl-help-head-title">Genshin Optimizer Database Quick Sync</span><span class="gl-s-caret">▼</span>';
      head.addEventListener("click", () => {
        const isC = card.classList.toggle("is-collapsed");
        prefs.collapsed.help = isC;
        savePrefs();
      });
      const body = document.createElement("div");
      body.id = "gl-help-body";
      const actions = document.createElement("div");
      actions.className = "gl-ctrl-actions";
      const apiBtn = document.createElement("button");
      apiBtn.type = "button";
      apiBtn.className = "gl-tm-btn";
      apiBtn.innerHTML = '<span class="gl-tm-dot ' + (state.tmConfig.token ? "is-ready" : "") + '"></span><span>API</span>';
      apiBtn.title = "Teyvat.me API settings";
      apiBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        openApiSettingsModal();
      });
      actions.append(apiBtn);
      const toggles = document.createElement("div");
      toggles.className = "gl-ctrl-toggles";
      const toggleDefs = [
        ["updatedUi", "Updated UI", "Mobile only. Restyles the character and team page tabs and hides the large character picture. Off restores GO's original look on those pages. The settings page and Sync Teams are not affected."],
        ["showPill", "Title bar status pill", "Shows the teyvat.me status indicator in GO's top bar and bottom nav bar (mobile and desktop). Turn off to remove status indicator access outside fallback mode."],
        ["nav", "Bottom nav bar", "Shows the floating nav bar for quick page switching."],
        ["autoHideNav", "Hide nav on scroll", "Slides the nav bar away while you scroll down and brings it back when you scroll up."],
        ["hideTopBar", "Hide top title bar", "Hides GO's top title bar to free up screen space; the nav bar takes over navigation."],
        ["noKeyboard", "Block keyboard popup", "Stops the on-screen keyboard from opening on its own; it only opens when you tap a field yourself."]
      ];
      const MOBILE_ONLY_PREFS = /* @__PURE__ */ new Set(["nav", "autoHideNav", "hideTopBar", "updatedUi"]);
      let navRow = null;
      const syncNavRow = () => {
        if (navRow) navRow.style.setProperty("display", prefs.hideTopBar ? "none" : "", "important");
      };
      toggleDefs.forEach(([key, label, desc]) => {
        const row = document.createElement("label");
        row.className = "gl-ctrl-row";
        if (MOBILE_ONLY_PREFS.has(key)) row.setAttribute("data-gl-mobile-only", "1");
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
        info.addEventListener("keydown", (e) => {
          if (e.key === "Enter" || e.key === " ") toggleTip(e);
        });
        txt.appendChild(info);
        const sw = document.createElement("input");
        sw.type = "checkbox";
        sw.className = "gl-ctrl-sw";
        sw.dataset.glPref = key;
        sw.checked = Boolean(prefs[key]);
        sw.addEventListener("change", () => {
          prefs[key] = sw.checked;
          if (key === "hideTopBar") {
            syncNavRow();
            const cur = new Set(getNavHidden());
            if (sw.checked && prefs.showPill !== false) cur.delete("status");
            else cur.add("status");
            prefs.navHidden = Array.from(cur);
          }
          if (key === "showPill" && !sw.checked) {
            const dotOv = document.getElementById("gl-dot-overlay");
            if (dotOv) dotOv.remove();
          }
          savePrefs();
          applyPrefs();
          if ((key === "hideTopBar" || key === "showPill") && typeof window.__glRenderOrderList === "function") {
            window.__glRenderOrderList();
          }
          schedule();
          toast(label + ": " + (prefs[key] ? "on" : "off"));
        });
        row.append(txt, sw, tip);
        toggles.appendChild(row);
        if (key === "nav") navRow = row;
      });
      syncNavRow();
      const helpDetails = document.createElement("details");
      helpDetails.className = "gl-ctrl-help";
      helpDetails.innerHTML = `
          <summary>Quick Setup</summary>
          <ul>
            <li><b>API Key:</b> Tap <b>API</b> above (or the green/amber dot in the top bar) and paste your read-only token (stored locally via Violentmonkey).</li>
            <li><b>Per-DB Account:</b> Open any database's <b>Upload</b> menu to pick its default Teyvat.me account and run manual syncs.</li>
            <li><b>Title Bar API Dot:</b> Shows green when your Teyvat.me API key is saved or amber when missing — tap it on any page to open API settings.</li>
            <li><b>Teams Sync:</b> On the <b>Teams</b> page, tap <b>Sync Teams</b> (reads local cache first; tap <b>Refresh API</b> when you want a fresh pull). Bare <code>Traveler</code> maps to your active element automatically.</li>
            <li><b>Mobile Toggles:</b> Use the switches above to toggle UI polish, bottom nav, hide-on-scroll, title-bar hiding, keyboard block, and character art hiding.</li>
          </ul>
        `;
      const navDetails = document.createElement("details");
      navDetails.className = "gl-ctrl-help";
      navDetails.setAttribute("data-gl-mobile-only", "1");
      const navSum = document.createElement("summary");
      navSum.textContent = "Nav bar style";
      const navOpts = document.createElement("div");
      navOpts.className = "gl-nav-opts";
      const makeSegRow = (labelText, key, choices) => {
        const row = document.createElement("div");
        row.className = "gl-nav-opt-row";
        const sp = document.createElement("span");
        sp.textContent = labelText;
        const seg = document.createElement("div");
        seg.className = "gl-seg";
        seg.style.setProperty("display", "flex", "important");
        seg.style.setProperty("flex-direction", "row", "important");
        seg.style.setProperty("flex-wrap", "nowrap", "important");
        seg.style.setProperty("align-items", "center", "important");
        seg.style.setProperty("width", "156px", "important");
        seg.style.setProperty("max-width", "62%", "important");
        seg.style.setProperty("gap", "3px", "important");
        seg.style.setProperty("padding", "3px", "important");
        const btns = [];
        const curVal = prefs[key] || choices[0][0];
        choices.forEach(([val, lbl, iconSvg]) => {
          const b = document.createElement("button");
          b.type = "button";
          b.title = lbl;
          b.setAttribute("aria-label", lbl);
          b.style.setProperty("flex", "1 1 0%", "important");
          b.style.setProperty("width", "auto", "important");
          b.style.setProperty("min-width", "0", "important");
          b.style.setProperty("height", "30px", "important");
          b.style.setProperty("padding", "0", "important");
          b.style.setProperty("display", "inline-flex", "important");
          b.style.setProperty("align-items", "center", "important");
          b.style.setProperty("justify-content", "center", "important");
          if (iconSvg) b.innerHTML = iconSvg;
          else b.textContent = lbl;
          if (curVal === val) b.classList.add("is-active");
          b.addEventListener("click", () => {
            prefs[key] = val;
            btns.forEach((x) => x.btn.classList.toggle("is-active", x.val === val));
            savePrefs();
            applyPrefs();
          });
          btns.push({ val, btn: b });
          seg.appendChild(b);
        });
        row.append(sp, seg);
        return row;
      };
      const isValidColor = (val) => {
        const s = String(val || "").trim();
        if (!s) return false;
        const probe = new Option().style;
        probe.color = s;
        return probe.color !== "";
      };
      const hsvToRgb = (h, s, v) => {
        const c = v * s;
        const x = c * (1 - Math.abs(h / 60 % 2 - 1));
        const m = v - c;
        let r = 0, g = 0, b = 0;
        if (h < 60) [r, g, b] = [c, x, 0];
        else if (h < 120) [r, g, b] = [x, c, 0];
        else if (h < 180) [r, g, b] = [0, c, x];
        else if (h < 240) [r, g, b] = [0, x, c];
        else if (h < 300) [r, g, b] = [x, 0, c];
        else [r, g, b] = [c, 0, x];
        return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)];
      };
      const rgbToHex = (r, g, b) => "#" + [r, g, b].map((n) => Math.max(0, Math.min(255, n)).toString(16).padStart(2, "0")).join("");
      const rgbToHsv = (r, g, b) => {
        r /= 255;
        g /= 255;
        b /= 255;
        const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
        let h = 0;
        if (d) {
          if (max === r) h = (g - b) / d % 6;
          else if (max === g) h = (b - r) / d + 2;
          else h = (r - g) / d + 4;
          h *= 60;
          if (h < 0) h += 360;
        }
        return [h, max ? d / max : 0, max];
      };
      const parseToRgb = (str, fallbackHex) => {
        const probe = document.createElement("span");
        probe.style.color = isValidColor(str) ? str : fallbackHex;
        document.body.appendChild(probe);
        const comp = getComputedStyle(probe).color;
        probe.remove();
        const m = comp.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/i);
        return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : [144, 202, 249];
      };
      const openColorPicker = (title, initialColor, fallbackHex, onApply, onReset) => {
        const old = document.getElementById("gl-color-overlay");
        if (old) old.remove();
        const startRgb = parseToRgb(initialColor || fallbackHex, fallbackHex);
        let [h, s, v] = rgbToHsv(startRgb[0], startRgb[1], startRgb[2]);
        const overlay = document.createElement("div");
        overlay.id = "gl-color-overlay";
        const card2 = document.createElement("div");
        card2.className = "gl-cp-card";
        const hdr = document.createElement("div");
        hdr.className = "gl-cp-hdr";
        const tSpan = document.createElement("span");
        tSpan.textContent = title;
        const prevDot = document.createElement("span");
        prevDot.className = "gl-cp-preview";
        hdr.append(tSpan, prevDot);
        const sv = document.createElement("div");
        sv.className = "gl-cp-sv";
        const svW = document.createElement("div");
        svW.className = "gl-cp-sv-white";
        const svB = document.createElement("div");
        svB.className = "gl-cp-sv-black";
        const thumb = document.createElement("div");
        thumb.className = "gl-cp-thumb";
        sv.append(svW, svB, thumb);
        const hue = document.createElement("input");
        hue.type = "range";
        hue.min = "0";
        hue.max = "359";
        hue.className = "gl-cp-hue";
        hue.value = String(Math.round(h));
        const presets = document.createElement("div");
        presets.className = "gl-cp-presets";
        ["#90caf9", "#38bdf8", "#4ade80", "#f59e0b", "#f43f5e", "#a78bfa", "#141c2f", "#0f172a"].forEach((hex) => {
          const b = document.createElement("button");
          b.type = "button";
          b.className = "gl-cp-preset";
          b.style.background = hex;
          b.addEventListener("click", () => {
            const rgb = parseToRgb(hex, fallbackHex);
            [h, s, v] = rgbToHsv(rgb[0], rgb[1], rgb[2]);
            hue.value = String(Math.round(h));
            render();
          });
          presets.appendChild(b);
        });
        const inputs = document.createElement("div");
        inputs.className = "gl-cp-inputs";
        const hexIn = document.createElement("input");
        hexIn.type = "text";
        hexIn.placeholder = "#hex";
        const rgbIn = document.createElement("input");
        rgbIn.type = "text";
        rgbIn.placeholder = "rgb(r, g, b)";
        inputs.append(hexIn, rgbIn);
        const ftr = document.createElement("div");
        ftr.className = "gl-cp-ftr";
        const resetBtn = document.createElement("button");
        resetBtn.type = "button";
        resetBtn.className = "gl-tm-btn is-danger";
        resetBtn.textContent = "Reset";
        const cancelBtn = document.createElement("button");
        cancelBtn.type = "button";
        cancelBtn.className = "gl-tm-btn is-ghost";
        cancelBtn.textContent = "Cancel";
        const applyBtn = document.createElement("button");
        applyBtn.type = "button";
        applyBtn.className = "gl-tm-btn is-primary";
        applyBtn.textContent = "Apply";
        ftr.append(resetBtn, cancelBtn, applyBtn);
        let currentHex = rgbToHex(startRgb[0], startRgb[1], startRgb[2]);
        const render = (skipInputs = false) => {
          const rgb = hsvToRgb(h, s, v);
          currentHex = rgbToHex(rgb[0], rgb[1], rgb[2]);
          sv.style.background = `hsl(${Math.round(h)}, 100%, 50%)`;
          thumb.style.left = `${s * 100}%`;
          thumb.style.top = `${(1 - v) * 100}%`;
          prevDot.style.background = currentHex;
          if (!skipInputs) {
            hexIn.value = currentHex;
            rgbIn.value = `rgb(${rgb[0]}, ${rgb[1]}, ${rgb[2]})`;
          }
        };
        render();
        let dragging = false;
        const pickSv = (e) => {
          const rect = sv.getBoundingClientRect();
          const px = Math.max(0, Math.min(rect.width, e.clientX - rect.left));
          const py = Math.max(0, Math.min(rect.height, e.clientY - rect.top));
          s = rect.width ? px / rect.width : 0;
          v = rect.height ? 1 - py / rect.height : 0;
          render();
        };
        sv.addEventListener("pointerdown", (e) => {
          dragging = true;
          sv.setPointerCapture(e.pointerId);
          pickSv(e);
        });
        sv.addEventListener("pointermove", (e) => {
          if (dragging) pickSv(e);
        });
        sv.addEventListener("pointerup", () => {
          dragging = false;
        });
        sv.addEventListener("pointercancel", () => {
          dragging = false;
        });
        hue.addEventListener("input", () => {
          h = Number(hue.value) || 0;
          render();
        });
        const onText = (el) => {
          const val = el.value.trim();
          if (!isValidColor(val)) return;
          const rgb = parseToRgb(val, fallbackHex);
          [h, s, v] = rgbToHsv(rgb[0], rgb[1], rgb[2]);
          hue.value = String(Math.round(h));
          render(true);
          currentHex = rgbToHex(rgb[0], rgb[1], rgb[2]);
        };
        hexIn.addEventListener("input", () => onText(hexIn));
        rgbIn.addEventListener("input", () => onText(rgbIn));
        const close = () => overlay.remove();
        resetBtn.addEventListener("click", () => {
          if (onReset) onReset();
          close();
        });
        cancelBtn.addEventListener("click", close);
        overlay.addEventListener("click", (e) => {
          if (e.target === overlay) close();
        });
        applyBtn.addEventListener("click", () => {
          onApply(currentHex);
          close();
        });
        card2.append(hdr, sv, hue, presets, inputs, ftr);
        overlay.appendChild(card2);
        document.body.appendChild(overlay);
      };
      const makeColorSegRow = () => {
        const row = document.createElement("div");
        row.className = "gl-nav-opt-row";
        const sp = document.createElement("span");
        sp.textContent = "Color";
        const seg = document.createElement("div");
        seg.className = "gl-seg gl-seg-2";
        seg.style.setProperty("display", "flex", "important");
        seg.style.setProperty("flex-direction", "row", "important");
        seg.style.setProperty("flex-wrap", "nowrap", "important");
        seg.style.setProperty("align-items", "center", "important");
        seg.style.setProperty("width", "156px", "important");
        seg.style.setProperty("max-width", "62%", "important");
        seg.style.setProperty("gap", "3px", "important");
        seg.style.setProperty("padding", "3px", "important");
        const makeBtn = (lbl, key, fallbackHex) => {
          const b = document.createElement("button");
          b.type = "button";
          const dot = document.createElement("span");
          dot.className = "gl-seg-dot";
          dot.style.background = prefs[key] || fallbackHex;
          b.title = lbl;
          b.setAttribute("aria-label", lbl);
          b.append(dot);
          b.addEventListener("click", () => {
            openColorPicker(
              lbl + " color",
              prefs[key] || fallbackHex,
              fallbackHex,
              (hex) => {
                prefs[key] = hex;
                dot.style.background = hex;
                savePrefs();
                applyPrefs();
              },
              () => {
                prefs[key] = "";
                dot.style.background = fallbackHex;
                savePrefs();
                applyPrefs();
              }
            );
          });
          return b;
        };
        seg.append(makeBtn("Accent", "navAccent", "#90caf9"), makeBtn("Background", "navBg", "#141c2f"));
        row.append(sp, seg);
        return row;
      };
      const EYE_ON = '<svg viewBox="0 0 24 24"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7-11-7-11-7z"/><circle cx="12" cy="12" r="3"/></svg>';
      const EYE_OFF = '<svg viewBox="0 0 24 24"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>';
      const orderWrap = document.createElement("div");
      orderWrap.className = "gl-nav-order-wrap";
      const orderHdr = document.createElement("div");
      orderHdr.className = "gl-nav-order-hdr";
      const orderTitle = document.createElement("span");
      orderTitle.textContent = "Icon order & visibility";
      const orderReset = document.createElement("button");
      orderReset.type = "button";
      orderReset.className = "gl-tm-mini-btn";
      orderReset.textContent = "Reset";
      orderHdr.append(orderTitle, orderReset);
      const orderList = document.createElement("div");
      orderList.className = "gl-nav-order-list";
      const MAIN_NAV_IDS = ["characters", "artifacts", "teams", "weapons", "settings"];
      const renderOrderList = () => {
        const ord = getNavOrder();
        const hiddenSet = new Set(getNavHidden());
        const visibleMainCount = MAIN_NAV_IDS.filter((m) => !hiddenSet.has(m)).length;
        orderList.innerHTML = "";
        let visIdx = 0;
        ord.forEach((id, idx) => {
          if (id === "status" && prefs.showPill === false) return;
          const def = NAV_ITEMS.find((x) => x.id === id);
          if (!def) return;
          visIdx++;
          const isHidden = hiddenSet.has(id);
          const lockHide = MAIN_NAV_IDS.includes(id) && !isHidden && visibleMainCount <= 1;
          const itemRow = document.createElement("div");
          itemRow.className = "gl-nav-order-item" + (isHidden ? " is-hidden-tab" : "");
          const nm = document.createElement("span");
          nm.textContent = `${visIdx}. ${def.label}`;
          const btns = document.createElement("span");
          btns.className = "gl-nav-order-btns";
          const eye = document.createElement("button");
          eye.type = "button";
          eye.className = isHidden ? "" : "is-eye-on";
          eye.disabled = lockHide;
          eye.title = lockHide ? id === "status" ? "Show at least 2 main icons to hide Status" : "Keep at least 1 main icon visible" : isHidden ? `Show ${def.label}` : `Hide ${def.label}`;
          eye.innerHTML = isHidden ? EYE_OFF : EYE_ON;
          eye.addEventListener("click", () => {
            const cur = new Set(getNavHidden());
            const curMainVisible = MAIN_NAV_IDS.filter((m) => !cur.has(m)).length;
            if (cur.has(id)) {
              cur.delete(id);
            } else {
              if (curMainVisible <= 1) {
                toast(id === "status" ? "Show at least 2 main icons to hide Status" : "Keep at least 1 main icon visible");
                return;
              }
              cur.add(id);
            }
            prefs.navHidden = Array.from(cur);
            savePrefs();
            applyNavVisibility();
            renderOrderList();
          });
          const up = document.createElement("button");
          up.type = "button";
          up.textContent = "▲";
          up.disabled = idx === 0;
          up.addEventListener("click", () => {
            const next = ord.slice();
            [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
            prefs.navOrder = next;
            savePrefs();
            reorderNavButtons();
            renderOrderList();
          });
          const dn = document.createElement("button");
          dn.type = "button";
          dn.textContent = "▼";
          dn.disabled = idx === ord.length - 1;
          dn.addEventListener("click", () => {
            const next = ord.slice();
            [next[idx + 1], next[idx]] = [next[idx], next[idx + 1]];
            prefs.navOrder = next;
            savePrefs();
            reorderNavButtons();
            renderOrderList();
          });
          btns.append(eye, up, dn);
          itemRow.append(nm, btns);
          orderList.appendChild(itemRow);
        });
      };
      orderReset.addEventListener("click", () => {
        prefs.navOrder = DEFAULT_NAV_ORDER.slice();
        prefs.navHidden = prefs.hideTopBar && prefs.showPill !== false ? [] : ["status"];
        savePrefs();
        reorderNavButtons();
        applyNavVisibility();
        renderOrderList();
      });
      window.__glRenderOrderList = renderOrderList;
      renderOrderList();
      orderWrap.append(orderHdr, orderList);
      const POS_ICONS = {
        bottom: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M3 15.5h18"/><path d="M7.5 18h9"/></svg>',
        top: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M3 8.5h18"/><path d="M7.5 6h9"/></svg>',
        floating: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2.5"/><rect x="6.5" y="13.5" width="11" height="4" rx="2" fill="currentColor" stroke="none"/></svg>'
      };
      const SIZE_ICONS = {
        compact: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><rect x="4" y="13" width="16" height="4" rx="1.5"/></svg>',
        normal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><rect x="4" y="10" width="16" height="7" rx="2"/></svg>',
        large: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><rect x="4" y="6" width="16" height="11" rx="2.5"/></svg>'
      };
      navOpts.append(
        makeSegRow("Position", "navPos", [["bottom", "Bottom", POS_ICONS.bottom], ["top", "Top", POS_ICONS.top], ["floating", "Float", POS_ICONS.floating]]),
        makeSegRow("Size", "navSize", [["compact", "Small", SIZE_ICONS.compact], ["normal", "Normal", SIZE_ICONS.normal], ["large", "Large", SIZE_ICONS.large]]),
        makeColorSegRow(),
        orderWrap
      );
      navDetails.append(navSum, navOpts);
      body.append(actions, toggles, navDetails, helpDetails);
      const refCard = storageCard || sillyCard;
      if (refCard) {
        const refTitle = refCard.querySelector(".MuiTypography-h5, .MuiTypography-h6, .MuiCardHeader-title, h5, h6");
        const csCard = window.getComputedStyle(refCard);
        if (csCard.backgroundColor && csCard.backgroundColor !== "rgba(0, 0, 0, 0)") {
          card.style.setProperty("background", csCard.backgroundColor, "important");
        }
        if (csCard.borderRadius) card.style.setProperty("border-radius", csCard.borderRadius, "important");
        if (refTitle) {
          const csT = window.getComputedStyle(refTitle);
          head.style.setProperty("font-family", csT.fontFamily, "important");
          head.style.setProperty("font-size", csT.fontSize, "important");
          head.style.setProperty("font-weight", csT.fontWeight, "important");
          head.style.setProperty("color", csT.color, "important");
          head.style.setProperty("line-height", csT.lineHeight, "important");
        }
      }
      card.append(head, body);
      langRow.parentNode.insertBefore(card, langRow);
    };
    ensureHelpBelowSettings();
    rootEl.querySelectorAll(".MuiCard-root").forEach((card) => {
      const ct = (card.textContent || "").toLowerCase();
      if (ct.includes("silly optimizer") && ct.includes("discord")) {
        card.querySelectorAll("div").forEach((div) => {
          if (div.getAttribute("data-gl-s")) return;
          const kids = Array.from(div.children);
          if (kids.length >= 2 && kids.length <= 4) {
            const btnCount = kids.filter(
              (k) => k.tagName === "BUTTON" || k.tagName === "A"
            ).length;
            const dt = (div.textContent || "").toLowerCase();
            if (btnCount >= 3 || btnCount >= 2 && dt.includes("app store")) {
              tagS(div, "btnrow");
            }
          }
        });
      }
    });
    rootEl.querySelectorAll(".MuiCard-root").forEach((card) => {
      if (!(card.textContent || "").toLowerCase().includes("storage usage")) return;
      tagS(card, "storage-card");
      const table = card.querySelector("table");
      if (table) tagS(table, "storage-table");
      const svg = card.querySelector("svg");
      if (svg) {
        let wrap = svg.parentElement;
        for (let i = 0; i < 4 && wrap && wrap !== card; i++) {
          if (wrap.querySelector("table")) {
            tagS(wrap, "storage-row");
            break;
          }
          wrap = wrap.parentElement;
        }
      }
    });
    rootEl.querySelectorAll(".MuiCard-root, .MuiPaper-root").forEach((card) => {
      const t = (card.textContent || "").toLowerCase();
      if (!t.includes("clipboard") || !t.includes("upload") || !t.includes("download") || !t.includes("delete")) return;
      if (card.querySelectorAll("button").length > 12) return;
      tagS(card, "db-card");
      const input = card.querySelector("input[type='text'], input:not([type])");
      if (input) {
        let p = input.parentElement;
        for (let i = 0; i < 4 && p && p !== card; i++) {
          const pt = (p.textContent || "").toLowerCase();
          if (pt.includes("current database") || pt.includes("swap") || pt.includes("database")) {
            tagS(p, "db-card-top");
            break;
          }
          p = p.parentElement;
        }
      }
      const charsLeaf = Array.from(card.querySelectorAll("*")).find(
        (el) => el.children.length <= 3 && /characters\s*:/i.test((el.textContent || "").trim()) && (el.textContent || "").length < 40
      );
      let statsEl = null;
      if (charsLeaf) {
        let s = charsLeaf.parentElement;
        for (let i = 0; i < 4 && s && s !== card; i++) {
          const st = (s.textContent || "").toLowerCase();
          if (st.includes("artifacts") && st.includes("weapons") && !st.includes("clipboard")) {
            statsEl = s;
            tagS(s, "db-stats");
            break;
          }
          s = s.parentElement;
        }
      }
      let bodyEl = null;
      if (statsEl) {
        let p = statsEl.parentElement;
        for (let i = 0; i < 4 && p && p !== card; i++) {
          const pt = (p.textContent || "").toLowerCase();
          if (pt.includes("clipboard") && pt.includes("upload") && pt.includes("download") && pt.includes("delete")) {
            if (p.getAttribute("data-gl-s") !== "db-card-top") {
              bodyEl = p;
              tagS(p, "db-card-body");
            }
            break;
          }
          p = p.parentElement;
        }
      }
      const searchRoot = bodyEl || card;
      const ctrlMatch = (el) => {
        const tx = (el.textContent || "").trim().toLowerCase();
        return tx === "clipboard" || tx === "upload" || tx === "download" || tx === "delete";
      };
      const uploadCtrl = Array.from(searchRoot.querySelectorAll("button, [role='button'], label, a")).find(
        (el) => (el.textContent || "").trim().toLowerCase().includes("upload")
      );
      if (uploadCtrl) {
        let g = uploadCtrl.parentElement;
        for (let i = 0; i < 6 && g && g !== card; i++) {
          const gt = (g.textContent || "").toLowerCase();
          const hasAll = gt.includes("clipboard") && gt.includes("upload") && gt.includes("download") && gt.includes("delete");
          if (hasAll && (!statsEl || !g.contains(statsEl))) {
            const hasTime = /\d{1,2}\/\d{1,2}\/\d{4}/.test(g.textContent || "");
            if (hasTime) {
              tagS(g, "db-right");
            } else {
              const directCtrls = Array.from(g.querySelectorAll("button, [role='button'], label, a")).filter(ctrlMatch);
              if (directCtrls.length >= 4) {
                tagS(g, "db-actions");
                break;
              }
            }
          }
          g = g.parentElement;
        }
      }
      Array.from((bodyEl || card).querySelectorAll("*")).forEach((el) => {
        if (el.children.length === 0 && /\d{1,2}\/\d{1,2}\/\d{4}/.test((el.textContent || "").trim())) {
          tagS(el, "db-time");
        }
      });
    });
  };

  // src/godqs/teyvat-connection.js
  var tmRequest = (path, { method = "GET", headers = {} } = {}) => {
    const token = state.tmConfig.token;
    if (!token) return Promise.reject(new Error("No Teyvat.me API token saved yet. Open Settings > Genshin Optimizer Database Quick Sync > API."));
    const url = `${TEYVAT_API_BASE}${path}`;
    const reqHeaders = {
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
      ...headers
    };
    const parseHeaders = (raw) => {
      const out = {};
      if (!raw) return out;
      String(raw).split(/\r?\n/).forEach((line) => {
        const idx = line.indexOf(":");
        if (idx > 0) out[line.slice(0, idx).trim().toLowerCase()] = line.slice(idx + 1).trim();
      });
      return out;
    };
    const buildError = (status, text, hdrs = {}) => {
      let msg = `HTTP ${status}`;
      try {
        const j = JSON.parse(text);
        if (j && (j.detail || j.title)) msg = `${j.title || "API Error"} (${status}): ${j.detail || j.code || ""}`.trim();
      } catch (_) {
      }
      if (status === 429) {
        const ra = Number(hdrs["retry-after"]);
        msg = `Rate limited by teyvat.me${Number.isFinite(ra) && ra > 0 ? ` — retry in ${Math.ceil(ra)}s` : ""}.`;
      }
      return new Error(msg);
    };
    if (typeof GM_xmlhttpRequest === "function") {
      return new Promise((resolve, reject) => {
        GM_xmlhttpRequest({
          method,
          url,
          headers: reqHeaders,
          timeout: 25e3,
          onload: (res) => {
            const hdrs = parseHeaders(res.responseHeaders);
            if (res.status === 304) return resolve({ status: 304, data: null, headers: hdrs });
            if (res.status >= 200 && res.status < 300) {
              try {
                return resolve({ status: res.status, data: JSON.parse(res.responseText), headers: hdrs });
              } catch (e) {
                return reject(new Error("Invalid JSON response from Teyvat.me."));
              }
            }
            reject(buildError(res.status, res.responseText, hdrs));
          },
          onerror: () => reject(new Error("Network error contacting teyvat.me.")),
          ontimeout: () => reject(new Error("Request to teyvat.me timed out."))
        });
      });
    }
    return Promise.reject(new Error("GM_xmlhttpRequest is unavailable; enable the @grant in Violentmonkey."));
  };
  var fetchTmAccounts = async () => {
    const res = await tmRequest("/accounts?limit=50");
    const raw = res.data;
    const list = Array.isArray(raw?.data) ? raw.data : Array.isArray(raw?.data?.accounts) ? raw.data.accounts : Array.isArray(raw?.accounts) ? raw.accounts : Array.isArray(raw) ? raw : [];
    state.tmConfig.accounts = list.map((a) => ({
      id: String(a.id),
      name: a.name || `Account ${a.id}`,
      uid: a.uid || "",
      server: a.server || "",
      latestSnapshotId: a.latest?.snapshotId || null,
      latestTakenAt: a.latest?.takenAt || null,
      summary: a.latest?.summary || null
    }));
    const hasMore = Boolean(raw && raw.meta && raw.meta.nextCursor);
    if (state.tmConfig.accounts.length > 0 && (!state.tmConfig.accountId || !hasMore && !state.tmConfig.accounts.some((a) => a.id === String(state.tmConfig.accountId)))) {
      state.tmConfig.accountId = state.tmConfig.accounts[0].id;
    }
    saveTmConfig();
    syncDbHeaderButtonState();
    return state.tmConfig.accounts;
  };
  var fetchTmGood = async ({ accountId = null } = {}) => {
    let resolvedId = accountId ? String(accountId).trim() : state.tmConfig.accountId;
    if (!resolvedId) {
      await fetchTmAccounts();
      resolvedId = state.tmConfig.accountId;
    }
    if (!resolvedId) {
      throw new Error("No Account ID configured. Open Settings > Genshin Optimizer Database Quick Sync > API.");
    }
    resolvedId = String(resolvedId);
    const cached = state.tmCache.byAccount[resolvedId];
    const hdrs = {};
    if (cached && cached.etag && cached.good) hdrs["If-None-Match"] = cached.etag;
    const res = await tmRequest(`/accounts/${encodeURIComponent(resolvedId)}/good`, { headers: hdrs });
    if (res.status === 304 && cached && cached.good) {
      cached.fetchedAt = (/* @__PURE__ */ new Date()).toISOString();
      saveTmCache();
      return { good: cached.good, fromCache: true, fetchedAt: cached.fetchedAt, accountId: resolvedId };
    }
    const good = res.data && res.data.data;
    if (!good || typeof good !== "object") {
      throw new Error("Teyvat.me returned an empty GOOD payload.");
    }
    const fetchedAt = (/* @__PURE__ */ new Date()).toISOString();
    state.tmCache.byAccount[resolvedId] = {
      etag: res.headers.etag || "",
      fetchedAt,
      snapshotId: good.metadata && good.metadata.snapshotId || null,
      good
    };
    saveTmCache();
    return { good, fromCache: false, fetchedAt, accountId: resolvedId };
  };

  // src/godqs/account-upload.js
  var importGoodIntoModal = async (dialog, good, accountId) => {
    const jsonText = JSON.stringify(good);
    const fileName = `teyvat_me_good_${accountId || state.tmConfig.accountId || "sync"}.json`;
    const fileInput = dialog.querySelector('input[type="file"]');
    if (fileInput) {
      try {
        const file = new File([jsonText], fileName, { type: "application/json" });
        const dt = new DataTransfer();
        dt.items.add(file);
        fileInput.files = dt.files;
        fileInput.dispatchEvent(new Event("change", { bubbles: true }));
        return "file";
      } catch (_) {
      }
    }
    const ta = dialog.querySelector("textarea");
    if (ta) {
      setReactTextareaValue(ta, jsonText);
      return "textarea";
    }
    try {
      if (typeof GM_setClipboard === "function") GM_setClipboard(jsonText, "text");
      else await navigator.clipboard.writeText(jsonText);
    } catch (_) {
    }
    return "clipboard";
  };

  // src/godqs/sync-buttons.js
  var injectDbHeaderButton = () => {
    if (getRoute() !== "settings") return;
    enhanceSettingsMobileUI();
    if (document.getElementById("gl-tm-db-status")) return;
    const rootEl = document.getElementById("root");
    if (!rootEl) return;
    const titleEl = Array.from(rootEl.querySelectorAll(".MuiTypography-root, .MuiCardHeader-title, h5, h6, p, span, div")).find(
      (el) => {
        if (el.children.length > 0) return false;
        return (el.textContent || "").trim() === "Database";
      }
    );
    if (!titleEl) return;
    const sectionCard = titleEl.closest(".MuiCard-root, .MuiPaper-root");
    if (sectionCard) {
      tagS(sectionCard, "db-section");
    }
    let hdrBar = titleEl.parentElement;
    if (hdrBar && (hdrBar.querySelectorAll("button").length >= 3 || hdrBar === sectionCard)) {
      const row = document.createElement("div");
      row.setAttribute("data-gl-s", "db-hdr");
      row.style.cssText = "";
      hdrBar.insertBefore(row, titleEl);
      row.appendChild(titleEl);
      hdrBar = row;
    } else if (hdrBar) {
      tagS(hdrBar, "db-hdr");
    }
    if (!hdrBar || hdrBar.querySelector("#gl-tm-db-status")) return;
    const statusEl = document.createElement("span");
    statusEl.id = "gl-tm-db-status";
    const ready = Boolean(state.tmConfig.token);
    statusEl.className = "gl-tm-db-status" + (ready ? " is-ready" : "");
    const csTitle = window.getComputedStyle(titleEl);
    statusEl.style.fontFamily = csTitle.fontFamily;
    statusEl.style.fontSize = csTitle.fontSize;
    statusEl.style.fontWeight = csTitle.fontWeight;
    statusEl.style.lineHeight = csTitle.lineHeight;
    statusEl.innerHTML = `<span class="gl-tm-dot ${ready ? "is-ready" : ""}"></span><span class="gl-tm-db-text">${ready ? "Teyvat.me" : "Not Connected"}</span>`;
    hdrBar.appendChild(statusEl);
  };
  var lastClickedDbName = "";
  var readCardDbName = (card) => {
    if (!card) return "";
    const m = (card.textContent || "").match(/Database\s*\d+/i);
    if (m) return m[0];
    const inp = card.querySelector("input[type='text'], input:not([type])");
    return inp && inp.value && inp.value.trim() ? inp.value.trim() : "";
  };
  var getDbSavedAccount = (dbKey) => {
    if (!state.tmConfig.dbAccounts || typeof state.tmConfig.dbAccounts !== "object") state.tmConfig.dbAccounts = {};
    if (state.tmConfig.dbAccounts[dbKey]) return String(state.tmConfig.dbAccounts[dbKey]);
    return state.tmConfig.accountId || (state.tmConfig.accounts[0]?.id ? String(state.tmConfig.accounts[0].id) : "");
  };
  var adoptUpdateBtn = (modal, bar) => {
    const block = bar.querySelector("#gl-tm-action-block");
    if (!block || block.querySelector('[data-gl-upd="1"]')) return;
    const real = Array.from(modal.querySelectorAll("button")).find(
      (el) => !bar.contains(el) && (el.textContent || "").trim().toLowerCase().includes("update database")
    );
    if (!real) return;
    const oldFooter = real.closest(".MuiCardContent-root, .MuiDialogActions-root, .MuiBox-root") || real.parentElement;
    real.dataset.glUpd = "1";
    block.insertBefore(real, block.firstChild);
    if (oldFooter && !oldFooter.contains(bar) && oldFooter.querySelectorAll("button, input, textarea").length === 0) {
      oldFooter.style.display = "none";
    }
  };
  var injectUploadSyncButton = () => {
    const modals = document.querySelectorAll(".MuiDialog-root, .MuiModal-root");
    modals.forEach((modal) => {
      if (modal.id === "gl-tm-backdrop") return;
      const existingBar = modal.querySelector("#gl-tm-upload-bar");
      if (existingBar) {
        adoptUpdateBtn(modal, existingBar);
        return;
      }
      const txt = (modal.textContent || "").toLowerCase();
      const isUploadModal = txt.includes("database upload") || txt.includes("load your json file") || txt.includes("update database") || txt.includes("or paste your data below") || Boolean(modal.querySelector('input[type="file"]')) && Boolean(modal.querySelector("textarea"));
      if (!isUploadModal) return;
      const content = modal.querySelector(".MuiDialogContent-root") || modal.querySelector(".MuiCardContent-root") || modal.querySelector(".MuiPaper-root, .MuiCard-root");
      if (!content) return;
      const modalDbKey = String(lastClickedDbName || "default").trim();
      const modalDbLabel = modalDbKey === "default" ? "Database" : modalDbKey;
      let selectedAccId = getDbSavedAccount(modalDbKey);
      const bar = document.createElement("div");
      bar.id = "gl-tm-upload-bar";
      bar.className = "gl-tm-upload-bar";
      const meta = document.createElement("div");
      meta.className = "gl-tm-upload-meta";
      const updateMeta = () => {
        meta.textContent = state.tmConfig.token ? `${modalDbLabel} · Account #${selectedAccId || "auto"}` : "Configure your API key in Settings > Genshin Optimizer Database Quick Sync > API";
      };
      updateMeta();
      const accRow = document.createElement("div");
      accRow.className = "gl-tm-up-row";
      const accLbl = document.createElement("label");
      accLbl.textContent = "Account:";
      const accSel = document.createElement("select");
      accSel.className = "gl-tm-up-select";
      const fillAccSel = (list) => {
        accSel.innerHTML = "";
        const items = list.length > 0 ? list : selectedAccId ? [{ id: selectedAccId, name: `Account #${selectedAccId}`, uid: "" }] : [];
        if (items.length === 0) {
          const opt = document.createElement("option");
          opt.value = "";
          opt.textContent = "Load accounts in API settings";
          accSel.appendChild(opt);
          selectedAccId = "";
          return;
        }
        items.forEach((a) => {
          const opt = document.createElement("option");
          opt.value = String(a.id);
          opt.textContent = `${a.name}${a.uid ? ` (${a.uid})` : ""} [#${a.id}]`;
          accSel.appendChild(opt);
        });
        if (!items.some((a) => String(a.id) === String(selectedAccId))) selectedAccId = String(items[0].id);
        accSel.value = String(selectedAccId);
      };
      fillAccSel(state.tmConfig.accounts);
      updateMeta();
      accSel.addEventListener("change", () => {
        selectedAccId = accSel.value;
        if (!state.tmConfig.dbAccounts) state.tmConfig.dbAccounts = {};
        state.tmConfig.dbAccounts[modalDbKey] = selectedAccId;
        saveTmConfig();
        updateMeta();
      });
      const refreshAccBtn = document.createElement("button");
      refreshAccBtn.type = "button";
      refreshAccBtn.className = "gl-tm-mini-btn";
      refreshAccBtn.textContent = "↻";
      refreshAccBtn.title = "Refresh accounts from Teyvat.me API";
      refreshAccBtn.addEventListener("click", async () => {
        if (!state.tmConfig.token) {
          openApiSettingsModal();
          return;
        }
        refreshAccBtn.disabled = true;
        try {
          const list = await fetchTmAccounts();
          fillAccSel(list);
          updateMeta();
          toast(`Loaded ${list.length} account(s)`);
        } catch (_) {
          toast("Could not load accounts");
        } finally {
          refreshAccBtn.disabled = false;
        }
      });
      accRow.append(accLbl, accSel, refreshAccBtn);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "gl-tm-btn is-primary";
      btn.textContent = "Sync from teyvat.me";
      btn.addEventListener("click", async (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!state.tmConfig.token) {
          openApiSettingsModal();
          return;
        }
        btn.disabled = true;
        meta.textContent = `Fetching #${selectedAccId || "auto"} from teyvat.me...`;
        try {
          const { good, fromCache, accountId: usedId } = await fetchTmGood({ accountId: selectedAccId || null });
          const mode = await importGoodIntoModal(modal, good, usedId);
          const c = Array.isArray(good.characters) ? good.characters.length : 0;
          const w = Array.isArray(good.weapons) ? good.weapons.length : 0;
          const a = Array.isArray(good.artifacts) ? good.artifacts.length : 0;
          meta.textContent = `Loaded${fromCache ? " (cached)" : ""}: ${c} chars, ${w} weapons, ${a} artifacts via ${mode}.`;
          toast(
            mode === "clipboard" ? "Copied GOOD JSON — paste into box" : `Synced ${modalDbLabel}: ${c}C / ${w}W / ${a}A`
          );
        } catch (err) {
          meta.textContent = err.message || String(err);
          toast("Teyvat.me sync failed", 2400);
        } finally {
          btn.disabled = false;
        }
      });
      bar.append(meta, accRow, btn);
      content.prepend(bar);
      const block = document.createElement("div");
      block.id = "gl-tm-action-block";
      const closeBtn = document.createElement("button");
      closeBtn.id = "gl-tm-close-upload";
      closeBtn.type = "button";
      closeBtn.className = "gl-tm-btn is-ghost";
      closeBtn.textContent = "Close";
      closeBtn.addEventListener("click", () => closeMuiModal(modal));
      block.appendChild(closeBtn);
      bar.appendChild(block);
      adoptUpdateBtn(modal, bar);
    });
  };
  var injectTeamsSyncButton = () => {
    const route = getRoute();
    if (route !== "teams") return;
    if (document.getElementById("gl-tm-teams-btn")) return;
    const rootEl = document.getElementById("root");
    if (!rootEl) return;
    const buttons = Array.from(rootEl.querySelectorAll("button"));
    const importBtn = buttons.find((b) => (b.textContent || "").trim().toLowerCase().includes("import team"));
    const addBtn = buttons.find((b) => (b.textContent || "").trim().toLowerCase().includes("add team"));
    const anchor = importBtn || addBtn;
    if (!anchor || !anchor.parentElement) return;
    let row = anchor.parentElement;
    if (row.children.length === 1 && row.parentElement && row.parentElement.children.length >= 2) {
      row = row.parentElement;
    }
    if (row.querySelector("#gl-tm-teams-btn")) return;
    const btn = document.createElement("button");
    btn.id = "gl-tm-teams-btn";
    btn.type = "button";
    btn.className = "gl-tm-btn gl-tm-teams-btn";
    btn.innerHTML = `<span class="gl-tm-dot ${state.tmConfig.token ? "is-ready" : ""}"></span><span>Sync Teams</span>`;
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      openTeamsSyncModal();
    });
    row.appendChild(btn);
    row.style.flexWrap = "wrap";
    if (getComputedStyle(row).display !== "flex" && getComputedStyle(row).display !== "grid") {
      row.style.display = "flex";
      row.style.gap = "8px";
    }
  };
  function trackClickedDatabase() {
    document.addEventListener("click", (e) => {
      const btn = e.target && e.target.closest ? e.target.closest("button, [role='button'], label") : null;
      if (!btn) return;
      if (!(btn.textContent || "").trim().toLowerCase().includes("upload")) return;
      lastClickedDbName = "";
      let cur = btn.parentElement;
      let dbCard = null;
      for (let i = 0; i < 8 && cur && cur !== document.body; i++) {
        if (cur.matches && cur.matches(".MuiCard-root, .MuiPaper-root")) {
          const inputs = cur.querySelectorAll("input[type='text'], input:not([type])");
          const tx = (cur.textContent || "").toLowerCase();
          if (inputs.length === 1 && (tx.includes("current database") || tx.includes("swap"))) {
            dbCard = cur;
            break;
          }
          if (!dbCard && inputs.length === 1) dbCard = cur;
        }
        cur = cur.parentElement;
      }
      if (!dbCard) return;
      lastClickedDbName = readCardDbName(dbCard);
    }, true);
  }

  // src/godqs/fallback-mode.js
  var setFallback = (on) => {
    writeStore(FALLBACK_KEY, Boolean(on));
    location.reload();
  };
  var makeInfoToggleRow = (label, desc, checked, onChange) => {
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
    info.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") toggleTip(e);
    });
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
  var buildFallbackRow = () => makeInfoToggleRow(
    "Fallback mode",
    "Removes every UI change this script makes to Genshin Optimizer and shows only an independent floating menu (Status, API, Teams, Account). Reloads the page.",
    isManualFallback(),
    (on) => setFallback(on)
  );
  var fbShadow = null;
  var getFbRoot = () => {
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
    st.textContent = ":host{all:initial;font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;font-size:14px;line-height:1.4;color:#e2e8f0;}\n" + LITE_CSS.replace(":root {", ":host {");
    fbShadow.appendChild(st);
    return fbShadow;
  };
  var removeInjectedUi = () => {
    ["gl-nav", "gl-sync-pill", "gl-help-card", "gl-tm-db-status", "gl-tm-teams-btn", "gl-tm-upload-bar", "gl-tm-action-block", "gl-color-overlay", "gl-dot-overlay"].forEach((id) => {
      const n = document.getElementById(id);
      if (n) n.remove();
    });
    document.querySelectorAll("[data-gl-s],[data-gl-c-init],[data-gl-s-head],[data-gl-s-collapsed],[data-gl-topbar-spacer],[data-gl-upd]").forEach((n) => ["data-gl-s", "data-gl-c-init", "data-gl-s-head", "data-gl-s-collapsed", "data-gl-topbar-spacer", "data-gl-upd"].forEach((a) => n.removeAttribute(a)));
  };
  var findUploadDialog = () => Array.from(document.querySelectorAll(".MuiDialog-root, .MuiModal-root")).find((m) => {
    const t = (m.textContent || "").toLowerCase();
    return t.includes("database upload") || t.includes("load your json file") || t.includes("update database") || t.includes("or paste your data below") || m.querySelector('input[type="file"]') && m.querySelector("textarea");
  });
  var runFallbackUploadSync = async (modal, accountId) => {
    try {
      toast("Fetching from teyvat.me...", 2e3);
      const { good, accountId: usedId } = await fetchTmGood({ accountId: accountId || null });
      const mode = await importGoodIntoModal(modal, good, usedId);
      toast(mode === "clipboard" ? "Copied GOOD JSON - paste into the box" : "Synced via " + mode, 2600);
    } catch (err) {
      toast(err && err.message || "Teyvat.me sync failed", 3e3);
    }
  };
  var fallbackUploadSync = () => {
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
      b.textContent = (a.name || "Account #" + a.id) + (a.uid ? " · UID " + a.uid : "") + (String(a.id) === String(state.tmConfig.accountId) ? " (default)" : "");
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
  var FB_COLLAPSED_KEY = "goLiteFbCollapsed";
  var FB_ICONS = {
    key: '<circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6"/><path d="m15.5 7.5 3 3L22 7l-3-3"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>',
    power: '<path d="M12 2v10"/><path d="M18.4 6.6a9 9 0 1 1-12.77.04"/>',
    right: '<polyline points="9 18 15 12 9 6"/>',
    left: '<polyline points="15 18 9 12 15 6"/>'
  };
  var fbIcon = (name) => '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + FB_ICONS[name] + "</svg>";
  var applyFbCollapsed = (dock, collapsed) => {
    dock.dataset.collapsed = collapsed ? "1" : "0";
    const h = dock.querySelector(".gl-fb-handle");
    if (!h) return;
    h.innerHTML = fbIcon(collapsed ? "left" : "right");
    h.title = collapsed ? "Show menu" : "Hide menu";
    h.setAttribute("aria-label", h.title);
  };
  var ensureFallbackMenu = () => {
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
  var startHealthCheck = () => {
    if (isManualFallback()) return;
    const t0 = Date.now();
    const timer = setInterval(() => {
      if (document.querySelector(".MuiAppBar-root") && document.querySelector(".MuiButton-root, .MuiCard-root, .MuiPaper-root")) {
        clearInterval(timer);
        return;
      }
      if (Date.now() - t0 < 2e4) return;
      clearInterval(timer);
      const rootEl = document.getElementById("root");
      if (!rootEl || rootEl.children.length === 0) return;
      state.autoFallback = true;
      removeInjectedUi();
      applyPrefs();
      schedule();
      toast("Site layout not recognised: fallback mode (basic features only). Reload to retry.", 5e3);
    }, 500);
  };

  // src/godqs/team-conversion.js
  var resolveTravelerKey = (payload) => {
    const chars = Array.isArray(payload?.characters) ? payload.characters : [];
    const travelers = chars.filter(
      (c) => c && typeof c.key === "string" && /^Traveler[A-Z][a-z]+$/.test(c.key)
    );
    if (travelers.length === 0) return null;
    travelers.sort((a, b) => (Number(b.level) || 0) - (Number(a.level) || 0));
    return travelers[0].key;
  };
  var normalizeCharKey = (entry, travelerKey = null) => {
    if (!entry) return null;
    let key = null;
    if (typeof entry === "string") key = entry;
    else if (typeof entry === "object") {
      key = entry.key || entry.characterKey || entry.charKey || null;
      if (!key && typeof entry.name === "string" && /^[A-Z][A-Za-z]+$/.test(entry.name.trim())) key = entry.name;
    }
    if (!key) return null;
    const trimmed = String(key).trim();
    if (trimmed.toLowerCase() === "traveler") return travelerKey || "Traveler";
    return trimmed;
  };
  var extractTeamsFromPayload = (payload) => {
    if (!payload || typeof payload !== "object") return [];
    if (payload.data && typeof payload.data === "object" && !payload.gi_wardrobe) {
      return extractTeamsFromPayload(payload.data);
    }
    const travelerKey = resolveTravelerKey(payload);
    const out = [];
    const skipped = [];
    const currentTeamKey = payload.gi_wardrobe && payload.gi_wardrobe.currentTeam !== void 0 ? String(payload.gi_wardrobe.currentTeam) : null;
    const pushFromObjectMap = (obj, activeKey = null) => {
      if (!obj || typeof obj !== "object" || Array.isArray(obj)) return;
      const keys = Object.keys(obj).sort((a, b) => {
        const na = Number(a);
        const nb = Number(b);
        if (!Number.isNaN(na) && !Number.isNaN(nb)) return na - nb;
        return a.localeCompare(b);
      });
      keys.forEach((slotKey, idx) => {
        const raw = obj[slotKey];
        if (!raw || typeof raw !== "object") return;
        const rawChars = raw.characters || raw.members || raw.slots || raw.loadoutData || [];
        const chars = Array.isArray(rawChars) ? rawChars.map((entry) => normalizeCharKey(entry, travelerKey)).filter(Boolean).slice(0, 4) : [];
        if (chars.length === 0) return;
        const name = String(raw.name || raw.title || raw.label || `Team ${slotKey || idx + 1}`).trim();
        if (chars.includes("Traveler")) {
          skipped.push(name);
          return;
        }
        out.push({
          slot: slotKey,
          name,
          description: raw.description ? String(raw.description) : "Imported from Teyvat.me",
          characters: chars,
          inUse: activeKey !== null && String(slotKey) === String(activeKey)
        });
      });
    };
    const pushFromArray = (arr) => {
      if (!Array.isArray(arr)) return;
      arr.forEach((raw, idx) => {
        if (!raw || typeof raw !== "object") return;
        const rawChars = raw.characters || raw.members || raw.slots || raw.loadoutData || raw.team || [];
        const chars = Array.isArray(rawChars) ? rawChars.map((entry) => normalizeCharKey(entry, travelerKey)).filter(Boolean).slice(0, 4) : [];
        if (chars.length === 0) return;
        const arrName = String(raw.name || raw.title || raw.label || `Team ${idx + 1}`).trim();
        if (chars.includes("Traveler")) {
          skipped.push(arrName);
          return;
        }
        out.push({
          slot: String(idx + 1),
          name: arrName,
          description: raw.description ? String(raw.description) : "Imported from Teyvat.me",
          characters: chars,
          inUse: false
        });
      });
    };
    if (payload.gi_wardrobe && payload.gi_wardrobe.teams) {
      const wt = payload.gi_wardrobe.teams;
      if (Array.isArray(wt)) pushFromArray(wt);
      else pushFromObjectMap(wt, currentTeamKey);
    }
    if (out.length === 0) {
      [payload.gi_teams, payload.teams, payload.gi_parties, payload.parties].forEach((cand) => {
        if (!cand) return;
        if (Array.isArray(cand)) pushFromArray(cand);
        else if (typeof cand === "object") pushFromObjectMap(cand, null);
      });
    }
    if (out.length === 0 && Array.isArray(payload)) {
      pushFromArray(payload);
    }
    out.skipped = skipped;
    return out;
  };
  var toGoTeamExport = (team) => ({
    format: "GO",
    dbVersion: 24,
    version: 1,
    name: team.name,
    description: team.description || "Imported from Teyvat.me",
    loadoutData: team.characters.map((key) => ({
      key,
      name: key,
      description: "",
      buildType: "equipped"
    }))
  });
  var findImportTeamBtn = () => Array.from(document.querySelectorAll("button")).find((b) => (b.textContent || "").trim().toLowerCase().includes("import team"));
  var importTeamsSequentially = async (teams, onStatus) => {
    let imported = 0;
    let lastDialog = null;
    try {
      for (let i = 0; i < teams.length; i++) {
        const team = teams[i];
        onStatus(`Importing ${i + 1}/${teams.length}: ${team.name}...`, "info");
        const importBtn = findImportTeamBtn();
        if (!importBtn) throw new Error('Could not find the "Import Team" button. Open the Teams page first.');
        importBtn.click();
        const dialog = await waitFor(
          () => Array.from(document.querySelectorAll(".MuiDialog-root, .MuiModal-root")).find(
            (el) => el !== lastDialog && el.isConnected && !el.closest("#gl-tm-backdrop") && el.getAttribute("aria-hidden") !== "true" && el.querySelector("textarea")
          )
        );
        const ta = dialog && dialog.querySelector("textarea");
        if (!ta) throw new Error("Could not find the Import Team JSON textarea in the GO dialog.");
        setReactTextareaValue(ta, JSON.stringify(toGoTeamExport(team)));
        const confirmBtn = await waitFor(
          () => Array.from(dialog.querySelectorAll("button")).find((b) => {
            const txt = (b.textContent || "").trim().toLowerCase();
            return (txt === "import" || txt === "import team") && !b.disabled;
          }),
          1500
        );
        if (!confirmBtn) {
          closeMuiModal(dialog);
          throw new Error(`GO rejected "${team.name}" (Import stayed disabled).`);
        }
        confirmBtn.click();
        const closed = await waitFor(() => !dialog.isConnected, 3e3);
        if (!closed) {
          closeMuiModal(dialog);
          throw new Error(`GO did not accept "${team.name}" (dialog stayed open).`);
        }
        lastDialog = dialog;
        imported++;
      }
    } catch (e) {
      e.imported = imported;
      throw e;
    }
    return imported;
  };

  // src/godqs/popups.js
  var closeExistingModal = () => {
    const prev = document.getElementById("gl-tm-backdrop");
    if (prev) prev.remove();
    const prevFb = fbShadow && fbShadow.getElementById("gl-tm-backdrop");
    if (prevFb) prevFb.remove();
  };
  var openModal = ({ title, bodyNodes = [], footerNodes = [] }) => {
    closeExistingModal();
    const backdrop = document.createElement("div");
    backdrop.id = "gl-tm-backdrop";
    backdrop.className = "gl-tm-backdrop";
    const modal = document.createElement("div");
    modal.className = "gl-tm-modal";
    const hdr = document.createElement("div");
    hdr.className = "gl-tm-modal-hdr";
    const h = document.createElement("h3");
    h.className = "gl-tm-modal-title";
    h.textContent = title;
    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "gl-tm-close";
    closeBtn.setAttribute("aria-label", "Close");
    closeBtn.textContent = "×";
    closeBtn.addEventListener("click", () => backdrop.remove());
    hdr.append(h, closeBtn);
    const body = document.createElement("div");
    body.className = "gl-tm-modal-body";
    bodyNodes.forEach((n) => body.appendChild(n));
    const ftr = document.createElement("div");
    ftr.className = "gl-tm-modal-ftr";
    footerNodes.forEach((n) => ftr.appendChild(n));
    modal.append(hdr, body, ftr);
    backdrop.appendChild(modal);
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) backdrop.remove();
    });
    const host = isFallback() ? getFbRoot() : Array.from(document.querySelectorAll(".MuiModal-root")).filter((el) => !el.matches(".MuiPopover-root, .MuiMenu-root, .MuiPopper-root") && el.getAttribute("aria-hidden") !== "true").pop() || document.body || document.documentElement;
    host.appendChild(backdrop);
    return { backdrop, modal, body, ftr, close: () => backdrop.remove() };
  };
  var openApiSettingsModal = () => {
    const tokenField = document.createElement("div");
    tokenField.className = "gl-tm-field";
    const tokenLabel = document.createElement("label");
    tokenLabel.className = "gl-tm-label";
    tokenLabel.textContent = "Teyvat.me API Token (stored in Violentmonkey only)";
    const tokenRow = document.createElement("div");
    tokenRow.className = "gl-tm-row";
    const tokenInput = document.createElement("input");
    tokenInput.type = "password";
    tokenInput.className = "gl-tm-input";
    tokenInput.style.flex = "1 1 200px";
    tokenInput.placeholder = "gdt_pat_...";
    tokenInput.value = state.tmConfig.token;
    const toggleVis = document.createElement("button");
    toggleVis.type = "button";
    toggleVis.className = "gl-tm-btn is-ghost";
    toggleVis.textContent = "Show";
    toggleVis.addEventListener("click", () => {
      const isPw = tokenInput.type === "password";
      tokenInput.type = isPw ? "text" : "password";
      toggleVis.textContent = isPw ? "Hide" : "Show";
    });
    tokenRow.append(tokenInput, toggleVis);
    tokenField.append(tokenLabel, tokenRow);
    const acctField = document.createElement("div");
    acctField.className = "gl-tm-field";
    const acctLabel = document.createElement("label");
    acctLabel.className = "gl-tm-label";
    acctLabel.textContent = "Account ID (e.g. 30)";
    const acctSelect = document.createElement("select");
    acctSelect.className = "gl-tm-select";
    const acctInput = document.createElement("input");
    acctInput.type = "text";
    acctInput.className = "gl-tm-input";
    acctInput.placeholder = "Account ID (auto-filled when you load accounts)";
    acctInput.value = state.tmConfig.accountId;
    const populateAccountSelect = (list) => {
      acctSelect.innerHTML = "";
      const optBlank = document.createElement("option");
      optBlank.value = "";
      optBlank.textContent = list.length ? "— Select account —" : "— Click 'Test & Load Accounts' —";
      acctSelect.appendChild(optBlank);
      list.forEach((a) => {
        const opt = document.createElement("option");
        opt.value = a.id;
        const meta = [a.name, a.uid ? `UID ${a.uid}` : "", a.server].filter(Boolean).join(" · ");
        opt.textContent = `#${a.id} — ${meta}`;
        if (a.id === acctInput.value) opt.selected = true;
        acctSelect.appendChild(opt);
      });
    };
    populateAccountSelect(state.tmConfig.accounts);
    acctSelect.addEventListener("change", () => {
      if (acctSelect.value) acctInput.value = acctSelect.value;
    });
    acctField.append(acctLabel, acctSelect, acctInput);
    const status = document.createElement("div");
    status.className = "gl-tm-status";
    status.textContent = state.tmConfig.token ? `Saved token present. Account ID: ${state.tmConfig.accountId || "not set"}.` : "No API token saved. Create one at teyvat.me → Settings → API tokens.";
    const note = document.createElement("p");
    note.className = "gl-tm-note";
    note.textContent = "Your token is saved locally via GM_setValue and never embedded in this script. Teyvat.me limits (free): 20 req/min overall, 6 req/min for GOOD snapshots (supporters get 3×); 304 replies still count toward the overall limit, and Teyvat.me asks for no polling faster than every 5 minutes.";
    const testBtn = document.createElement("button");
    testBtn.type = "button";
    testBtn.className = "gl-tm-btn";
    testBtn.textContent = "Test & Load Accounts";
    testBtn.addEventListener("click", async () => {
      const prevCfg = JSON.parse(JSON.stringify(state.tmConfig));
      const prevCache = state.tmCache;
      commitTmCreds(tokenInput.value.trim(), acctInput.value.trim());
      testBtn.disabled = true;
      status.className = "gl-tm-status";
      status.textContent = "Contacting teyvat.me/api/v1/accounts...";
      try {
        const list = await fetchTmAccounts();
        populateAccountSelect(list);
        acctInput.value = state.tmConfig.accountId || "";
        acctSelect.value = acctInput.value;
        status.className = "gl-tm-status is-ok";
        status.textContent = `Connected! Found ${list.length} account(s). Selected #${acctInput.value || "?"}.`;
      } catch (err) {
        state.tmConfig = prevCfg;
        state.tmCache = prevCache;
        saveTmConfig();
        saveTmCache();
        syncDbHeaderButtonState();
        status.className = "gl-tm-status is-err";
        status.textContent = err.message || String(err);
      } finally {
        testBtn.disabled = false;
      }
    });
    const clearBtn = document.createElement("button");
    clearBtn.type = "button";
    clearBtn.className = "gl-tm-btn is-danger";
    clearBtn.textContent = "Clear Saved";
    clearBtn.addEventListener("click", () => {
      state.tmConfig = { token: "", accountId: "", accounts: [], dbAccounts: {} };
      state.tmCache = { byAccount: {} };
      clearStore(TM_KEY);
      clearStore(TM_CACHE_KEY);
      tokenInput.value = "";
      acctInput.value = "";
      populateAccountSelect([]);
      syncDbHeaderButtonState();
      status.className = "gl-tm-status is-warn";
      status.textContent = "Cleared saved API token, account ID, and cached snapshot.";
    });
    const saveBtn = document.createElement("button");
    saveBtn.type = "button";
    saveBtn.className = "gl-tm-btn is-primary";
    saveBtn.textContent = "Save";
    const m = openModal({
      title: "Teyvat.me API Settings",
      bodyNodes: [tokenField, acctField, testBtn, status, note, buildFallbackRow()],
      footerNodes: [clearBtn, saveBtn]
    });
    saveBtn.addEventListener("click", () => {
      commitTmCreds(tokenInput.value.trim(), acctInput.value.trim());
      syncDbHeaderButtonState();
      toast("Teyvat.me API settings saved");
      m.close();
    });
  };
  var openTeamsSyncModal = async () => {
    const status = document.createElement("div");
    status.className = "gl-tm-status";
    status.textContent = "Checking Teyvat.me snapshot for teams...";
    const toolbar = document.createElement("div");
    toolbar.className = "gl-tm-row";
    const selectAllBtn = document.createElement("button");
    selectAllBtn.type = "button";
    selectAllBtn.className = "gl-tm-btn is-ghost";
    selectAllBtn.textContent = "Select All";
    const deselectAllBtn = document.createElement("button");
    deselectAllBtn.type = "button";
    deselectAllBtn.className = "gl-tm-btn is-ghost";
    deselectAllBtn.textContent = "Deselect All";
    const refreshBtn = document.createElement("button");
    refreshBtn.type = "button";
    refreshBtn.className = "gl-tm-btn";
    refreshBtn.textContent = "Refresh API";
    toolbar.append(selectAllBtn, deselectAllBtn, refreshBtn);
    const listEl = document.createElement("div");
    listEl.className = "gl-tm-teams-list";
    const importBtn = document.createElement("button");
    importBtn.type = "button";
    importBtn.className = "gl-tm-btn is-primary";
    importBtn.textContent = "Import Selected (0)";
    importBtn.disabled = true;
    const m = openModal({
      title: "Sync Teams from Teyvat.me",
      bodyNodes: [status, toolbar, listEl],
      footerNodes: [importBtn]
    });
    let currentTeams = [];
    const getSelected = () => Array.from(listEl.querySelectorAll('input[type="checkbox"]:checked')).map((cb) => currentTeams[Number(cb.dataset.idx)]).filter(Boolean);
    const updateCount = () => {
      const n = getSelected().length;
      importBtn.textContent = `Import Selected (${n})`;
      importBtn.disabled = n === 0;
    };
    const renderTeams = (teams, sourceNote) => {
      currentTeams = teams;
      listEl.innerHTML = "";
      const nSkip = teams.skipped && teams.skipped.length || 0;
      const skipNote = nSkip ? ` ${nSkip} team(s) skipped: a bare "Traveler" has no element in your snapshot.` : "";
      if (teams.length === 0) {
        status.className = "gl-tm-status is-warn";
        status.textContent = (sourceNote || "No teams were found at gi_wardrobe.teams in your snapshot. Click 'Refresh API' to reload.") + skipNote;
        updateCount();
        return;
      }
      status.className = "gl-tm-status is-ok";
      status.textContent = `Found ${teams.length} team(s)${sourceNote ? ` (${sourceNote})` : ""}. Select the teams to import into GO:${skipNote}`;
      teams.forEach((team, idx) => {
        const card = document.createElement("label");
        card.className = "gl-tm-team-card";
        const cb = document.createElement("input");
        cb.type = "checkbox";
        cb.checked = true;
        cb.dataset.idx = String(idx);
        cb.addEventListener("change", updateCount);
        const info = document.createElement("div");
        info.className = "gl-tm-team-info";
        const name = document.createElement("div");
        name.className = "gl-tm-team-name";
        name.textContent = `${idx + 1}. ${team.name}` + (team.inUse ? "  [In use]" : "");
        const chars = document.createElement("div");
        chars.className = "gl-tm-team-chars";
        team.characters.forEach((ck) => {
          const pill = document.createElement("span");
          pill.className = "gl-tm-char-pill";
          pill.textContent = String(ck).replace(/([a-z])([A-Z])/g, "$1 $2");
          chars.appendChild(pill);
        });
        info.append(name, chars);
        card.append(cb, info);
        listEl.appendChild(card);
      });
      updateCount();
    };
    const loadFromApi = async () => {
      refreshBtn.disabled = true;
      status.className = "gl-tm-status";
      status.textContent = "Fetching fresh snapshot from teyvat.me...";
      try {
        const { good, fromCache } = await fetchTmGood();
        const teams = extractTeamsFromPayload(good);
        renderTeams(
          teams,
          teams.length > 0 ? fromCache ? "unchanged since last fetch" : "live snapshot" : ""
        );
      } catch (err) {
        status.className = "gl-tm-status is-err";
        status.textContent = err.message || String(err);
      } finally {
        refreshBtn.disabled = false;
      }
    };
    selectAllBtn.addEventListener("click", () => {
      listEl.querySelectorAll('input[type="checkbox"]').forEach((cb) => cb.checked = true);
      updateCount();
    });
    deselectAllBtn.addEventListener("click", () => {
      listEl.querySelectorAll('input[type="checkbox"]').forEach((cb) => cb.checked = false);
      updateCount();
    });
    refreshBtn.addEventListener("click", () => loadFromApi());
    importBtn.addEventListener("click", async () => {
      const selected = getSelected();
      if (selected.length === 0) return;
      if (!findImportTeamBtn()) {
        toast("Open the Teams page first, then tap Sync Teams", 3200);
        return;
      }
      m.close();
      try {
        const count = await importTeamsSequentially(selected, (msg) => toast(msg, 2200));
        toast(`Imported ${count} team(s) into GO!`, 2600);
      } catch (err) {
        toast(`${err.message || "Team import failed"}${err.imported ? ` (${err.imported} imported before that)` : ""}`, 4e3);
      }
    });
    const cachedEntry = state.tmCache.byAccount[String(state.tmConfig.accountId || "")];
    if (cachedEntry && cachedEntry.good) {
      const cachedTeams = extractTeamsFromPayload(cachedEntry.good);
      renderTeams(
        cachedTeams,
        cachedTeams.length > 0 ? "local cache — click Refresh API to update" : ""
      );
    } else if (state.tmConfig.token) {
      status.className = "gl-tm-status";
      status.textContent = "No cached snapshot yet. Click 'Refresh API' to fetch your teams from teyvat.me.";
    } else {
      status.className = "gl-tm-status is-warn";
      status.textContent = "No API token saved yet. Configure it in Settings > Genshin Optimizer Database Quick Sync > API.";
    }
  };

  // src/godqs/bottom-nav-bar.js
  var NAV_ITEMS = [
    {
      id: "characters",
      label: "Chars",
      fallbackHash: "#/characters",
      match: ["characters"],
      svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M5 20a7 7 0 0 1 14 0"/></svg>'
    },
    {
      id: "artifacts",
      label: "Artifacts",
      fallbackHash: "#/artifacts",
      match: ["artifacts"],
      svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.2 8.8 22 12 15.2 15.2 12 22 8.8 15.2 2 12 8.8 8.8 12 2"/><circle cx="12" cy="12" r="2.2"/></svg>'
    },
    {
      id: "teams",
      label: "Teams",
      fallbackHash: "#/teams",
      match: ["teams", "team-detail"],
      svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3.2"/><path d="M2.5 19.5a6.5 6.5 0 0 1 13 0"/><circle cx="17" cy="9.5" r="2.4"/><path d="M16.5 14a5 5 0 0 1 5 5.5"/></svg>'
    },
    {
      id: "weapons",
      label: "Weapons",
      fallbackHash: "#/weapons",
      match: ["weapons"],
      svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 17.5 3 6V3h3l11.5 11.5"/><path d="M13 19l6-6"/><path d="M16 16l4 4"/><path d="M19 21l2-2"/></svg>'
    },
    {
      id: "settings",
      label: "Settings",
      fallbackHash: "#/setting",
      match: ["settings"],
      svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>'
    },
    {
      id: "status",
      label: "Status",
      fallbackHash: "",
      match: [],
      svg: '<span class="gl-nav-status-ring"><span class="gl-nav-status-dot"></span></span>'
    }
  ];
  var syncTopBarSpacer = () => {
    try {
      const appBar = document.querySelector("header.MuiAppBar-root, .MuiAppBar-root");
      if (!appBar) return;
      const markSpacer = (el) => {
        if (!el || el.tagName !== "DIV") return;
        const isToolbar = el.classList.contains("MuiToolbar-root");
        const isEmpty = !(el.textContent || "").trim() && el.children.length === 0;
        if (isToolbar || isEmpty) el.setAttribute("data-gl-topbar-spacer", "1");
      };
      markSpacer(appBar.nextElementSibling);
      markSpacer(appBar.previousElementSibling);
      const parent = appBar.parentElement;
      if (parent && parent !== document.body && parent.id !== "root") {
        markSpacer(parent.nextElementSibling);
      }
    } catch (_) {
    }
  };
  var syncNav = () => {
    syncTopBarSpacer();
    const nav = document.getElementById("gl-nav");
    if (!nav) return;
    if (nav.dataset.themed !== "1") {
      const appBar = document.querySelector("header.MuiAppBar-root, .MuiAppBar-root");
      if (appBar) {
        const cs = window.getComputedStyle(appBar);
        if (cs.backgroundColor && cs.backgroundColor !== "rgba(0, 0, 0, 0)" && cs.backgroundColor !== "transparent") {
          nav.dataset.themeBg = cs.backgroundColor;
          if (!prefs.navBg) nav.style.background = cs.backgroundColor;
        }
        if (cs.fontFamily) nav.style.fontFamily = cs.fontFamily;
        nav.dataset.themed = "1";
      }
    }
    const route = getRoute();
    nav.querySelectorAll(".gl-nav-item").forEach((btn) => {
      const def = NAV_ITEMS.find((x) => x.id === btn.dataset.navId);
      btn.classList.toggle("is-active", Boolean(def && def.match.includes(route)));
    });
  };
  var getNavOrder = () => {
    const saved = Array.isArray(prefs.navOrder) ? prefs.navOrder : [];
    const valid = saved.filter((id) => DEFAULT_NAV_ORDER.includes(id));
    for (const id of DEFAULT_NAV_ORDER) {
      if (!valid.includes(id)) valid.push(id);
    }
    return valid;
  };
  var getNavHidden = () => {
    const raw = Array.isArray(prefs.navHidden) ? prefs.navHidden : [];
    return raw.filter((id) => DEFAULT_NAV_ORDER.includes(id));
  };
  var applyNavVisibility = () => {
    const wrap = document.querySelector("#gl-nav .gl-nav-items");
    if (!wrap) return;
    const hidden = new Set(getNavHidden());
    let visibleCount = 0;
    wrap.querySelectorAll(".gl-nav-item").forEach((btn) => {
      const id = btn.dataset.navId;
      const hide = hidden.has(id) || id === "status" && prefs.showPill === false;
      btn.style.display = hide ? "none" : "";
      if (!hide) visibleCount++;
    });
    wrap.style.setProperty("--gl-nav-cols", String(Math.max(1, visibleCount)));
  };
  var reorderNavButtons = () => {
    const wrap = document.querySelector("#gl-nav .gl-nav-items");
    if (!wrap) return;
    getNavOrder().forEach((id) => {
      const btn = wrap.querySelector(`.gl-nav-item[data-nav-id="${id}"]`);
      if (btn) wrap.appendChild(btn);
    });
  };
  var CHEV_R = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';
  var CHEV_L = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>';
  var applyNavCollapsed = (nav, collapsed) => {
    if (!nav) return;
    nav.setAttribute("data-collapsed", collapsed ? "1" : "0");
    const h = nav.querySelector(".gl-nav-handle");
    if (h) {
      h.innerHTML = collapsed ? CHEV_L : CHEV_R;
      h.title = collapsed ? "Expand navigation" : "Collapse navigation";
      h.setAttribute("aria-label", h.title);
      h.setAttribute("aria-expanded", collapsed ? "false" : "true");
    }
  };
  var ensureNav = () => {
    if (!document.body || document.getElementById("gl-nav")) return;
    const nav = document.createElement("nav");
    nav.id = "gl-nav";
    nav.setAttribute("aria-label", "Navigation");
    const itemsWrap = document.createElement("div");
    itemsWrap.className = "gl-nav-items";
    const ordered = getNavOrder().map((id) => NAV_ITEMS.find((x) => x.id === id)).filter(Boolean);
    for (const item of ordered) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "gl-nav-item" + (item.id === "status" ? " gl-nav-status-btn" + (!state.tmConfig.token ? " is-warn" : "") : "");
      btn.dataset.navId = item.id;
      btn.setAttribute("aria-label", item.label);
      if (item.id === "status") {
        btn.title = !state.tmConfig.token ? "Teyvat.me API key not saved (tap to configure)" : "Teyvat.me API key saved (tap to manage)";
      }
      btn.innerHTML = `${item.svg}<span class="gl-nav-label">${item.label}</span>`;
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (item.id === "status") {
          if (prefs.showPill === false) return;
          if (!state.tmConfig.token) {
            openApiSettingsModal();
            return;
          }
          openDotPopover(btn);
          return;
        }
        state.lastPointerAt = 0;
        state.lastPointerTarget = null;
        const a = document.activeElement;
        if (a && /^(INPUT|TEXTAREA)$/.test(a.tagName)) a.blur();
        if (window.location.hash !== item.fallbackHash) window.location.hash = item.fallbackHash;
        else window.scrollTo({ top: 0, behavior: "auto" });
        syncNav();
      });
      itemsWrap.appendChild(btn);
    }
    const handle = document.createElement("button");
    handle.type = "button";
    handle.className = "gl-nav-handle";
    handle.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      prefs.navCollapsed = !prefs.navCollapsed;
      savePrefs();
      applyNavCollapsed(nav, Boolean(prefs.navCollapsed));
    });
    nav.append(itemsWrap, handle);
    applyNavCollapsed(nav, Boolean(prefs.navCollapsed));
    applyNavVisibility();
    const appBar = document.querySelector("header.MuiAppBar-root, .MuiAppBar-root");
    if (appBar) {
      const bg = window.getComputedStyle(appBar).backgroundColor;
      if (bg && bg !== "rgba(0, 0, 0, 0)" && bg !== "transparent") {
        nav.dataset.themeBg = bg;
        if (!prefs.navBg) nav.style.background = bg;
      }
      const ff = window.getComputedStyle(appBar).fontFamily;
      if (ff) nav.style.fontFamily = ff;
    }
    document.body.appendChild(nav);
    syncNav();
  };

  // src/godqs/apply-settings.js
  var NAV_SIZES = { compact: "46px", normal: "56px", large: "72px" };
  var applyPrefs = () => {
    const uiOn = prefs.enabled && !isFallback();
    setAttr("data-gl", uiOn ? "on" : "off");
    setAttr("data-gl-nav", uiOn && (prefs.nav || prefs.hideTopBar) ? "true" : "false");
    const pageUi = uiOn && prefs.updatedUi !== false;
    setAttr("data-gl-ui", pageUi ? "on" : "off");
    setAttr("data-gl-art", pageUi ? "hide" : "show");
    setAttr("data-gl-hide-topbar", uiOn && prefs.hideTopBar ? "true" : "false");
    if (typeof syncTopBarSpacer === "function") syncTopBarSpacer();
    setAttr("data-gl-nav-pos", ["bottom", "top", "floating"].includes(prefs.navPos) ? prefs.navPos : "bottom");
    setAttr("data-gl-nav-size", NAV_SIZES[prefs.navSize] ? prefs.navSize : "normal");
    document.documentElement.style.setProperty("--gl-nav-h", NAV_SIZES[prefs.navSize] || "54px");
    if (prefs.navAccent) document.documentElement.style.setProperty("--gl-nav-accent", prefs.navAccent);
    else document.documentElement.style.removeProperty("--gl-nav-accent");
    if (prefs.navBg) document.documentElement.style.setProperty("--gl-nav-bg", prefs.navBg);
    else document.documentElement.style.removeProperty("--gl-nav-bg");
    if (!prefs.autoHideNav) setAttr("data-gl-nav-hidden", "false");
    const navEl = document.getElementById("gl-nav");
    if (navEl) {
      navEl.style.background = prefs.navBg || navEl.dataset.themeBg || "";
      if (typeof applyNavCollapsed === "function") applyNavCollapsed(navEl, Boolean(prefs.navCollapsed));
    }
    if (typeof applyNavVisibility === "function") applyNavVisibility();
  };

  // src/godqs/keyboard-and-team-page.js
  var typingTimer = 0;
  var lastKeyAt = 0;
  var isField = (el) => {
    if (!el || el.disabled || el.readOnly) return false;
    if (el.tagName === "TEXTAREA") return true;
    return el.tagName === "INPUT" && !/^(checkbox|radio|button|submit|reset|range|file|hidden)$/i.test(el.type || "text");
  };
  var FIELD_WRAP = ".MuiInputBase-root, .MuiAutocomplete-root, .MuiFormControl-root, label";
  var tapIntended = (el) => {
    if (Date.now() - state.lastPointerAt > 800) return false;
    const t = state.lastPointerTarget;
    if (!t || t === document.body || t === document.documentElement) return false;
    if (el === t || el.contains(t) || t.contains && t.contains(el)) return true;
    const wrap = el.closest(FIELD_WRAP);
    return Boolean(wrap && wrap.contains(t));
  };
  var tag = (el, v) => {
    if (el && el.dataset.gl !== v) el.dataset.gl = v;
  };
  var FOLLOWING = 4;
  var imgSeen = /* @__PURE__ */ new WeakSet();
  var classifyImg = (img) => {
    if (img.dataset.gl) return;
    const w = img.clientWidth || 0;
    const nat = Math.max(img.naturalWidth || 0, img.naturalHeight || 0);
    if (nat >= 600 && w >= 100) {
      tag(img, "art");
      if (img.parentElement) tag(img.parentElement, "artbox");
    }
  };
  var tagTop = () => {
    const rootEl = document.getElementById("root");
    if (!rootEl || getRoute() !== "team-detail") return;
    let subtabs = null;
    rootEl.querySelectorAll(".MuiTabs-root").forEach((t) => {
      const txt = (t.textContent || "").toLowerCase();
      if (txt.includes("team settings")) tag(t, "chartabs");
      else if (!subtabs && /overview/.test(txt) && /talents/.test(txt) && /optimize/.test(txt)) subtabs = t;
    });
    if (!subtabs) return;
    tag(subtabs, "subtabs");
    const head = subtabs.closest(".MuiPaper-root, .MuiCard-root") || subtabs;
    const edit = Array.prototype.find.call(rootEl.querySelectorAll("button"), (b) => {
      return (b.textContent || "").trim() === "Edit" && head.compareDocumentPosition(b) & FOLLOWING && !head.contains(b);
    });
    const card = edit && edit.closest(".MuiCard-root, .MuiPaper-root");
    if (!card || card.contains(head)) return;
    card.querySelectorAll("img").forEach((img) => {
      if (imgSeen.has(img)) return;
      imgSeen.add(img);
      if (img.complete) classifyImg(img);
      else img.addEventListener("load", () => classifyImg(img), { once: true });
    });
  };
  function blockUnwantedKeyboard() {
    document.addEventListener(
      "pointerdown",
      (e) => {
        state.lastPointerAt = Date.now();
        state.lastPointerTarget = e.target || null;
      },
      { capture: true, passive: true }
    );
    document.addEventListener(
      "keydown",
      () => {
        lastKeyAt = Date.now();
      },
      { capture: true, passive: true }
    );
    document.addEventListener(
      "focusin",
      (e) => {
        const el = e.target;
        if (!isField(el)) return;
        if (prefs.enabled && !isFallback() && prefs.noKeyboard && !tapIntended(el) && Date.now() - lastKeyAt > 800) {
          try {
            el.blur();
          } catch (_) {
          }
          return;
        }
        clearTimeout(typingTimer);
        setAttr("data-gl-typing", "true");
      },
      true
    );
    document.addEventListener(
      "focusout",
      () => {
        clearTimeout(typingTimer);
        typingTimer = setTimeout(() => {
          if (!isField(document.activeElement)) setAttr("data-gl-typing", "false");
        }, 150);
      },
      true
    );
  }

  // src/godqs/page-updates.js
  var rafId = 0;
  var inPass = false;
  var runPass = () => {
    if (inPass) return;
    inPass = true;
    try {
      applyPrefs();
      if (isFallback()) {
        ensureFallbackMenu();
        return;
      }
      ensureNav();
      syncNav();
      if (prefs.enabled && prefs.updatedUi !== false) tagTop();
      injectDbHeaderButton();
      injectUploadSyncButton();
      if (getRoute() !== "settings") {
        const strayHelp = document.getElementById("gl-help-card");
        if (strayHelp) strayHelp.remove();
      }
      injectTeamsSyncButton();
      refreshSyncBar();
    } finally {
      inPass = false;
    }
  };
  var schedule = () => {
    if (rafId) return;
    rafId = requestAnimationFrame(() => {
      rafId = 0;
      runPass();
    });
  };
  var IGNORE_PORTAL = ".MuiPopover-root, .MuiPopper-root, .MuiTooltip-popper, .MuiSnackbar-root, #gl-nav, #gl-tm-backdrop, #gl-toast, #gl-sync-pill, #gl-fb-host, #gl-color-overlay, #gl-dot-overlay, #gl-help-card, #gl-tm-db-status, #gl-tm-teams-btn";
  var observer = new MutationObserver((muts) => {
    if (inPass) return;
    for (const m of muts) {
      const t = m.target;
      if (t === document.body) {
        const all = [...m.addedNodes, ...m.removedNodes].filter((n) => n.nodeType === 1);
        if (all.every((n) => n.matches && n.matches(IGNORE_PORTAL))) continue;
      } else {
        const elT = t.nodeType === 1 ? t : t.parentElement;
        if (elT && elT.closest && elT.closest(IGNORE_PORTAL)) continue;
      }
      const r = getRoute();
      if (r === "settings" || r === "teams" || r === "team-detail") {
        runPass();
      } else {
        schedule();
      }
      return;
    }
  });

  // src/godqs/start.js
  var boot = () => {
    observer.observe(document.body, { childList: true, subtree: true });
    window.addEventListener("hashchange", () => {
      state.lastPointerAt = 0;
      state.lastPointerTarget = null;
      setAttr("data-gl-route", getRoute());
      setAttr("data-gl-nav-hidden", "false");
      schedule();
    });
    setAttr("data-gl-route", getRoute());
    window.addEventListener("resize", schedule, { passive: true });
    let lastScrollY = window.scrollY || 0;
    let scrollTick = false;
    window.addEventListener(
      "scroll",
      () => {
        if (scrollTick) return;
        scrollTick = true;
        requestAnimationFrame(() => {
          scrollTick = false;
          if (!prefs.autoHideNav) {
            setAttr("data-gl-nav-hidden", "false");
            lastScrollY = window.scrollY || 0;
            return;
          }
          const y = window.scrollY || 0;
          const dy = y - lastScrollY;
          if (Math.abs(dy) < 6) return;
          const docH = document.documentElement.scrollHeight || 0;
          const nearBottom = y + window.innerHeight >= docH - 80;
          if (dy > 0 && y > 80 && !nearBottom) {
            setAttr("data-gl-nav-hidden", "true");
          } else {
            setAttr("data-gl-nav-hidden", "false");
          }
          lastScrollY = y;
        });
      },
      { passive: true }
    );
    startHealthCheck();
    schedule();
  };
  function run() {
    if (document.documentElement.hasAttribute("data-gl-loaded")) return;
    document.documentElement.setAttribute("data-gl-loaded", "1");
    injectStyles();
    trackClickedDatabase();
    blockUnwantedKeyboard();
    if (typeof GM_registerMenuCommand === "function") {
      GM_registerMenuCommand("Fallback mode: toggle (reloads page)", () => setFallback(!isManualFallback()));
    }
    applyPrefs();
    setAttr("data-gl-route", getRoute());
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot, { once: true });
    else boot();
  }
  if (document.documentElement) run();
  else {
    const mo = new MutationObserver(() => {
      if (document.documentElement) {
        mo.disconnect();
        run();
      }
    });
    mo.observe(document, { childList: true });
  }
})();
