import { FLOATING_BUTTONS_CSS } from './style-floating-buttons.js';
import { LAST_KEY, SITE, VERSION, loadLast, lsGet, lsSet } from './saved-settings.js';
import { deliverToPage, stashPending } from './send-data-to-site.js';
import { FALLBACK_KEY, getFbShadow, isFallbackActive, manualFallback, uiById, uiMount } from './fallback-mode.js';
import {
  REGION_LABEL,
  buildAvatarEl,
  detectServer,
  el,
  extractHoyoAvatar,
  fetchEnkaProfile,
  getCachedProfile,
  renderProfileBanner,
} from './profile-banner.js';

// ---- shared UI: icons, styles, floating dock, toast -------------------------
const svg = (inner) => '<svg viewBox="0 0 24 24" aria-hidden="true">' + inner + '</svg>';
export const ICON = {
  up: svg('<path d="M12 19V5M5 12l7-7 7 7"/>'),
  refresh: svg('<path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 3v6h-6"/>'),
  grid: svg('<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>'),
  list: svg('<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>'),
  chevR: svg('<path d="M9 6l6 6-6 6"/>'),
  chevL: svg('<path d="M15 6l-6 6 6 6"/>'),
  close: svg('<path d="M6 6l12 12M18 6L6 18"/>')
};

export const DOCK_ID = 'gte-dock';
const DOCK_KEY = 'gte_dock_collapsed';
const TOAST_ID = 'gte-toast';
export const OWN_UI = '#gte-dock, #gte-sheet-overlay, #gte-toast, #gte-profile-bar, #gte-fb-host';

export function injectUiStyles() {
  if (uiById('gte-ui-style')) return;
  const style = document.createElement('style');
  style.id = 'gte-ui-style';
  style.textContent = FLOATING_BUTTONS_CSS;
  const fbShadow = isFallbackActive() ? getFbShadow() : null;
  if (fbShadow) {
    style.textContent =
      ":host{all:initial;font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;font-size:14px;line-height:1.4;color:#e8effc;}\n" +
      style.textContent +
      '\n@media (min-width: 901px) { #gte-scroll-top-btn, #gte-scroll-top-btn.gte-visible { display: none !important; } }';
    fbShadow.appendChild(style);
  } else {
    document.head.appendChild(style);
  }
}

function applyDockState(dock, collapsed) {
  dock.dataset.collapsed = collapsed ? '1' : '0';
  const h = dock.querySelector('.gte-handle');
  if (!h) return;
  h.innerHTML = collapsed ? ICON.chevL : ICON.chevR;
  const t = collapsed ? 'Show buttons' : 'Hide buttons';
  h.title = t;
  h.setAttribute('aria-label', t);
}

function isDockCollapsed() {
  const d = uiById(DOCK_ID);
  return d ? d.dataset.collapsed === '1' : lsGet(DOCK_KEY) === '1';
}

function setDockCollapsed(collapsed) {
  lsSet(DOCK_KEY, collapsed ? '1' : '0');
  const d = uiById(DOCK_ID);
  if (d) applyDockState(d, collapsed);
}

function getDock() {
  let dock = uiById(DOCK_ID);
  if (dock) return dock;
  dock = document.createElement('div');
  dock.id = DOCK_ID;
  const stack = document.createElement('div');
  stack.className = 'gte-stack';
  const handle = document.createElement('button');
  handle.type = 'button';
  handle.className = 'gte-handle';
  handle.onclick = () => setDockCollapsed(dock.dataset.collapsed !== '1');
  dock.append(stack, handle);
  uiMount().appendChild(dock);
  applyDockState(dock, lsGet(DOCK_KEY) === '1');
  return dock;
}

// One round icon button inside the dock; `order` keeps the stack order stable (top -> bottom).
export function makeFab(id, iconHtml, title, order) {
  const dock = getDock();
  let btn = uiById(id);
  if (!btn) {
    btn = document.createElement('button');
    btn.id = id;
    btn.type = 'button';
    btn.className = 'gte-fab';
    btn.innerHTML = iconHtml;
    btn.title = title;
    btn.setAttribute('aria-label', title);
    btn.style.order = String(order);
  }
  const stack = dock.querySelector('.gte-stack');
  if (btn.parentElement !== stack) stack.appendChild(btn);
  return btn;
}

