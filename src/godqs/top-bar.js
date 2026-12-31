import { isFallback, prefs, saveTmConfig } from './saved-settings.js';
import { fbShadow, getFbRoot } from './fallback-mode.js';
import { state } from './state.js';
import { toast } from './page-helpers.js';
import { openApiSettingsModal } from './popups.js';

/* ---------------- Title bar connected status popover ---------------- */
export const openDotPopover = (anchorEl) => {
  if (!isFallback() && prefs.showPill === false) return;
  const prev = (fbShadow && fbShadow.getElementById("gl-dot-overlay")) || document.getElementById("gl-dot-overlay");
  if (prev) { prev.remove(); return; }

  const overlay = document.createElement("div");
  overlay.id = "gl-dot-overlay";
  const card = document.createElement("div");
  card.className = "gl-dot-card";

  const hdr = document.createElement("div");
  hdr.className = "gl-dot-hdr";
  const st = document.createElement("span");
  st.className = "gl-dot-status";
  st.innerHTML = '<span class="gl-tm-dot is-ready"></span><span>Connected to teyvat.me</span>';
  const xBtn = document.createElement("button");
  xBtn.type = "button";
  xBtn.className = "gl-dot-close";
  xBtn.textContent = "×";
  xBtn.setAttribute("aria-label", "Close");
  hdr.append(st, xBtn);

  const accounts = Array.isArray(state.tmConfig.accounts) ? state.tmConfig.accounts : [];
  const lbl = document.createElement("div");
  lbl.className = "gl-dot-lbl";
  lbl.textContent = accounts.length ? `Linked accounts (${accounts.length})` : "No accounts loaded yet — tap API to load.";

  const accList = document.createElement("div");
  accList.className = "gl-dot-accs";
  accounts.forEach((a) => {
    const row = document.createElement("div");
    row.className = "gl-dot-acc";
    const main = document.createElement("div");
    main.className = "gl-dot-acc-main";
    const nm = document.createElement("span");
    nm.className = "gl-dot-acc-name";
    nm.textContent = a.name || `Account #${a.id}`;
    const sub = document.createElement("span");
    sub.className = "gl-dot-acc-sub";
    sub.textContent = [a.uid ? `UID ${a.uid}` : "", a.server || ""].filter(Boolean).join(" · ") || `ID #${a.id}`;
    main.append(nm, sub);
    row.appendChild(main);
    if (isFallback()) {
      row.style.cursor = "pointer";
      row.title = "Make active and open Settings";
      row.addEventListener("click", () => {
        state.tmConfig.accountId = String(a.id);
        saveTmConfig();
        close();
        let opened = false;
        try {
          if (window.location.hash !== "#/setting") window.location.hash = "#/setting";
          else window.scrollTo({ top: 0, behavior: "auto" });
          opened = true;
        } catch (_) {}
        toast(opened ? "Active: " + (a.name || "#" + a.id) + ". Open Database > Upload, then tap Account." : "Open Settings > Database > Upload first", 3200);
      });
    }
    if (String(a.id) === String(state.tmConfig.accountId)) {
      const badge = document.createElement("span");
      badge.className = "gl-dot-badge";
      badge.textContent = "Active";
      row.appendChild(badge);
    }
    accList.appendChild(row);
  });

  const actions = document.createElement("div");
  actions.className = "gl-dot-actions";
  const apiBtn = document.createElement("button");
  apiBtn.type = "button";
  apiBtn.textContent = "API";
  const setBtn = document.createElement("button");
  setBtn.type = "button";
  setBtn.textContent = "Settings";
  actions.append(apiBtn, setBtn);

  let closing = false;
  const close = () => {
    if (closing) return;
    closing = true;
    overlay.classList.remove("is-open");
    setTimeout(() => overlay.remove(), 170);
  };
  xBtn.addEventListener("click", close);
  overlay.addEventListener("click", (e) => { if (e.target === overlay) close(); });
  apiBtn.addEventListener("click", () => {
    close();
    openApiSettingsModal();
  });
  setBtn.addEventListener("click", () => {
    close();
    if (window.location.hash !== "#/setting") window.location.hash = "#/setting";
    else window.scrollTo({ top: 0, behavior: "auto" });
  });

  card.append(hdr, lbl);
  if (accounts.length) card.appendChild(accList);
  if (!isFallback()) card.appendChild(actions);
  overlay.appendChild(card);
  (isFallback() ? getFbRoot() : document.body).appendChild(overlay);

  // Anchor popover right next to whichever dot button opened it (top bar, top nav, bottom nav, or float)
  const margin = 10;
  const gap = 10;
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const rect = anchorEl && typeof anchorEl.getBoundingClientRect === "function"
    ? anchorEl.getBoundingClientRect()
    : null;
  const cardRect = card.getBoundingClientRect();
  const cardW = cardRect.width || Math.min(310, vw - margin * 2);
  const cardH = cardRect.height || 180;

  if (rect && rect.width > 0 && rect.height > 0) {
    const anchorMidY = rect.top + rect.height / 2;
    const openAbove = anchorMidY > vh / 2;
    card.style.setProperty("--gl-dot-y", openAbove ? "8px" : "-8px");
    card.style.transformOrigin = openAbove ? "bottom center" : "top center";
    if (openAbove) {
      const bottomPx = Math.max(margin, Math.min(vh - cardH - margin, vh - rect.top + gap));
      card.style.bottom = `${Math.round(bottomPx)}px`;
      card.style.top = "auto";
    } else {
      const topPx = Math.max(margin, Math.min(vh - cardH - margin, rect.bottom + gap));
      card.style.top = `${Math.round(topPx)}px`;
      card.style.bottom = "auto";
    }
    const idealLeft = rect.left + rect.width / 2 - cardW / 2;
    const clampedLeft = Math.max(margin, Math.min(vw - cardW - margin, idealLeft));
    card.style.left = `${Math.round(clampedLeft)}px`;
  } else {
    card.style.top = "58px";
    card.style.right = "10px";
  }

  requestAnimationFrame(() => overlay.classList.add("is-open"));
};

