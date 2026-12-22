import { state } from './state.js';
import { DEFAULT_NAV_ORDER, prefs, savePrefs } from './saved-settings.js';
import { refreshSyncBar } from './top-bar.js';
import { getRoute, toast } from './page-helpers.js';
import { openApiSettingsModal } from './popups.js';
import { NAV_ITEMS, applyNavVisibility, getNavHidden, getNavOrder, reorderNavButtons } from './bottom-nav-bar.js';
import { applyPrefs } from './apply-settings.js';
import { schedule } from './page-updates.js';

/* ---------------- DOM injection hooks ---------------- */
const syncHelpCardState = () => {
  const card = document.getElementById("gl-help-card");
  if (!card) return;
  const ready = Boolean(state.tmConfig.token);
  card.querySelectorAll(".gl-tm-dot").forEach((d) => d.classList.toggle("is-ready", ready));
  card.querySelectorAll("input.gl-ctrl-sw[data-gl-pref]").forEach((sw) => {
    const k = sw.dataset.glPref;
    if (k in prefs) sw.checked = Boolean(prefs[k]);
  });
};

export const syncDbHeaderButtonState = () => {
  try { refreshSyncBar(); } catch (_) {}
  syncHelpCardState();
  const teamsDot = document.querySelector("#gl-tm-teams-btn .gl-tm-dot");
  if (teamsDot) teamsDot.classList.toggle("is-ready", Boolean(state.tmConfig.token));
  const el = document.getElementById("gl-tm-db-status");
  if (!el) return;
  const ready = Boolean(state.tmConfig.token);
  el.classList.toggle("is-ready", ready);
  const dot = el.querySelector(".gl-tm-dot");
  if (dot) dot.classList.toggle("is-ready", ready);
  const lbl = el.querySelector(".gl-tm-db-text");
  const want = ready ? "Teyvat.me" : "Not Connected";
  if (lbl && lbl.textContent !== want) lbl.textContent = want;
};

// 1) Settings > Database header bar + unified mobile Settings layout polish
export const tagS = (el, v) => {
  if (el && el.getAttribute("data-gl-s") !== v) el.setAttribute("data-gl-s", v);
};

