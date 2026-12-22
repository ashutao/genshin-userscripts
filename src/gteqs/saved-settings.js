export const SITE = 'https://genshinexploration.com';
export const VERSION = 1; // postMessage protocol version expected by the site

export const LAST_KEY = 'gte_last_account';

// ---- safe storage helpers (storage can throw in private mode / blocked contexts) ----
export const lsGet = (k) => {
  try { return localStorage.getItem(k); } catch { return null; }
};
export const lsSet = (k, v) => {
  try { localStorage.setItem(k, v); } catch { /* ignore */ }
};

export const loadLast = () => {
  try {
    const j = JSON.parse(lsGet(LAST_KEY) || 'null');
    return j && j.uid && j.server ? j : null;
  } catch {
    return null;
  }
};

// Original-UI tabs (opened with #gte-orig) keep the site's own layout (no mobile UI restyling),
// but still get the floating dock (HoYoLAB refresh + scroll-to-top).
// #gte-new explicitly clears the flag for that tab.
export function resolveOriginalUi() {
  const h = location.hash;
  try {
    if (h === '#gte-orig') sessionStorage.setItem('gte_original_ui', '1');
    else if (h === '#gte-new') sessionStorage.removeItem('gte_original_ui');
    return sessionStorage.getItem('gte_original_ui') === '1';
  } catch {
    return h === '#gte-orig';
  }
}
