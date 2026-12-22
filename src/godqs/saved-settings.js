import { state } from './state.js';

/* ---------------- constants & storage ---------------- */
export const TEYVAT_API_BASE = "https://teyvat.me/api/v1";
const PREFS_KEY = "goLitePrefs";
export const TM_KEY = "goLiteTeyvatConfig";
export const TM_CACHE_KEY = "goLiteTeyvatCache";

export const readStore = (key, fallback) => {
  try {
    if (typeof GM_getValue === "function") {
      const v = GM_getValue(key, null);
      return v !== null && v !== undefined ? v : fallback;
    }
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (_) {
    return fallback;
  }
};

export const writeStore = (key, value) => {
  try {
    if (typeof GM_setValue === "function") GM_setValue(key, value);
    else localStorage.setItem(key, JSON.stringify(value));
  } catch (_) {}
};

export const clearStore = (key) => {
  try {
    if (typeof GM_deleteValue === "function") GM_deleteValue(key);
    else localStorage.removeItem(key);
  } catch (_) {}
};

export const DEFAULT_NAV_ORDER = ["characters", "artifacts", "teams", "weapons", "settings", "status"];
const DEFAULTS = { enabled: true, nav: true, autoHideNav: true, navCollapsed: false, hideArt: true, noKeyboard: true, navPos: "bottom", navSize: "normal", navAccent: "", navBg: "", navOrder: DEFAULT_NAV_ORDER, navHidden: ["status"], hideTopBar: false, updatedUi: true, showPill: true, collapsed: { silly: false, storage: false, help: true } };
export let prefs = { ...DEFAULTS, ...(readStore(PREFS_KEY, {}) || {}) };
prefs.enabled = true; // the master "Genshin Optimizer Database Quick Sync" switch was removed; unload the script in Violentmonkey to stop it
export const savePrefs = () => writeStore(PREFS_KEY, prefs);

// Fallback mode: every UI change made by this script is removed; only an independent floating menu
// (Shadow DOM, own CSS) remains. Manual = saved flag. Auto = session only, set when the site layout is not recognised.
export const FALLBACK_KEY = "goLiteFallback";
export const isManualFallback = () => readStore(FALLBACK_KEY, false) === true;
export const isFallback = () => isManualFallback() || state.autoFallback;

const loadTmConfig = () => {
  const cfg = readStore(TM_KEY, {}) || {};
  return {
    token: typeof cfg.token === "string" ? cfg.token.trim() : "",
    accountId: cfg.accountId ? String(cfg.accountId).trim() : "",
    accounts: Array.isArray(cfg.accounts) ? cfg.accounts : [],
    dbAccounts: cfg.dbAccounts && typeof cfg.dbAccounts === "object" ? cfg.dbAccounts : {},

  };
};
state.tmConfig = loadTmConfig();
export const saveTmConfig = () => writeStore(TM_KEY, state.tmConfig);

// Cache is keyed by Teyvat.me account id: { byAccount: { [id]: { etag, fetchedAt, snapshotId, good } } }
const TM_CACHE_MAX = 3;
const loadTmCache = () => {
  const c = readStore(TM_CACHE_KEY, {}) || {};
  return { byAccount: c.byAccount && typeof c.byAccount === "object" ? c.byAccount : {} };
};
state.tmCache = loadTmCache();
export const saveTmCache = () => {
  const ids = Object.keys(state.tmCache.byAccount);
  if (ids.length > TM_CACHE_MAX) {
    const ts = (id) => String((state.tmCache.byAccount[id] && state.tmCache.byAccount[id].fetchedAt) || "");
    ids.sort((a, b) => ts(b).localeCompare(ts(a)));
    ids.slice(TM_CACHE_MAX).forEach((id) => delete state.tmCache.byAccount[id]);
  }
  writeStore(TM_CACHE_KEY, state.tmCache);
};
// Changing the token invalidates accounts, per-DB mapping and every cached snapshot.
export const commitTmCreds = (token, accountId) => {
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