/* ---------------- Title bar API key indicator ---------------- */
const ensureSyncBar = () => {
  let pill = document.getElementById("gl-sync-pill");
  if (!pill) {
    pill = document.createElement("button");
    pill.id = "gl-sync-pill";
    pill.type = "button";
    pill.title = "Teyvat.me API settings";
    pill.innerHTML = '<span class="gl-sync-dot"></span><span class="gl-sync-label">teyvat.me</span>';
    pill.style.padding = "6px";
    pill.addEventListener("click", (e) => {
      e.stopPropagation();
      if (!state.tmConfig.token) {
        openApiSettingsModal();
        return;
      }
      openDotPopover(pill);
    });
  }
  if (!pill.querySelector(".gl-sync-label")) {
    const lbl = document.createElement("span");
    lbl.className = "gl-sync-label";
    lbl.textContent = "teyvat.me";
    pill.appendChild(lbl);
  } else {
    const lbl = pill.querySelector(".gl-sync-label");
    if (lbl && lbl.textContent !== "teyvat.me") lbl.textContent = "teyvat.me";
  }

  const isDesktop = window.innerWidth >= 769;
  if (isDesktop) {
    // Left cluster: sit right after the last navigation icon, before the Settings / Database cluster.
    const isRightSide = (el) => /setting/i.test(el.getAttribute("href") || "") || /database/i.test(el.textContent || "");
    const scope = document.querySelector("header.MuiAppBar-root, .MuiAppBar-root") || document;
    const tabEls = Array.from(scope.querySelectorAll('a[href^="#/"], [role="tab"]')).filter((el) => {
      if (el === pill || pill.contains(el) || isRightSide(el)) return false;
      if (el.closest("#gl-nav, #gl-help-card, #gl-tm-backdrop, #gl-dot-overlay")) return false;
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && r.top >= -4 && r.top < 96;
    });
    const lastTab = tabEls[tabEls.length - 1];
    if (!lastTab) {
      // Header not rendered yet: keep the pill hidden instead of leaving it stranded; the next pass retries.
      pill.style.setProperty("display", "none", "important");
      return null;
    }
    const tabsRoot = lastTab.closest(".MuiTabs-root");
    const lr = lastTab.getBoundingClientRect();
    let flowAnchor = lastTab;
    if (tabsRoot) {
      const holdsRightSide = Array.from(tabsRoot.querySelectorAll("a, button, [role='tab']")).some(isRightSide);
      const tr = tabsRoot.getBoundingClientRect();
      // Only sit in normal flow when the Tabs shrink-wrap their icons and hold nothing from the right cluster.
      flowAnchor = !holdsRightSide && tr.right - lr.right < 48 ? tabsRoot : null;
    }
    ["display", "position", "top", "left", "right", "z-index", "transform", "margin"].forEach((k) => pill.style.removeProperty(k));
    if (flowAnchor) {
      if (flowAnchor.nextElementSibling !== pill) flowAnchor.insertAdjacentElement("afterend", pill);
      return pill;
    }

    // Overlay mode. Never insert into a MUI Tabs list: MUI finds the selected tab by child index,
    // so an extra child moves the blue underline onto the wrong tab (e.g. under the pill instead of Database).
    const host = scope === document ? document.body : scope;
    if (pill.parentElement !== host) host.appendChild(pill);
    const rightLefts = Array.from(scope.querySelectorAll("a, button, [role='tab']"))
      .filter((el) => el !== pill && isRightSide(el))
      .map((el) => el.getBoundingClientRect())
      .filter((r) => r.width > 0 && r.height > 0 && r.top >= -4 && r.top < 96)
      .map((r) => r.left);
    const rightEdge = rightLefts.length ? Math.min(...rightLefts) : window.innerWidth;
    const pw = pill.offsetWidth || 110;
    const ph = pill.offsetHeight || 28;
    if (rightEdge - lr.right < pw + 16) {
      // Not enough free space between the tabs and the right cluster: hide instead of overlapping.
      pill.style.setProperty("display", "none", "important");
      return null;
    }
    pill.style.setProperty("position", "absolute", "important");
    const op = pill.offsetParent;
    const plain = !op || op === document.body || op === document.documentElement;
    const base = plain ? { left: -window.scrollX, top: -window.scrollY } : op.getBoundingClientRect();
    const left = lr.right - base.left + (plain ? 0 : op.scrollLeft) + 8;
    const top = lr.top - base.top + (plain ? 0 : op.scrollTop) + (lr.height - ph) / 2;
    pill.style.setProperty("left", `${Math.round(left)}px`, "important");
    pill.style.setProperty("top", `${Math.round(top)}px`, "important");
    pill.style.setProperty("right", "auto", "important");
    pill.style.setProperty("margin", "0", "important");
    pill.style.setProperty("z-index", "3", "important");
    return pill;
  }

  // Mobile: always place inline immediately to the left of the hamburger menu button
  pill.style.removeProperty("display");
  pill.style.removeProperty("position");
  pill.style.removeProperty("top");
  pill.style.removeProperty("left");
  pill.style.removeProperty("right");
  pill.style.removeProperty("z-index");
  pill.style.removeProperty("transform");
  pill.style.removeProperty("margin");
  const toolbar = document.querySelector("header .MuiToolbar-root, .MuiAppBar-root .MuiToolbar-root, header.MuiAppBar-root, header");
  if (!toolbar) return null;
  const menuBtn = Array.from(toolbar.querySelectorAll("button")).find((b) => {
    if (b === pill) return false;
    const lbl = (b.getAttribute("aria-label") || "").toLowerCase();
    return lbl.includes("menu") || lbl.includes("drawer");
  }) || Array.from(toolbar.querySelectorAll("button")).filter((b) => b !== pill).pop();
  if (menuBtn && menuBtn.parentElement) {
    if (pill.parentElement !== menuBtn.parentElement || pill.nextElementSibling !== menuBtn) {
      menuBtn.parentElement.insertBefore(pill, menuBtn);
    }
  } else if (pill.parentElement !== toolbar) {
    toolbar.appendChild(pill);
  }
  return pill;
};

export const refreshSyncBar = () => {
  if (isFallback() || prefs.showPill === false) {
    const old = document.getElementById("gl-sync-pill");
    if (old) old.remove();
    const dotOv = document.getElementById("gl-dot-overlay");
    if (dotOv) dotOv.remove();
    const fbDotOv = fbShadow && fbShadow.getElementById("gl-dot-overlay");
    if (fbDotOv) fbDotOv.remove();
    return;
  }
  const noKey = !state.tmConfig.token;
  const tip = noKey ? "Teyvat.me API key not saved (tap to configure)" : "Teyvat.me API key saved (tap to manage)";
  const pill = ensureSyncBar();
  if (pill) {
    pill.classList.add("is-visible");
    pill.classList.toggle("is-warn", noKey);
    pill.title = tip;
    const lbl = pill.querySelector(".gl-sync-label");
    if (lbl) lbl.textContent = "teyvat.me";
  }
  const navSt = document.querySelector('#gl-nav .gl-nav-item[data-nav-id="status"]');
  if (navSt) {
    navSt.classList.toggle("is-warn", noKey);
    navSt.title = tip;
  }
};
