import { closeMuiModal, getRoute, toast } from './page-helpers.js';
import { enhanceSettingsMobileUI, tagS } from './settings-page.js';
import { state } from './state.js';
import { saveTmConfig } from './saved-settings.js';
import { openApiSettingsModal, openTeamsSyncModal } from './popups.js';
import { fetchTmAccounts, fetchTmGood } from './teyvat-connection.js';
import { importGoodIntoModal } from './account-upload.js';

export const injectDbHeaderButton = () => {
  if (getRoute() !== "settings") return;
  enhanceSettingsMobileUI();
  if (document.getElementById("gl-tm-db-status")) return;

  const rootEl = document.getElementById("root");
  if (!rootEl) return;

  // Find the EXACT "Database" heading leaf node (never an outer card wrapper!)
  const titleEl = Array.from(rootEl.querySelectorAll(".MuiTypography-root, .MuiCardHeader-title, h5, h6, p, span, div")).find(
    (el) => {
      if (el.children.length > 0) return false;
      return (el.textContent || "").trim() === "Database";
    }
  );
  if (!titleEl) return;

  // Ensure the outer card wrapper containing all database cards stays vertical
  const sectionCard = titleEl.closest(".MuiCard-root, .MuiPaper-root");
  if (sectionCard) {
    tagS(sectionCard, "db-section");
  }

  // Build/reuse a dedicated horizontal header bar ONLY around the title element
  let hdrBar = titleEl.parentElement;
  if (hdrBar && (hdrBar.querySelectorAll("button").length >= 3 || hdrBar === sectionCard)) {
    // Parent holds the database cards too — wrap ONLY titleEl in its own safe flex row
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

export let lastClickedDbName = "";
const readCardDbName = (card) => {
  if (!card) return "";
  const m = (card.textContent || "").match(/Database\s*\d+/i);
  if (m) return m[0];
  const inp = card.querySelector("input[type='text'], input:not([type])");
  return inp && inp.value && inp.value.trim() ? inp.value.trim() : "";
};

export const getDbSavedAccount = (dbKey) => {
  if (!state.tmConfig.dbAccounts || typeof state.tmConfig.dbAccounts !== "object") state.tmConfig.dbAccounts = {};
  if (state.tmConfig.dbAccounts[dbKey]) return String(state.tmConfig.dbAccounts[dbKey]);
  return state.tmConfig.accountId || (state.tmConfig.accounts[0]?.id ? String(state.tmConfig.accounts[0].id) : "");
};

const adoptedButtons = new Map();

// Moves GO's own "Update Database" button into our action block; safe to call repeatedly (retries until it exists).
const adoptUpdateBtn = (modal, bar) => {
  for (const btn of adoptedButtons.keys()) {
    if (!btn.isConnected) adoptedButtons.delete(btn);
  }
  const block = bar.querySelector("#gl-tm-action-block");
  if (!block || block.querySelector('[data-gl-upd="1"]')) return;
  const real = Array.from(modal.querySelectorAll("button")).find(
    (el) => !bar.contains(el) && (el.textContent || "").trim().toLowerCase().includes("update database")
  );
  if (!real) return;
  const oldParent = real.parentElement;
  const oldNext = real.nextSibling;
  const oldFooter = real.closest(".MuiCardContent-root, .MuiDialogActions-root, .MuiBox-root") || oldParent;
  real.dataset.glUpd = "1";
  block.insertBefore(real, block.firstChild);
  const footerToHide =
    oldFooter &&
    oldFooter !== modal &&
    !oldFooter.contains(bar) &&
    oldFooter.querySelectorAll("button, input, textarea").length === 0 &&
    !(oldFooter.textContent || "").trim()
      ? oldFooter
      : null;
  if (!adoptedButtons.has(real)) {
    adoptedButtons.set(real, {
      parent: oldParent,
      nextSibling: oldNext,
      footer: footerToHide,
    });
  }
  const saved = adoptedButtons.get(real);
  if (saved.footer) saved.footer.style.display = "none";
};

// Puts GO's adopted button back where it belonged before our UI is removed (e.g. auto-fallback).
export const restoreAdoptedButtons = () => {
  for (const [btn, saved] of adoptedButtons) {
    adoptedButtons.delete(btn);
    if (!btn.isConnected) continue;
    if (saved.footer) saved.footer.style.display = "";
    delete btn.dataset.glUpd;
    const parent = saved.parent && saved.parent.isConnected ? saved.parent : btn.parentElement;
    if (!parent) continue;
    const ref = saved.nextSibling && saved.nextSibling.parentNode === parent ? saved.nextSibling : null;
    parent.insertBefore(btn, ref);
  }
};

// 2) Settings > Database > Upload modal (per-DB account selector + clean standalone Open / Update DB / Close block)
export const injectUploadSyncButton = () => {
  const modals = document.querySelectorAll(".MuiDialog-root, .MuiModal-root");
  modals.forEach((modal) => {
    if (modal.id === "gl-tm-backdrop" || modal.getAttribute("aria-hidden") === "true") return;
    if (modal.closest("#gl-tm-backdrop")) return;
    const existingBar = modal.querySelector("#gl-tm-upload-bar");
    if (existingBar) {
      adoptUpdateBtn(modal, existingBar);
      return;
    }
    const txt = (modal.textContent || "").toLowerCase();
    const isUploadModal =
      txt.includes("database upload") ||
      txt.includes("load your json file") ||
      txt.includes("update database") ||
      txt.includes("or paste your data below") ||
      (Boolean(modal.querySelector('input[type="file"]')) && Boolean(modal.querySelector("textarea")));
    if (!isUploadModal) return;

    const content =
      modal.querySelector(".MuiDialogContent-root") ||
      modal.querySelector(".MuiCardContent-root") ||
      modal.querySelector(".MuiPaper-root, .MuiCard-root");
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
      meta.textContent = state.tmConfig.token
        ? `${modalDbLabel} · Account #${selectedAccId || "auto"}`
        : "Configure your API key in Settings > Genshin Optimizer Database Quick Sync > API";
    };
    updateMeta();

    // Account selector saved per database
    const accRow = document.createElement("div");
    accRow.className = "gl-tm-up-row";
    const accLbl = document.createElement("label");
    accLbl.textContent = "Account:";
    const accSel = document.createElement("select");
    accSel.className = "gl-tm-up-select";
    const fillAccSel = (list) => {
      accSel.innerHTML = "";
      const items = list.length > 0
        ? list
        : (selectedAccId ? [{ id: selectedAccId, name: `Account #${selectedAccId}`, uid: "" }] : []);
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
      // keep the request in sync with what the select really shows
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
      if (!state.tmConfig.token) { openApiSettingsModal(); return; }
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

    // Manual Sync button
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
        if (!modal.isConnected) return;
        const mode = await importGoodIntoModal(modal, good, usedId);
        const c = Array.isArray(good.characters) ? good.characters.length : 0;
        const w = Array.isArray(good.weapons) ? good.weapons.length : 0;
        const a = Array.isArray(good.artifacts) ? good.artifacts.length : 0;
        meta.textContent = `Loaded${fromCache ? " (cached)" : ""}: ${c} chars, ${w} weapons, ${a} artifacts via ${mode}.`;
        toast(
          mode === "clipboard"
            ? "Copied GOOD JSON — paste into box"
            : `Synced ${modalDbLabel}: ${c}C / ${w}W / ${a}A`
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

    // Keep original "Open" button untouched in place; [ Update Database | Close ] goes above it.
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

// 3) Teams page: Sync Teams button beside + Add Team / Import Team
export const injectTeamsSyncButton = () => {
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

export function trackClickedDatabase() {
  document.addEventListener("click", (e) => {
    const btn = e.target && e.target.closest ? e.target.closest("button, [role='button'], label") : null;
    if (!btn) return;
    if (!(btn.textContent || "").trim().toLowerCase().includes("upload")) return;
    // Walk up to the INNERMOST card holding both Upload and a single DB name input (not the outer Database section!)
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
