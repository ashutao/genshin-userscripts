export const FLOATING_BUTTONS_CSS = `
    /* ---------- floating dock: bottom-centre pill, ---------- */
    #gte-dock { position: fixed; left: 50%; bottom: calc(10px + env(safe-area-inset-bottom, 0px)); transform: translateX(-50%);
      z-index: 2147483640; display: flex; flex-direction: row; align-items: center; padding: 3px;
      border: 1px solid rgba(110,146,196,.45); border-radius: 999px; background: rgba(21,33,54,.94);
      box-shadow: 0 3px 14px rgba(0,0,0,.5); backdrop-filter: blur(6px);
      font: 13px system-ui, -apple-system, sans-serif; transition: transform .22s ease, opacity .22s ease; }
    #gte-dock .gte-stack { display: flex; flex-direction: row; align-items: center; gap: 2px; }
    #gte-dock .gte-fab { width: 38px; height: 38px; padding: 0; margin: 0; display: flex; align-items: center; justify-content: center;
      border: 0; border-radius: 50%; background: transparent; color: #e8effc; cursor: pointer;
      -webkit-tap-highlight-color: transparent; touch-action: manipulation; user-select: none; }
    #gte-dock .gte-fab:active { background: rgba(110,146,196,.28); }
    #gte-dock svg { width: 18px; height: 18px; stroke: currentColor; fill: none; stroke-width: 2;
      stroke-linecap: round; stroke-linejoin: round; pointer-events: none; }
    #gte-dock .gte-handle { width: 24px; height: 38px; padding: 0; margin: 0 0 0 2px; display: flex; align-items: center; justify-content: center;
      border: 0; border-left: 1px solid rgba(110,146,196,.3); border-radius: 0; background: transparent; color: #7f96b8;
      cursor: pointer; -webkit-tap-highlight-color: transparent; }
    #gte-dock .gte-handle svg { width: 16px; height: 16px; }
    #gte-scroll-top-btn { display: none !important; }
    #gte-scroll-top-btn.gte-visible { display: flex !important; }
    body:not([data-gte-grid="1"]) #gte-mobile-toggle-btn { display: none !important; }
    /* tucked away: only a small tab on the right edge */
    #gte-dock[data-collapsed="1"] { left: auto; right: 0; bottom: calc(14px + env(safe-area-inset-bottom, 0px)); transform: none;
      padding: 0; border: 0; background: transparent; box-shadow: none; backdrop-filter: none; }
    #gte-dock[data-collapsed="1"] .gte-stack { display: none; }
    #gte-dock[data-collapsed="1"] .gte-handle { width: 22px; height: 46px; margin: 0; border: 1px solid rgba(110,146,196,.45);
      border-right: 0; border-radius: 12px 0 0 12px; background: rgba(21,33,54,.94); color: #e8effc; box-shadow: 0 3px 12px rgba(0,0,0,.4); }
    @media (min-width: 901px) {
      #gte-dock:not([data-collapsed="1"]) { bottom: calc(26px + env(safe-area-inset-bottom, 0px)); padding: 6px; }
      #gte-dock:not([data-collapsed="1"]) .gte-fab { width: 52px; height: 52px; }
      #gte-dock:not([data-collapsed="1"]) .gte-fab svg { width: 22px; height: 22px; }
      #gte-dock:not([data-collapsed="1"]) .gte-handle { width: 32px; height: 52px; }
    }

    /* ---------- toast ---------- */
    #gte-toast { position: fixed; left: 50%; transform: translateX(-50%); bottom: calc(62px + env(safe-area-inset-bottom, 0px)); z-index: 2147483641;
      max-width: min(70vw, 320px); padding: 8px 12px; border-radius: 10px; background: rgba(21,33,54,.97);
      border: 1px solid #344965; color: #e8effc; font: 12px/1.35 system-ui, sans-serif; box-shadow: 0 4px 14px rgba(0,0,0,.45);
      opacity: 0; pointer-events: none; transition: opacity .15s; }
    #gte-toast.gte-on { opacity: 1; }

    /* ---------- refresh sheet ---------- */
    #gte-sheet-overlay { position: fixed; inset: 0; z-index: 2147483647; background: rgba(8,13,23,.72);
      display: flex; align-items: flex-end; justify-content: center; font: 14px system-ui, -apple-system, sans-serif; color: #e8effc; }
    #gte-sheet-overlay .gte-sheet { width: 100%; max-width: 440px; max-height: 88vh; overflow-y: auto; box-sizing: border-box;
      padding: 14px 14px calc(14px + env(safe-area-inset-bottom, 0px)); background: #152136; border: 1px solid #2f435f;
      border-radius: 16px 16px 0 0; box-shadow: 0 -8px 30px rgba(0,0,0,.5); }
    @media (min-width: 600px) {
      #gte-sheet-overlay { align-items: center; }
      #gte-sheet-overlay .gte-sheet { border-radius: 14px; padding-bottom: 14px; }
    }
    #gte-sheet-overlay .gte-sheet-head { display: flex; align-items: center; justify-content: space-between; }
    #gte-sheet-overlay .gte-sheet-title { margin: 0; font-size: 16px; font-weight: 700; }
    #gte-sheet-overlay .gte-x { width: 32px; height: 32px; padding: 0; margin: 0; display: flex; align-items: center; justify-content: center;
      border: 0; border-radius: 8px; background: transparent; color: #a7b8d0; cursor: pointer; }
    #gte-sheet-overlay .gte-x svg { width: 18px; height: 18px; stroke: currentColor; fill: none; stroke-width: 2; stroke-linecap: round; }
    #gte-sheet-overlay .gte-status { min-height: 16px; margin: 4px 0 8px; color: #a7b8d0; font-size: 12px; line-height: 1.35; }
    #gte-sheet-overlay .gte-status.gte-err { color: #fca5a5; }
    #gte-sheet-overlay .gte-acc-list { display: flex; flex-direction: column; gap: 6px; }
    #gte-sheet-overlay .gte-acc { display: flex; align-items: center; gap: 11px; width: 100%;
      padding: 9px 12px; margin: 0; text-align: left; border: 1px solid #344965; border-radius: 12px; background: #1c2b42;
      color: #dbe9ff; font: inherit; cursor: pointer; box-sizing: border-box; }
    #gte-sheet-overlay .gte-acc.gte-last { border-color: #38bdf8; background: #173149; }
    #gte-sheet-overlay .gte-acc-avatar { width: 44px; height: 44px; flex: 0 0 44px; border-radius: 50%;
      object-fit: cover; border: 1.5px solid rgba(110,146,196,.48); background: #101b2c; display: block; }
    #gte-sheet-overlay .gte-acc-avatar-fallback { width: 44px; height: 44px; flex: 0 0 44px; border-radius: 50%;
      border: 1.5px solid rgba(110,146,196,.48); background: #1c2f4a; color: #dbe9ff;
      display: flex; align-items: center; justify-content: center; font-size: 16px; font-weight: 700; box-sizing: border-box; }
    #gte-sheet-overlay .gte-acc-main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 1px;
      padding-left: 11px; border-left: 1px solid rgba(110,146,196,.32); }
    #gte-sheet-overlay .gte-acc-head { display: flex; align-items: center; justify-content: space-between; gap: 6px; }
    #gte-sheet-overlay .gte-acc-name { font-weight: 700; font-size: 13.5px; color: #f0f6ff; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    #gte-sheet-overlay .gte-acc-sub { font-size: 11px; color: #8fa5c4; }
    #gte-sheet-overlay .gte-acc-tag { flex-shrink: 0; font-size: 9.5px; font-weight: 700; color: #38bdf8;
      padding: 1px 6px; border-radius: 999px; border: 1px solid rgba(56,189,248,.4); background: rgba(56,189,248,.1); }
    #gte-sheet-overlay .gte-uid-row { display: flex; gap: 6px; margin-top: 8px; }
    #gte-sheet-overlay .gte-uid-row input { flex: 1; min-width: 0; height: 38px; padding: 0 10px; margin: 0; background: #101b2c;
      color: #eaf1ff; border: 1px solid #405777; border-radius: 10px; font: inherit; box-sizing: border-box; }
    #gte-sheet-overlay .gte-uid-row button { height: 38px; padding: 0 14px; margin: 0; border: 1px solid #38bdf8; border-radius: 10px;
      background: #0f3a52; color: #e8f6ff; font: 600 13px system-ui; cursor: pointer; }
    #gte-sheet-overlay .gte-opts { margin-top: 10px; padding-top: 6px; border-top: 1px solid #263a56; }
    #gte-sheet-overlay .gte-opt { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 6px 10px;
      padding: 7px 2px; font-size: 13px; color: #dbe9ff; cursor: pointer; user-select: none; }
    #gte-sheet-overlay .gte-opt .gte-info { display: inline-flex; align-items: center; justify-content: center; width: 14px; height: 14px;
      margin-left: 6px; border: 1px solid #6e92c4; border-radius: 50%; box-sizing: border-box; color: #9fb3d1; font: 700 9px/1 system-ui, sans-serif;
      vertical-align: middle; cursor: pointer; }
    #gte-sheet-overlay .gte-opt .gte-tip { display: none; flex: 0 0 100%; color: #8fa5c4; font-size: 11px; line-height: 1.35; }
    #gte-sheet-overlay .gte-opt .gte-tip.gte-on { display: block; }
    #gte-sheet-overlay .gte-sw { -webkit-appearance: none; appearance: none; position: relative; flex-shrink: 0; width: 36px; height: 20px;
      margin: 0; border: 0; border-radius: 999px; background: #2a3d58; cursor: pointer; transition: background .15s; }
    #gte-sheet-overlay .gte-sw::after { content: ""; position: absolute; top: 2px; left: 2px; width: 16px; height: 16px;
      border-radius: 50%; background: #e8effc; transition: transform .15s; }
    #gte-sheet-overlay .gte-sw:checked { background: #0ea5e9; }
    #gte-sheet-overlay .gte-sw:checked::after { transform: translateX(16px); }
    #gte-sheet-overlay .gte-uid-preview { display: none; margin-top: 6px; padding: 8px 10px; border-radius: 10px;
      border: 1px solid #2f4a6b; background: #101b2c; color: #dbe9ff; font-size: 12px; line-height: 1.3;
      text-decoration: none; transition: border-color .15s ease; }
    #gte-sheet-overlay .gte-uid-preview.gte-on { display: flex; align-items: center; gap: 10px; }
    #gte-sheet-overlay a.gte-uid-preview:hover { border-color: rgba(56,189,248,.65); }
    #gte-sheet-overlay .gte-uid-preview-avatar { width: 40px; height: 40px; flex: 0 0 40px; border-radius: 50%;
      object-fit: cover; border: 1.5px solid rgba(110,146,196,.48); background: #101b2c; display: block; }
    #gte-sheet-overlay .gte-uid-preview-fallback { width: 40px; height: 40px; flex: 0 0 40px; border-radius: 50%;
      border: 1.5px solid rgba(110,146,196,.48); background: #1c2f4a; color: #dbe9ff;
      display: flex; align-items: center; justify-content: center; font-size: 15px; font-weight: 700; box-sizing: border-box; }
    #gte-sheet-overlay .gte-uid-preview-body { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 1px;
      padding-left: 10px; border-left: 1px solid rgba(110,146,196,.32); }
    #gte-sheet-overlay .gte-uid-preview-head { display: flex; flex-direction: column; align-items: flex-start; gap: 1px; }
    #gte-sheet-overlay .gte-uid-preview-name { font-weight: 700; color: #f0f6ff; font-size: 13px; }
    #gte-sheet-overlay .gte-uid-preview-meta { font-size: 11px; color: #8fa5c4; }
    #gte-sheet-overlay .gte-uid-preview-sig { margin-top: 2px; color: #a7c0e0; font-size: 11.5px; word-break: break-word; }
    #gte-sheet-overlay .gte-acc-sig { margin-top: 2px; font-size: 11px; color: #9eb4d3;
      white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    #gte-sheet-overlay .gte-foot { margin-top: 6px; font-size: 11px; color: #6f86a6; }
    #gte-sheet-overlay button:disabled, #gte-sheet-overlay input:disabled { opacity: .55; pointer-events: none; }

    /* ---------- universal player profile banner (avatar left, info right, clickable) ---------- */
    #gte-profile-bar { margin: 8px 0 10px; padding: 10px 18px 10px 12px; border-radius: 13px;
      border: 1px solid #2f4362; background: linear-gradient(180deg, rgba(26,42,64,.95), rgba(18,30,46,.95));
      color: #e8effc; font: 13px/1.32 system-ui, -apple-system, sans-serif; box-sizing: border-box;
      display: inline-flex; flex-direction: row; align-items: center; gap: 12px; width: fit-content; min-width: 270px; max-width: 100%;
      text-decoration: none; cursor: pointer; transition: border-color .15s ease, transform .15s ease, box-shadow .15s ease; }
    #gte-profile-bar:hover { border-color: rgba(56,189,248,.65); box-shadow: 0 4px 16px rgba(0,0,0,.35); }
    #gte-profile-bar:active { transform: scale(0.99); }
    @media (max-width: 600px) {
      #gte-profile-bar { display: flex; width: 100%; min-width: 0; padding: 9px 11px; gap: 10px; }
    }
    #gte-profile-bar .gte-prof-avatar { width: 56px; height: 56px; flex: 0 0 56px; border-radius: 50%;
      object-fit: cover; border: 2px solid rgba(110,146,196,.48); background: #101b2c; display: block; }
    #gte-profile-bar .gte-prof-avatar-fallback { width: 56px; height: 56px; flex: 0 0 56px; border-radius: 50%;
      border: 2px solid rgba(110,146,196,.48); background: #1c2f4a; color: #dbe9ff;
      display: flex; align-items: center; justify-content: center; font-size: 21px; font-weight: 700; box-sizing: border-box; }
    @media (max-width: 600px) {
      #gte-profile-bar .gte-prof-avatar,
      #gte-profile-bar .gte-prof-avatar-fallback { width: 48px; height: 48px; flex: 0 0 48px; font-size: 18px; }
    }
    #gte-profile-bar .gte-prof-info { flex: 0 1 auto; min-width: 0; display: flex; flex-direction: column; gap: 2px; align-items: flex-start;
      padding-left: 12px; border-left: 1px solid rgba(110,146,196,.32); }
    @media (max-width: 600px) {
      #gte-profile-bar .gte-prof-info { padding-left: 10px; }
    }
    #gte-profile-bar .gte-prof-head { display: flex; align-items: center; justify-content: flex-start; gap: 8px; flex-wrap: wrap; }
    #gte-profile-bar .gte-prof-name { font-size: 17px; font-weight: 700; color: #f8fbff; letter-spacing: 0.01em; }
    #gte-profile-bar .gte-prof-pill { padding: 2px 8px; border-radius: 999px; font-size: 11.5px; font-weight: 600;
      background: rgba(56,189,248,.14); border: 1px solid rgba(56,189,248,.35); color: #bae6fd; white-space: nowrap; }
    #gte-profile-bar .gte-prof-uid { font-size: 12px; font-weight: 500; color: #9eb4d3; white-space: nowrap; }
    #gte-profile-bar .gte-prof-sig { font-size: 13px; color: #cbdcf2; word-break: break-word; }
  `;
