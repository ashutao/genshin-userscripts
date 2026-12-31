import { buildFallbackRow, fbShadow, getFbRoot } from './fallback-mode.js';
import { TM_CACHE_KEY, TM_KEY, clearStore, commitTmCreds, isFallback, saveTmCache, saveTmConfig } from './saved-settings.js';
import { state } from './state.js';
import { fetchTmAccounts, fetchTmGood } from './teyvat-connection.js';
import { syncDbHeaderButtonState } from './settings-page.js';
import { toast } from './page-helpers.js';
import { extractTeamsFromPayload, findImportTeamBtn, importTeamsSequentially } from './team-conversion.js';

/* ---------------- generic modal builder ---------------- */
const closeExistingModal = () => {
  const prev = document.getElementById("gl-tm-backdrop");
  if (prev) prev.remove();
  const prevFb = fbShadow && fbShadow.getElementById("gl-tm-backdrop");
  if (prevFb) prevFb.remove();
};

export const openModal = ({ title, bodyNodes = [], footerNodes = [] }) => {
  closeExistingModal();
  const backdrop = document.createElement("div");
  backdrop.id = "gl-tm-backdrop";
  backdrop.className = "gl-tm-backdrop";

  const modal = document.createElement("div");
  modal.className = "gl-tm-modal";

  const hdr = document.createElement("div");
  hdr.className = "gl-tm-modal-hdr";
  const h = document.createElement("h3");
  h.className = "gl-tm-modal-title";
  h.textContent = title;
  const closeBtn = document.createElement("button");
  closeBtn.type = "button";
  closeBtn.className = "gl-tm-close";
  closeBtn.setAttribute("aria-label", "Close");
  closeBtn.textContent = "×";
  closeBtn.addEventListener("click", () => backdrop.remove());
  hdr.append(h, closeBtn);

  const body = document.createElement("div");
  body.className = "gl-tm-modal-body";
  bodyNodes.forEach((n) => body.appendChild(n));

  const ftr = document.createElement("div");
  ftr.className = "gl-tm-modal-ftr";
  footerNodes.forEach((n) => ftr.appendChild(n));

  modal.append(hdr, body, ftr);
  backdrop.appendChild(modal);
  backdrop.addEventListener("click", (e) => {
    if (e.target === backdrop) backdrop.remove();
  });

  // Mount inside the topmost open MUI modal (if any) so its focus trap doesn't steal focus from our inputs.
  const host = isFallback()
    ? getFbRoot()
    : Array.from(document.querySelectorAll(".MuiModal-root"))
        .filter((el) => !el.matches(".MuiPopover-root, .MuiMenu-root, .MuiPopper-root") && el.getAttribute("aria-hidden") !== "true")
        .pop() || document.body || document.documentElement;
  host.appendChild(backdrop);
  return { backdrop, modal, body, ftr, close: () => backdrop.remove() };
};

/* ---------------- 1) API Settings Modal (Settings > Database) ---------------- */
let apiTestSeq = 0;

