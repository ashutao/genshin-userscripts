import { SITE } from './saved-settings.js';

// ---- hand-off to the app ---------------------------------------------------
// The site's app expects the data as a message that looks like it came from the HoYoLAB tab
// ({ gte: 1, v, uid, server, payload } from https://act.hoyolab.com). Since we now live on the
// site itself, we stash the data, refresh THIS tab, and replay that message once the app is up.
export const PENDING_KEY = 'gte_pending_payload';
export const HOYO_ORIGIN_FOR_MSG = 'https://act.hoyolab.com';

export function stashPending(msg) {
  try {
    sessionStorage.setItem(PENDING_KEY, JSON.stringify({ t: Date.now(), msg }));
    return true;
  } catch {
    return false;
  }
}

export function deliverToPage(msg) {
  const W = (typeof unsafeWindow !== 'undefined' && unsafeWindow) || window;
  let data = msg;
  try {
    if (typeof cloneInto === 'function') data = cloneInto(msg, W);
  } catch { /* not Firefox */ }
  try {
    // Same shape the app gets from the HoYoLAB bookmarklet (origin + source=null like a no-opener tab).
    W.dispatchEvent(new W.MessageEvent('message', { data, origin: HOYO_ORIGIN_FOR_MSG, source: null }));
  } catch (e) {
    console.warn('[GTE] synthetic message failed', e);
  }
  try {
    W.postMessage(data, SITE); // plain same-origin message, in case the app accepts that too
  } catch (e) {
    console.warn('[GTE] postMessage failed', e);
  }
}

const REPLAY_DELAYS = [400, 1200, 2500, 5000, 8000, 12000];
let replaying = false;

export function consumePending() {
  if (replaying || !/^\/app(?:\.html)?\/?$/.test(location.pathname)) return;
  let item = null;
  let raw = null;
  try {
    raw = sessionStorage.getItem(PENDING_KEY);
    if (raw) item = JSON.parse(raw);
  } catch { /* ignore */ }
  if (!item || !item.msg || Date.now() - item.t > 2 * 60 * 1000) {
    if (raw) {
      try { sessionStorage.removeItem(PENDING_KEY); } catch { /* ignore */ }
    }
    return;
  }
  // The app registers its listener at its own pace; replay with backoff and only
  // clear the stash after the last attempt so a slow cold start cannot lose the payload.
  replaying = true;
  const scheduleNext = (i) => {
    if (i >= REPLAY_DELAYS.length) {
      replaying = false;
      try { sessionStorage.removeItem(PENDING_KEY); } catch { /* ignore */ }
      return;
    }
    setTimeout(() => {
      deliverToPage(item.msg);
      scheduleNext(i + 1);
    }, REPLAY_DELAYS[i]);
  };
  scheduleNext(0);
}
