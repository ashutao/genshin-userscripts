// ==UserScript==
// @name         Genshin True Exploration Quick Sync (GTEQS)
// @namespace    https://genshinexploration.com/
// @version      1.0.0
// @author       ashutao
// @license      MIT
// @homepageURL  https://github.com/ashutao/genshin-userscripts
// @supportURL   https://github.com/ashutao/genshin-userscripts/issues
// @updateURL    https://raw.githubusercontent.com/ashutao/genshin-userscripts/main/dist/gteqs.user.js
// @downloadURL  https://raw.githubusercontent.com/ashutao/genshin-userscripts/main/dist/gteqs.user.js
// @description  Adds a floating quick sync button (loads your HoYoLAB account or public UID with live nickname & signature via Enka.Network) and upgrades genshinexploration.com mobile UI (Cards, Totals, unified rarity card, aligned Chest Cross-Check layout, high-contrast progress bars, dimmed completed subtotals, Search bar, 3x3 region grid, persistent region collapse with counts, tab-aware controls, and scroll-to-top). Fallback mode (menu / auto-detected) removes every UI change and keeps only an independent floating refresh menu.
// @match        https://genshinexploration.com/*
// @noframes
// @grant        GM_xmlhttpRequest
// @grant        unsafeWindow
// @grant        GM_registerMenuCommand
// @connect      sg-public-api.hoyolab.com
// @connect      api-account-os.hoyolab.com
// @connect      enka.network
// @connect      raw.githubusercontent.com
// @run-at       document-idle
// ==/UserScript==

