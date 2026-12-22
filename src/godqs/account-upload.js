import { state } from './state.js';
import { setReactTextareaValue } from './page-helpers.js';

/* ---------------- GOOD -> GO upload helper ---------------- */
export const importGoodIntoModal = async (dialog, good, accountId) => {
  const jsonText = JSON.stringify(good);
  const fileName = `teyvat_me_good_${accountId || state.tmConfig.accountId || "sync"}.json`;

  // 1) Try native file input inside the Upload modal
  const fileInput = dialog.querySelector('input[type="file"]');
  if (fileInput) {
    try {
      const file = new File([jsonText], fileName, { type: "application/json" });
      const dt = new DataTransfer();
      dt.items.add(file);
      fileInput.files = dt.files;
      fileInput.dispatchEvent(new Event("change", { bubbles: true }));
      return "file";
    } catch (_) {
      // Fall through to textarea method
    }
  }

  // 2) Fallback: paste JSON directly into textarea
  const ta = dialog.querySelector("textarea");
  if (ta) {
    setReactTextareaValue(ta, jsonText);
    return "textarea";
  }

  // 3) Last resort: copy to clipboard so user can paste immediately
  try {
    if (typeof GM_setClipboard === "function") GM_setClipboard(jsonText, "text");
    else await navigator.clipboard.writeText(jsonText);
  } catch (_) {}
  return "clipboard";
};
