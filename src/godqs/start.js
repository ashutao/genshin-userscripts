import { observer, schedule } from './page-updates.js';
import { state } from './state.js';
import { getRoute, setAttr } from './page-helpers.js';
import { isManualFallback, prefs } from './saved-settings.js';
import { setFallback, startHealthCheck } from './fallback-mode.js';
import { applyPrefs } from './apply-settings.js';
import { injectStyles } from './styles.js';
import { trackClickedDatabase } from './sync-buttons.js';
import { blockUnwantedKeyboard } from './keyboard-and-team-page.js';


const boot = () => {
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
