import { LAST_KEY, loadLast, lsGet, lsSet } from './saved-settings.js';

const ENKA_CACHE_KEY = 'gte_enka_profile_cache';
const ENKA_PFPS_CACHE_KEY = 'gte_enka_pfps_cache';
const ENKA_CHARS_CACHE_KEY = 'gte_enka_chars_cache';
const PROFILE_BANNER_ID = 'gte-profile-bar';
const ENKA_INFO_URL = 'https://enka.network/api/uid/';
const ENKA_MISS_TTL = 10 * 60 * 1000;
const ENKA_PFPS_URL = 'https://raw.githubusercontent.com/EnkaNetwork/API-docs/master/store/pfps.json';
const ENKA_CHARS_URL = 'https://raw.githubusercontent.com/EnkaNetwork/API-docs/master/store/characters.json';
const ENKA_UI_BASE = 'https://enka.network/ui/';
export const REGION_LABEL = { os_usa: 'America', os_euro: 'Europe', os_asia: 'Asia', os_cht: 'TW/HK/MO' };

function loadEnkaCache() {
  try {
    const obj = JSON.parse(lsGet(ENKA_CACHE_KEY) || '{}');
    return obj && typeof obj === 'object' ? obj : {};
  } catch {
    return {};
  }
}

function saveEnkaCache(cache) {
  try {
    const keys = Object.keys(cache);
    if (keys.length > 20) {
      keys.sort((a, b) => ((cache[b] && cache[b].t) || 0) - ((cache[a] && cache[a].t) || 0));
      keys.slice(20).forEach((k) => delete cache[k]);
    }
    lsSet(ENKA_CACHE_KEY, JSON.stringify(cache));
  } catch { /* ignore */ }
}

export function getCachedProfile(uid) {
  if (!uid) return null;
  const entry = loadEnkaCache()[String(uid)];
  return entry && entry.data ? entry.data : null;
}

function cacheEnkaMiss(uid, prevData = null) {
  try {
    const cache = loadEnkaCache();
    cache[String(uid)] = prevData
      ? { t: Date.now(), exp: Date.now() + ENKA_MISS_TTL, miss: true, data: prevData }
      : { t: Date.now(), exp: Date.now() + ENKA_MISS_TTL, miss: true };
    saveEnkaCache(cache);
  } catch { /* ignore */ }
}

export function extractHoyoAvatar(indexJson) {
  const role = indexJson && indexJson.data && indexJson.data.role;
  const url = (role && (role.game_head_icon || role.AvatarUrl || role.avatar_url)) || '';
  return /^https?:\/\//i.test(url) ? String(url).trim() : '';
}