(() => {
  // src/gteqs/saved-settings.js
  var SITE = "https://genshinexploration.com";
  var VERSION = 1;
  var LAST_KEY = "gte_last_account";
  var lsGet = (k) => {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  };
  var lsSet = (k, v) => {
    try {
      localStorage.setItem(k, v);
    } catch {
    }
  };
  var loadLast = () => {
    try {
      const j = JSON.parse(lsGet(LAST_KEY) || "null");
      return j && j.uid && j.server ? j : null;
    } catch {
      return null;
    }
  };
  function resolveOriginalUi() {
    const h = location.hash;
    try {
      if (h === "#gte-orig") sessionStorage.setItem("gte_original_ui", "1");
      else if (h === "#gte-new") sessionStorage.removeItem("gte_original_ui");
      return sessionStorage.getItem("gte_original_ui") === "1";
    } catch {
      return h === "#gte-orig";
    }
  }

  // src/gteqs/send-data-to-site.js
  var PENDING_KEY = "gte_pending_payload";
  var HOYO_ORIGIN_FOR_MSG = "https://act.hoyolab.com";
  function stashPending(msg) {
    try {
      sessionStorage.setItem(PENDING_KEY, JSON.stringify({ t: Date.now(), msg }));
      return true;
    } catch {
      return false;
    }
  }
  function deliverToPage(msg) {
    const W = typeof unsafeWindow !== "undefined" && unsafeWindow || window;
    let data = msg;
    try {
      if (typeof cloneInto === "function") data = cloneInto(msg, W);
    } catch {
    }
    try {
      W.dispatchEvent(new W.MessageEvent("message", { data, origin: HOYO_ORIGIN_FOR_MSG, source: null }));
    } catch (e) {
      console.warn("[GTE] synthetic message failed", e);
    }
    try {
      W.postMessage(data, SITE);
    } catch (e) {
      console.warn("[GTE] postMessage failed", e);
    }
  }
  function consumePending() {
    let item = null;
    try {
      const raw = sessionStorage.getItem(PENDING_KEY);
      if (raw) {
        sessionStorage.removeItem(PENDING_KEY);
        item = JSON.parse(raw);
      }
    } catch {
    }
    if (!item || !item.msg || Date.now() - item.t > 2 * 60 * 1e3) return;
    [400, 1200, 2500].forEach((ms) => setTimeout(() => deliverToPage(item.msg), ms));
  }

  // src/gteqs/fallback-mode.js
  var FALLBACK_KEY = "gte_fallback";
  var manualFallback = () => lsGet(FALLBACK_KEY) === "1";
  var fallbackActive = false;
  var fbShadow = null;
  var isFallbackActive = () => fallbackActive;
  var setFallbackActive = (active) => {
    fallbackActive = Boolean(active);
  };
  var getFbShadow = () => fbShadow;
  var uiRoot = () => fallbackActive && fbShadow ? fbShadow : document;
  var uiById = (id) => uiRoot().getElementById(id);
  var uiMount = () => fallbackActive && fbShadow ? fbShadow : document.body;
  function ensureFallbackHost() {
    if (fbShadow) return fbShadow;
    let host = document.getElementById("gte-fb-host");
    if (!host) {
      host = document.createElement("div");
      host.id = "gte-fb-host";
      host.style.cssText = "all:initial;position:fixed;top:0;left:0;width:0;height:0;z-index:2147483647;";
      document.body.appendChild(host);
    }
    fbShadow = host.shadowRoot || host.attachShadow({ mode: "open" });
    return fbShadow;
  }
  var SITE_ANCHORS = [".viewport", ".toolbar", ".tpanel", ".totwrap", ".tpill"];
  var siteRecognised = () => SITE_ANCHORS.some((q) => document.querySelector(q));
  function whenSiteReady(onReady, onTimeout) {
    if (!/\/app\.html$/.test(location.pathname) || siteRecognised()) {
      onReady();
      return;
    }
    const t0 = Date.now();
    const timer = setInterval(() => {
      if (siteRecognised()) {
        clearInterval(timer);
        onReady();
      } else if (Date.now() - t0 > 1e4) {
        clearInterval(timer);
        onTimeout();
      }
    }, 300);
  }

  // src/gteqs/style-floating-buttons.js
  var FLOATING_BUTTONS_CSS = `
    /* ---------- floating dock: bottom-centre pill, ---------- */
    #gte-dock { position: fixed; left: 50%; bottom: calc(10px + env(safe-area-inset-bottom, 0px)); transform: translateX(-50%);
      z-index: 2147483640; display: flex; flex-direction: row; align-items: center; padding: 3px;
      border: 1px solid rgba(110,146,196,.45); border-radius: 999px; background: rgba(21,33,54,.94);
      box-shadow: 0 3px 14px rgba(0,0,0,.5); backdrop-filter: blur(6px);
      font: 13px system-ui, -apple-system, sans-serif; transition: transform .22s ease, opacity .22s ease; }
    #gte-dock .gte-stack { display: flex; flex-direction: row; align-items: center; gap: 2px; }
    #gte-dock .gte-fab { width: 38px; height: 38px; padding: 0; margin: 0; display: flex; align-items: center; justify-content: center;
      border: 0; border-radius: 50%; background: transparent; color: #e8effc; cursor: pointer;
      -webkit-tap-highlight-color: transparent; touch-action: manipulation; user-select: none; }
    #gte-dock .gte-fab:active { background: rgba(110,146,196,.28); }
    #gte-dock svg { width: 18px; height: 18px; stroke: currentColor; fill: none; stroke-width: 2;
      stroke-linecap: round; stroke-linejoin: round; pointer-events: none; }
    #gte-dock .gte-handle { width: 24px; height: 38px; padding: 0; margin: 0 0 0 2px; display: flex; align-items: center; justify-content: center;
      border: 0; border-left: 1px solid rgba(110,146,196,.3); border-radius: 0; background: transparent; color: #7f96b8;
      cursor: pointer; -webkit-tap-highlight-color: transparent; }
    #gte-dock .gte-handle svg { width: 16px; height: 16px; }
    #gte-scroll-top-btn { display: none !important; }
    #gte-scroll-top-btn.gte-visible { display: flex !important; }
    body:not([data-gte-grid="1"]) #gte-mobile-toggle-btn { display: none !important; }
    /* tucked away: only a small tab on the right edge */
    #gte-dock[data-collapsed="1"] { left: auto; right: 0; bottom: calc(14px + env(safe-area-inset-bottom, 0px)); transform: none;
      padding: 0; border: 0; background: transparent; box-shadow: none; backdrop-filter: none; }
    #gte-dock[data-collapsed="1"] .gte-stack { display: none; }
    #gte-dock[data-collapsed="1"] .gte-handle { width: 22px; height: 46px; margin: 0; border: 1px solid rgba(110,146,196,.45);
      border-right: 0; border-radius: 12px 0 0 12px; background: rgba(21,33,54,.94); color: #e8effc; box-shadow: 0 3px 12px rgba(0,0,0,.4); }
    @media (min-width: 901px) {
      #gte-dock:not([data-collapsed="1"]) { bottom: calc(26px + env(safe-area-inset-bottom, 0px)); padding: 6px; }
      #gte-dock:not([data-collapsed="1"]) .gte-fab { width: 52px; height: 52px; }
      #gte-dock:not([data-collapsed="1"]) .gte-fab svg { width: 22px; height: 22px; }
      #gte-dock:not([data-collapsed="1"]) .gte-handle { width: 32px; height: 52px; }
    }

    /* ---------- toast ---------- */
    #gte-toast { position: fixed; left: 50%; transform: translateX(-50%); bottom: calc(62px + env(safe-area-inset-bottom, 0px)); z-index: 2147483641;
      max-width: min(70vw, 320px); padding: 8px 12px; border-radius: 10px; background: rgba(21,33,54,.97);
      border: 1px solid #344965; color: #e8effc; font: 12px/1.35 system-ui, sans-serif; box-shadow: 0 4px 14px rgba(0,0,0,.45);
      opacity: 0; pointer-events: none; transition: opacity .15s; }
    #gte-toast.gte-on { opacity: 1; }

    /* ---------- refresh sheet ---------- */
    #gte-sheet-overlay { position: fixed; inset: 0; z-index: 2147483647; background: rgba(8,13,23,.72);
      display: flex; align-items: flex-end; justify-content: center; font: 14px system-ui, -apple-system, sans-serif; color: #e8effc; }
    #gte-sheet-overlay .gte-sheet { width: 100%; max-width: 440px; max-height: 88vh; overflow-y: auto; box-sizing: border-box;
      padding: 14px 14px calc(14px + env(safe-area-inset-bottom, 0px)); background: #152136; border: 1px solid #2f435f;
      border-radius: 16px 16px 0 0; box-shadow: 0 -8px 30px rgba(0,0,0,.5); }
    @media (min-width: 600px) {
      #gte-sheet-overlay { align-items: center; }
      #gte-sheet-overlay .gte-sheet { border-radius: 14px; padding-bottom: 14px; }
    }
    #gte-sheet-overlay .gte-sheet-head { display: flex; align-items: center; justify-content: space-between; }
    #gte-sheet-overlay .gte-sheet-title { margin: 0; font-size: 16px; font-weight: 700; }
    #gte-sheet-overlay .gte-x { width: 32px; height: 32px; padding: 0; margin: 0; display: flex; align-items: center; justify-content: center;
      border: 0; border-radius: 8px; background: transparent; color: #a7b8d0; cursor: pointer; }
    #gte-sheet-overlay .gte-x svg { width: 18px; height: 18px; stroke: currentColor; fill: none; stroke-width: 2; stroke-linecap: round; }
    #gte-sheet-overlay .gte-status { min-height: 16px; margin: 4px 0 8px; color: #a7b8d0; font-size: 12px; line-height: 1.35; }
    #gte-sheet-overlay .gte-status.gte-err { color: #fca5a5; }
    #gte-sheet-overlay .gte-acc-list { display: flex; flex-direction: column; gap: 6px; }
    #gte-sheet-overlay .gte-acc { display: flex; align-items: center; gap: 11px; width: 100%;
      padding: 9px 12px; margin: 0; text-align: left; border: 1px solid #344965; border-radius: 12px; background: #1c2b42;
      color: #dbe9ff; font: inherit; cursor: pointer; box-sizing: border-box; }
    #gte-sheet-overlay .gte-acc.gte-last { border-color: #38bdf8; background: #173149; }
    #gte-sheet-overlay .gte-acc-avatar { width: 44px; height: 44px; flex: 0 0 44px; border-radius: 50%;
      object-fit: cover; border: 1.5px solid rgba(110,146,196,.48); background: #101b2c; display: block; }
    #gte-sheet-overlay .gte-acc-avatar-fallback { width: 44px; height: 44px; flex: 0 0 44px; border-radius: 50%;
      border: 1.5px solid rgba(110,146,196,.48); background: #1c2f4a; color: #dbe9ff;
      display: flex; align-items: center; justify-content: center; font-size: 16px; font-weight: 700; box-sizing: border-box; }
    #gte-sheet-overlay .gte-acc-main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 1px;
      padding-left: 11px; border-left: 1px solid rgba(110,146,196,.32); }
    #gte-sheet-overlay .gte-acc-head { display: flex; align-items: center; justify-content: space-between; gap: 6px; }
    #gte-sheet-overlay .gte-acc-name { font-weight: 700; font-size: 13.5px; color: #f0f6ff; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    #gte-sheet-overlay .gte-acc-sub { font-size: 11px; color: #8fa5c4; }
    #gte-sheet-overlay .gte-acc-tag { flex-shrink: 0; font-size: 9.5px; font-weight: 700; color: #38bdf8;
      padding: 1px 6px; border-radius: 999px; border: 1px solid rgba(56,189,248,.4); background: rgba(56,189,248,.1); }
    #gte-sheet-overlay .gte-uid-row { display: flex; gap: 6px; margin-top: 8px; }
    #gte-sheet-overlay .gte-uid-row input { flex: 1; min-width: 0; height: 38px; padding: 0 10px; margin: 0; background: #101b2c;
      color: #eaf1ff; border: 1px solid #405777; border-radius: 10px; font: inherit; box-sizing: border-box; }
    #gte-sheet-overlay .gte-uid-row button { height: 38px; padding: 0 14px; margin: 0; border: 1px solid #38bdf8; border-radius: 10px;
      background: #0f3a52; color: #e8f6ff; font: 600 13px system-ui; cursor: pointer; }
    #gte-sheet-overlay .gte-opts { margin-top: 10px; padding-top: 6px; border-top: 1px solid #263a56; }
    #gte-sheet-overlay .gte-opt { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 6px 10px;
      padding: 7px 2px; font-size: 13px; color: #dbe9ff; cursor: pointer; user-select: none; }
    #gte-sheet-overlay .gte-opt .gte-info { display: inline-flex; align-items: center; justify-content: center; width: 14px; height: 14px;
      margin-left: 6px; border: 1px solid #6e92c4; border-radius: 50%; box-sizing: border-box; color: #9fb3d1; font: 700 9px/1 system-ui, sans-serif;
      vertical-align: middle; cursor: pointer; }
    #gte-sheet-overlay .gte-opt .gte-tip { display: none; flex: 0 0 100%; color: #8fa5c4; font-size: 11px; line-height: 1.35; }
    #gte-sheet-overlay .gte-opt .gte-tip.gte-on { display: block; }
    #gte-sheet-overlay .gte-sw { -webkit-appearance: none; appearance: none; position: relative; flex-shrink: 0; width: 36px; height: 20px;
      margin: 0; border: 0; border-radius: 999px; background: #2a3d58; cursor: pointer; transition: background .15s; }
    #gte-sheet-overlay .gte-sw::after { content: ""; position: absolute; top: 2px; left: 2px; width: 16px; height: 16px;
      border-radius: 50%; background: #e8effc; transition: transform .15s; }
    #gte-sheet-overlay .gte-sw:checked { background: #0ea5e9; }
    #gte-sheet-overlay .gte-sw:checked::after { transform: translateX(16px); }
    #gte-sheet-overlay .gte-uid-preview { display: none; margin-top: 6px; padding: 8px 10px; border-radius: 10px;
      border: 1px solid #2f4a6b; background: #101b2c; color: #dbe9ff; font-size: 12px; line-height: 1.3;
      text-decoration: none; transition: border-color .15s ease; }
    #gte-sheet-overlay .gte-uid-preview.gte-on { display: flex; align-items: center; gap: 10px; }
    #gte-sheet-overlay a.gte-uid-preview:hover { border-color: rgba(56,189,248,.65); }
    #gte-sheet-overlay .gte-uid-preview-avatar { width: 40px; height: 40px; flex: 0 0 40px; border-radius: 50%;
      object-fit: cover; border: 1.5px solid rgba(110,146,196,.48); background: #101b2c; display: block; }
    #gte-sheet-overlay .gte-uid-preview-fallback { width: 40px; height: 40px; flex: 0 0 40px; border-radius: 50%;
      border: 1.5px solid rgba(110,146,196,.48); background: #1c2f4a; color: #dbe9ff;
      display: flex; align-items: center; justify-content: center; font-size: 15px; font-weight: 700; box-sizing: border-box; }
    #gte-sheet-overlay .gte-uid-preview-body { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 1px;
      padding-left: 10px; border-left: 1px solid rgba(110,146,196,.32); }
    #gte-sheet-overlay .gte-uid-preview-head { display: flex; flex-direction: column; align-items: flex-start; gap: 1px; }
    #gte-sheet-overlay .gte-uid-preview-name { font-weight: 700; color: #f0f6ff; font-size: 13px; }
    #gte-sheet-overlay .gte-uid-preview-meta { font-size: 11px; color: #8fa5c4; }
    #gte-sheet-overlay .gte-uid-preview-sig { margin-top: 2px; color: #a7c0e0; font-size: 11.5px; word-break: break-word; }
    #gte-sheet-overlay .gte-acc-sig { margin-top: 2px; font-size: 11px; color: #9eb4d3;
      white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    #gte-sheet-overlay .gte-foot { margin-top: 6px; font-size: 11px; color: #6f86a6; }
    #gte-sheet-overlay button:disabled, #gte-sheet-overlay input:disabled { opacity: .55; pointer-events: none; }

    /* ---------- universal player profile banner (avatar left, info right, clickable) ---------- */
    #gte-profile-bar { margin: 8px 0 10px; padding: 10px 18px 10px 12px; border-radius: 13px;
      border: 1px solid #2f4362; background: linear-gradient(180deg, rgba(26,42,64,.95), rgba(18,30,46,.95));
      color: #e8effc; font: 13px/1.32 system-ui, -apple-system, sans-serif; box-sizing: border-box;
      display: inline-flex; flex-direction: row; align-items: center; gap: 12px; width: fit-content; min-width: 270px; max-width: 100%;
      text-decoration: none; cursor: pointer; transition: border-color .15s ease, transform .15s ease, box-shadow .15s ease; }
    #gte-profile-bar:hover { border-color: rgba(56,189,248,.65); box-shadow: 0 4px 16px rgba(0,0,0,.35); }
    #gte-profile-bar:active { transform: scale(0.99); }
    @media (max-width: 600px) {
      #gte-profile-bar { display: flex; width: 100%; min-width: 0; padding: 9px 11px; gap: 10px; }
    }
    #gte-profile-bar .gte-prof-avatar { width: 56px; height: 56px; flex: 0 0 56px; border-radius: 50%;
      object-fit: cover; border: 2px solid rgba(110,146,196,.48); background: #101b2c; display: block; }
    #gte-profile-bar .gte-prof-avatar-fallback { width: 56px; height: 56px; flex: 0 0 56px; border-radius: 50%;
      border: 2px solid rgba(110,146,196,.48); background: #1c2f4a; color: #dbe9ff;
      display: flex; align-items: center; justify-content: center; font-size: 21px; font-weight: 700; box-sizing: border-box; }
    @media (max-width: 600px) {
      #gte-profile-bar .gte-prof-avatar,
      #gte-profile-bar .gte-prof-avatar-fallback { width: 48px; height: 48px; flex: 0 0 48px; font-size: 18px; }
    }
    #gte-profile-bar .gte-prof-info { flex: 0 1 auto; min-width: 0; display: flex; flex-direction: column; gap: 2px; align-items: flex-start;
      padding-left: 12px; border-left: 1px solid rgba(110,146,196,.32); }
    @media (max-width: 600px) {
      #gte-profile-bar .gte-prof-info { padding-left: 10px; }
    }
    #gte-profile-bar .gte-prof-head { display: flex; align-items: center; justify-content: flex-start; gap: 8px; flex-wrap: wrap; }
    #gte-profile-bar .gte-prof-name { font-size: 17px; font-weight: 700; color: #f8fbff; letter-spacing: 0.01em; }
    #gte-profile-bar .gte-prof-pill { padding: 2px 8px; border-radius: 999px; font-size: 11.5px; font-weight: 600;
      background: rgba(56,189,248,.14); border: 1px solid rgba(56,189,248,.35); color: #bae6fd; white-space: nowrap; }
    #gte-profile-bar .gte-prof-uid { font-size: 12px; font-weight: 500; color: #9eb4d3; white-space: nowrap; }
    #gte-profile-bar .gte-prof-sig { font-size: 13px; color: #cbdcf2; word-break: break-word; }
  `;

  // src/gteqs/profile-banner.js
  var ENKA_CACHE_KEY = "gte_enka_profile_cache";
  var ENKA_PFPS_CACHE_KEY = "gte_enka_pfps_cache";
  var ENKA_CHARS_CACHE_KEY = "gte_enka_chars_cache";
  var PROFILE_BANNER_ID = "gte-profile-bar";
  var ENKA_INFO_URL = "https://enka.network/api/uid/";
  var ENKA_PFPS_URL = "https://raw.githubusercontent.com/EnkaNetwork/API-docs/master/store/pfps.json";
  var ENKA_CHARS_URL = "https://raw.githubusercontent.com/EnkaNetwork/API-docs/master/store/characters.json";
  var ENKA_UI_BASE = "https://enka.network/ui/";
  var REGION_LABEL = { os_usa: "America", os_euro: "Europe", os_asia: "Asia", os_cht: "TW/HK/MO" };
  function loadEnkaCache() {
    try {
      const obj = JSON.parse(lsGet(ENKA_CACHE_KEY) || "{}");
      return obj && typeof obj === "object" ? obj : {};
    } catch {
      return {};
    }
  }
  function saveEnkaCache(cache) {
    try {
      const keys = Object.keys(cache);
      if (keys.length > 20) {
        keys.sort((a, b) => (cache[b] && cache[b].t || 0) - (cache[a] && cache[a].t || 0));
        keys.slice(20).forEach((k) => delete cache[k]);
      }
      lsSet(ENKA_CACHE_KEY, JSON.stringify(cache));
    } catch {
    }
  }
  function getCachedProfile(uid) {
    if (!uid) return null;
    const entry = loadEnkaCache()[String(uid)];
    return entry && entry.data ? entry.data : null;
  }
  function extractHoyoAvatar(indexJson) {
    const role = indexJson && indexJson.data && indexJson.data.role;
    const url = role && (role.game_head_icon || role.AvatarUrl || role.avatar_url) || "";
    return /^https?:\/\//i.test(url) ? String(url).trim() : "";
  }
  function buildAvatarEl(imgCls, fallbackCls, name, primaryUrl, secondaryUrl) {
    const queue = [];
    for (const u of [primaryUrl, secondaryUrl]) {
      const s = typeof u === "string" ? u.trim() : "";
      if (s && /^https?:\/\//i.test(s) && !queue.includes(s)) queue.push(s);
    }
    const initial = (String(name || "T").trim().charAt(0) || "T").toUpperCase();
    if (!queue.length) return el("div", fallbackCls, initial);
    let idx = 0;
    const img = document.createElement("img");
    img.className = imgCls;
    img.alt = name || "Player avatar";
    img.referrerPolicy = "no-referrer";
    img.onerror = () => {
      idx += 1;
      if (idx < queue.length) {
        img.src = queue[idx];
      } else {
        img.onerror = null;
        img.replaceWith(el("div", fallbackCls, initial));
      }
    };
    img.src = queue[0];
    return img;
  }
  var _pfpsP = null;
  function fetchEnkaPfpsMap() {
    if (_pfpsP) return _pfpsP;
    _pfpsP = loadEnkaPfpsMap().finally(() => {
      _pfpsP = null;
    });
    return _pfpsP;
  }
  function loadEnkaPfpsMap() {
    try {
      const cached = JSON.parse(lsGet(ENKA_PFPS_CACHE_KEY) || "null");
      if (cached && cached.map && Date.now() < (cached.exp || 0)) {
        return Promise.resolve(cached.map);
      }
    } catch {
    }
    if (typeof GM_xmlhttpRequest !== "function") return Promise.resolve({});
    return new Promise((resolve) => {
      GM_xmlhttpRequest({
        method: "GET",
        url: ENKA_PFPS_URL,
        timeout: 1e4,
        onload: (r) => {
          if (r.status < 200 || r.status >= 300) {
            resolve({});
            return;
          }
          try {
            const raw = JSON.parse(r.responseText);
            const map = {};
            if (raw && typeof raw === "object") {
              for (const [id, v] of Object.entries(raw)) {
                if (v && typeof v.iconPath === "string" && v.iconPath) {
                  map[id] = v.iconPath.replace(/_Circle$/, "");
                }
              }
            }
            lsSet(ENKA_PFPS_CACHE_KEY, JSON.stringify({ exp: Date.now() + 7 * 24 * 60 * 60 * 1e3, map }));
            resolve(map);
          } catch {
            resolve({});
          }
        },
        onerror: () => resolve({}),
        ontimeout: () => resolve({})
      });
    });
  }
  var _charsP = null;
  function fetchEnkaCharsMap() {
    if (_charsP) return _charsP;
    _charsP = loadEnkaCharsMap().finally(() => {
      _charsP = null;
    });
    return _charsP;
  }
  function loadEnkaCharsMap() {
    try {
      const cached = JSON.parse(lsGet(ENKA_CHARS_CACHE_KEY) || "null");
      if (cached && cached.map && Date.now() < (cached.exp || 0)) {
        return Promise.resolve(cached.map);
      }
    } catch {
    }
    if (typeof GM_xmlhttpRequest !== "function") return Promise.resolve({});
    return new Promise((resolve) => {
      GM_xmlhttpRequest({
        method: "GET",
        url: ENKA_CHARS_URL,
        timeout: 1e4,
        onload: (r) => {
          if (r.status < 200 || r.status >= 300) {
            resolve({});
            return;
          }
          try {
            const raw = JSON.parse(r.responseText);
            const map = {};
            if (raw && typeof raw === "object") {
              for (const [id, v] of Object.entries(raw)) {
                const side = v && typeof v.SideIconName === "string" ? v.SideIconName : "";
                if (side) {
                  const baseId = id.split("-")[0];
                  if (!map[baseId]) map[baseId] = side.replace("_Side_", "_");
                }
              }
            }
            lsSet(ENKA_CHARS_CACHE_KEY, JSON.stringify({ exp: Date.now() + 7 * 24 * 60 * 60 * 1e3, map }));
            resolve(map);
          } catch {
            resolve({});
          }
        },
        onerror: () => resolve({}),
        ontimeout: () => resolve({})
      });
    });
  }
  async function resolveEnkaAvatarUrl(profilePic) {
    if (!profilePic || typeof profilePic !== "object") return "";
    if (profilePic.id) {
      const pfps = await fetchEnkaPfpsMap();
      const iconPath = pfps[String(profilePic.id)];
      if (iconPath) return ENKA_UI_BASE + iconPath + ".png";
    }
    if (profilePic.avatarId) {
      const chars = await fetchEnkaCharsMap();
      const charIcon = chars[String(profilePic.avatarId)];
      if (charIcon) return ENKA_UI_BASE + charIcon + ".png";
      const pfps = await fetchEnkaPfpsMap();
      const iconPath = pfps[String(profilePic.avatarId)];
      if (iconPath) return ENKA_UI_BASE + iconPath + ".png";
    }
    return "";
  }
  function fetchEnkaProfile(uid) {
    uid = String(uid || "").trim();
    if (!detectServer(uid)) return Promise.resolve(null);
    const cache = loadEnkaCache();
    const hit = cache[uid];
    if (hit && hit.data && Date.now() < (hit.exp || 0)) {
      return Promise.resolve(hit.data);
    }
    if (typeof GM_xmlhttpRequest !== "function") return Promise.resolve(null);
    return new Promise((resolve) => {
      GM_xmlhttpRequest({
        method: "GET",
        url: ENKA_INFO_URL + encodeURIComponent(uid) + "/?info",
        timeout: 1e4,
        headers: {
          Accept: "application/json",
          "User-Agent": "genshin-true-exploration-userscript/1.0.0"
        },
        onload: (r) => {
          if (r.status < 200 || r.status >= 300) {
            resolve(hit && hit.data ? hit.data : null);
            return;
          }
          try {
            const json = JSON.parse(r.responseText);
            const info = json && json.playerInfo;
            if (!info || !info.nickname && !info.signature) {
              resolve(null);
              return;
            }
            const ttlSec = Math.max(Number(json.ttl) || 300, 300);
            resolveEnkaAvatarUrl(info.profilePicture).then((avatarUrl) => {
              const profile = {
                uid,
                nickname: String(info.nickname || "").trim(),
                signature: String(info.signature || "").trim(),
                level: Number.isFinite(info.level) ? info.level : null,
                avatar: avatarUrl || ""
              };
              const freshCache = loadEnkaCache();
              freshCache[uid] = { t: Date.now(), exp: Date.now() + (avatarUrl ? ttlSec * 1e3 : 10 * 60 * 1e3), data: profile };
              saveEnkaCache(freshCache);
              resolve(profile);
            });
          } catch {
            resolve(hit && hit.data ? hit.data : null);
          }
        },
        onerror: () => resolve(hit && hit.data ? hit.data : null),
        ontimeout: () => resolve(hit && hit.data ? hit.data : null)
      });
    });
  }
  function renderProfileBanner() {
    const h1 = document.querySelector("h1");
    if (!h1 || !h1.parentElement) return;
    const last = loadLast();
    if (!last || !last.uid) {
      const old = document.getElementById(PROFILE_BANNER_ID);
      if (old) old.remove();
      return;
    }
    const cached = getCachedProfile(last.uid);
    const nickname = cached && cached.nickname || (last.label && last.label !== "UID " + last.uid ? last.label : "");
    const signature = cached && cached.signature || last.signature || "";
    const level = cached && Number.isFinite(cached.level) ? cached.level : Number.isFinite(last.level) ? last.level : null;
    const enkaAvatar = cached && cached.avatar || "";
    const avatar = last.avatar || enkaAvatar || "";
    if (!nickname && !signature || !avatar) {
      const tried = renderProfileBanner._tried = renderProfileBanner._tried || {};
      if (!tried[last.uid] || Date.now() - tried[last.uid] > 6e4) {
        tried[last.uid] = Date.now();
        const reqUid = last.uid;
        fetchEnkaProfile(reqUid).then((prof) => {
          if (!prof) return;
          const cur = loadLast();
          if (!cur || cur.uid !== reqUid) return;
          lsSet(LAST_KEY, JSON.stringify({
            ...cur,
            label: prof.nickname || cur.label || "",
            signature: prof.signature || cur.signature || "",
            level: prof.level !== null ? prof.level : cur.level ?? null,
            avatar: cur.avatar || prof.avatar || ""
          }));
          renderProfileBanner();
        });
      }
      if (!nickname && !signature) return;
    }
    const profileUrl = "https://enka.network/u/" + encodeURIComponent(last.uid) + "/";
    let bar = document.getElementById(PROFILE_BANNER_ID);
    if (!bar || bar.tagName !== "A") {
      if (bar) bar.remove();
      bar = document.createElement("a");
      bar.id = PROFILE_BANNER_ID;
      bar.target = "_blank";
      bar.rel = "noopener noreferrer";
    }
    if (bar.previousElementSibling !== h1) {
      h1.insertAdjacentElement("afterend", bar);
    }
    const key = JSON.stringify([last.uid, last.server, nickname, signature, level, avatar, enkaAvatar]);
    if (bar.dataset.gteKey === key) return;
    bar.dataset.gteKey = key;
    bar.href = profileUrl;
    bar.title = "Open Enka.Network profile for " + (nickname || "UID " + last.uid);
    bar.textContent = "";
    bar.append(buildAvatarEl("gte-prof-avatar", "gte-prof-avatar-fallback", nickname || "UID " + last.uid, last.avatar, enkaAvatar));
    const info = el("div", "gte-prof-info");
    const head = el("div", "gte-prof-head");
    head.append(el("span", "gte-prof-name", nickname || "UID " + last.uid));
    if (level !== null) head.append(el("span", "gte-prof-pill", "AR " + level));
    info.append(head);
    info.append(el("div", "gte-prof-uid", "UID " + last.uid + (REGION_LABEL[last.server] ? " · " + REGION_LABEL[last.server] : "")));
    if (signature) {
      info.append(el("div", "gte-prof-sig", signature));
    }
    bar.append(info);
  }
  function el(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text) node.textContent = text;
    return node;
  }
  function detectServer(uid) {
    if (/^6\d{8}$/.test(uid)) return "os_usa";
    if (/^7\d{8}$/.test(uid)) return "os_euro";
    if (/^(18\d{8}|8\d{8})$/.test(uid)) return "os_asia";
    if (/^9\d{8}$/.test(uid)) return "os_cht";
    return null;
  }

  // src/gteqs/floating-buttons-and-refresh-menu.js
  var svg = (inner) => '<svg viewBox="0 0 24 24" aria-hidden="true">' + inner + "</svg>";
  var ICON = {
    up: svg('<path d="M12 19V5M5 12l7-7 7 7"/>'),
    refresh: svg('<path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 3v6h-6"/>'),
    grid: svg('<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>'),
    list: svg('<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>'),
    chevR: svg('<path d="M9 6l6 6-6 6"/>'),
    chevL: svg('<path d="M15 6l-6 6 6 6"/>'),
    close: svg('<path d="M6 6l12 12M18 6L6 18"/>')
  };
  var DOCK_ID = "gte-dock";
  var DOCK_KEY = "gte_dock_collapsed";
  var TOAST_ID = "gte-toast";
  var OWN_UI = "#gte-dock, #gte-sheet-overlay, #gte-toast, #gte-profile-bar, #gte-fb-host";
  function injectUiStyles() {
    if (uiById("gte-ui-style")) return;
    const style = document.createElement("style");
    style.id = "gte-ui-style";
    style.textContent = FLOATING_BUTTONS_CSS;
    const fbShadow2 = isFallbackActive() ? getFbShadow() : null;
    if (fbShadow2) {
      style.textContent = ":host{all:initial;font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;font-size:14px;line-height:1.4;color:#e8effc;}\n" + style.textContent + "\n@media (min-width: 901px) { #gte-scroll-top-btn, #gte-scroll-top-btn.gte-visible { display: none !important; } }";
      fbShadow2.appendChild(style);
    } else {
      document.head.appendChild(style);
    }
  }
  function applyDockState(dock, collapsed) {
    dock.dataset.collapsed = collapsed ? "1" : "0";
    const h = dock.querySelector(".gte-handle");
    if (!h) return;
    h.innerHTML = collapsed ? ICON.chevL : ICON.chevR;
    const t = collapsed ? "Show buttons" : "Hide buttons";
    h.title = t;
    h.setAttribute("aria-label", t);
  }
  function setDockCollapsed(collapsed) {
    lsSet(DOCK_KEY, collapsed ? "1" : "0");
    const d = uiById(DOCK_ID);
    if (d) applyDockState(d, collapsed);
  }
  function getDock() {
    let dock = uiById(DOCK_ID);
    if (dock) return dock;
    dock = document.createElement("div");
    dock.id = DOCK_ID;
    const stack = document.createElement("div");
    stack.className = "gte-stack";
    const handle = document.createElement("button");
    handle.type = "button";
    handle.className = "gte-handle";
    handle.onclick = () => setDockCollapsed(dock.dataset.collapsed !== "1");
    dock.append(stack, handle);
    uiMount().appendChild(dock);
    applyDockState(dock, lsGet(DOCK_KEY) === "1");
    return dock;
  }
  function makeFab(id, iconHtml, title, order) {
    const dock = getDock();
    let btn = uiById(id);
    if (!btn) {
      btn = document.createElement("button");
      btn.id = id;
      btn.type = "button";
      btn.className = "gte-fab";
      btn.innerHTML = iconHtml;
      btn.title = title;
      btn.setAttribute("aria-label", title);
      btn.style.order = String(order);
    }
    const stack = dock.querySelector(".gte-stack");
    if (btn.parentElement !== stack) stack.appendChild(btn);
    return btn;
  }
  var toastTimer = null;
  function toast(msg, ms) {
    let t = uiById(TOAST_ID);
    if (!msg) {
      if (t) t.classList.remove("gte-on");
      return;
    }
    if (!t) {
      t = document.createElement("div");
      t.id = TOAST_ID;
      uiMount().appendChild(t);
    }
    t.textContent = msg;
    const dk = uiById(DOCK_ID);
    t.style.bottom = (dk ? Math.round(window.innerHeight - dk.getBoundingClientRect().top + 10) : 62) + "px";
    t.classList.add("gte-on");
    clearTimeout(toastTimer);
    if (ms) toastTimer = setTimeout(() => t.classList.remove("gte-on"), ms);
  }
  function createLauncher() {
    const UI_PREF_KEY = "gte_launcher_use_mobile_ui";
    const QUICK_KEY = "gte_launcher_quick";
    const FAB_ID = "gte-launcher-btn";
    const SHEET_ID = "gte-sheet-overlay";
    const HOYO_ORIGIN = "https://act.hoyolab.com";
    const ROLES_URL = "https://api-account-os.hoyolab.com/binding/api/getUserGameRolesByCookie?game_biz=hk4e_global";
    const INDEX_URL = "https://sg-public-api.hoyolab.com/event/game_record/genshin/api/index";
    function hoyoGet(url) {
      return new Promise((resolve, reject) => {
        const fail = (name, message) => reject(Object.assign(new Error(message), { name }));
        if (typeof GM_xmlhttpRequest !== "function") {
          fail("NoGM", "GM_xmlhttpRequest is unavailable");
          return;
        }
        GM_xmlhttpRequest({
          method: "GET",
          url,
          timeout: 2e4,
          headers: {
            Accept: "application/json",
            "x-rpc-language": "en-us",
            Origin: HOYO_ORIGIN,
            Referer: HOYO_ORIGIN + "/"
          },
          onload: (r) => {
            if (r.status < 200 || r.status >= 300) {
              fail("HttpError", "HTTP " + r.status);
              return;
            }
            try {
              resolve(JSON.parse(r.responseText));
            } catch {
              fail("ParseError", "Unexpected (non-JSON) response");
            }
          },
          onerror: () => fail("NetworkError", "Network error"),
          ontimeout: () => fail("TimeoutError", "Timed out")
        });
      });
    }
    function describeError(err) {
      switch (err && err.name) {
        case "NoGM":
          return "Violentmonkey blocked GM_xmlhttpRequest for this script. Re-enable the script permissions.";
        case "NetworkError":
          return "Could not reach HoYoLAB. Check your connection and that cross-site cookies are allowed.";
        case "TimeoutError":
          return "HoYoLAB did not answer in time. Try again.";
        case "HttpError":
          return "HoYoLAB refused the request (" + err.message + ").";
        case "ParseError":
          return "HoYoLAB returned an unexpected response.";
        default:
          return "Request failed (" + (err && err.name || "Error") + ").";
      }
    }
    async function runRefresh(acc) {
      let json;
      let profile = null;
      try {
        [json, profile] = await Promise.all([
          hoyoGet(INDEX_URL + "?role_id=" + encodeURIComponent(acc.uid) + "&server=" + encodeURIComponent(acc.server)),
          fetchEnkaProfile(acc.uid)
        ]);
      } catch (err) {
        return describeError(err);
      }
      if (!json || typeof json !== "object") return "HoYoLAB returned an empty response.";
      if (json.retcode !== void 0 && json.retcode !== 0) {
        return "HoYoLAB replied: " + (json.message || "error") + " (retcode " + json.retcode + ").";
      }
      const hoyoAvatar = extractHoyoAvatar(json);
      const finalLabel = profile && profile.nickname || acc.label || "";
      const finalSig = profile && profile.signature || "";
      const finalLevel = profile && Number.isFinite(profile.level) ? profile.level : null;
      const finalAvatar = hoyoAvatar || profile && profile.avatar || "";
      lsSet(LAST_KEY, JSON.stringify({
        uid: String(acc.uid),
        server: acc.server,
        label: finalLabel,
        signature: finalSig,
        level: finalLevel,
        avatar: finalAvatar
      }));
      const payloadMsg = { gte: 1, v: VERSION, uid: String(acc.uid), server: acc.server, payload: json };
      const hash = lsGet(UI_PREF_KEY) !== "0" ? "#gte-new" : "#gte-orig";
      const target = SITE + "/app.html" + hash;
      const onApp = /\/app\.html$/.test(location.pathname);
      if (!stashPending(payloadMsg)) {
        if (onApp) {
          deliverToPage(payloadMsg);
          return null;
        }
        return "Browser storage is blocked, so the data cannot be handed to the app page.";
      }
      if (onApp) {
        history.replaceState(null, "", target);
        location.reload();
      } else {
        location.assign(target);
      }
      return null;
    }
    let closeSheet = null;
    function openSheet(initialError) {
      if (closeSheet) closeSheet();
      const overlay = el("div");
      overlay.id = SHEET_ID;
      const sheet = el("div", "gte-sheet");
      const head = el("div", "gte-sheet-head");
      const xBtn = el("button", "gte-x");
      xBtn.type = "button";
      xBtn.innerHTML = ICON.close;
      xBtn.setAttribute("aria-label", "Close");
      head.append(el("h2", "gte-sheet-title", "Refresh data"), xBtn);
      const status = el("div", "gte-status", "Looking up your HoYoLAB accounts…");
      const setStatus = (text, isErr) => {
        status.textContent = text;
        status.classList.toggle("gte-err", Boolean(isErr));
      };
      const list = el("div", "gte-acc-list");
      const uidRow = el("div", "gte-uid-row");
      const input = el("input");
      input.placeholder = "Or a public UID";
      input.inputMode = "numeric";
      input.autocomplete = "off";
      const loadBtn = el("button", "", "Load");
      loadBtn.type = "button";
      uidRow.append(input, loadBtn);
      const uidPreview = document.createElement("a");
      uidPreview.className = "gte-uid-preview";
      uidPreview.target = "_blank";
      uidPreview.rel = "noopener noreferrer";
      let previewTimer = null;
      let previewSeq = 0;
      const updateUidPreview = () => {
        clearTimeout(previewTimer);
        const uid = input.value.trim();
        const server = detectServer(uid);
        if (!server) {
          uidPreview.classList.remove("gte-on");
          uidPreview.removeAttribute("href");
          uidPreview.textContent = "";
          return;
        }
        const seq = ++previewSeq;
        uidPreview.href = "https://enka.network/u/" + encodeURIComponent(uid) + "/";
        uidPreview.title = "Open Enka.Network profile for UID " + uid;
        uidPreview.classList.add("gte-on");
        uidPreview.textContent = "Looking up nickname & signature…";
        previewTimer = setTimeout(async () => {
          const prof = await fetchEnkaProfile(uid);
          if (!overlay.isConnected || seq !== previewSeq) return;
          if (!prof) {
            uidPreview.classList.remove("gte-on");
            uidPreview.removeAttribute("href");
            uidPreview.textContent = "";
            return;
          }
          uidPreview.href = "https://enka.network/u/" + encodeURIComponent(uid) + "/";
          uidPreview.title = "Open Enka.Network profile for " + (prof.nickname || "UID " + uid);
          uidPreview.textContent = "";
          const last = loadLast();
          const hoyoPrev = last && last.uid === uid && last.avatar || "";
          uidPreview.append(buildAvatarEl("gte-uid-preview-avatar", "gte-uid-preview-fallback", prof.nickname || "UID " + uid, hoyoPrev, prof.avatar));
          const pbody = el("div", "gte-uid-preview-body");
          const ph = el("div", "gte-uid-preview-head");
          ph.append(el("span", "gte-uid-preview-name", prof.nickname || "UID " + uid));
          const metaParts = ["UID " + uid];
          if (REGION_LABEL[server]) metaParts.push(REGION_LABEL[server]);
          if (prof.level !== null) metaParts.push("AR " + prof.level);
          ph.append(el("span", "gte-uid-preview-meta", metaParts.join(" · ")));
          pbody.append(ph);
          if (prof.signature) {
            pbody.append(el("div", "gte-uid-preview-sig", prof.signature));
          }
          uidPreview.append(pbody);
        }, 420);
      };
      input.addEventListener("input", updateUidPreview);
      const opts = el("div", "gte-opts");
      const addOpt = (label, sub, checked, onChange) => {
        const row = el("label", "gte-opt");
        const txt = el("div");
        const info = el("span", "gte-info", "i");
        info.setAttribute("role", "button");
        info.tabIndex = 0;
        info.title = sub;
        info.setAttribute("aria-label", "About " + label);
        const tip = el("div", "gte-tip", sub);
        const toggleTip = (e) => {
          e.preventDefault();
          e.stopPropagation();
          tip.classList.toggle("gte-on");
        };
        info.onclick = toggleTip;
        info.onkeydown = (e) => {
          if (e.key === "Enter" || e.key === " ") toggleTip(e);
        };
        txt.append(document.createTextNode(label), info);
        const sw = document.createElement("input");
        sw.type = "checkbox";
        sw.className = "gte-sw";
        sw.checked = checked;
        sw.onchange = () => onChange(sw.checked);
        row.append(txt, sw, tip);
        opts.append(row);
      };
      if (!isFallbackActive()) {
        addOpt(
          "Updated UI",
          "Off keeps the site’s original layout (dock stays)",
          lsGet(UI_PREF_KEY) !== "0",
          (v) => lsSet(UI_PREF_KEY, v ? "1" : "0")
        );
      }
      addOpt(
        "One-tap refresh",
        "Tap ⟳ to refresh the last account; long-press opens this menu",
        lsGet(QUICK_KEY) === "1",
        (v) => lsSet(QUICK_KEY, v ? "1" : "0")
      );
      addOpt("Fallback mode", "Removes every UI change; only this floating menu stays", manualFallback(), (v) => {
        lsSet(FALLBACK_KEY, v ? "1" : "0");
        setTimeout(() => location.reload(), 300);
      });
      const foot = el("div", "gte-foot", "Needs a HoYoLAB login in this browser.");
      sheet.append(head, status, list, uidRow, uidPreview, opts, foot);
      overlay.append(sheet);
      uiMount().append(overlay);
      const onKey = (e) => {
        if (e.key === "Escape") close();
      };
      function close() {
        clearTimeout(previewTimer);
        previewSeq += 1;
        document.removeEventListener("keydown", onKey);
        overlay.remove();
        closeSheet = null;
      }
      closeSheet = close;
      document.addEventListener("keydown", onKey);
      xBtn.onclick = close;
      overlay.addEventListener("click", (e) => {
        if (e.target === overlay) close();
      });
      const setBusy = (busy) => {
        sheet.querySelectorAll("button, input").forEach((n) => {
          if (n !== xBtn) n.disabled = busy;
        });
      };
      const go = async (acc) => {
        setBusy(true);
        setStatus("Fetching " + (acc.label || "UID " + acc.uid) + " from HoYoLAB…");
        const err = await runRefresh(acc);
        if (err) {
          setStatus(err, true);
          setBusy(false);
          return;
        }
        close();
      };
      loadBtn.onclick = () => {
        const uid = input.value.trim();
        const server = detectServer(uid);
        if (!server) {
          setStatus("Enter a global UID: 9 digits starting 6/7/8/9, or 10 digits starting 18.", true);
          return;
        }
        go({ uid, server, label: "UID " + uid });
      };
      input.addEventListener("keydown", (e) => {
        if (e.key === "Enter") loadBtn.click();
      });
      hoyoGet(ROLES_URL).then((json) => {
        if (!overlay.isConnected) return;
        const last = loadLast();
        const accounts = (json && json.data && json.data.list || []).filter((x) => x.game_uid && x.region && (!x.game_biz || x.game_biz === "hk4e_global")).sort((a, b) => (last && String(b.game_uid) === last.uid ? 1 : 0) - (last && String(a.game_uid) === last.uid ? 1 : 0));
        if (!accounts.length) {
          setStatus(
            json && json.retcode && json.retcode !== 0 ? "HoYoLAB login not detected. Log in to hoyolab.com in this browser (allow cross-site cookies), or enter a public UID." : "No Genshin accounts found for this login. Enter a public UID below.",
            true
          );
          return;
        }
        setStatus(initialError || "Pick an account to refresh from HoYoLAB.", Boolean(initialError));
        for (const acc of accounts) {
          const isLast = last && String(acc.game_uid) === last.uid;
          const row = el("button", "gte-acc" + (isLast ? " gte-last" : ""));
          row.type = "button";
          const cachedAcc = getCachedProfile(acc.game_uid);
          const accHoyoAvatar = isLast && last && last.avatar || acc.game_head_icon || acc.avatar_url || "";
          let accAvatarEl = buildAvatarEl("gte-acc-avatar", "gte-acc-avatar-fallback", acc.nickname || "Genshin", accHoyoAvatar, cachedAcc && cachedAcc.avatar);
          const main = el("div", "gte-acc-main");
          const accHead = el("div", "gte-acc-head");
          accHead.append(el("div", "gte-acc-name", acc.nickname || "Genshin account"));
          if (isLast) accHead.append(el("span", "gte-acc-tag", "LAST USED"));
          main.append(
            accHead,
            el("div", "gte-acc-sub", "UID " + acc.game_uid + " · " + (acc.region_name || REGION_LABEL[acc.region] || acc.region))
          );
          const sigEl = el("div", "gte-acc-sig");
          if (cachedAcc && cachedAcc.signature) {
            sigEl.textContent = cachedAcc.signature;
            main.append(sigEl);
          }
          if (!cachedAcc || !cachedAcc.signature || !cachedAcc.avatar) {
            fetchEnkaProfile(acc.game_uid).then((prof) => {
              if (!overlay.isConnected || !prof) return;
              if (prof.signature) {
                sigEl.textContent = prof.signature;
                if (!sigEl.isConnected) main.append(sigEl);
              }
              if (prof.avatar && accAvatarEl.isConnected) {
                const nextEl = buildAvatarEl("gte-acc-avatar", "gte-acc-avatar-fallback", acc.nickname || prof.nickname || "Genshin", accHoyoAvatar, prof.avatar);
                accAvatarEl.replaceWith(nextEl);
                accAvatarEl = nextEl;
              }
            });
          }
          row.append(accAvatarEl, main);
          row.onclick = () => go({ uid: String(acc.game_uid), server: acc.region, label: acc.nickname || "" });
          list.append(row);
        }
      }).catch((err) => {
        if (!overlay.isConnected) return;
        setStatus(describeError(err) + " You can still enter a public UID.", true);
      });
      if (initialError) setStatus(initialError, true);
    }
    async function quickRefresh(last) {
      toast("Refreshing " + (last.label || "UID " + last.uid) + "…", 0);
      const err = await runRefresh(last);
      if (err) {
        toast("");
        openSheet(err);
      }
    }
    function ensureButton() {
      if (uiById(FAB_ID)) return;
      const btn = makeFab(FAB_ID, ICON.refresh, "Refresh data from HoYoLAB (long-press: options)", 3);
      let timer = null;
      let long = false;
      btn.addEventListener("pointerdown", () => {
        long = false;
        clearTimeout(timer);
        timer = setTimeout(() => {
          long = true;
          openSheet();
        }, 550);
      });
      ["pointerup", "pointerleave", "pointercancel"].forEach((t) => btn.addEventListener(t, () => clearTimeout(timer)));
      btn.addEventListener("contextmenu", (e) => e.preventDefault());
      btn.onclick = () => {
        if (long) {
          long = false;
          return;
        }
        const last = loadLast();
        if (lsGet(QUICK_KEY) === "1" && last) quickRefresh(last);
        else openSheet();
      };
    }
    return { ensureButton, renderProfileBanner };
  }
  function initOriginalDock(launcher) {
    const SCROLL_TOP_ID = "gte-scroll-top-btn";
    const updateVisibility = () => {
      const btn = document.getElementById(SCROLL_TOP_ID);
      if (btn) btn.classList.toggle("gte-visible", window.scrollY > 280);
    };
    let scheduled = false;
    function ensure() {
      if (scheduled) return;
      scheduled = true;
      requestAnimationFrame(() => {
        scheduled = false;
        if (!document.getElementById(SCROLL_TOP_ID)) {
          const btn = makeFab(SCROLL_TOP_ID, ICON.up, "Scroll to top", 1);
          btn.onclick = () => window.scrollTo({ top: 0, behavior: "smooth" });
        }
        launcher.ensureButton();
        launcher.renderProfileBanner();
        updateVisibility();
      });
    }
    ensure();
    window.addEventListener("scroll", updateVisibility, { passive: true });
    new MutationObserver((muts) => {
      const own = (m) => {
        const t = m.target && m.target.nodeType === 1 ? m.target : m.target && m.target.parentElement;
        return Boolean(t && t.closest && t.closest(OWN_UI));
      };
      if (muts.every(own)) return;
      if (!document.getElementById(DOCK_ID) || !document.getElementById("gte-launcher-btn")) ensure();
      else if (!document.getElementById("gte-profile-bar") && document.querySelector("h1")) launcher.renderProfileBanner();
    }).observe(document.body, { childList: true, subtree: true });
  }

  // src/gteqs/style-mobile-layout.js
  function mobileLayoutCss(COLLAPSE_ALL_ID, TOGGLE_ID) {
    return `
      /* High-contrast progress bars (Table View, Card View, and Totals tab) */
      .tbar,
      .grid .row.data .bar,
      .grid .row.data > :nth-child(4) .track,
      .grid .row.data > :nth-child(4) > div {
        height: 8px !important;
        background: #172336 !important;
        border: 1px solid rgba(110, 146, 196, 0.3) !important;
        border-radius: 999px !important;
        overflow: hidden !important;
        box-sizing: border-box !important;
      }
      .tbar > i,
      .grid .row.data .bar > i,
      .grid .row.data .bar > span,
      .grid .row.data > :nth-child(4) .track > i,
      .grid .row.data > :nth-child(4) > div > i,
      .grid .row.data > :nth-child(4) > div > div {
        display: block !important;
        height: 100% !important;
        border-radius: 999px !important;
        background: linear-gradient(90deg, #3b82f6, #38bdf8) !important;
        box-shadow: 0 0 8px rgba(56, 189, 248, 0.4) !important;
      }
      .tok .tbar > i,
      .grid .row.data.finished .bar > i,
      .grid .row.data.finished .bar > span,
      .grid .row.data.finished > :nth-child(4) .track > i,
      .grid .row.data.finished > :nth-child(4) > div > i,
      .grid .row.data.finished > :nth-child(4) > div > div {
        background: linear-gradient(90deg, #22c55e, #4ade80) !important;
        box-shadow: 0 0 8px rgba(74, 222, 128, 0.4) !important;
      }

      /* Dim completed region subtotals so unfinished regions stand out */
      .grid > .row.subtotal.gte-subtotal-done {
        opacity: 0.62 !important;
      }

      /* Desktop (> 900px): balanced toolbar & single-row 9-region filter bar */
      @media (min-width: 901px) {
        .gte-exp-toolbar {
          display: grid !important;
          grid-template-columns: repeat(6, minmax(0, 1fr)) !important;
          gap: 8px !important;
          align-items: stretch !important;
        }
        .gte-exp-toolbar .sw {
          grid-column: span 2 !important;
          width: 100% !important;
          margin: 0 !important;
          justify-content: space-between !important;
          box-sizing: border-box !important;
        }
        .gte-exp-toolbar > button {
          grid-column: span 3 !important;
          width: 100% !important;
          margin: 0 !important;
          text-align: center !important;
          box-sizing: border-box !important;
        }
        .gte-filter-bar {
          display: flex !important;
          flex-direction: column !important;
          align-items: stretch !important;
          gap: 8px !important;
          width: 100% !important;
        }
        .gte-filter-bar input[placeholder*="Search subregions"] {
          flex: 0 0 auto !important;
          width: 100% !important;
          max-width: 100% !important;
          height: 40px !important;
          min-height: 0 !important;
          max-height: 42px !important;
          padding: 8px 12px !important;
          font-size: 14px !important;
          line-height: 1.3 !important;
          box-sizing: border-box !important;
        }

        /* Region extras & Totals toolbar: match mobile's clean full-width switch + 2-button row */
        .toolbar:not(.gte-exp-toolbar) {
          display: grid !important;
          grid-template-columns: 1fr 1fr !important;
          gap: 8px !important;
          padding: 10px !important;
          width: 100% !important;
          box-sizing: border-box !important;
        }
        .toolbar:not(.gte-exp-toolbar) .sw {
          grid-column: 1 / -1 !important;
          width: 100% !important;
          min-height: 38px !important;
          padding: 6px 12px !important;
          margin: 0 !important;
          justify-content: space-between !important;
          box-sizing: border-box !important;
        }
        .toolbar:not(.gte-exp-toolbar) > button {
          width: 100% !important;
          margin: 0 !important;
          padding: 10px 8px !important;
          text-align: center !important;
          box-sizing: border-box !important;
        }
        .gte-region-chips {
          display: grid !important;
          grid-template-columns: repeat(9, minmax(0, 1fr)) !important;
          gap: 6px !important;
          width: 100% !important;
          box-sizing: border-box !important;
        }
        .gte-region-chips > button {
          width: 100% !important;
          min-width: 0 !important;
          margin: 0 !important;
          padding: 8px 4px !important;
          text-align: center !important;
          justify-content: center !important;
          white-space: nowrap !important;
          overflow: hidden !important;
          text-overflow: ellipsis !important;
          box-sizing: border-box !important;
        }
      }

      /* Totals tab: keep odd last stat card full-width on both desktop & mobile */
      .tstrip > .card:last-child:nth-child(odd) {
        grid-column: 1 / -1 !important;
      }

      /* Totals tab: unified polished Chest Cross-Check on both desktop & mobile */
      .tpanel .teq.gte-eq-row {
        display: grid !important;
        grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr) !important;
        gap: 10px 8px !important;
        align-items: stretch !important;
        margin: 10px 0 8px !important;
      }
      .tpanel .teq.gte-eq-row > span:not(.tpill):not(.gte-eq-result) {
        display: flex !important;
        align-items: center !important;
        justify-content: center !important;
        font-size: 18px !important;
        font-weight: 700 !important;
        color: #8ea7ca !important;
        padding: 0 !important;
      }
      .tpanel .teq.gte-eq-row .tpill {
        display: flex !important;
        align-items: center !important;
        justify-content: center !important;
        text-align: center !important;
        min-width: 0 !important;
        width: 100% !important;
        padding: 9px 6px !important;
        border-radius: 10px !important;
        background: #182640 !important;
        border: 1px solid #3a5073 !important;
        color: #dbe9ff !important;
        font-size: 12.5px !important;
        font-weight: 600 !important;
        line-height: 1.25 !important;
        white-space: normal !important;
        box-sizing: border-box !important;
      }
      .tpanel .teq.gte-eq-row .gte-eq-result {
        grid-column: 1 / -1 !important;
        width: 100% !important;
        display: flex !important;
        justify-content: center !important;
        align-items: center !important;
        gap: 6px !important;
        padding: 9px 12px !important;
        margin: 0 !important;
        border-radius: 10px !important;
        background: rgba(239, 210, 160, 0.08) !important;
        border: 1px solid rgba(239, 210, 160, 0.28) !important;
        font-size: 21px !important;
        font-weight: 800 !important;
        color: #efd2a0 !important;
        box-sizing: border-box !important;
      }
      .tpanel .gte-eq-result .gold,
      .tpanel .teq .gold {
        font-size: 22px !important;
        font-weight: 800 !important;
        letter-spacing: 0.015em !important;
        white-space: nowrap !important;
      }
      .tpanel .tres {
        display: block !important;
        width: 100% !important;
        text-align: center !important;
        font-size: 13px !important;
        font-weight: 600 !important;
        padding: 9px 12px !important;
        border-radius: 10px !important;
        line-height: 1.35 !important;
        max-width: 100% !important;
        box-sizing: border-box !important;
      }

      /* On Region extras & Totals tabs:
         - Keep each tab's own toolbar (e.g. Region extras' "Hide completed")
         - Keep "Look up another UID" & "Save HTML snapshot" buttons
         - Hide Exploration-only toggles, Search/region filter bar, Collapse All button, and Card/Table floating toggle */
      body[data-gte-tab="extras"] .gte-exp-toolbar .sw,
      body[data-gte-tab="totals"] .gte-exp-toolbar .sw,
      body[data-gte-tab="extras"] .gte-filter-bar,
      body[data-gte-tab="totals"] .gte-filter-bar,
      body[data-gte-tab="extras"] #${COLLAPSE_ALL_ID},
      body[data-gte-tab="totals"] #${COLLAPSE_ALL_ID},
      body[data-gte-tab="extras"] #${TOGGLE_ID},
      body[data-gte-tab="totals"] #${TOGGLE_ID} {
        display: none !important;
      }

      /* Region Collapse controls (works in both Card & Table view) */
      .grid > .group.gte-collapsible {
        display: flex !important;
        align-items: center !important;
        justify-content: space-between !important;
        gap: 8px !important;
        cursor: pointer !important;
        user-select: none !important;
        -webkit-tap-highlight-color: transparent;
      }
      .gte-group-meta {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        flex-shrink: 0;
      }
      .gte-region-count {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        padding: 2px 7px;
        border-radius: 999px;
        background: rgba(110, 146, 196, 0.14);
        border: 1px solid rgba(110, 146, 196, 0.25);
        color: #a9c2e3;
        font-size: 11px;
        font-weight: 600;
        letter-spacing: 0.01em;
        line-height: 1.2;
      }
      .gte-collapse-icon {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 24px;
        height: 22px;
        border-radius: 6px;
        background: rgba(110, 146, 196, 0.16);
        border: 1px solid rgba(110, 146, 196, 0.35);
        color: #cfe0f7;
        font-size: 13px;
        line-height: 1;
        flex-shrink: 0;
      }
      body.gte-mobile-cards .grid > .row.data.gte-collapsed-row,
      .grid > .row.data.gte-collapsed-row,
      .gte-collapsed-row {
        display: none !important;
      }
      #${COLLAPSE_ALL_ID} {
        display: block;
        width: 100%;
        margin: 8px 0 6px;
        padding: 9px 12px;
        border: 1px solid #3a5073;
        border-radius: 10px;
        background: #16243a;
        color: #dce9fb;
        font: 600 13px system-ui, -apple-system, sans-serif;
        text-align: center;
        cursor: pointer;
        box-sizing: border-box;
      }
      #${COLLAPSE_ALL_ID}:active {
        background: #1f3352;
      }

      @media (max-width: 900px) {
        html, body {
          overflow-x: hidden !important;
          max-width: 100vw !important;
          width: 100% !important;
        }
        body {
          padding-bottom: 68px !important;
        }
        body > * {
          max-width: 100% !important;
          box-sizing: border-box !important;
        }

        /* Toolbar & buttons fix */
        .toolbar {
          display: grid !important;
          grid-template-columns: 1fr 1fr !important;
          gap: 8px !important;
          padding: 10px !important;
          width: 100% !important;
          box-sizing: border-box !important;
        }
        .toolbar .sw {
          grid-column: 1 / -1 !important;
          width: 100% !important;
          min-height: 38px !important;
          padding: 6px 12px !important;
          box-sizing: border-box !important;
          margin: 0 !important;
        }
        .toolbar .sw > span:first-child {
          font-size: 13px !important;
          line-height: 1.25 !important;
        }
        .toolbar > button {
          margin: 0 !important;
          margin-left: 0 !important;
          width: 100% !important;
          padding: 10px 8px !important;
          font-size: 13px !important;
          text-align: center !important;
          box-sizing: border-box !important;
          white-space: nowrap !important;
          overflow: hidden !important;
          text-overflow: ellipsis !important;
        }

        /* Compact page title */
        body h1 {
          font-size: clamp(22px, 7vw, 28px) !important;
          line-height: 1.15 !important;
          margin: 10px 0 4px !important;
        }

        /* Stat cards (both Exploration & Totals tabs) */
        .card {
          padding: 11px 12px !important;
          min-width: 0 !important;
          box-sizing: border-box !important;
        }
        .card-label {
          font-size: 11px !important;
          letter-spacing: 0.04em !important;
        }
        .card-value,
        .card-value.small {
          font-size: clamp(16px, 4.6vw, 22px) !important;
          line-height: 1.2 !important;
          white-space: nowrap !important;
          word-break: normal !important;
          overflow-wrap: normal !important;
        }
        .card-sub {
          font-size: 12px !important;
          line-height: 1.3 !important;
        }

        /* Search input & Region filter chips (fix vertical height + centered 3x3 grid) */
        input[placeholder*="Search subregions"] {
          flex: 0 0 auto !important;
          width: 100% !important;
          max-width: 100% !important;
          min-width: 0 !important;
          height: 42px !important;
          min-height: 0 !important;
          max-height: 44px !important;
          padding: 8px 12px !important;
          font-size: 14px !important;
          line-height: 1.3 !important;
          box-sizing: border-box !important;
        }
        .gte-filter-bar {
          display: flex !important;
          flex-direction: column !important;
          align-items: stretch !important;
          width: 100% !important;
          gap: 8px !important;
          box-sizing: border-box !important;
        }
        .gte-region-chips {
          display: grid !important;
          grid-template-columns: repeat(3, minmax(0, 1fr)) !important;
          gap: 6px !important;
          width: 100% !important;
          flex: 0 0 auto !important;
          box-sizing: border-box !important;
        }
        .gte-region-chips > button {
          width: 100% !important;
          min-width: 0 !important;
          margin: 0 !important;
          padding: 8px 4px !important;
          font-size: 12px !important;
          line-height: 1.2 !important;
          text-align: center !important;
          justify-content: center !important;
          align-items: center !important;
          white-space: nowrap !important;
          overflow: hidden !important;
          text-overflow: ellipsis !important;
          box-sizing: border-box !important;
        }

        /* =================================================================
           Totals tab: .totwrap, .tstrip, .tpair, .tpanel, .tbar, .teq
           ================================================================= */
        .totwrap,
        .totwrap > *,
        .tpair,
        .tpanel,
        .tpanel > * {
          max-width: 100% !important;
          min-width: 0 !important;
          box-sizing: border-box !important;
        }

        .tstrip {
          display: grid !important;
          grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
          gap: 10px !important;
          margin-bottom: 12px !important;
        }
        .tstrip > .card:last-child:nth-child(odd) {
          grid-column: 1 / -1 !important;
        }

        /* Stacked panels (.tpair > .tpanel) */
        .tpair {
          display: grid !important;
          grid-template-columns: 1fr !important;
          gap: 12px !important;
          min-width: 0 !important;
        }
        .tpanel {
          padding: 12px !important;
          overflow: hidden !important;
          width: 100% !important;
        }
        .tpanel:has(table) {
          padding: 4px 0 0 !important;
        }

        /* Unified Rarity table inside .tpanel (single clean card with hairline dividers) */
        .tpanel table {
          display: block !important;
          width: 100% !important;
          min-width: 0 !important;
          max-width: 100% !important;
          border-collapse: separate !important;
          border-spacing: 0 !important;
        }
        .tpanel table thead,
        .tpanel table th,
        .tpanel table tr:first-child {
          display: none !important;
        }
        .tpanel table tbody {
          display: flex !important;
          flex-direction: column !important;
          gap: 0 !important;
          width: 100% !important;
        }
        .tpanel table tr:not(:first-child) {
          display: grid !important;
          grid-template-columns: 1.25fr 1fr 1fr 0.75fr !important;
          grid-template-areas:
            "rarity opened max left"
            "bar bar bar bar" !important;
          gap: 6px 6px !important;
          align-items: center !important;
          padding: 11px 14px !important;
          border: none !important;
          border-bottom: 1px solid rgba(110, 146, 196, 0.16) !important;
          border-radius: 0 !important;
          background: transparent !important;
          box-sizing: border-box !important;
          width: 100% !important;
        }
        .tpanel table tr:last-child {
          border-top: 1px solid rgba(239, 210, 160, 0.35) !important;
          border-bottom: none !important;
          border-radius: 0 !important;
          background: rgba(239, 210, 160, 0.06) !important;
          padding: 12px 14px !important;
          font-weight: 700 !important;
        }
        .tpanel table tr:not(:first-child) td {
          display: block !important;
          padding: 0 !important;
          margin: 0 !important;
          border: none !important;
          background: transparent !important;
          min-width: 0 !important;
          width: auto !important;
          font-size: 13px !important;
          white-space: nowrap !important;
        }
        .tpanel table tr:not(:first-child) td:nth-child(1) {
          grid-area: rarity !important;
          text-align: left !important;
          font-weight: 600 !important;
        }
        .tpanel table tr:not(:first-child) td:nth-child(2) {
          grid-area: opened !important;
          text-align: right !important;
        }
        .tpanel table tr:not(:first-child) td:nth-child(2)::before {
          content: "OPENED";
          display: block;
          font-size: 9px;
          font-weight: 600;
          color: #7f97b8;
          letter-spacing: 0.04em;
        }
        .tpanel table tr:not(:first-child) td:nth-child(3) {
          grid-area: max !important;
          text-align: right !important;
          color: #b4c9e7 !important;
        }
        .tpanel table tr:not(:first-child) td:nth-child(3)::before {
          content: "MAX";
          display: block;
          font-size: 9px;
          font-weight: 600;
          color: #7f97b8;
          letter-spacing: 0.04em;
        }
        .tpanel table tr:not(:first-child) td:nth-child(4) {
          grid-area: left !important;
          text-align: right !important;
          color: #efd2a0 !important;
          font-weight: 700 !important;
        }
        .tpanel table tr:not(:first-child) td:nth-child(4)::before {
          content: "LEFT";
          display: block;
          font-size: 9px;
          font-weight: 600;
          color: #7f97b8;
          letter-spacing: 0.04em;
        }
        .tpanel table tr:not(:first-child) td:nth-child(5) {
          grid-area: bar !important;
          width: 100% !important;
          min-width: 0 !important;
          padding-top: 2px !important;
        }
        .tpanel td .tbar,
        .tpanel .tbar {
          min-width: 0 !important;
          width: 100% !important;
          margin: 0 !important;
          display: block !important;
        }
        .tpanel table tr:last-child td:nth-child(5):empty {
          display: none !important;
        }

        /* Chest Cross-Check: matched cleanly with JS-tagged .gte-eq-row */
        .tpanel .teq.gte-eq-row {
          display: grid !important;
          grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr) !important;
          gap: 10px 8px !important;
          align-items: stretch !important;
          margin: 10px 0 8px !important;
        }
        .tpanel .teq.gte-eq-row > span:not(.tpill):not(.gte-eq-result) {
          display: flex !important;
          align-items: center !important;
          justify-content: center !important;
          font-size: 18px !important;
          font-weight: 700 !important;
          color: #8ea7ca !important;
          padding: 0 !important;
        }
        .tpanel .teq.gte-eq-row .tpill {
          display: flex !important;
          align-items: center !important;
          justify-content: center !important;
          text-align: center !important;
          min-width: 0 !important;
          width: 100% !important;
          padding: 9px 6px !important;
          border-radius: 10px !important;
          background: #182640 !important;
          border: 1px solid #3a5073 !important;
          color: #dbe9ff !important;
          font-size: 12.5px !important;
          font-weight: 600 !important;
          line-height: 1.25 !important;
          white-space: normal !important;
          box-sizing: border-box !important;
        }
        .tpanel .teq.gte-eq-row .gte-eq-result {
          grid-column: 1 / -1 !important;
          width: 100% !important;
          display: flex !important;
          justify-content: center !important;
          align-items: center !important;
          gap: 6px !important;
          padding: 9px 12px !important;
          margin: 0 !important;
          border-radius: 10px !important;
          background: rgba(239, 210, 160, 0.08) !important;
          border: 1px solid rgba(239, 210, 160, 0.28) !important;
          font-size: 21px !important;
          font-weight: 800 !important;
          color: #efd2a0 !important;
          box-sizing: border-box !important;
        }
        .tpanel .gte-eq-result .gold,
        .tpanel .teq .gold {
          font-size: 22px !important;
          font-weight: 800 !important;
          letter-spacing: 0.015em !important;
          white-space: nowrap !important;
        }
        .tpanel .teq:not(.gte-eq-row) {
          display: block !important;
          margin: 8px 0 10px !important;
        }
        .tpanel .tres {
          display: block !important;
          width: 100% !important;
          text-align: center !important;
          font-size: 13px !important;
          font-weight: 600 !important;
          padding: 9px 12px !important;
          border-radius: 10px !important;
          line-height: 1.35 !important;
          max-width: 100% !important;
          box-sizing: border-box !important;
        }
        .tpanel .note {
          font-size: 12px !important;
          line-height: 1.45 !important;
          overflow-wrap: break-word !important;
        }
      }

      /* =====================================================================
         Card View mode for the .viewport > .grid div-based exploration table
         ===================================================================== */
      body.gte-mobile-cards .viewport {
        overflow: visible !important;
        max-height: none !important;
        border: none !important;
        border-radius: 0 !important;
        background: transparent !important;
        width: 100% !important;
        box-sizing: border-box !important;
      }
      body.gte-mobile-cards .grid,
      body.gte-mobile-cards .grid.no-references {
        min-width: 0 !important;
        width: 100% !important;
        display: flex !important;
        flex-direction: column !important;
        gap: 8px !important;
        box-sizing: border-box !important;
      }

      body.gte-mobile-cards .grid > .row.header {
        display: none !important;
      }

      body.gte-mobile-cards .grid > .group {
        margin-top: 10px !important;
        padding: 7px 12px !important;
        border-radius: 8px !important;
        border: 1px solid #2f4362 !important;
        background: #1a2a40 !important;
        font-size: 12px !important;
        letter-spacing: 0.06em !important;
      }

      body.gte-mobile-cards .grid > .row.data:not(.gte-collapsed-row) {
        display: grid !important;
        grid-template-columns: repeat(4, minmax(0, 1fr)) !important;
        grid-template-areas:
          "loc loc prog max"
          "bar bar bar bar"
          "chests mora permora perchest" !important;
        gap: 6px 8px !important;
        align-items: center !important;
        padding: 10px 12px !important;
        border: 1px solid #2a3c56 !important;
        border-radius: 12px !important;
        background: #131e2e !important;
        box-sizing: border-box !important;
        width: 100% !important;
      }
      body.gte-mobile-cards .grid > .row.data.finished {
        border-color: rgba(81, 157, 122, 0.55) !important;
      }

      body.gte-mobile-cards .grid.no-references > .row.data:not(.gte-collapsed-row) {
        grid-template-columns: 1fr 1fr auto auto !important;
        grid-template-areas:
          "loc loc prog max"
          "bar bar bar bar"
          "chests chests mora mora" !important;
      }

      body.gte-mobile-cards .grid > .row.data > * {
        padding: 0 !important;
        margin: 0 !important;
        text-align: left !important;
        min-width: 0 !important;
        font-size: 13px !important;
        box-sizing: border-box !important;
      }

      body.gte-mobile-cards .grid > .row.data > :nth-child(1) {
        grid-area: loc !important;
        font-size: 14px !important;
        font-weight: 600 !important;
        line-height: 1.25 !important;
        display: flex !important;
        flex-wrap: wrap !important;
        align-items: center !important;
        gap: 5px !important;
      }
      body.gte-mobile-cards .grid > .row.data > :nth-child(2) {
        grid-area: prog !important;
        text-align: right !important;
        font-weight: 700 !important;
        font-size: 13px !important;
        white-space: nowrap !important;
      }
      body.gte-mobile-cards .grid > .row.data > :nth-child(2)::before {
        content: "NOW";
        display: block;
        font-size: 9px;
        font-weight: 600;
        color: #7f97b8;
        letter-spacing: 0.04em;
      }
      body.gte-mobile-cards .grid > .row.data > :nth-child(3) {
        grid-area: max !important;
        text-align: right !important;
        font-size: 12px !important;
        color: #9eb4d3 !important;
        white-space: nowrap !important;
      }
      body.gte-mobile-cards .grid > .row.data > :nth-child(3)::before {
        content: "MAX";
        display: block;
        font-size: 9px;
        font-weight: 600;
        color: #7f97b8;
        letter-spacing: 0.04em;
      }
      body.gte-mobile-cards .grid > .row.data > :nth-child(4) {
        grid-area: bar !important;
        width: 100% !important;
        padding: 2px 0 4px !important;
      }
      body.gte-mobile-cards .grid > .row.data > :nth-child(5) {
        grid-area: permora !important;
        font-size: 11px !important;
        color: #c2d4ed !important;
        padding-top: 6px !important;
        border-top: 1px solid rgba(110, 146, 196, 0.16) !important;
        white-space: nowrap !important;
      }
      body.gte-mobile-cards .grid > .row.data > :nth-child(5)::before {
        content: "1 MORA";
        display: block;
        font-size: 9px;
        font-weight: 600;
        color: #7f97b8;
        letter-spacing: 0.04em;
        margin-bottom: 1px;
      }
      body.gte-mobile-cards .grid > .row.data > :nth-child(6) {
        grid-area: perchest !important;
        font-size: 11px !important;
        color: #c2d4ed !important;
        padding-top: 6px !important;
        border-top: 1px solid rgba(110, 146, 196, 0.16) !important;
        white-space: nowrap !important;
      }
      body.gte-mobile-cards .grid > .row.data > :nth-child(6)::before {
        content: "1 CHEST";
        display: block;
        font-size: 9px;
        font-weight: 600;
        color: #7f97b8;
        letter-spacing: 0.04em;
        margin-bottom: 1px;
      }
      body.gte-mobile-cards .grid > .row.data > :nth-child(7) {
        grid-area: chests !important;
        font-size: 13px !important;
        font-weight: 700 !important;
        color: #efd2a0 !important;
        padding-top: 6px !important;
        border-top: 1px solid rgba(110, 146, 196, 0.16) !important;
        white-space: nowrap !important;
      }
      body.gte-mobile-cards .grid > .row.data > :nth-child(7)::before {
        content: "CHESTS";
        display: block;
        font-size: 9px;
        font-weight: 600;
        color: #7f97b8;
        letter-spacing: 0.04em;
        margin-bottom: 1px;
      }
      body.gte-mobile-cards .grid > .row.data > :nth-child(8) {
        grid-area: mora !important;
        font-size: 13px !important;
        font-weight: 700 !important;
        color: #efd2a0 !important;
        padding-top: 6px !important;
        border-top: 1px solid rgba(110, 146, 196, 0.16) !important;
        white-space: nowrap !important;
      }
      body.gte-mobile-cards .grid > .row.data > :nth-child(8)::before {
        content: "MORA";
        display: block;
        font-size: 9px;
        font-weight: 600;
        color: #7f97b8;
        letter-spacing: 0.04em;
        margin-bottom: 1px;
      }

      body.gte-mobile-cards .grid > .row.subtotal,
      body.gte-mobile-cards .grid > .row.total {
        display: grid !important;
        grid-template-columns: 1fr auto auto !important;
        gap: 6px 14px !important;
        align-items: center !important;
        padding: 10px 12px !important;
        border-radius: 10px !important;
        position: static !important;
        box-sizing: border-box !important;
        width: 100% !important;
      }
      body.gte-mobile-cards .grid > .row.subtotal {
        border: 1px solid #3a5073 !important;
        background: #182640 !important;
      }
      body.gte-mobile-cards .grid > .row.total {
        border: 1px solid rgba(239, 210, 160, 0.45) !important;
        background: #1e2d44 !important;
        margin-top: 4px !important;
      }
      body.gte-mobile-cards .grid > .row.subtotal > *,
      body.gte-mobile-cards .grid > .row.total > * {
        display: none !important;
        padding: 0 !important;
        margin: 0 !important;
      }
      body.gte-mobile-cards .grid > .row.subtotal > :nth-child(1),
      body.gte-mobile-cards .grid > .row.subtotal > :nth-child(7),
      body.gte-mobile-cards .grid > .row.subtotal > :nth-child(8),
      body.gte-mobile-cards .grid > .row.total > :nth-child(1),
      body.gte-mobile-cards .grid > .row.total > :nth-child(7),
      body.gte-mobile-cards .grid > .row.total > :nth-child(8) {
        display: block !important;
      }
      body.gte-mobile-cards .grid > .row.subtotal > :nth-child(1),
      body.gte-mobile-cards .grid > .row.total > :nth-child(1) {
        font-size: 13px !important;
        line-height: 1.25 !important;
      }
      body.gte-mobile-cards .grid > .row.subtotal > :nth-child(7),
      body.gte-mobile-cards .grid > .row.subtotal > :nth-child(8),
      body.gte-mobile-cards .grid > .row.total > :nth-child(7),
      body.gte-mobile-cards .grid > .row.total > :nth-child(8) {
        font-size: 13px !important;
        text-align: right !important;
        white-space: nowrap !important;
      }
      body.gte-mobile-cards .grid > .row.subtotal > :nth-child(7)::before,
      body.gte-mobile-cards .grid > .row.total > :nth-child(7)::before {
        content: "CHESTS";
        display: block;
        font-size: 9px;
        font-weight: 600;
        color: #8ea7ca;
      }
      body.gte-mobile-cards .grid > .row.subtotal > :nth-child(8)::before,
      body.gte-mobile-cards .grid > .row.total > :nth-child(8)::before {
        content: "MORA";
        display: block;
        font-size: 9px;
        font-weight: 600;
        color: #8ea7ca;
      }

      body.gte-mobile-cards .grid .ibadge {
        padding: 2px 6px !important;
        font-size: 11px !important;
      }
    `;
  }

  // src/gteqs/mobile-layout.js
  function initMobileUI(launcher) {
    const STYLE_ID = "gte-mobile-ui-style";
    const TOGGLE_ID = "gte-mobile-toggle-btn";
    const SCROLL_TOP_ID = "gte-scroll-top-btn";
    const COLLAPSE_ALL_ID = "gte-collapse-all-btn";
    const STORAGE_KEY = "gte_mobile_cards_enabled";
    const COLLAPSED_KEY = "gte_collapsed_regions";
    function loadCollapsedRegions() {
      try {
        const raw = localStorage.getItem(COLLAPSED_KEY);
        const parsed = raw ? JSON.parse(raw) : [];
        return new Set(Array.isArray(parsed) ? parsed : []);
      } catch {
        return /* @__PURE__ */ new Set();
      }
    }
    function saveCollapsedRegions() {
      try {
        localStorage.setItem(COLLAPSED_KEY, JSON.stringify(Array.from(collapsedRegions)));
      } catch {
      }
    }
    const collapsedRegions = loadCollapsedRegions();
    function setText(node, text) {
      if (node.textContent !== text) node.textContent = text;
    }
    function injectStyles() {
      const existing = document.getElementById(STYLE_ID);
      if (existing) existing.remove();
      const style = document.createElement("style");
      style.id = STYLE_ID;
      style.textContent = mobileLayoutCss(COLLAPSE_ALL_ID, TOGGLE_ID);
      document.head.appendChild(style);
    }
    function enhanceChestCrossCheck() {
      const teqs = document.querySelectorAll(".tpanel .teq");
      for (const teq of teqs) {
        if (teq.querySelector(".tpill") && !teq.classList.contains("gte-eq-row")) {
          teq.classList.add("gte-eq-row");
        }
        if (teq.querySelector(".gte-eq-result")) continue;
        const gold = teq.querySelector("b.gold");
        if (!gold) continue;
        const prev = gold.previousElementSibling;
        if (prev && prev.tagName === "SPAN" && prev.textContent.trim() === "=") {
          const wrap = document.createElement("span");
          wrap.className = "gte-eq-result";
          teq.insertBefore(wrap, prev);
          wrap.append(prev, gold);
        }
      }
    }
    function tagToolbars() {
      const toolbars = document.querySelectorAll(".toolbar");
      for (const tb of toolbars) {
        const text = tb.textContent || "";
        if (text.includes("Show exploration gain per item") || text.includes("Hide finished subregions") || text.includes("Show chest / Mora totals")) {
          if (!tb.classList.contains("gte-exp-toolbar")) {
            tb.classList.add("gte-exp-toolbar");
          }
        }
      }
    }
    function detectActiveTab() {
      const buttons = Array.from(document.querySelectorAll("button"));
      const isBtnActive = (btn) => btn && (btn.classList.contains("active") || btn.classList.contains("on") || btn.classList.contains("selected") || btn.getAttribute("aria-selected") === "true" || btn.getAttribute("aria-pressed") === "true");
      for (const btn of buttons) {
        const label = (btn.textContent || "").trim().toLowerCase();
        if (label === "totals" && isBtnActive(btn)) return "totals";
        if (label === "region extras" && isBtnActive(btn)) return "extras";
        if (label === "exploration" && isBtnActive(btn)) return "exploration";
      }
      const totwrap = document.querySelector(".totwrap");
      if (totwrap && totwrap.offsetParent !== null) return "totals";
      const viewport = document.querySelector(".viewport");
      if (viewport && viewport.offsetParent !== null) return "exploration";
      return "extras";
    }
    function syncActiveTab() {
      const tab = detectActiveTab();
      if (document.body.dataset.gteTab !== tab) {
        document.body.dataset.gteTab = tab;
      }
      return tab;
    }
    function getRegionKey(groupEl) {
      const clone = groupEl.cloneNode(true);
      const meta = clone.querySelector(".gte-group-meta");
      if (meta) meta.remove();
      const icon = clone.querySelector(".gte-collapse-icon");
      if (icon) icon.remove();
      return (clone.textContent || "").trim().toUpperCase();
    }
    function applyCollapseState() {
      const grid = document.querySelector(".viewport > .grid");
      if (!grid) return;
      const groups = Array.from(grid.querySelectorAll(":scope > .group"));
      if (!groups.length) return;
      let allCollapsed = true;
      for (const group of groups) {
        const key = getRegionKey(group);
        const isCollapsed = collapsedRegions.has(key);
        if (!isCollapsed) allCollapsed = false;
        let count = 0;
        let finishedCount = 0;
        let subtotalEl = null;
        let el2 = group.nextElementSibling;
        while (el2 && !el2.classList.contains("group")) {
          if (el2.classList.contains("data")) {
            count++;
            if (el2.classList.contains("finished")) finishedCount++;
            el2.classList.toggle("gte-collapsed-row", isCollapsed);
          }
          if (el2.classList.contains("subtotal")) {
            subtotalEl = el2;
            break;
          }
          if (el2.classList.contains("total")) {
            break;
          }
          el2 = el2.nextElementSibling;
        }
        if (subtotalEl) {
          subtotalEl.classList.toggle("gte-subtotal-done", count > 0 && finishedCount === count);
        }
        const countBadge = group.querySelector(".gte-region-count");
        if (countBadge) {
          setText(countBadge, String(count));
        }
        const icon = group.querySelector(".gte-collapse-icon");
        if (icon) {
          setText(icon, isCollapsed ? "▸" : "▾");
        }
        group.setAttribute("aria-expanded", isCollapsed ? "false" : "true");
      }
      const btn = document.getElementById(COLLAPSE_ALL_ID);
      if (btn) {
        setText(btn, allCollapsed ? "Expand all regions" : "Collapse all regions");
      }
    }
    function setupRegionCollapse() {
      const viewport = document.querySelector(".viewport");
      const grid = viewport && viewport.querySelector(":scope > .grid");
      if (!viewport || !grid) return;
      const groups = Array.from(grid.querySelectorAll(":scope > .group"));
      if (!groups.length) return;
      let btn = document.getElementById(COLLAPSE_ALL_ID);
      if (!btn) {
        btn = document.createElement("button");
        btn.id = COLLAPSE_ALL_ID;
        btn.type = "button";
        btn.onclick = () => {
          const currentGroups = Array.from(document.querySelectorAll(".viewport > .grid > .group"));
          const keys = currentGroups.map(getRegionKey).filter(Boolean);
          const allCurrentlyCollapsed = keys.length > 0 && keys.every((k) => collapsedRegions.has(k));
          if (allCurrentlyCollapsed) {
            for (const k of keys) collapsedRegions.delete(k);
          } else {
            for (const k of keys) collapsedRegions.add(k);
          }
          saveCollapsedRegions();
          applyCollapseState();
        };
      }
      if (btn.nextElementSibling !== viewport) {
        viewport.parentElement.insertBefore(btn, viewport);
      }
      for (const group of groups) {
        group.classList.add("gte-collapsible");
        if (!group.querySelector(":scope > .gte-group-meta")) {
          const meta = document.createElement("span");
          meta.className = "gte-group-meta";
          const countBadge = document.createElement("span");
          countBadge.className = "gte-region-count";
          countBadge.textContent = "0";
          const icon = document.createElement("span");
          icon.className = "gte-collapse-icon";
          icon.textContent = "▾";
          meta.append(countBadge, icon);
          group.appendChild(meta);
        }
        if (group.dataset.gteBound !== "1") {
          group.dataset.gteBound = "1";
          group.addEventListener("click", () => {
            const key = getRegionKey(group);
            if (!key) return;
            if (collapsedRegions.has(key)) {
              collapsedRegions.delete(key);
            } else {
              collapsedRegions.add(key);
            }
            saveCollapsedRegions();
            applyCollapseState();
          });
        }
      }
      applyCollapseState();
    }
    function tagFilterControls() {
      const buttons = document.querySelectorAll("button");
      for (const btn of buttons) {
        if (btn.textContent && btn.textContent.trim() === "All regions") {
          const chipRow = btn.parentElement;
          if (chipRow && !chipRow.classList.contains("gte-region-chips")) {
            chipRow.classList.add("gte-region-chips");
          }
          const bar = chipRow && chipRow.parentElement;
          if (bar && bar.querySelector('input[placeholder*="Search subregions"]') && !bar.classList.contains("gte-filter-bar")) {
            bar.classList.add("gte-filter-bar");
          }
          break;
        }
      }
    }
    function isMobileEnabled() {
      const saved = lsGet(STORAGE_KEY);
      if (saved === "1") return true;
      if (saved === "0") return false;
      return window.innerWidth <= 900;
    }
    function applyToggle(enabled) {
      document.body.classList.toggle("gte-mobile-cards", enabled);
      const btn = document.getElementById(TOGGLE_ID);
      if (!btn) return;
      const want = enabled ? "list" : "grid";
      if (btn.dataset.icon !== want) {
        btn.innerHTML = ICON[want];
        btn.dataset.icon = want;
      }
      const t = enabled ? "Switch to table view" : "Switch to card view";
      if (btn.title !== t) {
        btn.title = t;
        btn.setAttribute("aria-label", t);
      }
    }
    function addToggleButton() {
      if (document.getElementById(TOGGLE_ID)) return;
      const btn = makeFab(TOGGLE_ID, ICON.grid, "Switch to card view", 2);
      btn.onclick = () => {
        const next = !document.body.classList.contains("gte-mobile-cards");
        lsSet(STORAGE_KEY, next ? "1" : "0");
        applyToggle(next);
      };
      applyToggle(isMobileEnabled());
    }
    function updateScrollTopVisibility() {
      const btn = document.getElementById(SCROLL_TOP_ID);
      if (!btn) return;
      btn.classList.toggle("gte-visible", window.scrollY > 280);
    }
    function addScrollTopButton() {
      if (document.getElementById(SCROLL_TOP_ID)) return;
      const btn = makeFab(SCROLL_TOP_ID, ICON.up, "Scroll to top", 1);
      btn.onclick = () => window.scrollTo({ top: 0, behavior: "smooth" });
      updateScrollTopVisibility();
    }
    let scheduled = false;
    function syncUI() {
      if (scheduled) return;
      scheduled = true;
      requestAnimationFrame(() => {
        scheduled = false;
        tagToolbars();
        tagFilterControls();
        setupRegionCollapse();
        enhanceChestCrossCheck();
        addToggleButton();
        addScrollTopButton();
        if (launcher) {
          launcher.ensureButton();
          launcher.renderProfileBanner();
        }
        syncActiveTab();
        const g = document.querySelector(".grid") ? "1" : "0";
        if (document.body.dataset.gteGrid !== g) document.body.dataset.gteGrid = g;
      });
    }
    injectStyles();
    syncUI();
    window.addEventListener("scroll", updateScrollTopVisibility, { passive: true });
    document.addEventListener("click", (e) => {
      const btn = e.target && e.target.closest && e.target.closest("button");
      if (!btn) return;
      const label = (btn.textContent || "").trim().toLowerCase();
      if (label === "exploration" || label === "region extras" || label === "totals") {
        setTimeout(syncUI, 0);
      }
    });
    const headObserver = new MutationObserver(() => {
      const st = document.getElementById(STYLE_ID);
      if (st && document.head.lastElementChild !== st) {
        headObserver.disconnect();
        document.head.appendChild(st);
        headObserver.observe(document.head, { childList: true });
      }
    });
    headObserver.observe(document.head, { childList: true });
    const bodyObserver = new MutationObserver((muts) => {
      const own = (m) => {
        const t = m.target && m.target.nodeType === 1 ? m.target : m.target && m.target.parentElement;
        return Boolean(t && t.closest && t.closest(OWN_UI));
      };
      if (muts.every(own)) return;
      syncUI();
    });
    bodyObserver.observe(document.body, { childList: true, subtree: true });
  }

  // src/gteqs/start.js
  function startFallback(message) {
    setFallbackActive(true);
    ensureFallbackHost();
    injectUiStyles();
    const launcher = createLauncher();
    launcher.ensureButton();
    const upBtn = makeFab("gte-scroll-top-btn", ICON.up, "Scroll to top", 1);
    upBtn.onclick = () => window.scrollTo({ top: 0, behavior: "smooth" });
    const syncUp = () => upBtn.classList.toggle("gte-visible", window.scrollY > 280);
    window.addEventListener("scroll", syncUp, { passive: true });
    syncUp();
    if (message) toast(message, 5e3);
  }
  function startNormal(originalUi2) {
    injectUiStyles();
    const launcher = createLauncher();
    if (originalUi2) initOriginalDock(launcher);
    else initMobileUI(launcher);
  }
  if (typeof GM_registerMenuCommand === "function") {
    GM_registerMenuCommand("Fallback mode: toggle (reloads page)", () => {
      lsSet(FALLBACK_KEY, manualFallback() ? "0" : "1");
      location.reload();
    });
  }
  var originalUi = resolveOriginalUi();
  consumePending();
  if (manualFallback()) {
    startFallback("Fallback mode is ON (basic refresh menu only). Turn it off in the refresh menu.");
  } else if (originalUi) {
    startNormal(true);
  } else {
    whenSiteReady(
      () => startNormal(false),
      () => startFallback("Site layout not recognised: fallback mode (refresh menu only). Reload to retry.")
    );
  }
})();
