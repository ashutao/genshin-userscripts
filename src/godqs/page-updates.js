import { applyPrefs } from './apply-settings.js';
import { isFallback, prefs } from './saved-settings.js';
import { ensureFallbackMenu } from './fallback-mode.js';
import { ensureNav, syncNav } from './bottom-nav-bar.js';
import { tagTop } from './keyboard-and-team-page.js';
import { injectDbHeaderButton, injectTeamsSyncButton, injectUploadSyncButton } from './sync-buttons.js';
import { getRoute } from './page-helpers.js';
import { refreshSyncBar } from './top-bar.js';

/* ---------------- scheduling ---------------- */
let rafId = 0;
let inPass = false;
const runPass = () => {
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
export const schedule = () => {
  if (rafId) return;
  rafId = requestAnimationFrame(() => {
    rafId = 0;
    runPass();
  });
};

const IGNORE_PORTAL = ".MuiPopover-root, .MuiPopper-root, .MuiTooltip-popper, .MuiSnackbar-root, #gl-nav, #gl-tm-backdrop, #gl-toast, #gl-sync-pill, #gl-fb-host, #gl-color-overlay, #gl-dot-overlay, #gl-help-card, #gl-tm-db-status, #gl-tm-teams-btn, #gl-tm-upload-bar, #gl-tm-action-block";
export const observer = new MutationObserver((muts) => {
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
    // Apply Settings & Teams patches in the microtask BEFORE the browser paints the frame (prevents old -> new flash)
    const r = getRoute();
    if (r === "settings" || r === "teams" || r === "team-detail") {
      runPass();
    } else {
      schedule();
    }
    return;
  }
});