let toastTimer = null;
export function toast(msg, ms) {
  let t = uiById(TOAST_ID);
  if (!msg) {
    clearTimeout(toastTimer);
    if (t) t.classList.remove('gte-on');
    return;
  }
  if (!t) {
    t = document.createElement('div');
    t.id = TOAST_ID;
    uiMount().appendChild(t);
  }
  t.textContent = msg;
  const dk = uiById(DOCK_ID);
  t.style.bottom = (dk ? Math.round(window.innerHeight - dk.getBoundingClientRect().top + 10) : 62) + 'px';
  t.classList.add('gte-on');
  clearTimeout(toastTimer);
  if (ms) toastTimer = setTimeout(() => t.classList.remove('gte-on'), ms);
}

// ===========================================================================
// PART 1: Floating GTE launcher (runs on genshinexploration.com)
// Fetches your HoYoLAB data with Violentmonkey's GM_xmlhttpRequest (needs to be
// logged in to hoyolab.com in this browser), stashes it in sessionStorage, and
// replays it into this tab after navigation/reload.
// ===========================================================================
export function createLauncher() {
  const UI_PREF_KEY = 'gte_launcher_use_mobile_ui';
  const QUICK_KEY = 'gte_launcher_quick';
  const FAB_ID = 'gte-launcher-btn';
  const SHEET_ID = 'gte-sheet-overlay';
  const HOYO_ORIGIN = 'https://act.hoyolab.com';
  const ROLES_URL = 'https://api-account-os.hoyolab.com/binding/api/getUserGameRolesByCookie?game_biz=hk4e_global';
  const INDEX_URL = 'https://sg-public-api.hoyolab.com/event/game_record/genshin/api/index';
  function hoyoGet(url) {
    return new Promise((resolve, reject) => {
      const fail = (name, message) => reject(Object.assign(new Error(message), { name }));
      if (typeof GM_xmlhttpRequest !== 'function') {
        fail('NoGM', 'GM_xmlhttpRequest is unavailable');
        return;
      }
      GM_xmlhttpRequest({
        method: 'GET',
        url,
        timeout: 20000,
        headers: {
          Accept: 'application/json',
          'x-rpc-language': 'en-us',
          Origin: HOYO_ORIGIN,
          Referer: HOYO_ORIGIN + '/'
        },
        onload: (r) => {
          if (r.status < 200 || r.status >= 300) {
            fail('HttpError', 'HTTP ' + r.status);
            return;
          }
          try {
            resolve(JSON.parse(r.responseText));
          } catch {
            fail('ParseError', 'Unexpected (non-JSON) response');
          }
        },
        onerror: () => fail('NetworkError', 'Network error'),
        ontimeout: () => fail('TimeoutError', 'Timed out')
      });
    });
  }

  function describeError(err) {
    switch (err && err.name) {
      case 'NoGM':
        return 'Violentmonkey blocked GM_xmlhttpRequest for this script. Re-enable the script permissions.';
      case 'NetworkError':
        return 'Could not reach HoYoLAB. Check your connection and that cross-site cookies are allowed.';
      case 'TimeoutError':
        return 'HoYoLAB did not answer in time. Try again.';
      case 'HttpError':
        return 'HoYoLAB refused the request (' + err.message + ').';
      case 'ParseError':
        return 'HoYoLAB returned an unexpected response.';
      default:
        return 'Request failed (' + ((err && err.name) || 'Error') + ').';
    }
  }

  let refreshSeq = 0;

  // Fetch from HoYoLAB, then refresh THIS tab with the data. Resolves to an error string, or null on success.
  async function runRefresh(acc, seq = ++refreshSeq) {
    let json;
    let profile = null;
    try {
      [json, profile] = await Promise.all([
        hoyoGet(INDEX_URL + '?role_id=' + encodeURIComponent(acc.uid) + '&server=' + encodeURIComponent(acc.server)),
        fetchEnkaProfile(acc.uid)
      ]);
    } catch (err) {
      if (seq !== refreshSeq) return null;
      return describeError(err);
    }
    if (seq !== refreshSeq) return null;
    if (!json || typeof json !== 'object') return 'HoYoLAB returned an empty response.';
    if (json.retcode !== undefined && json.retcode !== 0) {
      return 'HoYoLAB replied: ' + (json.message || 'error') + ' (retcode ' + json.retcode + ').';
    }

    const hoyoAvatar = extractHoyoAvatar(json);
    const finalLabel = (profile && profile.nickname) || acc.label || '';
    const finalSig = (profile && profile.signature) || '';
    const finalLevel = profile && Number.isFinite(profile.level) ? profile.level : null;
    const finalAvatar = hoyoAvatar || (profile && profile.avatar) || '';
    lsSet(LAST_KEY, JSON.stringify({
      uid: String(acc.uid),
      server: acc.server,
      label: finalLabel,
      signature: finalSig,
      level: finalLevel,
      avatar: finalAvatar
    }));
    const payloadMsg = { gte: 1, v: VERSION, uid: String(acc.uid), server: acc.server, payload: json };
    const hash = lsGet(UI_PREF_KEY) !== '0' ? '#gte-new' : '#gte-orig';
    const target = SITE + '/app.html' + hash;
    const onApp = /^\/app(?:\.html)?\/?$/.test(location.pathname);
    
    if (!stashPending(payloadMsg)) {
      if (onApp) {
        deliverToPage(payloadMsg); // storage blocked: update in place without a refresh
        return null;
      }
      return 'Browser storage is blocked, so the data cannot be handed to the app page.';
    }
    if (onApp) {
      history.replaceState(null, '', target);
      location.reload();
    } else {
      location.assign(target);
    }
    return null;
  }

  let closeSheet = null;

  function openSheet(initialError) {
    if (closeSheet) closeSheet();

    const overlay = el('div');
    overlay.id = SHEET_ID;
    const sheet = el('div', 'gte-sheet');

    const head = el('div', 'gte-sheet-head');
    const xBtn = el('button', 'gte-x');
    xBtn.type = 'button';
    xBtn.innerHTML = ICON.close;
    xBtn.setAttribute('aria-label', 'Close');
    head.append(el('h2', 'gte-sheet-title', 'Refresh data'), xBtn);

    const status = el('div', 'gte-status', 'Looking up your HoYoLAB accounts…');
    const setStatus = (text, isErr) => {
      status.textContent = text;
      status.classList.toggle('gte-err', Boolean(isErr));
    };
    const list = el('div', 'gte-acc-list');

    const uidRow = el('div', 'gte-uid-row');
    const input = el('input');
    input.placeholder = 'Or a public UID';
    input.inputMode = 'numeric';
    input.autocomplete = 'off';
    const loadBtn = el('button', '', 'Load');
    loadBtn.type = 'button';
    uidRow.append(input, loadBtn);

    const uidPreview = document.createElement('a');
    uidPreview.className = 'gte-uid-preview';
    uidPreview.target = '_blank';
    uidPreview.rel = 'noopener noreferrer';
    let previewTimer = null;
    let previewSeq = 0;
    const updateUidPreview = () => {
      clearTimeout(previewTimer);
      const uid = input.value.trim();
      const server = detectServer(uid);
      if (!server) {
        previewSeq += 1;
        uidPreview.classList.remove('gte-on');
        uidPreview.removeAttribute('href');
        uidPreview.textContent = '';
        return;
      }
      const seq = ++previewSeq;
      uidPreview.href = 'https://enka.network/u/' + encodeURIComponent(uid) + '/';
      uidPreview.title = 'Open Enka.Network profile for UID ' + uid;
      uidPreview.classList.add('gte-on');
      uidPreview.textContent = 'Looking up nickname & signature…';
      previewTimer = setTimeout(async () => {
        const prof = await fetchEnkaProfile(uid);
        if (!overlay.isConnected || seq !== previewSeq) return;
        if (!prof) {
          uidPreview.classList.remove('gte-on');
          uidPreview.removeAttribute('href');
          uidPreview.textContent = '';
          return;
        }
        uidPreview.href = 'https://enka.network/u/' + encodeURIComponent(uid) + '/';
        uidPreview.title = 'Open Enka.Network profile for ' + (prof.nickname || ('UID ' + uid));
        uidPreview.textContent = '';
        const last = loadLast();
        const hoyoPrev = (last && last.uid === uid && last.avatar) || '';
        uidPreview.append(buildAvatarEl('gte-uid-preview-avatar', 'gte-uid-preview-fallback', prof.nickname || ('UID ' + uid), hoyoPrev, prof.avatar));
        const pbody = el('div', 'gte-uid-preview-body');
        const ph = el('div', 'gte-uid-preview-head');
        ph.append(el('span', 'gte-uid-preview-name', prof.nickname || ('UID ' + uid)));
        const metaParts = ['UID ' + uid];
        if (REGION_LABEL[server]) metaParts.push(REGION_LABEL[server]);
        if (prof.level !== null) metaParts.push('AR ' + prof.level);
        ph.append(el('span', 'gte-uid-preview-meta', metaParts.join(' · ')));
        pbody.append(ph);
        if (prof.signature) {
          pbody.append(el('div', 'gte-uid-preview-sig', prof.signature));
        }
        uidPreview.append(pbody);
      }, 420);
    };
    input.addEventListener('input', updateUidPreview);

    const opts = el('div', 'gte-opts');
    const addOpt = (label, sub, checked, onChange) => {
      const row = el('label', 'gte-opt');
      const txt = el('div');
      const info = el('span', 'gte-info', 'i');
      info.setAttribute('role', 'button');
      info.tabIndex = 0;
      info.title = sub;
      info.setAttribute('aria-label', 'About ' + label);
      const tip = el('div', 'gte-tip', sub);
      const toggleTip = (e) => {
        e.preventDefault();
        e.stopPropagation();
        tip.classList.toggle('gte-on');
      };
      info.onclick = toggleTip;
      info.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') toggleTip(e); };
      txt.append(document.createTextNode(label), info);
      const sw = document.createElement('input');
      sw.type = 'checkbox';
      sw.className = 'gte-sw';
      sw.checked = checked;
      sw.onchange = () => onChange(sw.checked);
      row.append(txt, sw, tip);
      opts.append(row);
    };
    if (!isFallbackActive()) {
      addOpt('Updated UI', 'Off keeps the site’s original layout (dock stays)', lsGet(UI_PREF_KEY) !== '0', (v) =>
        lsSet(UI_PREF_KEY, v ? '1' : '0')
      );
    }
    addOpt('One-tap refresh', 'Tap ⟳ to refresh the last account; long-press opens this menu', lsGet(QUICK_KEY) === '1', (v) =>
      lsSet(QUICK_KEY, v ? '1' : '0')
    );

    addOpt('Fallback mode', 'Removes every UI change; only this floating menu stays', manualFallback(), (v) => {
      lsSet(FALLBACK_KEY, v ? '1' : '0');
      setTimeout(() => location.reload(), 300);
    });

    const foot = el('div', 'gte-foot', 'Needs a HoYoLAB login in this browser.');

    sheet.append(head, status, list, uidRow, uidPreview, opts, foot);
    overlay.append(sheet);
    uiMount().append(overlay);

    let sheetRefreshSeq = null;
    const onKey = (e) => {
      if (e.key === 'Escape') close();
    };
    function close() {
      if (sheetRefreshSeq !== null && sheetRefreshSeq === refreshSeq) {
        refreshSeq += 1;
        sheetRefreshSeq = null;
      }
      clearTimeout(previewTimer);
      previewSeq += 1;
      document.removeEventListener('keydown', onKey);
      overlay.remove();
      closeSheet = null;
    }
    closeSheet = close;
    document.addEventListener('keydown', onKey);
    xBtn.onclick = close;
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) close();
    });

    const setBusy = (busy) => {
      sheet.querySelectorAll('button, input').forEach((n) => {
        if (n !== xBtn) n.disabled = busy;
      });
    };
    const go = async (acc) => {
      const seq = ++refreshSeq;
      sheetRefreshSeq = seq;
      toast('');
      setBusy(true);
      setStatus('Fetching ' + (acc.label || 'UID ' + acc.uid) + ' from HoYoLAB…');
      const err = await runRefresh(acc, seq);
      if (seq !== refreshSeq) return;
      if (err) {
        sheetRefreshSeq = null;
        setStatus(err, true);
        setBusy(false);
        return;
      }
      sheetRefreshSeq = null;
      close();
    };

    loadBtn.onclick = () => {
      const uid = input.value.trim();
      const server = detectServer(uid);
      if (!server) {
        setStatus('Enter a global UID: 9 digits starting 6/7/8/9, or 10 digits starting 18.', true);
        return;
      }
      go({ uid, server, label: 'UID ' + uid });
    };
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') loadBtn.click();
    });

    hoyoGet(ROLES_URL)
      .then((json) => {
        if (!overlay.isConnected) return;
        const last = loadLast();
        const accounts = ((json && json.data && json.data.list) || [])
          .filter((x) => x.game_uid && x.region && (!x.game_biz || x.game_biz === 'hk4e_global'))
          .sort((a, b) => (last && String(b.game_uid) === last.uid ? 1 : 0) - (last && String(a.game_uid) === last.uid ? 1 : 0));

        if (!accounts.length) {
          setStatus(
            json && json.retcode && json.retcode !== 0
              ? 'HoYoLAB login not detected. Log in to hoyolab.com in this browser (allow cross-site cookies), or enter a public UID.'
              : 'No Genshin accounts found for this login. Enter a public UID below.',
            true
          );
          return;
        }
        setStatus(initialError || 'Pick an account to refresh from HoYoLAB.', Boolean(initialError));
        for (const acc of accounts) {
          const isLast = last && String(acc.game_uid) === last.uid;
          const row = el('button', 'gte-acc' + (isLast ? ' gte-last' : ''));
          row.type = 'button';
          const cachedAcc = getCachedProfile(acc.game_uid);
          const accHoyoAvatar = (isLast && last && last.avatar) || acc.game_head_icon || acc.avatar_url || '';
          let accAvatarEl = buildAvatarEl('gte-acc-avatar', 'gte-acc-avatar-fallback', acc.nickname || 'Genshin', accHoyoAvatar, cachedAcc && cachedAcc.avatar);

          const main = el('div', 'gte-acc-main');
          const accHead = el('div', 'gte-acc-head');
          accHead.append(el('div', 'gte-acc-name', acc.nickname || 'Genshin account'));
          if (isLast) accHead.append(el('span', 'gte-acc-tag', 'LAST USED'));
          main.append(
            accHead,
            el('div', 'gte-acc-sub', 'UID ' + acc.game_uid + ' · ' + (acc.region_name || REGION_LABEL[acc.region] || acc.region))
          );
          const sigEl = el('div', 'gte-acc-sig');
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
                const nextEl = buildAvatarEl('gte-acc-avatar', 'gte-acc-avatar-fallback', acc.nickname || prof.nickname || 'Genshin', accHoyoAvatar, prof.avatar);
                accAvatarEl.replaceWith(nextEl);
                accAvatarEl = nextEl;
              }
            });
          }
          row.append(accAvatarEl, main);
          row.onclick = () => go({ uid: String(acc.game_uid), server: acc.region, label: acc.nickname || '' });
          list.append(row);
        }
      })
      .catch((err) => {
        if (!overlay.isConnected) return;
        setStatus(describeError(err) + ' You can still enter a public UID.', true);
      });

    if (initialError) setStatus(initialError, true);
  }

  async function quickRefresh(last) {
    const seq = ++refreshSeq;
    toast('Refreshing ' + (last.label || 'UID ' + last.uid) + '…', 0);
    const err = await runRefresh(last, seq);
    if (seq !== refreshSeq) return;
    if (err) {
      toast('');
      openSheet(err);
    }
  }

  function ensureButton() {
    if (uiById(FAB_ID)) return;
    const btn = makeFab(FAB_ID, ICON.refresh, 'Refresh data from HoYoLAB (long-press: options)', 3);
    let timer = null;
    let long = false;
    btn.addEventListener('pointerdown', () => {
      long = false;
      clearTimeout(timer);
      timer = setTimeout(() => {
        long = true;
        openSheet();
      }, 550);
    });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach((t) => btn.addEventListener(t, () => clearTimeout(timer)));
    btn.addEventListener('contextmenu', (e) => e.preventDefault());
    btn.onclick = (e) => {
      if (long && e.detail !== 0) {
        long = false;
        return;
      }
      long = false;
      const last = loadLast();
      if (lsGet(QUICK_KEY) === '1' && last) quickRefresh(last);
      else openSheet();
    };
  }

  return { ensureButton, renderProfileBanner };
}

