export const SETTINGS_PAGE_CSS = `/* ---------------- Collapsible Settings Cards & Help Card ---------------- */
[data-gl-s-head="1"] {
  cursor: pointer !important;
  user-select: none !important;
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  gap: 8px !important;
}
[data-gl-c-init="1"],
[data-gl-s-collapsed="1"] {
  width: 100% !important;
  align-self: stretch !important;
  margin-top: 0 !important;
  margin-bottom: 8px !important;
  box-sizing: border-box !important;
}
.gl-s-caret {
  font-size: 11px;
  opacity: 0.75;
  margin-left: auto;
  padding-left: 8px;
  transition: transform 150ms ease;
}
[data-gl-s-collapsed="1"] .gl-s-caret,
#gl-help-card.is-collapsed .gl-s-caret {
  transform: rotate(-90deg);
}
#gl-help-card {
  margin: 0 0 8px 0 !important;
  width: 100% !important;
  box-sizing: border-box !important;
  border-radius: 8px !important;
  background: #24334d !important;
  border: 1px solid rgba(148, 163, 184, 0.14) !important;
  overflow: hidden !important;
  font-family: inherit !important;
  color: rgba(255, 255, 255, 0.92) !important;
}
#gl-help-head {
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  padding: 10px 14px !important;
  background: transparent !important;
  font-family: inherit !important;
  font-weight: 400 !important;
  font-size: 1.25rem !important;
  line-height: 1.4 !important;
  letter-spacing: 0.0075em !important;
  color: inherit !important;
  cursor: pointer !important;
  user-select: none !important;
}
#gl-help-head-title {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}
#gl-help-body {
  padding: 10px 14px 12px !important;
  border-top: 1px solid rgba(255, 255, 255, 0.12) !important;
  display: flex !important;
  flex-direction: column !important;
  gap: 8px !important;
  font-family: inherit !important;
  font-size: 0.875rem !important;
  line-height: 1.43 !important;
  color: rgba(255, 255, 255, 0.87) !important;
}
#gl-help-card.is-collapsed #gl-help-body {
  display: none !important;
}
.gl-ctrl-actions {
  display: grid;
  grid-template-columns: 1fr;
  gap: 8px;
}
.gl-ctrl-actions .gl-tm-btn {
  padding: 7px 10px;
  font-family: inherit;
  font-size: 0.875rem;
  font-weight: 500;
  min-height: 36px;
  gap: 6px;
  border-radius: 6px;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
}
.gl-ctrl-toggles {
  display: flex;
  flex-direction: column;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 10px;
  background: rgba(15, 23, 42, 0.38);
  overflow: hidden;
}
.gl-ctrl-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 6px 10px;
  cursor: pointer;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
  font-family: inherit;
  font-size: 0.875rem;
  color: rgba(255, 255, 255, 0.9);
  min-height: 34px;
  box-sizing: border-box;
}
.gl-ctrl-row + .gl-ctrl-row {
  border-top: 1px solid rgba(148, 163, 184, 0.1);
}
.gl-ctrl-row:active {
  background: rgba(56, 189, 248, 0.08);
}
.gl-ctrl-sw {
  -webkit-appearance: none;
  appearance: none;
  position: relative;
  flex-shrink: 0;
  width: 32px;
  height: 18px;
  margin: 0;
  border: 0;
  border-radius: 999px;
  background: rgba(148, 163, 184, 0.35);
  cursor: pointer;
  transition: background 140ms ease;
}
.gl-ctrl-sw::after {
  content: "";
  position: absolute;
  top: 2px;
  left: 2px;
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background: #f8fafc;
  transition: transform 140ms ease;
}
.gl-ctrl-sw:checked {
  background: #0ea5e9;
}
.gl-ctrl-sw:checked::after {
  transform: translateX(14px);
}
.gl-ctrl-help {
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 10px;
  background: rgba(15, 23, 42, 0.3);
  padding: 7px 10px;
  font-family: inherit;
  font-size: 0.875rem;
  line-height: 1.43;
  color: rgba(255, 255, 255, 0.87);
}
.gl-ctrl-help > summary {
  cursor: pointer;
  user-select: none;
  font-weight: 500;
  color: rgba(255, 255, 255, 0.92);
  list-style: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 1px 2px;
}
.gl-ctrl-help > summary::-webkit-details-marker {
  display: none;
}
.gl-ctrl-help > summary::after {
  content: "▸";
  font-size: 10px;
  transition: transform 140ms ease;
}
.gl-ctrl-help[open] > summary::after {
  transform: rotate(90deg);
}
.gl-ctrl-help ul {
  margin: 4px 0 0 !important;
  padding-left: 16px !important;
  line-height: 1.38;
}
.gl-ctrl-help li {
  margin-bottom: 3px !important;
}
.gl-ctrl-help b {
  color: rgba(255, 255, 255, 0.94) !important;
  font-weight: 600 !important;
}
.gl-nav-opts {
  display: flex;
  flex-direction: column;
  gap: 7px;
  padding-top: 6px;
}
.gl-nav-opt-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  font-family: inherit;
  font-size: 0.875rem;
  color: rgba(255, 255, 255, 0.88);
}
#gl-help-card .gl-seg,
.gl-seg {
  display: flex !important;
  flex-direction: row !important;
  flex-wrap: nowrap !important;
  align-items: center !important;
  justify-content: stretch !important;
  background: rgba(15, 23, 42, 0.72) !important;
  border: 1px solid rgba(255, 255, 255, 0.14) !important;
  border-radius: 9px !important;
  padding: 3px !important;
  gap: 3px !important;
  width: 156px !important;
  max-width: 62% !important;
  flex-shrink: 0 !important;
  box-sizing: border-box !important;
}
#gl-help-card .gl-seg.gl-seg-2,
.gl-seg.gl-seg-2 {
  width: 156px !important;
}
#gl-help-card .gl-seg > button,
.gl-seg > button {
  appearance: none !important;
  flex: 1 1 0% !important;
  width: auto !important;
  min-width: 0 !important;
  max-width: none !important;
  border: 0 !important;
  border-radius: 6px !important;
  padding: 0 !important;
  margin: 0 !important;
  height: 30px !important;
  font-family: inherit !important;
  font-size: 0.76rem !important;
  font-weight: 500 !important;
  color: rgba(255, 255, 255, 0.72) !important;
  background: transparent !important;
  cursor: pointer !important;
  white-space: nowrap !important;
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  -webkit-tap-highlight-color: transparent !important;
}
#gl-help-card .gl-seg > button svg,
.gl-seg > button svg {
  width: 16px !important;
  height: 16px !important;
  display: block !important;
  flex-shrink: 0 !important;
}
#gl-help-card .gl-seg > button.is-active,
.gl-seg > button.is-active {
  background: rgba(144, 202, 249, 0.2) !important;
  color: #90caf9 !important;
}
.gl-nav-order-btns button:disabled {
  opacity: 0.32 !important;
  cursor: not-allowed !important;
}
.gl-seg-dot {
  width: 14px;
  height: 14px;
  border-radius: 50%;
  border: 1.5px solid rgba(255, 255, 255, 0.35);
  flex-shrink: 0;
}
html[data-gl="on"][data-gl-hide-topbar="true"] header.MuiAppBar-root,
html[data-gl="on"][data-gl-hide-topbar="true"] .MuiAppBar-root,
html[data-gl="on"][data-gl-hide-topbar="true"] header.MuiAppBar-root + .MuiToolbar-root,
html[data-gl="on"][data-gl-hide-topbar="true"] header.MuiAppBar-root + div:empty,
html[data-gl="on"][data-gl-hide-topbar="true"] [data-gl-topbar-spacer="1"] {
  display: none !important;
  height: 0 !important;
  min-height: 0 !important;
  margin: 0 !important;
  padding: 0 !important;
}
html[data-gl="on"][data-gl-hide-topbar="true"]:not([data-gl-nav-pos="top"]) body {
  padding-top: 0 !important;
}
/* ---------------- Smooth transitions for custom UI only ---------------- */
@keyframes glFadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}
@keyframes glPopIn {
  from { opacity: 0; transform: translateY(6px) scale(0.97); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}
@keyframes glSlideDown {
  from { opacity: 0; transform: translateY(-4px); }
  to { opacity: 1; transform: translateY(0); }
}
#gl-tm-backdrop,
#gl-color-overlay {
  animation: glFadeIn 150ms ease;
}
.gl-tm-modal,
.gl-cp-card {
  animation: glPopIn 180ms cubic-bezier(0.2, 0.8, 0.2, 1);
  will-change: opacity, transform;
}
#gl-help-card:not(.is-collapsed) #gl-help-body,
.gl-ctrl-help[open] > .gl-nav-opts,
.gl-ctrl-help[open] > ul {
  animation: glSlideDown 160ms cubic-bezier(0.2, 0.8, 0.2, 1);
}
#gl-help-card .gl-seg > button,
.gl-seg > button,
.gl-nav-order-btns button,
.gl-ctrl-row,
.gl-tm-btn,
.gl-tm-mini-btn,
.gl-dot-actions button,
.gl-dot-close {
  transition: background 140ms ease, color 140ms ease, border-color 140ms ease, opacity 140ms ease, transform 120ms ease;
}
#gl-help-card .gl-seg > button:active,
.gl-seg > button:active,
.gl-nav-order-btns button:not(:disabled):active,
.gl-dot-actions button:active,
.gl-tm-mini-btn:active {
  transform: scale(0.95);
}
#gl-nav {
  transition: transform 200ms cubic-bezier(0.2, 0.8, 0.2, 1), opacity 180ms ease, background 180ms ease, border-radius 180ms ease;
}
#gl-nav .gl-nav-item {
  transition: background 150ms ease, color 150ms ease, transform 120ms ease;
}
#gl-nav .gl-nav-item:active {
  transform: scale(0.94);
}
.gl-nav-status-ring {
  width: 20px;
  height: 20px;
  border-radius: 6px;
  border: 1px solid rgba(52, 211, 153, 0.45);
  background: rgba(52, 211, 153, 0.12);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.gl-nav-status-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #34d399;
  box-shadow: 0 0 6px rgba(52, 211, 153, 0.55);
}
.gl-nav-item.is-warn .gl-nav-status-ring {
  border-color: rgba(251, 191, 36, 0.5);
  background: rgba(251, 191, 36, 0.12);
}
.gl-nav-item.is-warn .gl-nav-status-dot {
  background: #fbbf24;
  box-shadow: 0 0 6px rgba(251, 191, 36, 0.55);
}
.gl-nav-order-item.is-hidden-tab {
  opacity: 0.45;
}
.gl-nav-order-item.is-hidden-tab > span:first-child {
  text-decoration: line-through;
}
.gl-nav-order-btns button.is-eye-on {
  color: #90caf9;
  border-color: rgba(144, 202, 249, 0.45);
  background: rgba(144, 202, 249, 0.12);
}
.gl-nav-order-btns button svg {
  width: 13px;
  height: 13px;
  stroke: currentColor;
  fill: none;
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
  display: block;
  margin: auto;
}
/* Top-bar status dot popover */
#gl-dot-overlay {
  position: fixed;
  inset: 0;
  z-index: 2147483635;
  background: rgba(2, 6, 23, 0);
  transition: background 160ms ease;
  font-family: "Roboto", "Helvetica", "Arial", sans-serif;
}
#gl-dot-overlay.is-open {
  background: rgba(2, 6, 23, 0.45);
}
.gl-dot-card {
  position: fixed;
  width: min(310px, calc(100vw - 20px));
  max-height: calc(100vh - 24px);
  background: #1b263b;
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 12px;
  padding: 11px 12px;
  display: flex;
  flex-direction: column;
  gap: 9px;
  color: rgba(255, 255, 255, 0.92);
  box-shadow: 0 14px 36px rgba(0, 0, 0, 0.55);
  box-sizing: border-box;
  opacity: 0;
  transform: translateY(var(--gl-dot-y, -8px)) scale(0.97);
  transition: opacity 150ms ease, transform 180ms cubic-bezier(0.2, 0.8, 0.2, 1);
  will-change: opacity, transform;
}
#gl-dot-overlay.is-open .gl-dot-card {
  opacity: 1;
  transform: translateY(0) scale(1);
}
.gl-dot-hdr {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 0.9rem;
  font-weight: 500;
}
.gl-dot-status {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  color: #86efac;
}
.gl-dot-close {
  appearance: none;
  border: 0;
  background: transparent;
  color: rgba(255, 255, 255, 0.6);
  font-size: 18px;
  line-height: 1;
  padding: 2px 5px;
  border-radius: 6px;
  cursor: pointer;
}
.gl-dot-lbl {
  font-size: 0.78rem;
  color: rgba(255, 255, 255, 0.68);
}
.gl-dot-accs {
  display: flex;
  flex-direction: column;
  gap: 5px;
  max-height: 180px;
  overflow-y: auto;
}
.gl-dot-acc {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 6px 9px;
  border-radius: 8px;
  background: rgba(15, 23, 42, 0.5);
  border: 1px solid rgba(148, 163, 184, 0.16);
  font-size: 0.83rem;
}
.gl-dot-acc-main {
  display: flex;
  flex-direction: column;
  min-width: 0;
}
.gl-dot-acc-name {
  font-weight: 500;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.gl-dot-acc-sub {
  font-size: 0.74rem;
  color: rgba(255, 255, 255, 0.58);
}
.gl-dot-badge {
  font-size: 0.7rem;
  font-weight: 600;
  color: #90caf9;
  background: rgba(144, 202, 249, 0.14);
  border: 1px solid rgba(144, 202, 249, 0.3);
  border-radius: 999px;
  padding: 2px 7px;
  flex-shrink: 0;
}
.gl-dot-actions {
  display: grid;
  grid-template-columns: 1fr 1fr;
  background: rgba(15, 23, 42, 0.72);
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 8px;
  padding: 3px;
  gap: 3px;
}
.gl-dot-actions button {
  appearance: none;
  border: 0;
  border-radius: 6px;
  padding: 7px 8px;
  font-family: inherit;
  font-size: 0.82rem;
  font-weight: 500;
  color: rgba(255, 255, 255, 0.86);
  background: transparent;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}
.gl-dot-actions button:active {
  background: rgba(255, 255, 255, 0.08);
}

/* Modern custom color picker sheet */
#gl-color-overlay {
  position: fixed;
  inset: 0;
  z-index: 2147483640;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  background: rgba(2, 6, 23, 0.72);
  font-family: "Roboto", "Helvetica", "Arial", sans-serif;
}
.gl-cp-card {
  width: min(320px, 100%);
  background: #141c2f;
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 14px;
  padding: 14px;
  box-shadow: 0 18px 44px rgba(0, 0, 0, 0.6);
  display: flex;
  flex-direction: column;
  gap: 12px;
  color: #f1f5f9;
  box-sizing: border-box;
}
.gl-cp-hdr {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 0.95rem;
  font-weight: 600;
}
.gl-cp-preview {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  border: 2px solid rgba(255, 255, 255, 0.25);
}
.gl-cp-sv {
  position: relative;
  width: 100%;
  height: 156px;
  border-radius: 10px;
  overflow: hidden;
  touch-action: none;
  cursor: crosshair;
  border: 1px solid rgba(255, 255, 255, 0.12);
}
.gl-cp-sv-white {
  position: absolute;
  inset: 0;
  background: linear-gradient(to right, #fff, rgba(255, 255, 255, 0));
}
.gl-cp-sv-black {
  position: absolute;
  inset: 0;
  background: linear-gradient(to top, #000, rgba(0, 0, 0, 0));
}
.gl-cp-thumb {
  position: absolute;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  border: 2px solid #fff;
  box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.6), 0 2px 6px rgba(0, 0, 0, 0.45);
  transform: translate(-50%, -50%);
  pointer-events: none;
}
.gl-cp-hue {
  -webkit-appearance: none;
  appearance: none;
  width: 100%;
  height: 14px;
  margin: 0;
  border-radius: 999px;
  background: linear-gradient(to right, #ff0000, #ffff00, #00ff00, #00ffff, #0000ff, #ff00ff, #ff0000);
  outline: none;
  cursor: pointer;
}
.gl-cp-hue::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: #fff;
  border: 2px solid rgba(0, 0, 0, 0.35);
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.5);
}
.gl-cp-hue::-moz-range-thumb {
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: #fff;
  border: 2px solid rgba(0, 0, 0, 0.35);
}
.gl-cp-presets {
  display: grid;
  grid-template-columns: repeat(8, 1fr);
  gap: 6px;
}
.gl-cp-preset {
  appearance: none;
  width: 100%;
  aspect-ratio: 1;
  border-radius: 50%;
  border: 1.5px solid rgba(255, 255, 255, 0.22);
  padding: 0;
  cursor: pointer;
}
.gl-cp-inputs {
  display: grid;
  grid-template-columns: 1fr 1.25fr;
  gap: 6px;
}
.gl-cp-inputs input {
  width: 100%;
  min-width: 0;
  box-sizing: border-box;
  background: rgba(15, 23, 42, 0.85);
  color: #f1f5f9;
  border: 1px solid rgba(255, 255, 255, 0.16);
  border-radius: 8px;
  padding: 6px 8px;
  font: 500 11.5px ui-monospace, SFMono-Regular, Menlo, monospace;
}
.gl-cp-ftr {
  display: grid;
  grid-template-columns: 1fr 1fr 1fr;
  gap: 6px;
}
.gl-nav-order-wrap {
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding-top: 4px;
  border-top: 1px solid rgba(255, 255, 255, 0.08);
}
.gl-nav-order-hdr {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 0.8rem;
  color: rgba(255, 255, 255, 0.75);
}
.gl-nav-order-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.gl-nav-order-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 4px 8px;
  border-radius: 6px;
  background: rgba(15, 23, 42, 0.48);
  border: 1px solid rgba(148, 163, 184, 0.16);
  font-size: 0.82rem;
  color: rgba(255, 255, 255, 0.9);
}
.gl-nav-order-btns {
  display: inline-flex;
  gap: 4px;
}
.gl-nav-order-btns button {
  appearance: none;
  width: 24px;
  height: 22px;
  padding: 0;
  border: 1px solid rgba(148, 163, 184, 0.28);
  border-radius: 5px;
  background: rgba(30, 41, 59, 0.7);
  color: #e2e8f0;
  font-size: 11px;
  cursor: pointer;
}
.gl-nav-order-btns button:disabled {
  opacity: 0.3;
  cursor: default;
}

@media (max-width: 768px) {
`;
