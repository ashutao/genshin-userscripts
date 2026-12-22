import { closeMuiModal, setReactTextareaValue, waitFor } from './page-helpers.js';

/* ---------------- Teams extraction & conversion ---------------- */
const resolveTravelerKey = (payload) => {
  const chars = Array.isArray(payload?.characters) ? payload.characters : [];
  const travelers = chars.filter(
    (c) => c && typeof c.key === "string" && /^Traveler[A-Z][a-z]+$/.test(c.key)
  );
  if (travelers.length === 0) return null;
  // Prefer highest-level Traveler entry when multiple exist
  travelers.sort((a, b) => (Number(b.level) || 0) - (Number(a.level) || 0));
  return travelers[0].key;
};

const normalizeCharKey = (entry, travelerKey = null) => {
  if (!entry) return null;
  let key = null;
  if (typeof entry === "string") key = entry;
  else if (typeof entry === "object") {
    key = entry.key || entry.characterKey || entry.charKey || null;
    // `name` may be a display name; only accept it when it already looks like a GOOD key.
    if (!key && typeof entry.name === "string" && /^[A-Z][A-Za-z]+$/.test(entry.name.trim())) key = entry.name;
  }
  if (!key) return null;
  const trimmed = String(key).trim();
  if (trimmed.toLowerCase() === "traveler") return travelerKey || "Traveler";
  return trimmed;
};

export const extractTeamsFromPayload = (payload) => {
  if (!payload || typeof payload !== "object") return [];
  if (payload.data && typeof payload.data === "object" && !payload.gi_wardrobe) {
    return extractTeamsFromPayload(payload.data);
  }

  const travelerKey = resolveTravelerKey(payload);
  const out = [];
  const skipped = [];
  const currentTeamKey =
    payload.gi_wardrobe && payload.gi_wardrobe.currentTeam !== undefined
      ? String(payload.gi_wardrobe.currentTeam)
      : null;

  // Exact Teyvat.me GOOD v3 path: payload.gi_wardrobe.teams = { "1": { name, characters: [...] }, ... }
  const pushFromObjectMap = (obj, activeKey = null) => {
    if (!obj || typeof obj !== "object" || Array.isArray(obj)) return;
    const keys = Object.keys(obj).sort((a, b) => {
      const na = Number(a);
      const nb = Number(b);
      if (!Number.isNaN(na) && !Number.isNaN(nb)) return na - nb;
      return a.localeCompare(b);
    });
    keys.forEach((slotKey, idx) => {
      const raw = obj[slotKey];
      if (!raw || typeof raw !== "object") return;
      const rawChars = raw.characters || raw.members || raw.slots || raw.loadoutData || [];
      const chars = Array.isArray(rawChars)
        ? rawChars.map((entry) => normalizeCharKey(entry, travelerKey)).filter(Boolean).slice(0, 4)
        : [];
      if (chars.length === 0) return;
      const name = String(raw.name || raw.title || raw.label || `Team ${slotKey || idx + 1}`).trim();
      if (chars.includes("Traveler")) { skipped.push(name); return; }
      out.push({
        slot: slotKey,
        name,
        description: raw.description ? String(raw.description) : "Imported from Teyvat.me",
        characters: chars,
        inUse: activeKey !== null && String(slotKey) === String(activeKey),
      });
    });
  };

  const pushFromArray = (arr) => {
    if (!Array.isArray(arr)) return;
    arr.forEach((raw, idx) => {
      if (!raw || typeof raw !== "object") return;
      const rawChars = raw.characters || raw.members || raw.slots || raw.loadoutData || raw.team || [];
      const chars = Array.isArray(rawChars)
        ? rawChars.map((entry) => normalizeCharKey(entry, travelerKey)).filter(Boolean).slice(0, 4)
        : [];
      if (chars.length === 0) return;
      const arrName = String(raw.name || raw.title || raw.label || `Team ${idx + 1}`).trim();
      if (chars.includes("Traveler")) { skipped.push(arrName); return; }
      out.push({
        slot: String(idx + 1),
        name: arrName,
        description: raw.description ? String(raw.description) : "Imported from Teyvat.me",
        characters: chars,
        inUse: false,
      });
    });
  };

  if (payload.gi_wardrobe && payload.gi_wardrobe.teams) {
    const wt = payload.gi_wardrobe.teams;
    if (Array.isArray(wt)) pushFromArray(wt);
    else pushFromObjectMap(wt, currentTeamKey);
  }

  if (out.length === 0) {
    [payload.gi_teams, payload.teams, payload.gi_parties, payload.parties].forEach((cand) => {
      if (!cand) return;
      if (Array.isArray(cand)) pushFromArray(cand);
      else if (typeof cand === "object") pushFromObjectMap(cand, null);
    });
  }

  if (out.length === 0 && Array.isArray(payload)) {
    pushFromArray(payload);
  }

  out.skipped = skipped;
  return out;
};

const toGoTeamExport = (team) => ({
  format: "GO",
  dbVersion: 24,
  version: 1,
  name: team.name,
  description: team.description || "Imported from Teyvat.me",
  loadoutData: team.characters.map((key) => ({
    key,
    name: key,
    description: "",
    buildType: "equipped",
  })),
});

export const findImportTeamBtn = () =>
  Array.from(document.querySelectorAll("button")).find((b) => (b.textContent || "").trim().toLowerCase().includes("import team"));

export const importTeamsSequentially = async (teams, onStatus) => {
  let imported = 0;
  let lastDialog = null;
  try {
    for (let i = 0; i < teams.length; i++) {
      const team = teams[i];
      onStatus(`Importing ${i + 1}/${teams.length}: ${team.name}...`, "info");

      const importBtn = findImportTeamBtn();
      if (!importBtn) throw new Error('Could not find the "Import Team" button. Open the Teams page first.');
      importBtn.click();

      const dialog = await waitFor(() =>
        Array.from(document.querySelectorAll(".MuiDialog-root, .MuiModal-root")).find(
          (el) =>
            el !== lastDialog &&
            el.isConnected &&
            !el.closest("#gl-tm-backdrop") &&
            el.getAttribute("aria-hidden") !== "true" &&
            el.querySelector("textarea")
        )
      );
      const ta = dialog && dialog.querySelector("textarea");
      if (!ta) throw new Error("Could not find the Import Team JSON textarea in the GO dialog.");

      setReactTextareaValue(ta, JSON.stringify(toGoTeamExport(team)));

      const confirmBtn = await waitFor(
        () =>
          Array.from(dialog.querySelectorAll("button")).find((b) => {
            const txt = (b.textContent || "").trim().toLowerCase();
            return (txt === "import" || txt === "import team") && !b.disabled;
          }),
        1500
      );
      if (!confirmBtn) {
        closeMuiModal(dialog);
        throw new Error(`GO rejected "${team.name}" (Import stayed disabled).`);
      }

      confirmBtn.click();
      const closed = await waitFor(() => !dialog.isConnected, 3000);
      if (!closed) {
        closeMuiModal(dialog);
        throw new Error(`GO did not accept "${team.name}" (dialog stayed open).`);
      }
      lastDialog = dialog;
      imported++;
    }
  } catch (e) {
    e.imported = imported;
    throw e;
  }
  return imported;
};