// Original layout: no restyling, just the shared dock (refresh + scroll-to-top).
export function initOriginalDock(launcher) {
  const SCROLL_TOP_ID = 'gte-scroll-top-btn';
  const updateVisibility = () => {
    const btn = document.getElementById(SCROLL_TOP_ID);
    if (btn) btn.classList.toggle('gte-visible', window.scrollY > 280);
  };
  let scheduled = false;
  function ensure() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => {
      scheduled = false;
      if (!document.getElementById(SCROLL_TOP_ID)) {
        const btn = makeFab(SCROLL_TOP_ID, ICON.up, 'Scroll to top', 1);
        btn.onclick = () => window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      launcher.ensureButton();
      launcher.renderProfileBanner();
      updateVisibility();
    });
  }
  ensure();
  window.addEventListener('scroll', updateVisibility, { passive: true });
  new MutationObserver((muts) => {
    const own = (m) => {
      const t = m.target && m.target.nodeType === 1 ? m.target : m.target && m.target.parentElement;
      return Boolean(t && t.closest && t.closest(OWN_UI));
    };
    if (muts.every(own)) return;
    if (!document.getElementById(DOCK_ID) || !document.getElementById('gte-launcher-btn') || !document.getElementById(SCROLL_TOP_ID)) ensure();
    else if (!document.getElementById('gte-profile-bar') && document.querySelector('h1')) launcher.renderProfileBanner();
  }).observe(document.body, { childList: true, subtree: true });
}
