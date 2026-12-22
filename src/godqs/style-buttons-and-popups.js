export const BUTTON_AND_POPUP_CSS = `/* =========================================================================
   Genshin Optimizer Database Quick Sync
   ========================================================================= */

:root {
  --gl-accent: #4a90e2;
  --gl-nav-h: 54px;
  --gl-tm-bg: #0f172a;
  --gl-tm-surface: #1e293b;
  --gl-tm-border: rgba(148, 163, 184, 0.25);
  --gl-tm-text: #e2e8f0;
  --gl-tm-muted: #94a3b8;
  --gl-tm-ok: #22c55e;
  --gl-tm-warn: #f59e0b;
  --gl-tm-err: #ef4444;
}

#gl-nav {
  display: none;
}
/* ---------------- Teyvat.me injected controls ---------------- */
.gl-tm-btn {
  appearance: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 6px 12px;
  border-radius: 6px;
  border: 1px solid rgba(56, 189, 248, 0.5);
  background: rgba(56, 189, 248, 0.14);
  color: #e0f2fe;
  font: 600 13px/1.2 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  cursor: pointer;
  white-space: nowrap;
  touch-action: manipulation;
  transition: background 120ms ease, border-color 120ms ease, opacity 120ms ease;
}

.gl-tm-btn:hover {
  background: rgba(56, 189, 248, 0.24);
  border-color: rgba(56, 189, 248, 0.8);
}

.gl-tm-btn:disabled {
  opacity: 0.55;
  cursor: wait;
}

.gl-tm-btn.is-primary {
  background: #0284c7;
  border-color: #38bdf8;
  color: #ffffff;
}

.gl-tm-btn.is-primary:hover {
  background: #0369a1;
}

.gl-tm-btn.is-danger {
  background: rgba(239, 68, 68, 0.14);
  border-color: rgba(239, 68, 68, 0.55);
  color: #fecaca;
}

.gl-tm-btn.is-danger:hover {
  background: rgba(239, 68, 68, 0.26);
}

.gl-tm-btn.is-ghost {
  background: rgba(148, 163, 184, 0.1);
  border-color: rgba(148, 163, 184, 0.35);
  color: #e2e8f0;
}

.gl-tm-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--gl-tm-warn);
  flex-shrink: 0;
}

.gl-tm-dot.is-ready {
  background: var(--gl-tm-ok);
  box-shadow: 0 0 6px rgba(34, 197, 94, 0.7);
}

[data-gl-s="db-section"] > .MuiCardHeader-root {
  padding: 10px 10px !important;
  box-sizing: border-box !important;
}
[data-gl-s="db-hdr"] {
  display: grid !important;
  grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
  align-items: stretch !important;
  gap: 0 !important;
  width: 100% !important;
  max-width: 100% !important;
  margin: 0 !important;
  padding: 0 !important;
  border-radius: 10px 10px 0 0 !important;
  background: rgba(15, 23, 42, 0.55) !important;
  border: 1px solid rgba(148, 163, 184, 0.22) !important;
  border-bottom: 0 !important;
  overflow: hidden !important;
  box-sizing: border-box !important;
}
[data-gl-s="db-hdr"] > :first-child {
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
  padding: 6px 10px !important;
  margin: 0 !important;
  min-width: 0 !important;
  white-space: nowrap !important;
  overflow: hidden !important;
  text-overflow: ellipsis !important;
  box-sizing: border-box !important;
}
.gl-tm-db-status {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 6px 10px;
  border-left: 1px solid rgba(148, 163, 184, 0.24);
  font-family: inherit;
  font-size: inherit;
  font-weight: inherit;
  line-height: inherit;
  color: rgba(255, 255, 255, 0.72);
  white-space: nowrap;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  box-sizing: border-box;
}
.gl-tm-db-status.is-ready {
  color: #86efac;
}

.gl-tm-upload-bar {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 8px;
  margin: 10px 0 10px;
  padding: 10px 12px;
  border-radius: 8px;
  background: rgba(15, 23, 42, 0.8);
  border: 1px solid rgba(56, 189, 248, 0.32);
}

.gl-tm-upload-meta {
  font: 400 12px/1.35 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  color: var(--gl-tm-muted);
  min-width: 0;
  flex: 1 1 160px;
}

.gl-tm-teams-btn {
  flex: 1 1 120px;
  min-height: 36px;
  font-size: 13px;
}

/* ---------------- Teyvat.me modals ---------------- */
.gl-tm-backdrop {
  position: fixed;
  inset: 0;
  z-index: 2147482000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  background: rgba(2, 6, 23, 0.76);
  backdrop-filter: blur(4px);
  box-sizing: border-box;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
}

.gl-tm-modal {
  width: 100%;
  max-width: 460px;
  max-height: calc(100vh - 32px);
  max-height: calc(100dvh - 32px);
  display: flex;
  flex-direction: column;
  background: var(--gl-tm-bg);
  color: var(--gl-tm-text);
  border: 1px solid var(--gl-tm-border);
  border-radius: 12px;
  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.55);
  overflow: hidden;
}

.gl-tm-modal-hdr {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 13px 16px;
  background: var(--gl-tm-surface);
  border-bottom: 1px solid var(--gl-tm-border);
}

.gl-tm-modal-title {
  font-size: 15px;
  font-weight: 700;
  margin: 0;
  color: #f8fafc;
}

.gl-tm-close {
  appearance: none;
  background: transparent;
  border: none;
  color: var(--gl-tm-muted);
  font-size: 20px;
  line-height: 1;
  padding: 4px 8px;
  cursor: pointer;
  border-radius: 6px;
}

.gl-tm-close:hover {
  color: #fff;
  background: rgba(255, 255, 255, 0.08);
}

.gl-tm-modal-body {
  padding: 14px 16px;
  overflow-y: auto;
  overscroll-behavior: contain;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.gl-tm-field {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.gl-tm-label {
  font-size: 12px;
  font-weight: 600;
  color: #cbd5e1;
}

.gl-tm-row {
  display: flex;
  gap: 6px;
  align-items: center;
  flex-wrap: wrap;
}

.gl-tm-input,
.gl-tm-select {
  width: 100%;
  min-width: 0;
  box-sizing: border-box;
  padding: 8px 10px;
  border-radius: 7px;
  border: 1px solid var(--gl-tm-border);
  background: #020617;
  color: #f1f5f9;
  font: 400 13px/1.35 ui-monospace, SFMono-Regular, Menlo, monospace;
}


.gl-tm-input:focus,
.gl-tm-select:focus {
  outline: none;
  border-color: var(--gl-accent);
  box-shadow: 0 0 0 2px rgba(56, 189, 248, 0.2);
}

.gl-tm-note {
  font-size: 12px;
  line-height: 1.45;
  color: var(--gl-tm-muted);
  margin: 0;
}

.gl-tm-status {
  padding: 8px 10px;
  border-radius: 7px;
  font-size: 12px;
  line-height: 1.4;
  border: 1px solid rgba(148, 163, 184, 0.25);
  background: rgba(30, 41, 59, 0.7);
  color: #e2e8f0;
  white-space: pre-wrap;
}

.gl-tm-status.is-ok {
  border-color: rgba(34, 197, 94, 0.5);
  background: rgba(34, 197, 94, 0.12);
  color: #bbf7d0;
}

.gl-tm-status.is-err {
  border-color: rgba(239, 68, 68, 0.55);
  background: rgba(239, 68, 68, 0.14);
  color: #fecaca;
}

.gl-tm-status.is-warn {
  border-color: rgba(245, 158, 11, 0.55);
  background: rgba(245, 158, 11, 0.12);
  color: #fde68a;
}


.gl-tm-teams-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.gl-tm-team-card {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 10px;
  border-radius: 8px;
  border: 1px solid var(--gl-tm-border);
  background: rgba(30, 41, 59, 0.55);
  cursor: pointer;
}

.gl-tm-team-card:hover {
  border-color: rgba(56, 189, 248, 0.55);
}

.gl-tm-team-card input[type="checkbox"] {
  margin-top: 2px;
  width: 16px;
  height: 16px;
  accent-color: var(--gl-accent);
  flex-shrink: 0;
}

.gl-tm-team-info {
  flex: 1 1 auto;
  min-width: 0;
}

.gl-tm-team-name {
  font-size: 13.5px;
  font-weight: 700;
  color: #f8fafc;
  margin-bottom: 3px;
}

.gl-tm-team-chars {
  font-size: 12px;
  color: var(--gl-tm-muted);
  word-break: break-word;
}

.gl-tm-modal-ftr {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  padding: 12px 16px;
  background: var(--gl-tm-surface);
  border-top: 1px solid var(--gl-tm-border);
  flex-wrap: wrap;
}

`;
