import { lsGet } from './saved-settings.js';

// ---- fallback mode: all UI changes removed, only an independent floating menu (Shadow DOM, own CSS) ----
export const FALLBACK_KEY = 'gte_fallback';
export const manualFallback = () => lsGet(FALLBACK_KEY) === '1';

let fallbackActive = false;
let fbShadow = null;

export const isFallbackActive = () => fallbackActive;
export const setFallbackActive = (active) => { fallbackActive = Boolean(active); };
export const getFbShadow = () => fbShadow;

export const uiRoot = () => (fallbackActive && fbShadow ? fbShadow : document);
export const uiById = (id) => uiRoot().getElementById(id);
export const uiMount = () => (fallbackActive && fbShadow ? fbShadow : document.body);

export function ensureFallbackHost() {
  if (fbShadow) return fbShadow;
  let host = document.getElementById('gte-fb-host');
  if (!host) {
    host = document.createElement('div');
    host.id = 'gte-fb-host';
    host.style.cssText = 'all:initial;position:fixed;top:0;left:0;width:0;height:0;z-index:2147483647;';
    document.body.appendChild(host);
  }
  fbShadow = host.shadowRoot || host.attachShadow({ mode: 'open' });
  return fbShadow;
}

// If none of these site elements exist on the app page, the restyling has nothing to hook onto.
const SITE_ANCHORS = ['.viewport', '.toolbar', '.tpanel', '.totwrap', '.tpill'];
const siteRecognised = () => SITE_ANCHORS.some((q) => document.querySelector(q));

export function whenSiteReady(onReady, onTimeout) {
  if (!/\/app\.html$/.test(location.pathname) || siteRecognised()) {
    onReady();
    return;
  }
  const t0 = Date.now();
  const timer = setInterval(() => {
    if (siteRecognised()) {
      clearInterval(timer);
      onReady();
    } else if (Date.now() - t0 > 10000) {
      clearInterval(timer);
      onTimeout();
    }
  }, 300);
}
