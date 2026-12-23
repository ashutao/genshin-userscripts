import { state } from './state.js';
import { isFallback, prefs } from './saved-settings.js';
import { getRoute, setAttr } from './page-helpers.js';

/* ---------------- keyboard: only opens when you tap a text field ---------------- */
let typingTimer = 0;
let lastKeyAt = 0;
let autoFocusUntil = 0;
const GESTURE_MS = 1500;
const noteNavigation = () => { autoFocusUntil = Date.now() + GESTURE_MS; };
const isField = (el) => {
  if (!el || el.disabled || el.readOnly) return false;
  if (el.tagName === "TEXTAREA") return true;
  return el.tagName === "INPUT" && !/^(checkbox|radio|button|submit|reset|range|file|hidden)$/i.test(el.type || "text");
};
const FIELD_WRAP = ".MuiInputBase-root, .MuiAutocomplete-root, .MuiFormControl-root, label";
const tapIntended = (el) => {
  if (Date.now() - state.lastPointerAt > GESTURE_MS) return false;
  const t = state.lastPointerTarget;
  if (!t || t === document.body || t === document.documentElement) return false;
  if (el === t || el.contains(t) || (t.contains && t.contains(el))) return true;
  const wrap = el.closest(FIELD_WRAP);
  return Boolean(wrap && wrap.contains(t));
};

/* ---------------- top area of the team page ---------------- */
const tag = (el, v) => {
  if (el && el.dataset.gl !== v) el.dataset.gl = v;
};
const FOLLOWING = 4;
const imgSeen = new WeakSet();

const classifyImg = (img) => {
  if (img.dataset.gl) return;
  const w = img.clientWidth || 0;
  const nat = Math.max(img.naturalWidth || 0, img.naturalHeight || 0);
  if (nat >= 600 && w >= 100) {
    tag(img, "art");
    if (img.parentElement) tag(img.parentElement, "artbox");
  }
};

export const tagTop = () => {
  const rootEl = document.getElementById("root");
  if (!rootEl || getRoute() !== "team-detail") return;

  let subtabs = null;
  rootEl.querySelectorAll(".MuiTabs-root").forEach((t) => {
    const txt = (t.textContent || "").toLowerCase();
    if (txt.includes("team settings")) tag(t, "chartabs");
    else if (!subtabs && /overview/.test(txt) && /talents/.test(txt) && /optimize/.test(txt)) subtabs = t;
  });
  if (!subtabs) return;
  tag(subtabs, "subtabs");
  const head = subtabs.closest(".MuiPaper-root, .MuiCard-root") || subtabs;

  const edit = Array.prototype.find.call(rootEl.querySelectorAll("button"), (b) => {
    return (b.textContent || "").trim() === "Edit" && head.compareDocumentPosition(b) & FOLLOWING && !head.contains(b);
  });
  const card = edit && edit.closest(".MuiCard-root, .MuiPaper-root");
  if (!card || card.contains(head)) return;
  card.querySelectorAll("img").forEach((img) => {
    if (imgSeen.has(img)) return;
    imgSeen.add(img);
    if (img.complete) classifyImg(img);
    else img.addEventListener("load", () => classifyImg(img), { once: true });
  });
};

export function blockUnwantedKeyboard() {
  noteNavigation();
  window.addEventListener("hashchange", noteNavigation);
  window.addEventListener("popstate", noteNavigation);
  document.addEventListener(
    "pointerdown",
    (e) => {
      state.lastPointerAt = Date.now();
      state.lastPointerTarget = e.target || null;
    },
    { capture: true, passive: true }
  );
  document.addEventListener(
    "keydown",
    () => {
      lastKeyAt = Date.now();
    },
    { capture: true, passive: true }
  );
  document.addEventListener(
    "focusin",
    (e) => {
      const el = e.target;
      if (!isField(el)) return;
      // Only suppress unexpected auto-focus right after load/navigation; never blur a field
      // reached by keyboard navigation or a tap whose focus event arrives a little later.
      const keyboardNav = Date.now() - lastKeyAt <= GESTURE_MS;
      if (prefs.enabled && !isFallback() && prefs.noKeyboard && !tapIntended(el) && !keyboardNav && Date.now() < autoFocusUntil) {
        try {
          el.blur();
        } catch (_) {}
        return;
      }
      clearTimeout(typingTimer);
      setAttr("data-gl-typing", "true");
    },
    true
  );
  document.addEventListener(
    "focusout",
    () => {
      clearTimeout(typingTimer);
      typingTimer = setTimeout(() => {
        if (!isField(document.activeElement)) setAttr("data-gl-typing", "false");
      }, 150);
    },
    true
  );
}
