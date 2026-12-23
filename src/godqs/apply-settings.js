import { isFallback, prefs } from './saved-settings.js';
import { setAttr } from './page-helpers.js';
import { applyNavCollapsed, applyNavVisibility, syncTopBarSpacer } from './bottom-nav-bar.js';

const NAV_SIZES = { compact: "46px", normal: "56px", large: "72px" };
export const applyPrefs = () => {
  const uiOn = prefs.enabled && !isFallback();
  setAttr("data-gl", uiOn ? "on" : "off");
  // Nav is forced on whenever the title bar is hidden, so there is always a way to navigate
  setAttr("data-gl-nav", uiOn && (prefs.nav || prefs.hideTopBar) ? "true" : "false");
  const pageUi = uiOn && prefs.updatedUi !== false;
  setAttr("data-gl-ui", pageUi ? "on" : "off");
  setAttr("data-gl-art", pageUi ? "hide" : "show");
  setAttr("data-gl-hide-topbar", uiOn && prefs.hideTopBar ? "true" : "false");
  if (typeof syncTopBarSpacer === "function") syncTopBarSpacer();
  setAttr("data-gl-nav-pos", ["bottom", "top", "floating"].includes(prefs.navPos) ? prefs.navPos : "bottom");
  setAttr("data-gl-nav-size", NAV_SIZES[prefs.navSize] ? prefs.navSize : "normal");
  document.documentElement.style.setProperty("--gl-nav-h", NAV_SIZES[prefs.navSize] || NAV_SIZES.normal);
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
