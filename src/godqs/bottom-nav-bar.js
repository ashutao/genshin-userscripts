import { DEFAULT_NAV_ORDER, prefs, savePrefs } from './saved-settings.js';
import { getRoute } from './page-helpers.js';
import { state } from './state.js';
import { openApiSettingsModal } from './popups.js';
import { openDotPopover } from './top-bar.js';

/* ---------------- bottom nav ---------------- */
export const NAV_ITEMS = [
  {
    id: "characters",
    label: "Chars",
    fallbackHash: "#/characters",
    match: ["characters"],
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M5 20a7 7 0 0 1 14 0"/></svg>',
  },
  {
    id: "artifacts",
    label: "Artifacts",
    fallbackHash: "#/artifacts",
    match: ["artifacts"],
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.2 8.8 22 12 15.2 15.2 12 22 8.8 15.2 2 12 8.8 8.8 12 2"/><circle cx="12" cy="12" r="2.2"/></svg>',
  },
  {
    id: "teams",
    label: "Teams",
    fallbackHash: "#/teams",
    match: ["teams", "team-detail"],
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3.2"/><path d="M2.5 19.5a6.5 6.5 0 0 1 13 0"/><circle cx="17" cy="9.5" r="2.4"/><path d="M16.5 14a5 5 0 0 1 5 5.5"/></svg>',
  },
  {
    id: "weapons",
    label: "Weapons",
    fallbackHash: "#/weapons",
    match: ["weapons"],
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 17.5 3 6V3h3l11.5 11.5"/><path d="M13 19l6-6"/><path d="M16 16l4 4"/><path d="M19 21l2-2"/></svg>',
  },
  {
    id: "settings",
    label: "Settings",
    fallbackHash: "#/setting",
    match: ["settings"],
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
  },
  {
    id: "status",
    label: "Status",
    fallbackHash: "",
    match: [],
    svg: '<span class="gl-nav-status-ring"><span class="gl-nav-status-dot"></span></span>',
  },
];

export const syncTopBarSpacer = () => {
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
  } catch (_) {}
};

export const syncNav = () => {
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

export const getNavOrder = () => {
  const saved = Array.isArray(prefs.navOrder) ? prefs.navOrder : [];
  const valid = saved.filter((id) => DEFAULT_NAV_ORDER.includes(id));
  for (const id of DEFAULT_NAV_ORDER) {
    if (!valid.includes(id)) valid.push(id);
  }
  return valid;
};

export const getNavHidden = () => {
  const raw = Array.isArray(prefs.navHidden) ? prefs.navHidden : [];
  return raw.filter((id) => DEFAULT_NAV_ORDER.includes(id));
};

export const applyNavVisibility = () => {
  const wrap = document.querySelector("#gl-nav .gl-nav-items");
  if (!wrap) return;
  const hidden = new Set(getNavHidden());
  let visibleCount = 0;
  wrap.querySelectorAll(".gl-nav-item").forEach((btn) => {
    const id = btn.dataset.navId;
    const hide = hidden.has(id) || (id === "status" && prefs.showPill === false);
    btn.style.display = hide ? "none" : "";
    if (!hide) visibleCount++;
  });
  wrap.style.setProperty("--gl-nav-cols", String(Math.max(1, visibleCount)));
};

export const reorderNavButtons = () => {
  const wrap = document.querySelector("#gl-nav .gl-nav-items");
  if (!wrap) return;
  getNavOrder().forEach((id) => {
    const btn = wrap.querySelector(`.gl-nav-item[data-nav-id="${id}"]`);
    if (btn) wrap.appendChild(btn);
  });

};

const CHEV_R = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';
const CHEV_L = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>';

export const applyNavCollapsed = (nav, collapsed) => {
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

export const ensureNav = () => {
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
    btn.className = "gl-nav-item" + (item.id === "status" ? (" gl-nav-status-btn" + (!state.tmConfig.token ? " is-warn" : "")) : "");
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
