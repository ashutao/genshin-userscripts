import { BUTTON_AND_POPUP_CSS } from './style-buttons-and-popups.js';
import { SETTINGS_PAGE_CSS } from './style-settings-page.js';
import { MOBILE_CSS } from './style-mobile.js';
import { SYNC_AND_DESKTOP_CSS } from './style-sync-and-desktop.js';

export const LITE_CSS = BUTTON_AND_POPUP_CSS + SETTINGS_PAGE_CSS + MOBILE_CSS + SYNC_AND_DESKTOP_CSS;

export function injectStyles() {
  if (typeof GM_addStyle === "function") GM_addStyle(LITE_CSS);
  else {
    const st = document.createElement("style");
    st.textContent = LITE_CSS;
    document.documentElement.appendChild(st);
  }
}
