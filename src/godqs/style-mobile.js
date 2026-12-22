export const MOBILE_CSS = `  /* ---------------- bottom nav bar ---------------- */
  html[data-gl-nav="true"]:not([data-gl-nav-pos="top"]) body {
    padding-bottom: calc(var(--gl-nav-h) + env(safe-area-inset-bottom));
  }
  html[data-gl-nav="true"][data-gl-nav-pos="floating"] body {
    padding-bottom: calc(var(--gl-nav-h) + 18px + env(safe-area-inset-bottom));
  }
  html[data-gl-nav="true"][data-gl-nav-pos="top"] body {
    padding-top: var(--gl-nav-h);
  }

  html[data-gl-nav="true"] #gl-nav {
    display: flex;
    flex-direction: row;
    align-items: center;
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: 1250;
    height: calc(var(--gl-nav-h) + env(safe-area-inset-bottom));
    padding: 4px 6px env(safe-area-inset-bottom) 6px;
    background: var(--gl-nav-bg, #141c2f);
    border-top: 1px solid rgba(255, 255, 255, 0.1);
    box-shadow: 0 -2px 12px rgba(0, 0, 0, 0.38);
    box-sizing: border-box;
    font-family: "Roboto", "Helvetica", "Arial", sans-serif;
    user-select: none;
    transition: transform .22s ease, opacity .22s ease;
    touch-action: manipulation;
  }

  #gl-nav .gl-nav-items {
    display: grid;
    grid-template-columns: repeat(var(--gl-nav-cols, 5), minmax(0, 1fr));
    align-items: stretch;
    flex: 1 1 auto;
    min-width: 0;
    height: 100%;
    gap: 2px;
  }


  html[data-gl-nav="true"][data-gl-nav-pos="top"] #gl-nav {
    top: 0;
    bottom: auto;
    height: var(--gl-nav-h);
    padding: 4px 6px;
    border-top: 0;
    border-bottom: 1px solid rgba(255, 255, 255, 0.12);
    box-shadow: 0 2px 12px rgba(0, 0, 0, 0.38);
  }

  html[data-gl-nav="true"][data-gl-nav-pos="floating"] #gl-nav {
    left: 50%;
    right: auto;
    transform: translateX(-50%);
    width: min(calc(100vw - 16px), 420px);
    bottom: calc(10px + env(safe-area-inset-bottom));
    height: var(--gl-nav-h);
    padding: 3px 4px 3px 6px;
    border: 1px solid rgba(255, 255, 255, 0.18);
    border-radius: 999px;
    box-shadow: 0 6px 22px rgba(0, 0, 0, 0.48);
  }
  /* Compact floating pill: icon-only tight dock (matches exploration.user.js) */
  html[data-gl-nav="true"][data-gl-nav-pos="floating"][data-gl-nav-size="compact"] #gl-nav:not([data-collapsed="1"]) {
    width: auto;
    height: auto;
    padding: 3px;
    gap: 2px;
  }
  html[data-gl-nav="true"][data-gl-nav-pos="floating"][data-gl-nav-size="compact"] #gl-nav .gl-nav-items {
    display: flex;
    flex-direction: row;
    align-items: center;
    gap: 2px;
    flex: 0 0 auto;
  }
  html[data-gl-nav="true"][data-gl-nav-pos="floating"][data-gl-nav-size="compact"] #gl-nav .gl-nav-item {
    width: 38px;
    height: 38px;
    padding: 0;
    gap: 0;
  }
  /* Compact: sleek icon-only bar */
  html[data-gl-nav="true"][data-gl-nav-size="compact"] #gl-nav .gl-nav-label {
    display: none;
  }
  html[data-gl-nav="true"][data-gl-nav-size="compact"] #gl-nav .gl-nav-item {
    gap: 0;
  }
  html[data-gl-nav="true"][data-gl-nav-size="compact"] #gl-nav .gl-nav-item svg {
    width: 21px;
    height: 21px;
  }
  html[data-gl-nav="true"][data-gl-nav-pos="floating"][data-gl-nav-size="compact"] #gl-nav .gl-nav-item svg {
    width: 19px;
    height: 19px;
  }

  /* Normal: clean Material 3 / iOS standard */
  html[data-gl-nav="true"][data-gl-nav-size="normal"] #gl-nav .gl-nav-item {
    gap: 3px;
    padding: 4px 3px;
  }
  html[data-gl-nav="true"][data-gl-nav-size="normal"] #gl-nav .gl-nav-item svg {
    width: 21px;
    height: 21px;
  }
  html[data-gl-nav="true"][data-gl-nav-size="normal"] #gl-nav .gl-nav-label {
    font-size: 0.7rem;
    font-weight: 500;
  }

  /* Large: spacious modern tab bar (larger icons, bolder labels, generous tap area) */
  html[data-gl-nav="true"][data-gl-nav-size="large"] #gl-nav .gl-nav-item {
    gap: 5px;
    padding: 7px 6px;
  }
  html[data-gl-nav="true"]:not([data-gl-nav-pos="floating"])[data-gl-nav-size="large"] #gl-nav .gl-nav-item {
    border-radius: 12px;
  }
  html[data-gl-nav="true"][data-gl-nav-size="large"] #gl-nav .gl-nav-item svg {
    width: 26px;
    height: 26px;
    stroke-width: 1.9;
  }
  html[data-gl-nav="true"][data-gl-nav-size="large"] #gl-nav .gl-nav-label {
    font-size: 0.78rem;
    font-weight: 600;
    letter-spacing: 0.015em;
  }
  html[data-gl-nav="true"][data-gl-nav-pos="floating"][data-gl-nav-size="large"] #gl-nav:not([data-collapsed="1"]) {
    width: min(calc(100vw - 12px), 460px);
    padding: 5px 6px 5px 8px;
  }

  /* Collapsible handle (shown on floating nav bar) */
  #gl-nav .gl-nav-handle {
    display: none;
    appearance: none;
    background: transparent;
    border: none;
    border-left: 1px solid rgba(255, 255, 255, 0.14);
    color: rgba(255, 255, 255, 0.72);
    width: 28px;
    height: 100%;
    min-height: 36px;
    padding: 0;
    margin: 0 0 0 2px;
    flex: 0 0 28px;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    border-radius: 0 999px 999px 0;
    transition: color .15s ease, transform .15s ease;
    -webkit-tap-highlight-color: transparent;
    touch-action: manipulation;
  }
  #gl-nav .gl-nav-handle:active {
    transform: scale(0.92);
    color: #fff;
  }
  #gl-nav .gl-nav-handle svg {
    width: 17px;
    height: 17px;
    display: block;
    fill: none;
    stroke: currentColor;
    stroke-width: 2.2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  html[data-gl-nav="true"][data-gl-nav-pos="floating"] #gl-nav .gl-nav-handle {
    display: flex;
  }

  /* Collapsed floating pill tucked to the right edge as a pull tab */
  html[data-gl-nav="true"][data-gl-nav-pos="floating"] #gl-nav[data-collapsed="1"] {
    left: auto;
    right: 0;
    transform: none;
    width: 24px;
    min-width: 24px;
    height: 46px;
    padding: 0;
    gap: 0;
    border-radius: 14px 0 0 14px;
    border-right: 0;
    justify-content: center;
    align-items: center;
    opacity: 0.92;
  }
  html[data-gl-nav="true"][data-gl-nav-pos="floating"] #gl-nav[data-collapsed="1"] .gl-nav-items {
    display: none !important;
  }
  html[data-gl-nav="true"][data-gl-nav-pos="floating"] #gl-nav[data-collapsed="1"] .gl-nav-handle {
    display: flex;
    border-left: 0;
    margin: 0;
    width: 100%;
    height: 100%;
    min-height: 0;
    flex: 1 1 auto;
    border-radius: 14px 0 0 14px;
  }

  html[data-gl-nav="true"][data-gl-typing="true"] #gl-nav,
  html[data-gl-nav="true"][data-gl-nav-hidden="true"] #gl-nav {
    transform: translate3d(0, 130%, 0);
    opacity: 0;
    pointer-events: none;
  }
  html[data-gl-nav="true"][data-gl-nav-pos="floating"][data-gl-typing="true"] #gl-nav,
  html[data-gl-nav="true"][data-gl-nav-pos="floating"][data-gl-nav-hidden="true"] #gl-nav:not([data-collapsed="1"]) {
    transform: translate(-50%, calc(100% + 26px));
    opacity: 0;
    pointer-events: none;
  }
  html[data-gl-nav="true"][data-gl-nav-pos="floating"][data-gl-nav-hidden="true"] #gl-nav[data-collapsed="1"] {
    transform: translate3d(110%, 0, 0);
    opacity: 0;
    pointer-events: none;
  }
  html[data-gl-nav="true"][data-gl-nav-pos="top"][data-gl-typing="true"] #gl-nav,
  html[data-gl-nav="true"][data-gl-nav-pos="top"][data-gl-nav-hidden="true"] #gl-nav {
    transform: translate3d(0, -130%, 0);
    opacity: 0;
    pointer-events: none;
  }

  #gl-nav .gl-nav-item {
    appearance: none;
    background: transparent;
    border: none;
    color: rgba(255, 255, 255, 0.62);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 2px;
    padding: 3px 2px;
    border-radius: 999px;
    touch-action: manipulation;
    cursor: pointer;
    position: relative;
    min-width: 0;
    outline: none;
    -webkit-tap-highlight-color: transparent;
    transition: none;
  }
  html:not([data-gl-nav-pos="floating"]) #gl-nav .gl-nav-item {
    border-radius: 8px;
  }

  #gl-nav .gl-nav-item svg {
    width: 20px;
    height: 20px;
    flex-shrink: 0;
    pointer-events: none;
  }

  #gl-nav .gl-nav-label {
    font-size: 0.68rem;
    font-weight: 500;
    line-height: 1.1;
    letter-spacing: 0.02em;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    max-width: 100%;
    pointer-events: none;
  }

  #gl-nav .gl-nav-item.is-active {
    color: var(--gl-nav-accent, #90caf9);
    background: color-mix(in srgb, var(--gl-nav-accent, #90caf9) 16%, transparent);
  }

  #gl-nav .gl-nav-item.is-active::before {
    content: "";
    position: absolute;
    top: -3px;
    left: 28%;
    right: 28%;
    height: 2px;
    border-radius: 999px;
    background: var(--gl-nav-accent, #90caf9);
  }
  html[data-gl-nav-pos="floating"] #gl-nav .gl-nav-item.is-active::before {
    display: none;
  }
  html[data-gl-nav-pos="top"] #gl-nav .gl-nav-item.is-active::before {
    top: auto;
    bottom: -3px;
  }

  #gl-nav .gl-nav-item:active {
    background: transparent;
  }
  #gl-nav .gl-nav-item.is-active:active {
    background: color-mix(in srgb, var(--gl-nav-accent, #90caf9) 16%, transparent);
  }

  /* ---------------- team page: the two top tab bars ---------------- */
  html[data-gl="on"][data-gl-ui="on"] [data-gl="chartabs"],
  html[data-gl="on"][data-gl-ui="on"] [data-gl="subtabs"] {
    min-height: 0 !important;
    height: auto !important;
    overflow: visible !important;
  }

  html[data-gl="on"][data-gl-ui="on"] [data-gl="chartabs"] .MuiTabs-scroller,
  html[data-gl="on"][data-gl-ui="on"] [data-gl="subtabs"] .MuiTabs-scroller {
    overflow: visible !important;
    height: auto !important;
    position: static !important;
  }

  html[data-gl="on"][data-gl-ui="on"] [data-gl="chartabs"] .MuiTabs-scrollButtons,
  html[data-gl="on"][data-gl-ui="on"] [data-gl="chartabs"] .MuiTabs-indicator,
  html[data-gl="on"][data-gl-ui="on"] [data-gl="subtabs"] .MuiTabs-scrollButtons,
  html[data-gl="on"][data-gl-ui="on"] [data-gl="subtabs"] .MuiTabs-indicator {
    display: none !important;
  }

  html[data-gl="on"][data-gl-ui="on"] [data-gl="chartabs"] .MuiTabs-flexContainer,
  html[data-gl="on"][data-gl-ui="on"] [data-gl="subtabs"] .MuiTabs-flexContainer {
    display: flex !important;
    flex-wrap: wrap !important;
    justify-content: center !important;
    align-items: stretch !important;
    width: 100% !important;
    min-width: 0 !important;
    gap: 4px !important;
    padding: 4px !important;
    border-radius: 10px !important;
    background: rgba(255, 255, 255, 0.025) !important;
    border: 1px solid rgba(148, 163, 184, 0.15) !important;
    box-sizing: border-box !important;
  }

  html[data-gl="on"][data-gl-ui="on"] [data-gl="chartabs"] .MuiTab-root,
  html[data-gl="on"][data-gl-ui="on"] [data-gl="subtabs"] .MuiTab-root {
    display: inline-flex !important;
    flex: 1 1 auto !important;
    min-width: 0 !important;
    max-width: 100% !important;
    min-height: 38px !important;
    height: auto !important;
    padding: 6px 10px !important;
    margin: 0 !important;
    font-size: 0.8rem !important;
    font-weight: 500 !important;
    line-height: 1.2 !important;
    justify-content: center !important;
    align-items: center !important;
    text-align: center !important;
    text-transform: none !important;
    border-radius: 8px !important;
    border: 1px solid rgba(255, 255, 255, 0.1) !important;
    background: rgba(15, 23, 42, 0.72) !important;
    gap: 5px !important;
    box-sizing: border-box !important;
  }

  html[data-gl="on"][data-gl-ui="on"] [data-gl="chartabs"] .MuiTab-root.Mui-selected,
  html[data-gl="on"][data-gl-ui="on"] [data-gl="subtabs"] .MuiTab-root.Mui-selected {
    color: #e0f2fe !important;
    background: rgba(56, 189, 248, 0.16) !important;
    border-color: rgba(56, 189, 248, 0.58) !important;
  }

  html[data-gl="on"][data-gl-ui="on"] [data-gl="chartabs"] .MuiTab-root img,
  html[data-gl="on"][data-gl-ui="on"] [data-gl="chartabs"] .MuiTab-root .MuiAvatar-root,
  html[data-gl="on"][data-gl-ui="on"] [data-gl="subtabs"] .MuiTab-root img,
  html[data-gl="on"][data-gl-ui="on"] [data-gl="subtabs"] .MuiTab-root .MuiAvatar-root {
    width: 20px !important;
    height: 20px !important;
    margin: 0 !important;
    flex-shrink: 0 !important;
    border-radius: 50% !important;
    object-fit: cover !important;
  }

  html[data-gl="on"][data-gl-ui="on"] [data-gl="chartabs"] .MuiTab-root .MuiSvgIcon-root,
  html[data-gl="on"][data-gl-ui="on"] [data-gl="subtabs"] .MuiTab-root .MuiSvgIcon-root {
    font-size: 15px !important;
    width: 15px !important;
    height: 15px !important;
    margin: 0 !important;
    flex-shrink: 0 !important;
  }


  /* ---------------- Settings page: compact unified mobile layout ---------------- */
  html[data-gl="on"][data-gl-route="settings"] #root .MuiContainer-root {
    max-width: 100% !important;
    overflow-x: hidden !important;
    box-sizing: border-box !important;
  }

  html[data-gl="on"][data-gl-route="settings"] #root .MuiCard-root,
  html[data-gl="on"][data-gl-route="settings"] #root .MuiPaper-root {
    max-width: 100% !important;
    box-sizing: border-box !important;
  }

  html[data-gl="on"][data-gl-route="settings"] #root .MuiCard-root {
    overflow: hidden !important;
    border-radius: 10px !important;
  }

  html[data-gl="on"][data-gl-route="settings"] #root .MuiCardContent-root {
    padding: 10px 10px !important;
    box-sizing: border-box !important;
    min-width: 0 !important;
    width: 100% !important;
    overflow-x: hidden !important;
  }

  html[data-gl="on"][data-gl-route="settings"] #root .MuiCardHeader-root {
    padding: 8px 12px !important;
  }

  html[data-gl="on"][data-gl-route="settings"] #root .MuiTypography-root {
    overflow-wrap: break-word !important;
    word-break: break-word !important;
    max-width: 100% !important;
  }

  /* 1) Top Settings row: Language + Let it snow side-by-side full width */
  html[data-gl="on"][data-gl-route="settings"] [data-gl-s="lang-row"] {
    display: grid !important;
    grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
    gap: 8px !important;
    width: 100% !important;
    align-items: stretch !important;
    box-sizing: border-box !important;
    margin: 0 !important;
  }

  html[data-gl="on"][data-gl-route="settings"] [data-gl-s="lang-row"] > * {
    width: 100% !important;
    max-width: 100% !important;
    min-width: 0 !important;
    margin: 0 !important;
    box-sizing: border-box !important;
  }

  html[data-gl="on"][data-gl-route="settings"] [data-gl-s="lang-row"] .MuiButton-root,
  html[data-gl="on"][data-gl-route="settings"] [data-gl-s="lang-row"] .MuiButtonBase-root {
    width: 100% !important;
    min-height: 36px !important;
    height: 100% !important;
    padding: 5px 8px !important;
    font-size: 12px !important;
    line-height: 1.2 !important;
    white-space: nowrap !important;
    display: inline-flex !important;
    align-items: center !important;
    justify-content: center !important;
    text-transform: none !important;
    border-radius: 8px !important;
    box-sizing: border-box !important;
  }

  /* Silly Optimizer button grid (2x2 clean) */
  html[data-gl="on"][data-gl-route="settings"] [data-gl-s="btnrow"] {
    display: grid !important;
    grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
    gap: 8px !important;
    width: 100% !important;
    box-sizing: border-box !important;
  }

  html[data-gl="on"][data-gl-route="settings"] [data-gl-s="btnrow"] > .MuiButton-root,
  html[data-gl="on"][data-gl-route="settings"] [data-gl-s="btnrow"] > .MuiButtonBase-root,
  html[data-gl="on"][data-gl-route="settings"] [data-gl-s="btnrow"] > .MuiBox-root {
    width: 100% !important;
    min-width: 0 !important;
    min-height: 36px !important;
    height: auto !important;
    padding: 6px 8px !important;
    font-size: 12px !important;
    line-height: 1.2 !important;
    white-space: normal !important;
    text-align: center !important;
    border-radius: 8px !important;
    box-sizing: border-box !important;
    margin: 0 !important;
  }

  /* 2) Storage Usage card: clean spacing, centered ring, crisp table */
  html[data-gl="on"][data-gl-route="settings"] [data-gl-s="storage-card"] {
    width: 100% !important;
    overflow: hidden !important;
  }

  html[data-gl="on"][data-gl-route="settings"] [data-gl-s="storage-card"] p,
  html[data-gl="on"][data-gl-route="settings"] [data-gl-s="storage-card"] .MuiTypography-body1,
  html[data-gl="on"][data-gl-route="settings"] [data-gl-s="storage-card"] .MuiTypography-body2 {
    font-size: 13px !important;
    line-height: 1.45 !important;
    max-width: 100% !important;
    overflow-wrap: break-word !important;
  }

  html[data-gl="on"][data-gl-route="settings"] [data-gl-s="storage-row"] {
    display: flex !important;
    flex-direction: column !important;
    align-items: center !important;
    gap: 14px !important;
    width: 100% !important;
    box-sizing: border-box !important;
  }

  html[data-gl="on"][data-gl-route="settings"] [data-gl-s="storage-table"] {
    width: 100% !important;
    max-width: 100% !important;
    border-collapse: collapse !important;
    font-size: 12.5px !important;
  }

  html[data-gl="on"][data-gl-route="settings"] [data-gl-s="storage-table"] th,
  html[data-gl="on"][data-gl-route="settings"] [data-gl-s="storage-table"] td {
    padding: 6px 6px !important;
    border-bottom: 1px solid rgba(148, 163, 184, 0.12) !important;
    white-space: nowrap !important;
  }

  html[data-gl="on"][data-gl-route="settings"] [data-gl-s="storage-table"] td:last-child,
  html[data-gl="on"][data-gl-route="settings"] [data-gl-s="storage-table"] th:last-child {
    text-align: right !important;
    font-variant-numeric: tabular-nums !important;
  }

  /* 3) Database section wrapper stays vertical full-width */
  html[data-gl="on"][data-gl-route="settings"] [data-gl-s="db-section"] {
    display: flex !important;
    flex-direction: column !important;
    align-items: stretch !important;
    width: 100% !important;
    gap: 0 !important;
  }

  html[data-gl="on"][data-gl-route="settings"] [data-gl-s="db-hdr"] .gl-tm-db-status {
    flex-shrink: 0 !important;
  }

  /* Each Database card: full width, zero clipping */
  html[data-gl="on"][data-gl-route="settings"] [data-gl-s="db-card"] {
    width: 100% !important;
    max-width: 100% !important;
    box-sizing: border-box !important;
    overflow: hidden !important;
    border-radius: 10px !important;
  }

  html[data-gl="on"][data-gl-route="settings"] [data-gl-s="db-card-top"] {
    display: flex !important;
    flex-wrap: wrap !important;
    align-items: center !important;
    gap: 8px !important;
    width: 100% !important;
    box-sizing: border-box !important;
    margin-bottom: 10px !important;
  }

  html[data-gl="on"][data-gl-route="settings"] [data-gl-s="db-card-top"] > * {
    min-width: 0 !important;
    box-sizing: border-box !important;
  }

  html[data-gl="on"][data-gl-route="settings"] [data-gl-s="db-card-top"] .MuiFormControl-root,
  html[data-gl="on"][data-gl-route="settings"] [data-gl-s="db-card-top"] .MuiTextField-root {
    flex: 1 1 100% !important;
    width: 100% !important;
    margin: 0 !important;
  }

  html[data-gl="on"][data-gl-route="settings"] [data-gl-s="db-card-top"] .MuiChip-root,
  html[data-gl="on"][data-gl-route="settings"] [data-gl-s="db-card-top"] .MuiButton-root {
    flex: 1 1 auto !important;
    min-height: 36px !important;
    white-space: nowrap !important;
    margin: 0 !important;
    border-radius: 8px !important;
  }

  /* Force the database body (stats + 4 buttons + timestamp) to stack vertically! */
  html[data-gl="on"][data-gl-route="settings"] [data-gl-s="db-card-body"] {
    display: flex !important;
    flex-direction: column !important;
    align-items: stretch !important;
    gap: 7px !important;
    width: 100% !important;
    max-width: 100% !important;
    box-sizing: border-box !important;
  }

  html[data-gl="on"][data-gl-route="settings"] [data-gl-s="db-card-body"] > * {
    width: 100% !important;
    max-width: 100% !important;
    min-width: 0 !important;
    flex: none !important;
    margin: 0 !important;
    box-sizing: border-box !important;
  }

  /* Stats block inside each Database card: crisp 2-column grid */
  html[data-gl="on"][data-gl-route="settings"] [data-gl-s="db-stats"] {
    display: grid !important;
    grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
    gap: 6px 12px !important;
    width: 100% !important;
    max-width: 100% !important;
    padding: 8px 10px !important;
    border-radius: 8px !important;
    background: rgba(15, 23, 42, 0.5) !important;
    border: 1px solid rgba(148, 163, 184, 0.18) !important;
    box-sizing: border-box !important;
  }

  html[data-gl="on"][data-gl-route="settings"] [data-gl-s="db-stats"] > * {
    font-size: 13px !important;
    line-height: 1.4 !important;
    white-space: nowrap !important;
    overflow: hidden !important;
    text-overflow: ellipsis !important;
    margin: 0 !important;
    min-width: 0 !important;
  }

  html[data-gl="on"][data-gl-route="settings"] [data-gl-s="db-right"] {
    display: flex !important;
    flex-direction: column !important;
    align-items: stretch !important;
    gap: 6px !important;
    width: 100% !important;
    max-width: 100% !important;
    min-width: 0 !important;
    flex: none !important;
    margin: 0 !important;
    padding: 0 !important;
    box-sizing: border-box !important;
  }

  html[data-gl="on"][data-gl-route="settings"] [data-gl-s="db-actions"] {
    display: grid !important;
    grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
    gap: 6px !important;
    width: 100% !important;
    max-width: 100% !important;
    margin: 0 !important;
    padding: 0 !important;
    box-sizing: border-box !important;
  }

  html[data-gl="on"][data-gl-route="settings"] [data-gl-s="db-actions"] > * {
    width: 100% !important;
    max-width: 100% !important;
    min-width: 0 !important;
    flex: none !important;
    margin: 0 !important;
    padding: 0 !important;
    box-sizing: border-box !important;
  }

  html[data-gl="on"][data-gl-route="settings"] [data-gl-s="db-actions"] .MuiButton-root,
  html[data-gl="on"][data-gl-route="settings"] [data-gl-s="db-actions"] button,
  html[data-gl="on"][data-gl-route="settings"] [data-gl-s="db-actions"] label {
    width: 100% !important;
    max-width: 100% !important;
    min-width: 0 !important;
    min-height: 36px !important;
    padding: 6px 8px !important;
    font-size: 12.5px !important;
    justify-content: center !important;
    border-radius: 8px !important;
    margin: 0 !important;
    white-space: nowrap !important;
    overflow: hidden !important;
    box-sizing: border-box !important;
  }

  /* Timestamp centered cleanly at bottom */
  html[data-gl="on"][data-gl-route="settings"] [data-gl-s="db-time"] {
    text-align: center !important;
    font-size: 12px !important;
    opacity: 0.78 !important;
    width: 100% !important;
  }
}

`;