export const openApiSettingsModal = () => {
  const tokenField = document.createElement("div");
  tokenField.className = "gl-tm-field";
  const tokenLabel = document.createElement("label");
  tokenLabel.className = "gl-tm-label";
  tokenLabel.textContent = "Teyvat.me API Token (stored in Violentmonkey only)";
  const tokenRow = document.createElement("div");
  tokenRow.className = "gl-tm-row";
  const tokenInput = document.createElement("input");
  tokenInput.type = "password";
  tokenInput.className = "gl-tm-input";
  tokenInput.style.flex = "1 1 200px";
  tokenInput.placeholder = "gdt_pat_...";
  tokenInput.value = state.tmConfig.token;
  const toggleVis = document.createElement("button");
  toggleVis.type = "button";
  toggleVis.className = "gl-tm-btn is-ghost";
  toggleVis.textContent = "Show";
  toggleVis.addEventListener("click", () => {
    const isPw = tokenInput.type === "password";
    tokenInput.type = isPw ? "text" : "password";
    toggleVis.textContent = isPw ? "Hide" : "Show";
  });
  tokenRow.append(tokenInput, toggleVis);
  tokenField.append(tokenLabel, tokenRow);

  const acctField = document.createElement("div");
  acctField.className = "gl-tm-field";
  const acctLabel = document.createElement("label");
  acctLabel.className = "gl-tm-label";
  acctLabel.textContent = "Account ID (e.g. 30)";
  const acctSelect = document.createElement("select");
  acctSelect.className = "gl-tm-select";
  const acctInput = document.createElement("input");
  acctInput.type = "text";
  acctInput.className = "gl-tm-input";
  acctInput.placeholder = "Account ID (auto-filled when you load accounts)";
  acctInput.value = state.tmConfig.accountId;

  const populateAccountSelect = (list) => {
    acctSelect.innerHTML = "";
    const optBlank = document.createElement("option");
    optBlank.value = "";
    optBlank.textContent = list.length ? "— Select account —" : "— Click 'Test & Load Accounts' —";
    acctSelect.appendChild(optBlank);
    list.forEach((a) => {
      const opt = document.createElement("option");
      opt.value = a.id;
      const meta = [a.name, a.uid ? `UID ${a.uid}` : "", a.server].filter(Boolean).join(" · ");
      opt.textContent = `#${a.id} — ${meta}`;
      if (a.id === acctInput.value) opt.selected = true;
      acctSelect.appendChild(opt);
    });
  };
  populateAccountSelect(state.tmConfig.accounts);
  acctSelect.addEventListener("change", () => {
    if (acctSelect.value) acctInput.value = acctSelect.value;
  });
  acctField.append(acctLabel, acctSelect, acctInput);

  const status = document.createElement("div");
  status.className = "gl-tm-status";
  status.textContent = state.tmConfig.token
    ? `Saved token present. Account ID: ${state.tmConfig.accountId || "not set"}.`
    : "No API token saved. Create one at teyvat.me → Settings → API tokens.";

  const note = document.createElement("p");
  note.className = "gl-tm-note";
  note.textContent = "Your token is saved locally via GM_setValue and never embedded in this script. Teyvat.me limits (free): 20 req/min overall, 6 req/min for GOOD snapshots (supporters get 3×); 304 replies still count toward the overall limit, and Teyvat.me asks for no polling faster than every 5 minutes.";

  const testBtn = document.createElement("button");
  testBtn.type = "button";
  testBtn.className = "gl-tm-btn";
  testBtn.textContent = "Test & Load Accounts";
  testBtn.addEventListener("click", async () => {
    const seq = ++apiTestSeq;
    const prevCfg = JSON.parse(JSON.stringify(state.tmConfig));
    const prevCache = state.tmCache;
    commitTmCreds(tokenInput.value.trim(), acctInput.value.trim());
    testBtn.disabled = clearBtn.disabled = saveBtn.disabled = true;
    status.className = "gl-tm-status";
    status.textContent = "Contacting teyvat.me/api/v1/accounts...";
    try {
      const list = await fetchTmAccounts();
      if (seq !== apiTestSeq) return;
      populateAccountSelect(list);
      acctInput.value = state.tmConfig.accountId || "";
      acctSelect.value = acctInput.value;
      status.className = "gl-tm-status is-ok";
      status.textContent = `Connected! Found ${list.length} account(s). Selected #${acctInput.value || "?"}.`;
    } catch (err) {
      if (seq !== apiTestSeq) return;
      // a failed test must not wipe the previously saved token, accounts and cached snapshots
      state.tmConfig = prevCfg;
      state.tmCache = prevCache;
      saveTmConfig();
      saveTmCache();
      syncDbHeaderButtonState();
      status.className = "gl-tm-status is-err";
      status.textContent = err.message || String(err);
    } finally {
      testBtn.disabled = clearBtn.disabled = saveBtn.disabled = false;
    }
  });

  const clearBtn = document.createElement("button");
  clearBtn.type = "button";
  clearBtn.className = "gl-tm-btn is-danger";
  clearBtn.textContent = "Clear Saved";
  clearBtn.addEventListener("click", () => {
    apiTestSeq++;
    state.tmConfig = { token: "", accountId: "", accounts: [], dbAccounts: {} };
    state.tmCache = { byAccount: {} };
    clearStore(TM_KEY);
    clearStore(TM_CACHE_KEY);
    tokenInput.value = "";
    acctInput.value = "";
    populateAccountSelect([]);
    syncDbHeaderButtonState();
    status.className = "gl-tm-status is-warn";
    status.textContent = "Cleared saved API token, account ID, and cached snapshot.";
  });

  const saveBtn = document.createElement("button");
  saveBtn.type = "button";
  saveBtn.className = "gl-tm-btn is-primary";
  saveBtn.textContent = "Save";

  const m = openModal({
    title: "Teyvat.me API Settings",
    bodyNodes: [tokenField, acctField, testBtn, status, note, buildFallbackRow()],
    footerNodes: [clearBtn, saveBtn],
  });

  saveBtn.addEventListener("click", () => {
    apiTestSeq++;
    commitTmCreds(tokenInput.value.trim(), acctInput.value.trim());
    syncDbHeaderButtonState();
    toast("Teyvat.me API settings saved");
    m.close();
  });
};

