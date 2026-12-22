
export const setAttr = (n, v) => {
  if (document.documentElement.getAttribute(n) !== v) document.documentElement.setAttribute(n, v);
};

/* ---------------- toast ---------------- */
export const toast = (msg, duration = 1800) => {
  let t = document.getElementById("gl-toast");
  if (!t) {
    t = document.createElement("div");
    t.id = "gl-toast";
    t.style.cssText =
      "position:fixed;left:50%;bottom:74px;transform:translateX(-50%);z-index:2147483000;background:#0f172a;color:#e2e8f0;border:1px solid rgba(56,189,248,0.65);border-radius:8px;padding:7px 14px;font:600 12.5px/1.2 system-ui,-apple-system,sans-serif;pointer-events:none;opacity:0;transition:opacity .15s;max-width:min(92vw,440px);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-align:center;box-shadow:0 6px 18px rgba(0,0,0,0.45)";
    (document.body || document.documentElement).appendChild(t);
  }
  t.textContent = msg;
  t.style.opacity = "1";
  clearTimeout(t._h);
  t._h = setTimeout(() => (t.style.opacity = "0"), duration);
};

/* ---------------- routing ---------------- */
export const getRoute = () => {
  const path = window.location.hash.replace(/^#/, "").split("?")[0].toLowerCase();
  const parts = path.split("/").filter(Boolean);
  const head = parts[0] || "";
  if (head === "teams") return parts.length >= 2 ? "team-detail" : "teams";
  if (["characters", "artifacts", "weapons"].includes(head)) return head;
  if (head === "setting" || head === "settings") return "settings";
  return "home";
};

/* ---------------- React/DOM helpers ---------------- */
export const setReactTextareaValue = (el, val) => {
  const proto = window.HTMLTextAreaElement.prototype;
  const setter = Object.getOwnPropertyDescriptor(proto, "value")?.set;
  if (setter) setter.call(el, val);
  else el.value = val;
  el.dispatchEvent(new Event("input", { bubbles: true }));
  el.dispatchEvent(new Event("change", { bubbles: true }));
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const waitFor = async (fn, ms = 2500, step = 50) => {
  const t0 = Date.now();
  for (;;) {
    const v = fn();
    if (v) return v;
    if (Date.now() - t0 >= ms) return null;
    await sleep(step);
  }
};
export const closeMuiModal = (modal) => {
  const bd = modal.querySelector(".MuiBackdrop-root");
  if (bd) bd.click();
  const esc = () =>
    (modal.querySelector('[role="dialog"]') || modal).dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true })
    );
  if (!bd) esc();
  else setTimeout(() => { if (modal.isConnected) esc(); }, 350);
};
