export function mobileLayoutCss(COLLAPSE_ALL_ID, TOGGLE_ID) {
  return `
      /* High-contrast progress bars (Table View, Card View, and Totals tab) */
      .tbar,
      .grid .row.data .bar,
      .grid .row.data > :nth-child(4) .track,
      .grid .row.data > :nth-child(4) > div {
        height: 8px !important;
        background: #172336 !important;
        border: 1px solid rgba(110, 146, 196, 0.3) !important;
        border-radius: 999px !important;
        overflow: hidden !important;
        box-sizing: border-box !important;
      }
      .tbar > i,
      .grid .row.data .bar > i,
      .grid .row.data .bar > span,
      .grid .row.data > :nth-child(4) .track > i,
      .grid .row.data > :nth-child(4) > div > i,
      .grid .row.data > :nth-child(4) > div > div {
        display: block !important;
        height: 100% !important;
        border-radius: 999px !important;
        background: linear-gradient(90deg, #3b82f6, #38bdf8) !important;
        box-shadow: 0 0 8px rgba(56, 189, 248, 0.4) !important;
      }
      .tok .tbar > i,
      .grid .row.data.finished .bar > i,
      .grid .row.data.finished .bar > span,
      .grid .row.data.finished > :nth-child(4) .track > i,
      .grid .row.data.finished > :nth-child(4) > div > i,
      .grid .row.data.finished > :nth-child(4) > div > div {
        background: linear-gradient(90deg, #22c55e, #4ade80) !important;
        box-shadow: 0 0 8px rgba(74, 222, 128, 0.4) !important;
      }

      /* Dim completed region subtotals so unfinished regions stand out */
      .grid > .row.subtotal.gte-subtotal-done {
        opacity: 0.62 !important;
      }

      /* Desktop (> 900px): balanced toolbar & single-row 9-region filter bar */
      @media (min-width: 901px) {
        .gte-exp-toolbar {
          display: grid !important;
          grid-template-columns: repeat(6, minmax(0, 1fr)) !important;
          gap: 8px !important;
          align-items: stretch !important;
        }
        .gte-exp-toolbar .sw {
          grid-column: span 2 !important;
          width: 100% !important;
          margin: 0 !important;
          justify-content: space-between !important;
          box-sizing: border-box !important;
        }
        .gte-exp-toolbar > button {
          grid-column: span 3 !important;
          width: 100% !important;
          margin: 0 !important;
          text-align: center !important;
          box-sizing: border-box !important;
        }
        .gte-filter-bar {
          display: flex !important;
          flex-direction: column !important;
          align-items: stretch !important;
          gap: 8px !important;
          width: 100% !important;
        }
        .gte-filter-bar input[placeholder*="Search subregions"] {
          flex: 0 0 auto !important;
          width: 100% !important;
          max-width: 100% !important;
          height: 40px !important;
          min-height: 0 !important;
          max-height: 42px !important;
          padding: 8px 12px !important;
          font-size: 14px !important;
          line-height: 1.3 !important;
          box-sizing: border-box !important;
        }

        /* Region extras & Totals toolbar: match mobile's clean full-width switch + 2-button row */
        .toolbar:not(.gte-exp-toolbar) {
          display: grid !important;
          grid-template-columns: 1fr 1fr !important;
          gap: 8px !important;
          padding: 10px !important;
          width: 100% !important;
          box-sizing: border-box !important;
        }
        .toolbar:not(.gte-exp-toolbar) .sw {
          grid-column: 1 / -1 !important;
          width: 100% !important;
          min-height: 38px !important;
          padding: 6px 12px !important;
          margin: 0 !important;
          justify-content: space-between !important;
          box-sizing: border-box !important;
        }
        .toolbar:not(.gte-exp-toolbar) > button {
          width: 100% !important;
          margin: 0 !important;
          padding: 10px 8px !important;
          text-align: center !important;
          box-sizing: border-box !important;
        }
        .gte-region-chips {
          display: grid !important;
          grid-template-columns: repeat(9, minmax(0, 1fr)) !important;
          gap: 6px !important;
          width: 100% !important;
          box-sizing: border-box !important;
        }
        .gte-region-chips > button {
          width: 100% !important;
          min-width: 0 !important;
          margin: 0 !important;
          padding: 8px 4px !important;
          text-align: center !important;
          justify-content: center !important;
          white-space: nowrap !important;
          overflow: hidden !important;
          text-overflow: ellipsis !important;
          box-sizing: border-box !important;
        }
      }

      /* Totals tab: keep odd last stat card full-width on both desktop & mobile */
      .tstrip > .card:last-child:nth-child(odd) {
        grid-column: 1 / -1 !important;
      }

      /* Totals tab: unified polished Chest Cross-Check on both desktop & mobile */
      .tpanel .teq.gte-eq-row {
        display: grid !important;
        grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr) !important;
        gap: 10px 8px !important;
        align-items: stretch !important;
        margin: 10px 0 8px !important;
      }
      .tpanel .teq.gte-eq-row > span:not(.tpill):not(.gte-eq-result) {
        display: flex !important;
        align-items: center !important;
        justify-content: center !important;
        font-size: 18px !important;
        font-weight: 700 !important;
        color: #8ea7ca !important;
        padding: 0 !important;
      }
      .tpanel .teq.gte-eq-row .tpill {
        display: flex !important;
        align-items: center !important;
        justify-content: center !important;
        text-align: center !important;
        min-width: 0 !important;
        width: 100% !important;
        padding: 9px 6px !important;
        border-radius: 10px !important;
        background: #182640 !important;
        border: 1px solid #3a5073 !important;
        color: #dbe9ff !important;
        font-size: 12.5px !important;
        font-weight: 600 !important;
        line-height: 1.25 !important;
        white-space: normal !important;
        box-sizing: border-box !important;
      }
      .tpanel .teq.gte-eq-row .gte-eq-result {
        grid-column: 1 / -1 !important;
        width: 100% !important;
        display: flex !important;
        justify-content: center !important;
        align-items: center !important;
        gap: 6px !important;
        padding: 9px 12px !important;
        margin: 0 !important;
        border-radius: 10px !important;
        background: rgba(239, 210, 160, 0.08) !important;
        border: 1px solid rgba(239, 210, 160, 0.28) !important;
        font-size: 21px !important;
        font-weight: 800 !important;
        color: #efd2a0 !important;
        box-sizing: border-box !important;
      }
      .tpanel .gte-eq-result .gold,
      .tpanel .teq .gold {
        font-size: 22px !important;
        font-weight: 800 !important;
        letter-spacing: 0.015em !important;
        white-space: nowrap !important;
      }
      .tpanel .tres {
        display: block !important;
        width: 100% !important;
        text-align: center !important;
        font-size: 13px !important;
        font-weight: 600 !important;
        padding: 9px 12px !important;
        border-radius: 10px !important;
        line-height: 1.35 !important;
        max-width: 100% !important;
        box-sizing: border-box !important;
      }

      /* On Region extras & Totals tabs:
         - Keep each tab's own toolbar (e.g. Region extras' "Hide completed")
         - Keep "Look up another UID" & "Save HTML snapshot" buttons
         - Hide Exploration-only toggles, Search/region filter bar, Collapse All button, and Card/Table floating toggle */
      body[data-gte-tab="extras"] .gte-exp-toolbar .sw,
      body[data-gte-tab="totals"] .gte-exp-toolbar .sw,
      body[data-gte-tab="extras"] .gte-filter-bar,
      body[data-gte-tab="totals"] .gte-filter-bar,
      body[data-gte-tab="extras"] #${COLLAPSE_ALL_ID},
      body[data-gte-tab="totals"] #${COLLAPSE_ALL_ID},
      body[data-gte-tab="extras"] #${TOGGLE_ID},
      body[data-gte-tab="totals"] #${TOGGLE_ID} {
        display: none !important;
      }

      /* Region Collapse controls (works in both Card & Table view) */
      .grid > .group.gte-collapsible {
        display: flex !important;
        align-items: center !important;
        justify-content: space-between !important;
        gap: 8px !important;
        cursor: pointer !important;
        user-select: none !important;
        -webkit-tap-highlight-color: transparent;
      }
      .gte-group-meta {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        flex-shrink: 0;
      }
      .gte-region-count {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        padding: 2px 7px;
        border-radius: 999px;
        background: rgba(110, 146, 196, 0.14);
        border: 1px solid rgba(110, 146, 196, 0.25);
        color: #a9c2e3;
        font-size: 11px;
        font-weight: 600;
        letter-spacing: 0.01em;
        line-height: 1.2;
      }
      .gte-collapse-icon {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 24px;
        height: 22px;
        border-radius: 6px;
        background: rgba(110, 146, 196, 0.16);
        border: 1px solid rgba(110, 146, 196, 0.35);
        color: #cfe0f7;
        font-size: 13px;
        line-height: 1;
        flex-shrink: 0;
      }
      body.gte-mobile-cards .grid > .row.data.gte-collapsed-row,
      .grid > .row.data.gte-collapsed-row,
      .gte-collapsed-row {
        display: none !important;
      }
      #${COLLAPSE_ALL_ID} {
        display: block;
        width: 100%;
        margin: 8px 0 6px;
        padding: 9px 12px;
        border: 1px solid #3a5073;
        border-radius: 10px;
        background: #16243a;
        color: #dce9fb;
        font: 600 13px system-ui, -apple-system, sans-serif;
        text-align: center;
        cursor: pointer;
        box-sizing: border-box;
      }
      #${COLLAPSE_ALL_ID}:active {
        background: #1f3352;
      }

      @media (max-width: 900px) {
        html, body {
          overflow-x: hidden !important;
          max-width: 100vw !important;
          width: 100% !important;
        }
        body {
          padding-bottom: 68px !important;
        }
        body > * {
          max-width: 100% !important;
          box-sizing: border-box !important;
        }

        /* Toolbar & buttons fix */
        .toolbar {
          display: grid !important;
          grid-template-columns: 1fr 1fr !important;
          gap: 8px !important;
          padding: 10px !important;
          width: 100% !important;
          box-sizing: border-box !important;
        }
        .toolbar .sw {
          grid-column: 1 / -1 !important;
          width: 100% !important;
          min-height: 38px !important;
          padding: 6px 12px !important;
          box-sizing: border-box !important;
          margin: 0 !important;
        }
        .toolbar .sw > span:first-child {
          font-size: 13px !important;
          line-height: 1.25 !important;
        }
        .toolbar > button {
          margin: 0 !important;
          margin-left: 0 !important;
          width: 100% !important;
          padding: 10px 8px !important;
          font-size: 13px !important;
          text-align: center !important;
          box-sizing: border-box !important;
          white-space: nowrap !important;
          overflow: hidden !important;
          text-overflow: ellipsis !important;
        }

        /* Compact page title */
        body h1 {
          font-size: clamp(22px, 7vw, 28px) !important;
          line-height: 1.15 !important;
          margin: 10px 0 4px !important;
        }

        /* Stat cards (both Exploration & Totals tabs) */
        .card {
          padding: 11px 12px !important;
          min-width: 0 !important;
          box-sizing: border-box !important;
        }
        .card-label {
          font-size: 11px !important;
          letter-spacing: 0.04em !important;
        }
        .card-value,
        .card-value.small {
          font-size: clamp(16px, 4.6vw, 22px) !important;
          line-height: 1.2 !important;
          white-space: nowrap !important;
          word-break: normal !important;
          overflow-wrap: normal !important;
        }
        .card-sub {
          font-size: 12px !important;
          line-height: 1.3 !important;
        }

        /* Search input & Region filter chips (fix vertical height + centered 3x3 grid) */
        input[placeholder*="Search subregions"] {
          flex: 0 0 auto !important;
          width: 100% !important;
          max-width: 100% !important;
          min-width: 0 !important;
          height: 42px !important;
          min-height: 0 !important;
          max-height: 44px !important;
          padding: 8px 12px !important;
          font-size: 14px !important;
          line-height: 1.3 !important;
          box-sizing: border-box !important;
        }
        .gte-filter-bar {
          display: flex !important;
          flex-direction: column !important;
          align-items: stretch !important;
          width: 100% !important;
          gap: 8px !important;
          box-sizing: border-box !important;
        }
        .gte-region-chips {
          display: grid !important;
          grid-template-columns: repeat(3, minmax(0, 1fr)) !important;
          gap: 6px !important;
          width: 100% !important;
          flex: 0 0 auto !important;
          box-sizing: border-box !important;
        }
        .gte-region-chips > button {
          width: 100% !important;
          min-width: 0 !important;
          margin: 0 !important;
          padding: 8px 4px !important;
          font-size: 12px !important;
          line-height: 1.2 !important;
          text-align: center !important;
          justify-content: center !important;
          align-items: center !important;
          white-space: nowrap !important;
          overflow: hidden !important;
          text-overflow: ellipsis !important;
          box-sizing: border-box !important;
        }

        /* =================================================================
           Totals tab: .totwrap, .tstrip, .tpair, .tpanel, .tbar, .teq
           ================================================================= */
        .totwrap,
        .totwrap > *,
        .tpair,
        .tpanel,
        .tpanel > * {
          max-width: 100% !important;
          min-width: 0 !important;
          box-sizing: border-box !important;
        }

        .tstrip {
          display: grid !important;
          grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
          gap: 10px !important;
          margin-bottom: 12px !important;
        }
        .tstrip > .card:last-child:nth-child(odd) {
          grid-column: 1 / -1 !important;
        }

        /* Stacked panels (.tpair > .tpanel) */
        .tpair {
          display: grid !important;
          grid-template-columns: 1fr !important;
          gap: 12px !important;
          min-width: 0 !important;
        }
        .tpanel {
          padding: 12px !important;
          overflow: hidden !important;
          width: 100% !important;
        }
        .tpanel:has(table) {
          padding: 4px 0 0 !important;
        }

        /* Unified Rarity table inside .tpanel (single clean card with hairline dividers) */
        .tpanel table {
          display: block !important;
          width: 100% !important;
          min-width: 0 !important;
          max-width: 100% !important;
          border-collapse: separate !important;
          border-spacing: 0 !important;
        }
        .tpanel table thead,
        .tpanel table th,
        .tpanel table tr:first-child {
          display: none !important;
        }
        .tpanel table tbody {
          display: flex !important;
          flex-direction: column !important;
          gap: 0 !important;
          width: 100% !important;
        }
        .tpanel table tr:not(:first-child) {
          display: grid !important;
          grid-template-columns: 1.25fr 1fr 1fr 0.75fr !important;
          grid-template-areas:
            "rarity opened max left"
            "bar bar bar bar" !important;
          gap: 6px 6px !important;
          align-items: center !important;
          padding: 11px 14px !important;
          border: none !important;
          border-bottom: 1px solid rgba(110, 146, 196, 0.16) !important;
          border-radius: 0 !important;
          background: transparent !important;
          box-sizing: border-box !important;
          width: 100% !important;
        }
        .tpanel table tr:last-child {
          border-top: 1px solid rgba(239, 210, 160, 0.35) !important;
          border-bottom: none !important;
          border-radius: 0 !important;
          background: rgba(239, 210, 160, 0.06) !important;
          padding: 12px 14px !important;
          font-weight: 700 !important;
        }
        .tpanel table tr:not(:first-child) td {
          display: block !important;
          padding: 0 !important;
          margin: 0 !important;
          border: none !important;
          background: transparent !important;
          min-width: 0 !important;
          width: auto !important;
          font-size: 13px !important;
          white-space: nowrap !important;
        }
        .tpanel table tr:not(:first-child) td:nth-child(1) {
          grid-area: rarity !important;
          text-align: left !important;
          font-weight: 600 !important;
        }
        .tpanel table tr:not(:first-child) td:nth-child(2) {
          grid-area: opened !important;
          text-align: right !important;
        }
        .tpanel table tr:not(:first-child) td:nth-child(2)::before {
          content: "OPENED";
          display: block;
          font-size: 9px;
          font-weight: 600;
          color: #7f97b8;
          letter-spacing: 0.04em;
        }
        .tpanel table tr:not(:first-child) td:nth-child(3) {
          grid-area: max !important;
          text-align: right !important;
          color: #b4c9e7 !important;
        }
        .tpanel table tr:not(:first-child) td:nth-child(3)::before {
          content: "MAX";
          display: block;
          font-size: 9px;
          font-weight: 600;
          color: #7f97b8;
          letter-spacing: 0.04em;
        }
        .tpanel table tr:not(:first-child) td:nth-child(4) {
          grid-area: left !important;
          text-align: right !important;
          color: #efd2a0 !important;
          font-weight: 700 !important;
        }
        .tpanel table tr:not(:first-child) td:nth-child(4)::before {
          content: "LEFT";
          display: block;
          font-size: 9px;
          font-weight: 600;
          color: #7f97b8;
          letter-spacing: 0.04em;
        }
        .tpanel table tr:not(:first-child) td:nth-child(5) {
          grid-area: bar !important;
          width: 100% !important;
          min-width: 0 !important;
          padding-top: 2px !important;
        }
        .tpanel td .tbar,
        .tpanel .tbar {
          min-width: 0 !important;
          width: 100% !important;
          margin: 0 !important;
          display: block !important;
        }
        .tpanel table tr:last-child td:nth-child(5):empty {
          display: none !important;
        }

        /* Chest Cross-Check: matched cleanly with JS-tagged .gte-eq-row */
        .tpanel .teq.gte-eq-row {
          display: grid !important;
          grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr) !important;
          gap: 10px 8px !important;
          align-items: stretch !important;
          margin: 10px 0 8px !important;
        }
        .tpanel .teq.gte-eq-row > span:not(.tpill):not(.gte-eq-result) {
          display: flex !important;
          align-items: center !important;
          justify-content: center !important;
          font-size: 18px !important;
          font-weight: 700 !important;
          color: #8ea7ca !important;
          padding: 0 !important;
        }
        .tpanel .teq.gte-eq-row .tpill {
          display: flex !important;
          align-items: center !important;
          justify-content: center !important;
          text-align: center !important;
          min-width: 0 !important;
          width: 100% !important;
          padding: 9px 6px !important;
          border-radius: 10px !important;
          background: #182640 !important;
          border: 1px solid #3a5073 !important;
          color: #dbe9ff !important;
          font-size: 12.5px !important;
          font-weight: 600 !important;
          line-height: 1.25 !important;
          white-space: normal !important;
          box-sizing: border-box !important;
        }
        .tpanel .teq.gte-eq-row .gte-eq-result {
          grid-column: 1 / -1 !important;
          width: 100% !important;
          display: flex !important;
          justify-content: center !important;
          align-items: center !important;
          gap: 6px !important;
          padding: 9px 12px !important;
          margin: 0 !important;
          border-radius: 10px !important;
          background: rgba(239, 210, 160, 0.08) !important;
          border: 1px solid rgba(239, 210, 160, 0.28) !important;
          font-size: 21px !important;
          font-weight: 800 !important;
          color: #efd2a0 !important;
          box-sizing: border-box !important;
        }
        .tpanel .gte-eq-result .gold,
        .tpanel .teq .gold {
          font-size: 22px !important;
          font-weight: 800 !important;
          letter-spacing: 0.015em !important;
          white-space: nowrap !important;
        }
        .tpanel .teq:not(.gte-eq-row) {
          display: block !important;
          margin: 8px 0 10px !important;
        }
        .tpanel .tres {
          display: block !important;
          width: 100% !important;
          text-align: center !important;
          font-size: 13px !important;
          font-weight: 600 !important;
          padding: 9px 12px !important;
          border-radius: 10px !important;
          line-height: 1.35 !important;
          max-width: 100% !important;
          box-sizing: border-box !important;
        }
        .tpanel .note {
          font-size: 12px !important;
          line-height: 1.45 !important;
          overflow-wrap: break-word !important;
        }
      }

      /* =====================================================================
         Card View mode for the .viewport > .grid div-based exploration table
         ===================================================================== */
      body.gte-mobile-cards .viewport {
        overflow: visible !important;
        max-height: none !important;
        border: none !important;
        border-radius: 0 !important;
        background: transparent !important;
        width: 100% !important;
        box-sizing: border-box !important;
      }
      body.gte-mobile-cards .grid,
      body.gte-mobile-cards .grid.no-references {
        min-width: 0 !important;
        width: 100% !important;
        display: flex !important;
        flex-direction: column !important;
        gap: 8px !important;
        box-sizing: border-box !important;
      }

      body.gte-mobile-cards .grid > .row.header {
        display: none !important;
      }

      body.gte-mobile-cards .grid > .group {
        margin-top: 10px !important;
        padding: 7px 12px !important;
        border-radius: 8px !important;
        border: 1px solid #2f4362 !important;
        background: #1a2a40 !important;
        font-size: 12px !important;
        letter-spacing: 0.06em !important;
      }

      body.gte-mobile-cards .grid > .row.data:not(.gte-collapsed-row) {
        display: grid !important;
        grid-template-columns: repeat(4, minmax(0, 1fr)) !important;
        grid-template-areas:
          "loc loc prog max"
          "bar bar bar bar"
          "chests mora permora perchest" !important;
        gap: 6px 8px !important;
        align-items: center !important;
        padding: 10px 12px !important;
        border: 1px solid #2a3c56 !important;
        border-radius: 12px !important;
        background: #131e2e !important;
        box-sizing: border-box !important;
        width: 100% !important;
      }
      body.gte-mobile-cards .grid > .row.data.finished {
        border-color: rgba(81, 157, 122, 0.55) !important;
      }

      body.gte-mobile-cards .grid.no-references > .row.data:not(.gte-collapsed-row) {
        grid-template-columns: 1fr 1fr auto auto !important;
        grid-template-areas:
          "loc loc prog max"
          "bar bar bar bar"
          "chests chests mora mora" !important;
      }

      body.gte-mobile-cards .grid > .row.data > * {
        padding: 0 !important;
        margin: 0 !important;
        text-align: left !important;
        min-width: 0 !important;
        font-size: 13px !important;
        box-sizing: border-box !important;
      }

      body.gte-mobile-cards .grid > .row.data > :nth-child(1) {
        grid-area: loc !important;
        font-size: 14px !important;
        font-weight: 600 !important;
        line-height: 1.25 !important;
        display: flex !important;
        flex-wrap: wrap !important;
        align-items: center !important;
        gap: 5px !important;
      }
      body.gte-mobile-cards .grid > .row.data > :nth-child(2) {
        grid-area: prog !important;
        text-align: right !important;
        font-weight: 700 !important;
        font-size: 13px !important;
        white-space: nowrap !important;
      }
      body.gte-mobile-cards .grid > .row.data > :nth-child(2)::before {
        content: "NOW";
        display: block;
        font-size: 9px;
        font-weight: 600;
        color: #7f97b8;
        letter-spacing: 0.04em;
      }
      body.gte-mobile-cards .grid > .row.data > :nth-child(3) {
        grid-area: max !important;
        text-align: right !important;
        font-size: 12px !important;
        color: #9eb4d3 !important;
        white-space: nowrap !important;
      }
      body.gte-mobile-cards .grid > .row.data > :nth-child(3)::before {
        content: "MAX";
        display: block;
        font-size: 9px;
        font-weight: 600;
        color: #7f97b8;
        letter-spacing: 0.04em;
      }
      body.gte-mobile-cards .grid > .row.data > :nth-child(4) {
        grid-area: bar !important;
        width: 100% !important;
        padding: 2px 0 4px !important;
      }
      body.gte-mobile-cards .grid > .row.data > :nth-child(5) {
        grid-area: permora !important;
        font-size: 11px !important;
        color: #c2d4ed !important;
        padding-top: 6px !important;
        border-top: 1px solid rgba(110, 146, 196, 0.16) !important;
        white-space: nowrap !important;
      }
      body.gte-mobile-cards .grid > .row.data > :nth-child(5)::before {
        content: "1 MORA";
        display: block;
        font-size: 9px;
        font-weight: 600;
        color: #7f97b8;
        letter-spacing: 0.04em;
        margin-bottom: 1px;
      }
      body.gte-mobile-cards .grid > .row.data > :nth-child(6) {
        grid-area: perchest !important;
        font-size: 11px !important;
        color: #c2d4ed !important;
        padding-top: 6px !important;
        border-top: 1px solid rgba(110, 146, 196, 0.16) !important;
        white-space: nowrap !important;
      }
      body.gte-mobile-cards .grid > .row.data > :nth-child(6)::before {
        content: "1 CHEST";
        display: block;
        font-size: 9px;
        font-weight: 600;
        color: #7f97b8;
        letter-spacing: 0.04em;
        margin-bottom: 1px;
      }
      body.gte-mobile-cards .grid > .row.data > :nth-child(7) {
        grid-area: chests !important;
        font-size: 13px !important;
        font-weight: 700 !important;
        color: #efd2a0 !important;
        padding-top: 6px !important;
        border-top: 1px solid rgba(110, 146, 196, 0.16) !important;
        white-space: nowrap !important;
      }
      body.gte-mobile-cards .grid > .row.data > :nth-child(7)::before {
        content: "CHESTS";
        display: block;
        font-size: 9px;
        font-weight: 600;
        color: #7f97b8;
        letter-spacing: 0.04em;
        margin-bottom: 1px;
      }
      body.gte-mobile-cards .grid > .row.data > :nth-child(8) {
        grid-area: mora !important;
        font-size: 13px !important;
        font-weight: 700 !important;
        color: #efd2a0 !important;
        padding-top: 6px !important;
        border-top: 1px solid rgba(110, 146, 196, 0.16) !important;
        white-space: nowrap !important;
      }
      body.gte-mobile-cards .grid > .row.data > :nth-child(8)::before {
        content: "MORA";
        display: block;
        font-size: 9px;
        font-weight: 600;
        color: #7f97b8;
        letter-spacing: 0.04em;
        margin-bottom: 1px;
      }

      body.gte-mobile-cards .grid > .row.subtotal,
      body.gte-mobile-cards .grid > .row.total {
        display: grid !important;
        grid-template-columns: 1fr auto auto !important;
        gap: 6px 14px !important;
        align-items: center !important;
        padding: 10px 12px !important;
        border-radius: 10px !important;
        position: static !important;
        box-sizing: border-box !important;
        width: 100% !important;
      }
      body.gte-mobile-cards .grid > .row.subtotal {
        border: 1px solid #3a5073 !important;
        background: #182640 !important;
      }
      body.gte-mobile-cards .grid > .row.total {
        border: 1px solid rgba(239, 210, 160, 0.45) !important;
        background: #1e2d44 !important;
        margin-top: 4px !important;
      }
      body.gte-mobile-cards .grid > .row.subtotal > *,
      body.gte-mobile-cards .grid > .row.total > * {
        display: none !important;
        padding: 0 !important;
        margin: 0 !important;
      }
      body.gte-mobile-cards .grid > .row.subtotal > :nth-child(1),
      body.gte-mobile-cards .grid > .row.subtotal > :nth-child(7),
      body.gte-mobile-cards .grid > .row.subtotal > :nth-child(8),
      body.gte-mobile-cards .grid > .row.total > :nth-child(1),
      body.gte-mobile-cards .grid > .row.total > :nth-child(7),
      body.gte-mobile-cards .grid > .row.total > :nth-child(8) {
        display: block !important;
      }
      body.gte-mobile-cards .grid > .row.subtotal > :nth-child(1),
      body.gte-mobile-cards .grid > .row.total > :nth-child(1) {
        font-size: 13px !important;
        line-height: 1.25 !important;
      }
      body.gte-mobile-cards .grid > .row.subtotal > :nth-child(7),
      body.gte-mobile-cards .grid > .row.subtotal > :nth-child(8),
      body.gte-mobile-cards .grid > .row.total > :nth-child(7),
      body.gte-mobile-cards .grid > .row.total > :nth-child(8) {
        font-size: 13px !important;
        text-align: right !important;
        white-space: nowrap !important;
      }
      body.gte-mobile-cards .grid > .row.subtotal > :nth-child(7)::before,
      body.gte-mobile-cards .grid > .row.total > :nth-child(7)::before {
        content: "CHESTS";
        display: block;
        font-size: 9px;
        font-weight: 600;
        color: #8ea7ca;
      }
      body.gte-mobile-cards .grid > .row.subtotal > :nth-child(8)::before,
      body.gte-mobile-cards .grid > .row.total > :nth-child(8)::before {
        content: "MORA";
        display: block;
        font-size: 9px;
        font-weight: 600;
        color: #8ea7ca;
      }

      body.gte-mobile-cards .grid .ibadge {
        padding: 2px 6px !important;
        font-size: 11px !important;
      }
    `;
}