export function buildAvatarEl(imgCls, fallbackCls, name, primaryUrl, secondaryUrl) {
  const queue = [];
  for (const u of [primaryUrl, secondaryUrl]) {
    const s = typeof u === 'string' ? u.trim() : '';
    if (s && /^https?:\/\//i.test(s) && !queue.includes(s)) queue.push(s);
  }
  const initial = (String(name || 'T').trim().charAt(0) || 'T').toUpperCase();
  if (!queue.length) return el('div', fallbackCls, initial);

  let idx = 0;
  const img = document.createElement('img');
  img.className = imgCls;
  img.alt = name || 'Player avatar';
  img.referrerPolicy = 'no-referrer';
  img.onerror = () => {
    idx += 1;
    if (idx < queue.length) {
      img.src = queue[idx];
    } else {
      img.onerror = null;
      img.replaceWith(el('div', fallbackCls, initial));
    }
  };
  img.src = queue[0];
  return img;
}

let _pfpsP = null;
function fetchEnkaPfpsMap() {
  if (_pfpsP) return _pfpsP;
  _pfpsP = loadEnkaPfpsMap().finally(() => { _pfpsP = null; });
  return _pfpsP;
}
function loadEnkaPfpsMap() {
  try {
    const cached = JSON.parse(lsGet(ENKA_PFPS_CACHE_KEY) || 'null');
    if (cached && cached.map && Date.now() < (cached.exp || 0)) {
      return Promise.resolve(cached.map);
    }
  } catch { /* ignore */ }
  if (typeof GM_xmlhttpRequest !== 'function') return Promise.resolve({});
  return new Promise((resolve) => {
    GM_xmlhttpRequest({
      method: 'GET',
      url: ENKA_PFPS_URL,
      timeout: 10000,
      onload: (r) => {
        if (r.status < 200 || r.status >= 300) { resolve({}); return; }
        try {
          const raw = JSON.parse(r.responseText);
          const map = {};
          if (raw && typeof raw === 'object') {
            for (const [id, v] of Object.entries(raw)) {
              if (v && typeof v.iconPath === 'string' && v.iconPath) {
                map[id] = v.iconPath.replace(/_Circle$/, '');
              }
            }
          }
          lsSet(ENKA_PFPS_CACHE_KEY, JSON.stringify({ exp: Date.now() + 7 * 24 * 60 * 60 * 1000, map }));
          resolve(map);
        } catch {
          resolve({});
        }
      },
      onerror: () => resolve({}),
      ontimeout: () => resolve({})
    });
  });
}

let _charsP = null;
function fetchEnkaCharsMap() {
  if (_charsP) return _charsP;
  _charsP = loadEnkaCharsMap().finally(() => { _charsP = null; });
  return _charsP;
}
function loadEnkaCharsMap() {
  try {
    const cached = JSON.parse(lsGet(ENKA_CHARS_CACHE_KEY) || 'null');
    if (cached && cached.map && Date.now() < (cached.exp || 0)) {
      return Promise.resolve(cached.map);
    }
  } catch { /* ignore */ }
  if (typeof GM_xmlhttpRequest !== 'function') return Promise.resolve({});
  return new Promise((resolve) => {
    GM_xmlhttpRequest({
      method: 'GET',
      url: ENKA_CHARS_URL,
      timeout: 10000,
      onload: (r) => {
        if (r.status < 200 || r.status >= 300) { resolve({}); return; }
        try {
          const raw = JSON.parse(r.responseText);
          const map = {};
          if (raw && typeof raw === 'object') {
            for (const [id, v] of Object.entries(raw)) {
              const side = v && typeof v.SideIconName === 'string' ? v.SideIconName : '';
              if (side) {
                const baseId = id.split('-')[0];
                if (!map[baseId]) map[baseId] = side.replace('_Side_', '_');
              }
            }
          }
          lsSet(ENKA_CHARS_CACHE_KEY, JSON.stringify({ exp: Date.now() + 7 * 24 * 60 * 60 * 1000, map }));
          resolve(map);
        } catch {
          resolve({});
        }
      },
      onerror: () => resolve({}),
      ontimeout: () => resolve({})
    });
  });
}

async function resolveEnkaAvatarUrl(profilePic) {
  if (!profilePic || typeof profilePic !== 'object') return '';
  if (profilePic.id) {
    const pfps = await fetchEnkaPfpsMap();
    const iconPath = pfps[String(profilePic.id)];
    if (iconPath) return ENKA_UI_BASE + iconPath + '.png';
  }
  if (profilePic.avatarId) {
    const chars = await fetchEnkaCharsMap();
    const charIcon = chars[String(profilePic.avatarId)];
    if (charIcon) return ENKA_UI_BASE + charIcon + '.png';
    const pfps = await fetchEnkaPfpsMap();
    const iconPath = pfps[String(profilePic.avatarId)];
    if (iconPath) return ENKA_UI_BASE + iconPath + '.png';
  }
  return '';
}

export function fetchEnkaProfile(uid) {
  uid = String(uid || '').trim();
  if (!detectServer(uid)) return Promise.resolve(null);

  const cache = loadEnkaCache();
  const hit = cache[uid];
  if (hit && hit.miss && Date.now() < (hit.exp || 0)) {
    return Promise.resolve(null);
  }
  if (hit && hit.data && Date.now() < (hit.exp || 0)) {
    return Promise.resolve(hit.data);
  }

  if (typeof GM_xmlhttpRequest !== 'function') return Promise.resolve(null);
  return new Promise((resolve) => {
    GM_xmlhttpRequest({
      method: 'GET',
      url: ENKA_INFO_URL + encodeURIComponent(uid) + '/?info',
      timeout: 10000,
      headers: {
        Accept: 'application/json',
        'User-Agent': 'genshin-true-exploration-userscript/1.1.0'
      },
      onload: (r) => {
        if (r.status < 200 || r.status >= 300) {
          if (r.status === 403 || r.status === 404) cacheEnkaMiss(uid, hit && hit.data ? hit.data : null);
          resolve(hit && hit.data ? hit.data : null);
          return;
        }
        try {
          const json = JSON.parse(r.responseText);
          const info = json && json.playerInfo;
          if (!info || (!info.nickname && !info.signature)) {
            cacheEnkaMiss(uid);
            resolve(null);
            return;
          }
          const ttlSec = Math.max(Number(json.ttl) || 300, 300);
          resolveEnkaAvatarUrl(info.profilePicture).then((avatarUrl) => {
            const profile = {
              uid,
              nickname: String(info.nickname || '').trim(),
              signature: String(info.signature || '').trim(),
              level: Number.isFinite(info.level) ? info.level : null,
              avatar: avatarUrl || ''
            };
            const freshCache = loadEnkaCache();
            freshCache[uid] = { t: Date.now(), exp: Date.now() + (avatarUrl ? ttlSec * 1000 : 10 * 60 * 1000), data: profile }; // retry a missing avatar after 10 min
            saveEnkaCache(freshCache);
            resolve(profile);
          });
        } catch {
          resolve(hit && hit.data ? hit.data : null);
        }
      },
      onerror: () => resolve(hit && hit.data ? hit.data : null),
      ontimeout: () => resolve(hit && hit.data ? hit.data : null)
    });
  });
}

export function renderProfileBanner() {
  const h1 = document.querySelector('h1');
  if (!h1 || !h1.parentElement) return;
  const last = loadLast();
  if (!last || !last.uid) {
    const old = document.getElementById(PROFILE_BANNER_ID);
    if (old) old.remove();
    return;
  }
  const cached = getCachedProfile(last.uid);
  const nickname = (cached && cached.nickname) || (last.label && last.label !== 'UID ' + last.uid ? last.label : '');
  const signature = (cached && cached.signature) || last.signature || '';
  const level = cached && Number.isFinite(cached.level) ? cached.level : (Number.isFinite(last.level) ? last.level : null);
  const enkaAvatar = (cached && cached.avatar) || '';
  const avatar = last.avatar || enkaAvatar || '';
  if ((!nickname && !signature) || !avatar) {
    // Trigger background lookup so reloaded/existing sessions get nickname, signature & Enka avatar fallback.
    // The stored timestamp is the next allowed attempt: 60s normally, 10min when Enka has no public profile.
    const tried = (renderProfileBanner._tried = renderProfileBanner._tried || {});
    const now = Date.now();
    if (!tried[last.uid] || now >= tried[last.uid]) {
      tried[last.uid] = now + 60000;
      const reqUid = last.uid;
      fetchEnkaProfile(reqUid).then((prof) => {
        if (!prof) {
          const entry = loadEnkaCache()[String(reqUid)];
          if (entry && entry.miss && Date.now() < (entry.exp || 0)) {
            tried[reqUid] = entry.exp;
          }
          return;
        }
        const cur = loadLast();
        if (!cur || cur.uid !== reqUid) return; // account was switched while the lookup ran
        const nextLabel = prof.nickname || cur.label || '';
        const nextSig = prof.signature || cur.signature || '';
        const nextLevel = prof.level !== null ? prof.level : (cur.level ?? null);
        const nextAvatar = cur.avatar || prof.avatar || '';
        if (
          nextLabel === (cur.label || '') &&
          nextSig === (cur.signature || '') &&
          nextLevel === (cur.level ?? null) &&
          nextAvatar === (cur.avatar || '')
        ) {
          return;
        }
        lsSet(LAST_KEY, JSON.stringify({
          ...cur,
          label: nextLabel,
          signature: nextSig,
          level: nextLevel,
          avatar: nextAvatar
        }));
        renderProfileBanner();
      });
    }
    if (!nickname && !signature) return;
  }

  const profileUrl = 'https://enka.network/u/' + encodeURIComponent(last.uid) + '/';

  let bar = document.getElementById(PROFILE_BANNER_ID);
  if (!bar || bar.tagName !== 'A') {
    if (bar) bar.remove();
    bar = document.createElement('a');
    bar.id = PROFILE_BANNER_ID;
    bar.target = '_blank';
    bar.rel = 'noopener noreferrer';
  }
  if (bar.previousElementSibling !== h1) {
    h1.insertAdjacentElement('afterend', bar);
  }

  const key = JSON.stringify([last.uid, last.server, nickname, signature, level, avatar, enkaAvatar]);
  if (bar.dataset.gteKey === key) return;
  bar.dataset.gteKey = key;
  bar.href = profileUrl;
  bar.title = 'Open Enka.Network profile for ' + (nickname || ('UID ' + last.uid));
  bar.textContent = '';

  bar.append(buildAvatarEl('gte-prof-avatar', 'gte-prof-avatar-fallback', nickname || ('UID ' + last.uid), last.avatar, enkaAvatar));

  const info = el('div', 'gte-prof-info');
  const head = el('div', 'gte-prof-head');
  head.append(el('span', 'gte-prof-name', nickname || ('UID ' + last.uid)));
  if (level !== null) head.append(el('span', 'gte-prof-pill', 'AR ' + level));
  info.append(head);

  info.append(el('div', 'gte-prof-uid', 'UID ' + last.uid + (REGION_LABEL[last.server] ? ' · ' + REGION_LABEL[last.server] : '')));

  if (signature) {
    info.append(el('div', 'gte-prof-sig', signature));
  }
  bar.append(info);
}

export function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text) node.textContent = text;
  return node;
}

export function detectServer(uid) {
  if (/^6\d{8}$/.test(uid)) return 'os_usa';
  if (/^7\d{8}$/.test(uid)) return 'os_euro';
  if (/^(18\d{8}|8\d{8})$/.test(uid)) return 'os_asia';
  if (/^9\d{8}$/.test(uid)) return 'os_cht';
  return null;
}