export const enhanceSettingsMobileUI = () => {
  if (getRoute() !== "settings") return;
  const rootEl = document.getElementById("root");
  if (!rootEl) return;

  // 1) Top Settings Language + Let it snow row (side-by-side 2 columns)
  rootEl.querySelectorAll("button").forEach((btn) => {
    const txt = (btn.textContent || "").toLowerCase();
    if (!txt.includes("let it snow")) return;
    let row = btn.parentElement;
    for (let i = 0; i < 4 && row && row !== rootEl; i++) {
      const rTxt = (row.textContent || "").toLowerCase();
      if (rTxt.includes("language") && row.children.length === 2) {
        tagS(row, "lang-row");
        break;
      }
      row = row.parentElement;
    }
  });

  // Keep collapsible toggles for Silly Optimizer & Storage Usage
  const makeCardCollapsible = (card, key, matchWord) => {
    if (!card) return;
    if (card.getAttribute("data-gl-c-init") === "1") {
      if (typeof card._glApply === "function") card._glApply();
      return;
    }
    const mw = matchWord.toLowerCase();
    const directChildren = Array.from(card.children).filter(
      (ch) => ch.nodeType === 1 && ch.tagName !== "SCRIPT" && ch.tagName !== "STYLE"
    );
    let head = directChildren.find((ch) => {
      const ct = (ch.textContent || "").trim().toLowerCase();
      return ct.includes(mw) && ct.length < 48;
    });
    if (!head) head = card.querySelector(".MuiCardHeader-root");
    if (!head) return;
    const fullText = (card.textContent || "").toLowerCase();
    if (fullText.includes("let it snow") || fullText.includes("clipboard")) return;

    card.setAttribute("data-gl-c-init", "1");
    head.setAttribute("data-gl-s-head", "1");
    if (!head.querySelector(".gl-s-caret")) {
      const caret = document.createElement("span");
      caret.className = "gl-s-caret";
      caret.textContent = "▼";
      head.appendChild(caret);
    }

    const getBodyEls = () => {
      const all = Array.from(card.children);
      const idx = all.indexOf(head);
      return idx >= 0 ? all.slice(idx + 1) : [];
    };

    if (!prefs.collapsed) prefs.collapsed = {};
    const applyState = (isCollapsed) => {
      card.setAttribute("data-gl-s-collapsed", isCollapsed ? "1" : "0");
      const v = isCollapsed ? "none" : "";
      getBodyEls().forEach((el) => {
        if (el.style.display !== v) el.style.display = v;
      });
    };
    card._glApply = () => applyState(Boolean(prefs.collapsed[key]));
    applyState(Boolean(prefs.collapsed[key]));
    head.addEventListener("click", (e) => {
      if (e.target.closest("button, a, input")) return;
      prefs.collapsed[key] = !prefs.collapsed[key];
      savePrefs();
      applyState(prefs.collapsed[key]);
    });
  };

  const allCards = Array.from(rootEl.querySelectorAll(".MuiCard-root, .MuiPaper-root"));
  const findInnermost = (pred) =>
    allCards.filter(pred).find((c) => !allCards.some((o) => o !== c && c.contains(o) && pred(o)));

  const sillyCard = findInnermost((c) => {
    const tx = (c.textContent || "").toLowerCase();
    return tx.includes("silly optimizer") && tx.includes("discord") && !tx.includes("storage usage") && !tx.includes("let it snow");
  });
  if (sillyCard) makeCardCollapsible(sillyCard, "silly", "Silly Optimizer");

  const storageCard = findInnermost((c) => {
    const tx = (c.textContent || "").toLowerCase();
    return tx.includes("storage usage") && tx.includes("5 mb") && !tx.includes("silly optimizer") && !tx.includes("clipboard");
  });
  if (storageCard) makeCardCollapsible(storageCard, "storage", "Storage Usage");

  // Place collapsible Help card RIGHT BELOW the "Settings" header line (directly above Language / Let it snow!)
  const ensureHelpBelowSettings = () => {
    if (document.getElementById("gl-help-card")) { syncHelpCardState(); return; }

    // Locate the "Language:" button/row inside Settings card body
    const langBtn = Array.from(rootEl.querySelectorAll("button")).find(
      (b) => (b.textContent || "").toLowerCase().includes("language:")
    );
    let langRow = langBtn ? langBtn.parentElement : null;
    while (langRow && langRow !== rootEl && !(langRow.textContent || "").toLowerCase().includes("let it snow")) {
      langRow = langRow.parentElement;
    }
    if (!langRow || langRow === rootEl || !langRow.parentNode) return;

    const card = document.createElement("div");
    card.id = "gl-help-card";
    if (!prefs.collapsed) prefs.collapsed = {};
    if (prefs.collapsed.help !== false) card.classList.add("is-collapsed");

    const head = document.createElement("div");
    head.id = "gl-help-head";
    head.innerHTML = '<span id="gl-help-head-title">Genshin Optimizer Database Quick Sync</span><span class="gl-s-caret">▼</span>';
    head.addEventListener("click", () => {
      const isC = card.classList.toggle("is-collapsed");
      prefs.collapsed.help = isC;
      savePrefs();
    });

    const body = document.createElement("div");
    body.id = "gl-help-body";

    // Compact quick-action row (matches Violentmonkey menu commands)
    const actions = document.createElement("div");
    actions.className = "gl-ctrl-actions";

    const apiBtn = document.createElement("button");
    apiBtn.type = "button";
    apiBtn.className = "gl-tm-btn";
    apiBtn.innerHTML = '<span class="gl-tm-dot ' + (state.tmConfig.token ? "is-ready" : "") + '"></span><span>API</span>';
    apiBtn.title = "Teyvat.me API settings";
    apiBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      openApiSettingsModal();
    });

    actions.append(apiBtn);

    // Compact toggle switches (all Violentmonkey mobile toggles in one place)
    const toggles = document.createElement("div");
    toggles.className = "gl-ctrl-toggles";
    const toggleDefs = [
      ["updatedUi", "Updated UI", "Mobile only. Restyles the character and team page tabs and hides the large character picture. Off restores GO's original look on those pages. The settings page and Sync Teams are not affected."],
      ["showPill", "Title bar status pill", "Shows the teyvat.me status indicator in GO's top bar and bottom nav bar (mobile and desktop). Turn off to remove status indicator access outside fallback mode."],
      ["nav", "Bottom nav bar", "Shows the floating nav bar for quick page switching."],
      ["autoHideNav", "Hide nav on scroll", "Slides the nav bar away while you scroll down and brings it back when you scroll up."],
      ["hideTopBar", "Hide top title bar", "Hides GO's top title bar to free up screen space; the nav bar takes over navigation."],
      ["noKeyboard", "Block keyboard popup", "Stops the on-screen keyboard from opening on its own; it only opens when you tap a field yourself."],
    ];
    const MOBILE_ONLY_PREFS = new Set(["nav", "autoHideNav", "hideTopBar", "updatedUi"]);
    let navRow = null;
    // Nav is forced on while the title bar is hidden, so its own toggle would do nothing.
    const syncNavRow = () => {
      if (navRow) navRow.style.setProperty("display", prefs.hideTopBar ? "none" : "", "important");
    };
    toggleDefs.forEach(([key, label, desc]) => {
      const row = document.createElement("label");
      row.className = "gl-ctrl-row";
      if (MOBILE_ONLY_PREFS.has(key)) row.setAttribute("data-gl-mobile-only", "1");
      const txt = document.createElement("span");
      txt.textContent = label;
      const info = document.createElement("span");
      info.className = "gl-ctrl-info";
      info.textContent = "i";
      info.setAttribute("role", "button");
      info.setAttribute("tabindex", "0");
      info.setAttribute("aria-label", "About " + label);
      info.title = desc;
      const tip = document.createElement("div");
      tip.className = "gl-ctrl-tip";
      tip.textContent = desc;
      const toggleTip = (e) => {
        e.preventDefault();
        e.stopPropagation();
        tip.classList.toggle("is-open");
      };
      info.addEventListener("click", toggleTip);
      info.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") toggleTip(e); });
      txt.appendChild(info);
      const sw = document.createElement("input");
      sw.type = "checkbox";
      sw.className = "gl-ctrl-sw";
      sw.dataset.glPref = key;
      sw.checked = Boolean(prefs[key]);
      sw.addEventListener("change", () => {
        prefs[key] = sw.checked;
        if (key === "hideTopBar") {
          syncNavRow();
          const cur = new Set(getNavHidden());
          if (sw.checked && prefs.showPill !== false) cur.delete("status");
          else cur.add("status");
          prefs.navHidden = Array.from(cur);
        }
        if (key === "showPill" && !sw.checked) {
          const dotOv = document.getElementById("gl-dot-overlay");
          if (dotOv) dotOv.remove();
        }
        savePrefs();
        applyPrefs();
        if ((key === "hideTopBar" || key === "showPill") && typeof window.__glRenderOrderList === "function") {
          window.__glRenderOrderList();
        }
        schedule();
        toast(label + ": " + (prefs[key] ? "on" : "off"));
      });
      row.append(txt, sw, tip);
      toggles.appendChild(row);
      if (key === "nav") navRow = row;
    });
    syncNavRow();

    // Quick Setup tucked into a compact collapsed <details>
    const helpDetails = document.createElement("details");
    helpDetails.className = "gl-ctrl-help";
    helpDetails.innerHTML = `
          <summary>Quick Setup</summary>
          <ul>
            <li><b>API Key:</b> Tap <b>API</b> above (or the green/amber dot in the top bar) and paste your read-only token (stored locally via Violentmonkey).</li>
            <li><b>Per-DB Account:</b> Open any database's <b>Upload</b> menu to pick its default Teyvat.me account and run manual syncs.</li>
            <li><b>Title Bar API Dot:</b> Shows green when your Teyvat.me API key is saved or amber when missing — tap it on any page to open API settings.</li>
            <li><b>Teams Sync:</b> On the <b>Teams</b> page, tap <b>Sync Teams</b> (reads local cache first; tap <b>Refresh API</b> when you want a fresh pull). Bare <code>Traveler</code> maps to your active element automatically.</li>
            <li><b>Mobile Toggles:</b> Use the switches above to toggle UI polish, bottom nav, hide-on-scroll, title-bar hiding, keyboard block, and character art hiding.</li>
          </ul>
        `;

    // Compact nav bar customization section
    const navDetails = document.createElement("details");
    navDetails.className = "gl-ctrl-help";
    navDetails.setAttribute("data-gl-mobile-only", "1");
    const navSum = document.createElement("summary");
    navSum.textContent = "Nav bar style";
    const navOpts = document.createElement("div");
    navOpts.className = "gl-nav-opts";

    const makeSegRow = (labelText, key, choices) => {
      const row = document.createElement("div");
      row.className = "gl-nav-opt-row";
      const sp = document.createElement("span");
      sp.textContent = labelText;
      const seg = document.createElement("div");
      seg.className = "gl-seg";
      seg.style.setProperty("display", "flex", "important");
      seg.style.setProperty("flex-direction", "row", "important");
      seg.style.setProperty("flex-wrap", "nowrap", "important");
      seg.style.setProperty("align-items", "center", "important");
      seg.style.setProperty("width", "156px", "important");
      seg.style.setProperty("max-width", "62%", "important");
      seg.style.setProperty("gap", "3px", "important");
      seg.style.setProperty("padding", "3px", "important");
      const btns = [];
      const curVal = prefs[key] || choices[0][0];
      choices.forEach(([val, lbl, iconSvg]) => {
        const b = document.createElement("button");
        b.type = "button";
        b.title = lbl;
        b.setAttribute("aria-label", lbl);
        b.style.setProperty("flex", "1 1 0%", "important");
        b.style.setProperty("width", "auto", "important");
        b.style.setProperty("min-width", "0", "important");
        b.style.setProperty("height", "30px", "important");
        b.style.setProperty("padding", "0", "important");
        b.style.setProperty("display", "inline-flex", "important");
        b.style.setProperty("align-items", "center", "important");
        b.style.setProperty("justify-content", "center", "important");
        if (iconSvg) b.innerHTML = iconSvg;
        else b.textContent = lbl;
        if (curVal === val) b.classList.add("is-active");
        b.addEventListener("click", () => {
          prefs[key] = val;
          btns.forEach((x) => x.btn.classList.toggle("is-active", x.val === val));
          savePrefs();
          applyPrefs();
        });
        btns.push({ val, btn: b });
        seg.appendChild(b);
      });
      row.append(sp, seg);
      return row;
    };

    const isValidColor = (val) => {
      const s = String(val || "").trim();
      if (!s) return false;
      const probe = new Option().style;
      probe.color = s;
      return probe.color !== "";
    };

    const hsvToRgb = (h, s, v) => {
      const c = v * s;
      const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
      const m = v - c;
      let r = 0, g = 0, b = 0;
      if (h < 60) [r, g, b] = [c, x, 0];
      else if (h < 120) [r, g, b] = [x, c, 0];
      else if (h < 180) [r, g, b] = [0, c, x];
      else if (h < 240) [r, g, b] = [0, x, c];
      else if (h < 300) [r, g, b] = [x, 0, c];
      else [r, g, b] = [c, 0, x];
      return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)];
    };
    const rgbToHex = (r, g, b) => "#" + [r, g, b].map((n) => Math.max(0, Math.min(255, n)).toString(16).padStart(2, "0")).join("");
    const rgbToHsv = (r, g, b) => {
      r /= 255; g /= 255; b /= 255;
      const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
      let h = 0;
      if (d) {
        if (max === r) h = ((g - b) / d) % 6;
        else if (max === g) h = (b - r) / d + 2;
        else h = (r - g) / d + 4;
        h *= 60;
        if (h < 0) h += 360;
      }
      return [h, max ? d / max : 0, max];
    };
    const parseToRgb = (str, fallbackHex) => {
      const probe = document.createElement("span");
      probe.style.color = isValidColor(str) ? str : fallbackHex;
      document.body.appendChild(probe);
      const comp = getComputedStyle(probe).color;
      probe.remove();
      const m = comp.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/i);
      return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : [144, 202, 249];
    };

    const openColorPicker = (title, initialColor, fallbackHex, onApply, onReset) => {
      const old = document.getElementById("gl-color-overlay");
      if (old) old.remove();
      const startRgb = parseToRgb(initialColor || fallbackHex, fallbackHex);
      let [h, s, v] = rgbToHsv(startRgb[0], startRgb[1], startRgb[2]);

      const overlay = document.createElement("div");
      overlay.id = "gl-color-overlay";
      const card = document.createElement("div");
      card.className = "gl-cp-card";

      const hdr = document.createElement("div");
      hdr.className = "gl-cp-hdr";
      const tSpan = document.createElement("span");
      tSpan.textContent = title;
      const prevDot = document.createElement("span");
      prevDot.className = "gl-cp-preview";
      hdr.append(tSpan, prevDot);

      const sv = document.createElement("div");
      sv.className = "gl-cp-sv";
      const svW = document.createElement("div");
      svW.className = "gl-cp-sv-white";
      const svB = document.createElement("div");
      svB.className = "gl-cp-sv-black";
      const thumb = document.createElement("div");
      thumb.className = "gl-cp-thumb";
      sv.append(svW, svB, thumb);

      const hue = document.createElement("input");
      hue.type = "range";
      hue.min = "0";
      hue.max = "359";
      hue.className = "gl-cp-hue";
      hue.value = String(Math.round(h));

      const presets = document.createElement("div");
      presets.className = "gl-cp-presets";
      ["#90caf9", "#38bdf8", "#4ade80", "#f59e0b", "#f43f5e", "#a78bfa", "#141c2f", "#0f172a"].forEach((hex) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "gl-cp-preset";
        b.style.background = hex;
        b.addEventListener("click", () => {
          const rgb = parseToRgb(hex, fallbackHex);
          [h, s, v] = rgbToHsv(rgb[0], rgb[1], rgb[2]);
          hue.value = String(Math.round(h));
          render();
        });
        presets.appendChild(b);
      });

      const inputs = document.createElement("div");
      inputs.className = "gl-cp-inputs";
      const hexIn = document.createElement("input");
      hexIn.type = "text";
      hexIn.placeholder = "#hex";
      const rgbIn = document.createElement("input");
      rgbIn.type = "text";
      rgbIn.placeholder = "rgb(r, g, b)";
      inputs.append(hexIn, rgbIn);

      const ftr = document.createElement("div");
      ftr.className = "gl-cp-ftr";
      const resetBtn = document.createElement("button");
      resetBtn.type = "button";
      resetBtn.className = "gl-tm-btn is-danger";
      resetBtn.textContent = "Reset";
      const cancelBtn = document.createElement("button");
      cancelBtn.type = "button";
      cancelBtn.className = "gl-tm-btn is-ghost";
      cancelBtn.textContent = "Cancel";
      const applyBtn = document.createElement("button");
      applyBtn.type = "button";
      applyBtn.className = "gl-tm-btn is-primary";
      applyBtn.textContent = "Apply";
      ftr.append(resetBtn, cancelBtn, applyBtn);

      let currentHex = rgbToHex(startRgb[0], startRgb[1], startRgb[2]);
      const render = (skipInputs = false) => {
        const rgb = hsvToRgb(h, s, v);
        currentHex = rgbToHex(rgb[0], rgb[1], rgb[2]);
        sv.style.background = `hsl(${Math.round(h)}, 100%, 50%)`;
        thumb.style.left = `${s * 100}%`;
        thumb.style.top = `${(1 - v) * 100}%`;
        prevDot.style.background = currentHex;
        if (!skipInputs) {
          hexIn.value = currentHex;
          rgbIn.value = `rgb(${rgb[0]}, ${rgb[1]}, ${rgb[2]})`;
        }
      };
      render();

      let dragging = false;
      const pickSv = (e) => {
        const rect = sv.getBoundingClientRect();
        const px = Math.max(0, Math.min(rect.width, e.clientX - rect.left));
        const py = Math.max(0, Math.min(rect.height, e.clientY - rect.top));
        s = rect.width ? px / rect.width : 0;
        v = rect.height ? 1 - py / rect.height : 0;
        render();
      };
      sv.addEventListener("pointerdown", (e) => {
        dragging = true;
        sv.setPointerCapture(e.pointerId);
        pickSv(e);
      });
      sv.addEventListener("pointermove", (e) => {
        if (dragging) pickSv(e);
      });
      sv.addEventListener("pointerup", () => { dragging = false; });
      sv.addEventListener("pointercancel", () => { dragging = false; });

      hue.addEventListener("input", () => {
        h = Number(hue.value) || 0;
        render();
      });

      const onText = (el) => {
        const val = el.value.trim();
        if (!isValidColor(val)) return;
        const rgb = parseToRgb(val, fallbackHex);
        [h, s, v] = rgbToHsv(rgb[0], rgb[1], rgb[2]);
        hue.value = String(Math.round(h));
        render(true);
        currentHex = rgbToHex(rgb[0], rgb[1], rgb[2]);
      };
      hexIn.addEventListener("input", () => onText(hexIn));
      rgbIn.addEventListener("input", () => onText(rgbIn));

      const close = () => overlay.remove();
      resetBtn.addEventListener("click", () => {
        if (onReset) onReset();
        close();
      });
      cancelBtn.addEventListener("click", close);
      overlay.addEventListener("click", (e) => { if (e.target === overlay) close(); });
      applyBtn.addEventListener("click", () => {
        onApply(currentHex);
        close();
      });

      card.append(hdr, sv, hue, presets, inputs, ftr);
      overlay.appendChild(card);
      document.body.appendChild(overlay);
    };

    const makeColorSegRow = () => {
      const row = document.createElement("div");
      row.className = "gl-nav-opt-row";
      const sp = document.createElement("span");
      sp.textContent = "Color";
      const seg = document.createElement("div");
      seg.className = "gl-seg gl-seg-2";
      seg.style.setProperty("display", "flex", "important");
      seg.style.setProperty("flex-direction", "row", "important");
      seg.style.setProperty("flex-wrap", "nowrap", "important");
      seg.style.setProperty("align-items", "center", "important");
      seg.style.setProperty("width", "156px", "important");
      seg.style.setProperty("max-width", "62%", "important");
      seg.style.setProperty("gap", "3px", "important");
      seg.style.setProperty("padding", "3px", "important");

      const makeBtn = (lbl, key, fallbackHex) => {
        const b = document.createElement("button");
        b.type = "button";
        const dot = document.createElement("span");
        dot.className = "gl-seg-dot";
        dot.style.background = prefs[key] || fallbackHex;
        b.title = lbl;
        b.setAttribute("aria-label", lbl);
        b.append(dot);
        b.addEventListener("click", () => {
          openColorPicker(
            lbl + " color",
            prefs[key] || fallbackHex,
            fallbackHex,
            (hex) => {
              prefs[key] = hex;
              dot.style.background = hex;
              savePrefs();
              applyPrefs();
            },
            () => {
              prefs[key] = "";
              dot.style.background = fallbackHex;
              savePrefs();
              applyPrefs();
            }
          );
        });
        return b;
      };

      seg.append(makeBtn("Accent", "navAccent", "#90caf9"), makeBtn("Background", "navBg", "#141c2f"));
      row.append(sp, seg);
      return row;
    };

    // Tab order & visibility (eye toggle) UI — including Settings
    const EYE_ON = '<svg viewBox="0 0 24 24"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7-11-7-11-7z"/><circle cx="12" cy="12" r="3"/></svg>';
    const EYE_OFF = '<svg viewBox="0 0 24 24"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>';

    const orderWrap = document.createElement("div");
    orderWrap.className = "gl-nav-order-wrap";
    const orderHdr = document.createElement("div");
    orderHdr.className = "gl-nav-order-hdr";
    const orderTitle = document.createElement("span");
    orderTitle.textContent = "Icon order & visibility";
    const orderReset = document.createElement("button");
    orderReset.type = "button";
    orderReset.className = "gl-tm-mini-btn";
    orderReset.textContent = "Reset";
    orderHdr.append(orderTitle, orderReset);
    const orderList = document.createElement("div");
    orderList.className = "gl-nav-order-list";

    const MAIN_NAV_IDS = ["characters", "artifacts", "teams", "weapons", "settings"];
    const renderOrderList = () => {
      const ord = getNavOrder();
      const hiddenSet = new Set(getNavHidden());
      const visibleMainCount = MAIN_NAV_IDS.filter((m) => !hiddenSet.has(m)).length;
      orderList.innerHTML = "";
      let visIdx = 0;
      ord.forEach((id, idx) => {
        if (id === "status" && prefs.showPill === false) return;
        const def = NAV_ITEMS.find((x) => x.id === id);
        if (!def) return;
        visIdx++;
        const isHidden = hiddenSet.has(id);
        const lockHide = MAIN_NAV_IDS.includes(id) && !isHidden && visibleMainCount <= 1;
        const itemRow = document.createElement("div");
        itemRow.className = "gl-nav-order-item" + (isHidden ? " is-hidden-tab" : "");
        const nm = document.createElement("span");
        nm.textContent = `${visIdx}. ${def.label}`;
        const btns = document.createElement("span");
        btns.className = "gl-nav-order-btns";

        const eye = document.createElement("button");
        eye.type = "button";
        eye.className = isHidden ? "" : "is-eye-on";
        eye.disabled = lockHide;
        eye.title = lockHide
          ? (id === "status" ? "Show at least 2 main icons to hide Status" : "Keep at least 1 main icon visible")
          : (isHidden ? `Show ${def.label}` : `Hide ${def.label}`);
        eye.innerHTML = isHidden ? EYE_OFF : EYE_ON;
        eye.addEventListener("click", () => {
          const cur = new Set(getNavHidden());
          const curMainVisible = MAIN_NAV_IDS.filter((m) => !cur.has(m)).length;
          if (cur.has(id)) {
            cur.delete(id);
          } else {
            if (curMainVisible <= 1) {
              toast(id === "status" ? "Show at least 2 main icons to hide Status" : "Keep at least 1 main icon visible");
              return;
            }
            cur.add(id);
          }
          prefs.navHidden = Array.from(cur);
          savePrefs();
          applyNavVisibility();
          renderOrderList();
        });

        const up = document.createElement("button");
        up.type = "button";
        up.textContent = "▲";
        up.disabled = idx === 0;
        up.addEventListener("click", () => {
          const next = ord.slice();
          [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
          prefs.navOrder = next;
          savePrefs();
          reorderNavButtons();
          renderOrderList();
        });
        const dn = document.createElement("button");
        dn.type = "button";
        dn.textContent = "▼";
        dn.disabled = idx === ord.length - 1;
        dn.addEventListener("click", () => {
          const next = ord.slice();
          [next[idx + 1], next[idx]] = [next[idx], next[idx + 1]];
          prefs.navOrder = next;
          savePrefs();
          reorderNavButtons();
          renderOrderList();
        });
        btns.append(eye, up, dn);
        itemRow.append(nm, btns);
        orderList.appendChild(itemRow);
      });
    };
    orderReset.addEventListener("click", () => {
      prefs.navOrder = DEFAULT_NAV_ORDER.slice();
      prefs.navHidden = (prefs.hideTopBar && prefs.showPill !== false) ? [] : ["status"];
      savePrefs();
      reorderNavButtons();
      applyNavVisibility();
      renderOrderList();
    });
    window.__glRenderOrderList = renderOrderList;
    renderOrderList();
    orderWrap.append(orderHdr, orderList);

    const POS_ICONS = {
      bottom: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M3 15.5h18"/><path d="M7.5 18h9"/></svg>',
      top: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M3 8.5h18"/><path d="M7.5 6h9"/></svg>',
      floating: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2.5"/><rect x="6.5" y="13.5" width="11" height="4" rx="2" fill="currentColor" stroke="none"/></svg>',
    };
    const SIZE_ICONS = {
      compact: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><rect x="4" y="13" width="16" height="4" rx="1.5"/></svg>',
      normal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><rect x="4" y="10" width="16" height="7" rx="2"/></svg>',
      large: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><rect x="4" y="6" width="16" height="11" rx="2.5"/></svg>',
    };
    navOpts.append(
      makeSegRow("Position", "navPos", [["bottom", "Bottom", POS_ICONS.bottom], ["top", "Top", POS_ICONS.top], ["floating", "Float", POS_ICONS.floating]]),
      makeSegRow("Size", "navSize", [["compact", "Small", SIZE_ICONS.compact], ["normal", "Normal", SIZE_ICONS.normal], ["large", "Large", SIZE_ICONS.large]]),
      makeColorSegRow(),
      orderWrap
    );
    navDetails.append(navSum, navOpts);

    body.append(actions, toggles, navDetails, helpDetails);

    const refCard = storageCard || sillyCard;
    if (refCard) {
      const refTitle = refCard.querySelector(".MuiTypography-h5, .MuiTypography-h6, .MuiCardHeader-title, h5, h6");
      const csCard = window.getComputedStyle(refCard);
      if (csCard.backgroundColor && csCard.backgroundColor !== "rgba(0, 0, 0, 0)") {
        card.style.setProperty("background", csCard.backgroundColor, "important");
      }
      if (csCard.borderRadius) card.style.setProperty("border-radius", csCard.borderRadius, "important");
      if (refTitle) {
        const csT = window.getComputedStyle(refTitle);
        head.style.setProperty("font-family", csT.fontFamily, "important");
        head.style.setProperty("font-size", csT.fontSize, "important");
        head.style.setProperty("font-weight", csT.fontWeight, "important");
        head.style.setProperty("color", csT.color, "important");
        head.style.setProperty("line-height", csT.lineHeight, "important");
      }
    }

    card.append(head, body);
    langRow.parentNode.insertBefore(card, langRow);
  };

  ensureHelpBelowSettings();

  // 2) Silly Optimizer button row (2x2 clean grid)
  rootEl.querySelectorAll(".MuiCard-root").forEach((card) => {
    const ct = (card.textContent || "").toLowerCase();
    if (ct.includes("silly optimizer") && ct.includes("discord")) {
      card.querySelectorAll("div").forEach((div) => {
        if (div.getAttribute("data-gl-s")) return;
        const kids = Array.from(div.children);
        if (kids.length >= 2 && kids.length <= 4) {
          const btnCount = kids.filter(
            (k) => k.tagName === "BUTTON" || k.tagName === "A"
          ).length;
          const dt = (div.textContent || "").toLowerCase();
          if (btnCount >= 3 || (btnCount >= 2 && dt.includes("app store"))) {
            tagS(div, "btnrow");
          }
        }
      });
    }
  });

  // 3) Storage Usage card
  rootEl.querySelectorAll(".MuiCard-root").forEach((card) => {
    if (!(card.textContent || "").toLowerCase().includes("storage usage")) return;
    tagS(card, "storage-card");
    const table = card.querySelector("table");
    if (table) tagS(table, "storage-table");
    const svg = card.querySelector("svg");
    if (svg) {
      let wrap = svg.parentElement;
      for (let i = 0; i < 4 && wrap && wrap !== card; i++) {
        if (wrap.querySelector("table")) {
          tagS(wrap, "storage-row");
          break;
        }
        wrap = wrap.parentElement;
      }
    }
  });

  // 4) Each Database card: stack stats -> 2x2 actions -> timestamp vertically
  rootEl.querySelectorAll(".MuiCard-root, .MuiPaper-root").forEach((card) => {
    const t = (card.textContent || "").toLowerCase();
    if (!t.includes("clipboard") || !t.includes("upload") || !t.includes("download") || !t.includes("delete")) return;
    if (card.querySelectorAll("button").length > 12) return;

    tagS(card, "db-card");

    // Top row (name input + Current Database / Swap + Database N pill)
    const input = card.querySelector("input[type='text'], input:not([type])");
    if (input) {
      let p = input.parentElement;
      for (let i = 0; i < 4 && p && p !== card; i++) {
        const pt = (p.textContent || "").toLowerCase();
        if (pt.includes("current database") || pt.includes("swap") || pt.includes("database")) {
          tagS(p, "db-card-top");
          break;
        }
        p = p.parentElement;
      }
    }

    // Stats container (holds "Characters:" / "Artifacts:" / "Weapons:")
    const charsLeaf = Array.from(card.querySelectorAll("*")).find(
      (el) => el.children.length <= 3 && /characters\s*:/i.test((el.textContent || "").trim()) && (el.textContent || "").length < 40
    );
    let statsEl = null;
    if (charsLeaf) {
      let s = charsLeaf.parentElement;
      for (let i = 0; i < 4 && s && s !== card; i++) {
        const st = (s.textContent || "").toLowerCase();
        if (st.includes("artifacts") && st.includes("weapons") && !st.includes("clipboard")) {
          statsEl = s;
          tagS(s, "db-stats");
          break;
        }
        s = s.parentElement;
      }
    }

    // Common parent wrapping statsEl + (action buttons + timestamp) -> force vertical column!
    let bodyEl = null;
    if (statsEl) {
      let p = statsEl.parentElement;
      for (let i = 0; i < 4 && p && p !== card; i++) {
        const pt = (p.textContent || "").toLowerCase();
        if (pt.includes("clipboard") && pt.includes("upload") && pt.includes("download") && pt.includes("delete")) {
          if (p.getAttribute("data-gl-s") !== "db-card-top") {
            bodyEl = p;
            tagS(p, "db-card-body");
          }
          break;
        }
        p = p.parentElement;
      }
    }

    // Search inside bodyEl (or card) for the exact 4-button action container
    const searchRoot = bodyEl || card;
    const ctrlMatch = (el) => {
      const tx = (el.textContent || "").trim().toLowerCase();
      return tx === "clipboard" || tx === "upload" || tx === "download" || tx === "delete";
    };
    const uploadCtrl = Array.from(searchRoot.querySelectorAll("button, [role='button'], label, a")).find(
      (el) => (el.textContent || "").trim().toLowerCase().includes("upload")
    );
    if (uploadCtrl) {
      let g = uploadCtrl.parentElement;
      for (let i = 0; i < 6 && g && g !== card; i++) {
        const gt = (g.textContent || "").toLowerCase();
        const hasAll = gt.includes("clipboard") && gt.includes("upload") && gt.includes("download") && gt.includes("delete");
        if (hasAll && (!statsEl || !g.contains(statsEl))) {
          // If g also contains the timestamp, mark it as db-right and look inside for the grid
          const hasTime = /\d{1,2}\/\d{1,2}\/\d{4}/.test(g.textContent || "");
          if (hasTime) {
            tagS(g, "db-right");
          } else {
            const directCtrls = Array.from(g.querySelectorAll("button, [role='button'], label, a")).filter(ctrlMatch);
            if (directCtrls.length >= 4) {
              tagS(g, "db-actions");
              break;
            }
          }
        }
        g = g.parentElement;
      }
    }

    // Tag timestamp centered cleanly at the bottom
    Array.from((bodyEl || card).querySelectorAll("*")).forEach((el) => {
      if (el.children.length === 0 && /\d{1,2}\/\d{1,2}\/\d{4}/.test((el.textContent || "").trim())) {
        tagS(el, "db-time");
      }
    });
  });
};
