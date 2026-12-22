export const SYNC_AND_DESKTOP_CSS = `/* ---------------- Title bar live auto-sync indicator ---------------- */
#gl-sync-pill {
  appearance: none;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  margin-left: auto;
  margin-right: 8px;
  border-radius: 6px;
  border: 1px solid rgba(34, 197, 94, 0.55);
  background: rgba(20, 83, 45, 0.45);
  color: #86efac;
  font: 700 12px/1.2 ui-monospace, SFMono-Regular, Menlo, monospace;
  cursor: pointer;
  white-space: nowrap;
  flex-shrink: 0;
  touch-action: manipulation;
  transition: background 120ms ease, border-color 120ms ease;
}
#gl-sync-pill.is-visible {
  display: inline-flex;
}
#gl-sync-pill:hover {
  background: rgba(22, 101, 52, 0.65);
  border-color: #4ade80;
}
#gl-sync-pill .gl-sync-dot {
  width: 7px;
  height: 7px;
  border-radius: 999px;
  background: #4ade80;
  box-shadow: 0 0 6px rgba(74, 222, 128, 0.9);
  flex-shrink: 0;
}

/* ---------------- Upload modal auto-sync controls ---------------- */
.gl-tm-up-row {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}
.gl-tm-up-row label {
  font-size: 11.5px;
  font-weight: 600;
  color: #cbd5e1;
  white-space: nowrap;
}
.gl-tm-up-select {
  background: #0b1220;
  color: #e2e8f0;
  border: 1px solid rgba(148, 163, 184, 0.35);
  border-radius: 6px;
  padding: 5px 8px;
  font: 500 12px system-ui, sans-serif;
  min-width: 0;
}
.gl-tm-up-select {
  flex: 1;
}


/* ---------------- upload bar spacing + quick actions row ---------------- */
.gl-tm-upload-bar .gl-tm-upload-meta {
  flex: none !important;
  min-height: 0 !important;
  height: auto !important;
  margin: 0 !important;
  padding: 0 !important;
  line-height: 1.3 !important;
}
#gl-tm-action-block {
  display: flex !important;
  align-items: center !important;
  gap: 8px !important;
  width: 100% !important;
  max-width: 100% !important;
  margin: 0 !important;
  padding: 0 !important;
  box-sizing: border-box !important;
}
#gl-tm-action-block > button {
  height: 38px !important;
  min-height: 38px !important;
  padding: 0 12px !important;
  margin: 0 !important;
  font-size: 12.5px !important;
  font-weight: 600 !important;
  line-height: 1 !important;
  border-radius: 6px !important;
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  white-space: nowrap !important;
  box-sizing: border-box !important;
  min-width: 0 !important;
}
#gl-tm-action-block > [data-gl-upd="1"] {
  flex: 2 1 auto !important;
}
#gl-tm-action-block > #gl-tm-close-upload {
  flex: 1 0 auto !important;
}
#gl-sync-pill.is-warn {
  border-color: rgba(245, 158, 11, 0.55) !important;
  background: rgba(120, 53, 15, 0.38) !important;
  color: #fde68a !important;
}
#gl-sync-pill.is-warn .gl-sync-dot {
  background: #f59e0b !important;
  box-shadow: 0 0 6px rgba(245, 158, 11, 0.9) !important;
}
.gl-tm-mini-btn {
  appearance: none;
  padding: 5px 8px;
  border-radius: 6px;
  border: 1px solid rgba(148, 163, 184, 0.35);
  background: rgba(15, 23, 42, 0.7);
  color: #e2e8f0;
  font: 700 12px/1 system-ui, sans-serif;
  cursor: pointer;
  flex-shrink: 0;
}
.gl-tm-mini-btn:hover {
  border-color: #38bdf8;
  color: #e0f2fe;
}


/* ---------------- Compact Sync Teams modal (4 visible + scroll, no clipping) ---------------- */
.gl-tm-modal {
  max-height: 78vh !important;
  max-height: 78dvh !important;
  margin: auto !important;
  display: flex !important;
  flex-direction: column !important;
  overflow: hidden !important;
}
.gl-tm-modal-hdr {
  padding: 12px 14px !important;
  flex-shrink: 0 !important;
}
.gl-tm-modal-body {
  padding: 10px 14px !important;
  gap: 8px !important;
  overflow-y: auto !important;
  flex: 1 1 auto !important;
  min-height: 0 !important;
}
.gl-tm-teams-list {
  display: flex !important;
  flex-direction: column !important;
  gap: 6px !important;
  padding-right: 2px !important;
}
.gl-tm-team-card {
  flex: 0 0 auto !important;
  height: auto !important;
  min-height: 0 !important;
  padding: 8px 10px !important;
  align-items: flex-start !important;
  gap: 8px !important;
  overflow: hidden !important;
  box-sizing: border-box !important;
}
.gl-tm-team-card input[type="checkbox"] {
  margin-top: 2px !important;
  flex-shrink: 0 !important;
}
.gl-tm-team-info {
  min-width: 0 !important;
  flex: 1 1 auto !important;
  display: flex !important;
  flex-direction: column !important;
  gap: 4px !important;
}
.gl-tm-team-name {
  font-size: 13px !important;
  font-weight: 700 !important;
  line-height: 1.2 !important;
  white-space: nowrap !important;
  overflow: hidden !important;
  text-overflow: ellipsis !important;
}
.gl-tm-team-chars {
  display: flex !important;
  flex-wrap: wrap !important;
  gap: 4px !important;
  font-size: 10.5px !important;
  line-height: 1.2 !important;
}
.gl-tm-char-pill {
  padding: 2px 6px;
  border-radius: 999px;
  background: rgba(148, 163, 184, 0.14);
  border: 1px solid rgba(148, 163, 184, 0.22);
  color: #cbd5e1;
  white-space: nowrap;
}
.gl-tm-modal-ftr {
  display: grid !important;
  grid-template-columns: 1fr !important;
  gap: 8px !important;
  padding: 10px 14px !important;
  flex-shrink: 0 !important;
}
.gl-tm-modal-ftr > button {
  width: 100% !important;
  min-width: 0 !important;
  white-space: nowrap !important;
  font-size: 12.5px !important;
  padding: 8px 10px !important;
}


.gl-sync-label { display: none; }

/* ---------------- Desktop compatibility (min-width: 769px) ---------------- */
@media (min-width: 769px) {
  /* Always keep the top title bar visible on desktop (no nav bar there) */
  html[data-gl="on"][data-gl-hide-topbar="true"] header.MuiAppBar-root,
  html[data-gl="on"][data-gl-hide-topbar="true"] .MuiAppBar-root {
    display: flex !important;
    height: auto !important;
    min-height: 0 !important;
  }
  html[data-gl="on"][data-gl-hide-topbar="true"] header.MuiAppBar-root + .MuiToolbar-root,
  html[data-gl="on"][data-gl-hide-topbar="true"] [data-gl-topbar-spacer="1"] {
    display: block !important;
    height: auto !important;
    min-height: 0 !important;
  }
  /* Hide bottom/floating nav bar and mobile-only settings on desktop */
  #gl-nav {
    display: none !important;
  }
  html[data-gl-nav="true"] body {
    padding-top: 0 !important;
    padding-bottom: 0 !important;
  }
  [data-gl-mobile-only="1"] {
    display: none !important;
  }
  /* Desktop top-bar full status pill (left of Settings / Database) */
  #gl-sync-pill {
    display: inline-flex !important;
    visibility: visible !important;
    opacity: 1 !important;
    position: relative !important;
    z-index: 2 !important;
    align-items: center !important;
    gap: 6px !important;
    padding: 4px 10px !important;
    margin-left: 6px !important;
    margin-right: 6px !important;
    align-self: center !important;
    border-radius: 999px !important;
    border: 1px solid rgba(52, 211, 153, 0.45) !important;
    background: rgba(52, 211, 153, 0.12) !important;
    color: #a7f3d0 !important;
    font-size: 12px !important;
    font-weight: 600 !important;
    line-height: 1.2 !important;
    white-space: nowrap !important;
    flex-shrink: 0 !important;
    cursor: pointer !important;
    transition: background 140ms ease, border-color 140ms ease, transform 120ms ease !important;
  }
  #gl-sync-pill.is-warn {
    border-color: rgba(251, 191, 36, 0.42) !important;
    background: rgba(251, 191, 36, 0.12) !important;
    color: #fde68a !important;
  }
  #gl-sync-pill .gl-sync-label {
    display: inline !important;
  }
  #gl-sync-pill:hover {
    filter: brightness(1.1);
  }
  #gl-sync-pill:active {
    transform: scale(0.96);
  }
  /* Silly Optimizer: vertical list view on desktop instead of squeezed inline row */
  [data-gl-s="btnrow"] {
    display: flex !important;
    flex-direction: column !important;
    gap: 7px !important;
    width: 100% !important;
  }
  [data-gl-s="btnrow"] > .MuiButton-root,
  [data-gl-s="btnrow"] > .MuiButtonBase-root,
  [data-gl-s="btnrow"] > a,
  [data-gl-s="btnrow"] > button {
    width: 100% !important;
    min-width: 0 !important;
    margin: 0 !important;
    justify-content: center !important;
    box-sizing: border-box !important;
  }
  /* Desktop Sync Teams modal: wide & side-by-side 2-column grid (10 teams = 5 rows) */
  .gl-tm-modal {
    width: min(880px, calc(100vw - 48px)) !important;
    max-width: 880px !important;
  }
  .gl-tm-teams-list {
    display: grid !important;
    grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
    gap: 8px !important;
    align-items: stretch !important;
  }
  .gl-tm-team-card {
    height: 100% !important;
    box-sizing: border-box !important;
    transition: background 140ms ease, border-color 140ms ease, transform 120ms ease !important;
  }
  .gl-tm-modal-ftr {
    display: flex !important;
    flex-direction: row !important;
    flex-wrap: wrap !important;
    justify-content: flex-end !important;
    gap: 8px !important;
  }
  .gl-tm-modal-ftr > button {
    width: auto !important;
    min-width: 140px !important;
  }
}

/* ---------------- Overview: no character picture (mobile only, part of Updated UI) ---------------- */
@media (max-width: 768px) {
  html[data-gl="on"][data-gl-art="hide"] [data-gl="art"] {
    display: none !important;
  }

  /* keeps the name / level / heart overlays readable once the picture is gone */
  html[data-gl="on"][data-gl-art="hide"] [data-gl="artbox"] {
    min-height: 92px;
  }
}


/* (i) info icon + description under each toggle */
.gl-ctrl-row { flex-wrap: wrap; }
.gl-ctrl-info {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 14px;
  height: 14px;
  margin-left: 6px;
  border: 1px solid rgba(148, 163, 184, 0.7);
  border-radius: 50%;
  box-sizing: border-box;
  color: rgba(226, 232, 240, 0.85);
  font: 700 9px/1 system-ui, sans-serif;
  vertical-align: middle;
  cursor: pointer;
}
.gl-ctrl-tip {
  display: none;
  flex: 0 0 100%;
  font-size: 11.5px;
  line-height: 1.35;
  color: rgba(203, 213, 225, 0.85);
}
.gl-ctrl-tip.is-open { display: block; }

/* Fallback floating menu (rendered inside a shadow root, independent of the site's CSS) */
#gl-fb-dock {
  position: fixed;
  width: max-content;
  max-width: calc(100vw - 16px);
  box-sizing: border-box;
  white-space: nowrap;
  left: 50%;
  transform: translateX(-50%);
  bottom: calc(14px + env(safe-area-inset-bottom, 0px));
  display: flex;
  align-items: center;
  gap: 2px;
  padding: 3px;
  border-radius: 999px;
  background: #152136;
  border: 1px solid #3d5a80;
  color: #e8effc;
  font: 600 13px system-ui, sans-serif;
  box-shadow: 0 3px 14px rgba(0, 0, 0, 0.5);
}
#gl-fb-dock .gl-fb-btn,
#gl-fb-dock .gl-fb-status {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-width: 34px;
  height: 34px;
  padding: 0;
  margin: 0;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: inherit;
  font: inherit;
  cursor: pointer;
}
#gl-fb-dock .gl-fb-btn:hover { background: rgba(148, 163, 184, 0.18); }
#gl-fb-dock .gl-fb-btn { flex: 0 0 auto; white-space: nowrap; }
#gl-fb-dock .gl-fb-lbl { display: none; white-space: nowrap; }
#gl-fb-dock .gl-fb-handle {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 34px;
  padding: 0;
  margin: 0;
  border: 0;
  border-left: 1px solid #3d5a80;
  border-radius: 0 999px 999px 0;
  background: transparent;
  color: #7f96b8;
  cursor: pointer;
}
#gl-fb-dock[data-collapsed="1"] {
  left: auto;
  right: 0;
  transform: none;
  padding: 0;
  border-right: 0;
  border-radius: 12px 0 0 12px;
}
#gl-fb-dock[data-collapsed="1"] .gl-fb-btn,
#gl-fb-dock[data-collapsed="1"] .gl-fb-status { display: none; }
#gl-fb-dock[data-collapsed="1"] .gl-fb-handle {
  width: 26px;
  height: 38px;
  border-left: 0;
  border-radius: 12px 0 0 12px;
}
@media (min-width: 769px) {
  #gl-fb-dock { bottom: 22px; padding: 6px; gap: 4px; }
  #gl-fb-dock .gl-fb-btn,
  #gl-fb-dock .gl-fb-status { height: 52px; padding: 0 18px; font-size: 15px; }
  #gl-fb-dock .gl-fb-lbl { display: inline; }
  #gl-fb-dock .gl-fb-btn svg { width: 22px; height: 22px; }
  #gl-fb-dock .gl-fb-handle { width: 32px; height: 52px; }
  #gl-fb-dock[data-collapsed="1"] .gl-fb-handle { width: 32px; height: 52px; }
}
`;