/* ---------------- 3) Teams Sync Modal ---------------- */
export const openTeamsSyncModal = async () => {
  const status = document.createElement("div");
  status.className = "gl-tm-status";
  status.textContent = "Checking Teyvat.me snapshot for teams...";

  const toolbar = document.createElement("div");
  toolbar.className = "gl-tm-row";
  const selectAllBtn = document.createElement("button");
  selectAllBtn.type = "button";
  selectAllBtn.className = "gl-tm-btn is-ghost";
  selectAllBtn.textContent = "Select All";
  const deselectAllBtn = document.createElement("button");
  deselectAllBtn.type = "button";
  deselectAllBtn.className = "gl-tm-btn is-ghost";
  deselectAllBtn.textContent = "Deselect All";
  const refreshBtn = document.createElement("button");
  refreshBtn.type = "button";
  refreshBtn.className = "gl-tm-btn";
  refreshBtn.textContent = "Refresh API";
  toolbar.append(selectAllBtn, deselectAllBtn, refreshBtn);

  const listEl = document.createElement("div");
  listEl.className = "gl-tm-teams-list";

  const importBtn = document.createElement("button");
  importBtn.type = "button";
  importBtn.className = "gl-tm-btn is-primary";
  importBtn.textContent = "Import Selected (0)";
  importBtn.disabled = true;

  const m = openModal({
    title: "Sync Teams from Teyvat.me",
    bodyNodes: [status, toolbar, listEl],
    footerNodes: [importBtn],
  });

  let currentTeams = [];
  const getSelected = () =>
    Array.from(listEl.querySelectorAll('input[type="checkbox"]:checked'))
      .map((cb) => currentTeams[Number(cb.dataset.idx)])
      .filter(Boolean);

  const updateCount = () => {
    const n = getSelected().length;
    importBtn.textContent = `Import Selected (${n})`;
    importBtn.disabled = n === 0;
  };

  const renderTeams = (teams, sourceNote) => {
    currentTeams = teams;
    listEl.innerHTML = "";
    const nSkip = (teams.skipped && teams.skipped.length) || 0;
    const skipNote = nSkip ? ` ${nSkip} team(s) skipped: a bare "Traveler" has no element in your snapshot.` : "";
    if (teams.length === 0) {
      status.className = "gl-tm-status is-warn";
      status.textContent =
        (sourceNote ||
        "No teams were found at gi_wardrobe.teams in your snapshot. Click 'Refresh API' to reload.") + skipNote;
      updateCount();
      return;
    }
    status.className = "gl-tm-status is-ok";
    status.textContent = `Found ${teams.length} team(s)${sourceNote ? ` (${sourceNote})` : ""}. Select the teams to import into GO:${skipNote}`;
    teams.forEach((team, idx) => {
      const card = document.createElement("label");
      card.className = "gl-tm-team-card";
      const cb = document.createElement("input");
      cb.type = "checkbox";
      cb.checked = true;
      cb.dataset.idx = String(idx);
      cb.addEventListener("change", updateCount);
      const info = document.createElement("div");
      info.className = "gl-tm-team-info";
      const name = document.createElement("div");
      name.className = "gl-tm-team-name";
      name.textContent = `${idx + 1}. ${team.name}` + (team.inUse ? "  [In use]" : "");
      const chars = document.createElement("div");
      chars.className = "gl-tm-team-chars";
      team.characters.forEach((ck) => {
        const pill = document.createElement("span");
        pill.className = "gl-tm-char-pill";
        pill.textContent = String(ck).replace(/([a-z])([A-Z])/g, "$1 $2");
        chars.appendChild(pill);
      });
      info.append(name, chars);
      card.append(cb, info);
      listEl.appendChild(card);
    });
    updateCount();
  };

  const loadFromApi = async () => {
    refreshBtn.disabled = true;
    status.className = "gl-tm-status";
    status.textContent = "Fetching fresh snapshot from teyvat.me...";
    try {
      const { good, fromCache } = await fetchTmGood();
      if (!m.backdrop.isConnected) return;
      const teams = extractTeamsFromPayload(good);
      renderTeams(
        teams,
        teams.length > 0 ? (fromCache ? "unchanged since last fetch" : "live snapshot") : ""
      );
    } catch (err) {
      if (!m.backdrop.isConnected) return;
      status.className = "gl-tm-status is-err";
      status.textContent = err.message || String(err);
    } finally {
      refreshBtn.disabled = false;
    }
  };

  selectAllBtn.addEventListener("click", () => {
    listEl.querySelectorAll('input[type="checkbox"]').forEach((cb) => (cb.checked = true));
    updateCount();
  });
  deselectAllBtn.addEventListener("click", () => {
    listEl.querySelectorAll('input[type="checkbox"]').forEach((cb) => (cb.checked = false));
    updateCount();
  });
  refreshBtn.addEventListener("click", () => loadFromApi());

  importBtn.addEventListener("click", async () => {
    const selected = getSelected();
    if (selected.length === 0) return;
    if (!findImportTeamBtn()) {
      toast("Open the Teams page first, then tap Sync Teams", 3200);
      return;
    }
    m.close();
    try {
      const count = await importTeamsSequentially(selected, (msg) => toast(msg, 2200));
      toast(`Imported ${count} team(s) into GO!`, 2600);
    } catch (err) {
      toast(`${err.message || "Team import failed"}${err.imported ? ` (${err.imported} imported before that)` : ""}`, 4000);
    }
  });

  const cachedEntry = state.tmCache.byAccount[String(state.tmConfig.accountId || "")];
  if (cachedEntry && cachedEntry.good) {
    const cachedTeams = extractTeamsFromPayload(cachedEntry.good);
    renderTeams(
      cachedTeams,
      cachedTeams.length > 0 ? "local cache — click Refresh API to update" : ""
    );
  } else if (state.tmConfig.token) {
    status.className = "gl-tm-status";
    status.textContent = "No cached snapshot yet. Click 'Refresh API' to fetch your teams from teyvat.me.";
  } else {
    status.className = "gl-tm-status is-warn";
    status.textContent = "No API token saved yet. Configure it in Settings > Genshin Optimizer Database Quick Sync > API.";
  }
};
