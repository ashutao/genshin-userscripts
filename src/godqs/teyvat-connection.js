import { state } from './state.js';
import { TEYVAT_API_BASE, saveTmCache, saveTmConfig } from './saved-settings.js';
import { syncDbHeaderButtonState } from './settings-page.js';

/* ---------------- Teyvat.me API client ---------------- */
const tmRequest = (path, { method = "GET", headers = {} } = {}) => {
  const token = state.tmConfig.token;
  if (!token) return Promise.reject(new Error("No Teyvat.me API token saved yet. Open Settings > Genshin Optimizer Database Quick Sync > API."));
  const url = `${TEYVAT_API_BASE}${path}`;
  const reqHeaders = {
    Accept: "application/json",
    Authorization: `Bearer ${token}`,
    ...headers,
  };

  const parseHeaders = (raw) => {
    const out = {};
    if (!raw) return out;
    String(raw)
      .split(/\r?\n/)
      .forEach((line) => {
        const idx = line.indexOf(":");
        if (idx > 0) out[line.slice(0, idx).trim().toLowerCase()] = line.slice(idx + 1).trim();
      });
    return out;
  };

  const buildError = (status, text, hdrs = {}) => {
    let msg = `HTTP ${status}`;
    try {
      const j = JSON.parse(text);
      if (j && (j.detail || j.title)) msg = `${j.title || "API Error"} (${status}): ${j.detail || j.code || ""}`.trim();
    } catch (_) {}
    if (status === 429) {
      const ra = Number(hdrs["retry-after"]);
      msg = `Rate limited by teyvat.me${Number.isFinite(ra) && ra > 0 ? ` — retry in ${Math.ceil(ra)}s` : ""}.`;
    }
    return new Error(msg);
  };

  if (typeof GM_xmlhttpRequest === "function") {
    return new Promise((resolve, reject) => {
      GM_xmlhttpRequest({
        method,
        url,
        headers: reqHeaders,
        timeout: 25000,
        onload: (res) => {
          const hdrs = parseHeaders(res.responseHeaders);
          if (res.status === 304) return resolve({ status: 304, data: null, headers: hdrs });
          if (res.status >= 200 && res.status < 300) {
            try {
              return resolve({ status: res.status, data: JSON.parse(res.responseText), headers: hdrs });
            } catch (e) {
              return reject(new Error("Invalid JSON response from Teyvat.me."));
            }
          }
          reject(buildError(res.status, res.responseText, hdrs));
        },
        onerror: () => reject(new Error("Network error contacting teyvat.me.")),
        ontimeout: () => reject(new Error("Request to teyvat.me timed out.")),
      });
    });
  }

  return Promise.reject(new Error("GM_xmlhttpRequest is unavailable; enable the @grant in Violentmonkey."));
};

export const fetchTmAccounts = async () => {
  const reqToken = state.tmConfig.token;
  const res = await tmRequest("/accounts?limit=50");
  if (state.tmConfig.token !== reqToken) {
    throw new Error("Teyvat.me API token changed during request.");
  }
  const raw = res.data;
  const list = Array.isArray(raw?.data)
    ? raw.data
    : Array.isArray(raw?.data?.accounts)
      ? raw.data.accounts
      : Array.isArray(raw?.accounts)
        ? raw.accounts
        : Array.isArray(raw)
          ? raw
          : [];
  state.tmConfig.accounts = list.map((a) => ({
    id: String(a.id),
    name: a.name || `Account ${a.id}`,
    uid: a.uid || "",
    server: a.server || "",
    latestSnapshotId: a.latest?.snapshotId || null,
    latestTakenAt: a.latest?.takenAt || null,
    summary: a.latest?.summary || null,
  }));
  const hasMore = Boolean(raw && raw.meta && raw.meta.nextCursor);
  if (
    state.tmConfig.accounts.length > 0 &&
    (!state.tmConfig.accountId || (!hasMore && !state.tmConfig.accounts.some((a) => a.id === String(state.tmConfig.accountId))))
  ) {
    state.tmConfig.accountId = state.tmConfig.accounts[0].id;
  }
  saveTmConfig();
  syncDbHeaderButtonState();
  return state.tmConfig.accounts;
};

// Always revalidates with If-None-Match when a snapshot for THAT account is cached (a 304 saves the download).
export const fetchTmGood = async ({ accountId = null } = {}) => {
  const reqToken = state.tmConfig.token;
  let resolvedId = accountId ? String(accountId).trim() : state.tmConfig.accountId;
  if (!resolvedId) {
    await fetchTmAccounts();
    resolvedId = state.tmConfig.accountId;
  }
  if (!resolvedId) {
    throw new Error("No Account ID configured. Open Settings > Genshin Optimizer Database Quick Sync > API.");
  }
  resolvedId = String(resolvedId);

  const cached = state.tmCache.byAccount[resolvedId];
  const hdrs = {};
  if (cached && cached.etag && cached.good) hdrs["If-None-Match"] = cached.etag;

  const res = await tmRequest(`/accounts/${encodeURIComponent(resolvedId)}/good`, { headers: hdrs });
  if (state.tmConfig.token !== reqToken) {
    throw new Error("Teyvat.me API token changed during request.");
  }
  if (res.status === 304 && cached && cached.good) {
    cached.fetchedAt = new Date().toISOString();
    saveTmCache();
    return { good: cached.good, fromCache: true, fetchedAt: cached.fetchedAt, accountId: resolvedId };
  }

  const good = res.data && res.data.data;
  if (!good || typeof good !== "object") {
    throw new Error("Teyvat.me returned an empty GOOD payload.");
  }

  const fetchedAt = new Date().toISOString();
  state.tmCache.byAccount[resolvedId] = {
    etag: res.headers.etag || "",
    fetchedAt,
    snapshotId: (good.metadata && good.metadata.snapshotId) || null,
    good,
  };
  saveTmCache();
  return { good, fromCache: false, fetchedAt, accountId: resolvedId };
};
