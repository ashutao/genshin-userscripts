import { mobileLayoutCss } from './style-mobile-layout.js';
import { lsGet, lsSet } from './saved-settings.js';
import { ICON, OWN_UI, makeFab } from './floating-buttons-and-refresh-menu.js';

// ===========================================================================
// PART 2: Mobile UI Fix + Card View + Region Collapse for genshinexploration.com
// ===========================================================================
export function initMobileUI(launcher) {
  const STYLE_ID = 'gte-mobile-ui-style';
  const TOGGLE_ID = 'gte-mobile-toggle-btn';
  const SCROLL_TOP_ID = 'gte-scroll-top-btn';
  const COLLAPSE_ALL_ID = 'gte-collapse-all-btn';
  const STORAGE_KEY = 'gte_mobile_cards_enabled';
  const COLLAPSED_KEY = 'gte_collapsed_regions';

  function loadCollapsedRegions() {
    try {
      const raw = localStorage.getItem(COLLAPSED_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return new Set(Array.isArray(parsed) ? parsed : []);
    } catch {
      return new Set();
    }
  }

  function saveCollapsedRegions() {
    try {
      localStorage.setItem(COLLAPSED_KEY, JSON.stringify(Array.from(collapsedRegions)));
    } catch {
      // Ignore storage quota/private-mode errors
    }
  }

  const collapsedRegions = loadCollapsedRegions();

  // Writing textContent always queues a childList mutation, even with identical text.
  // Because bodyObserver watches the whole body, unguarded writes re-triggered syncUI forever.
  function setText(node, text) {
    if (node.textContent !== text) node.textContent = text;
  }

  function injectStyles() {
    const existing = document.getElementById(STYLE_ID);
    if (existing) existing.remove();

    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = mobileLayoutCss(COLLAPSE_ALL_ID, TOGGLE_ID);
    document.head.appendChild(style);
  }

  function enhanceChestCrossCheck() {
    const teqs = document.querySelectorAll('.tpanel .teq');
    for (const teq of teqs) {
      if (teq.querySelector('.tpill') && !teq.classList.contains('gte-eq-row')) {
        teq.classList.add('gte-eq-row');
      }
      if (teq.querySelector('.gte-eq-result')) continue;
      const gold = teq.querySelector('b.gold');
      if (!gold) continue;

      const prev = gold.previousElementSibling;
      if (prev && prev.tagName === 'SPAN' && prev.textContent.trim() === '=') {
        const wrap = document.createElement('span');
        wrap.className = 'gte-eq-result';
        teq.insertBefore(wrap, prev);
        wrap.append(prev, gold);
      }
    }
  }

  function tagToolbars() {
    const toolbars = document.querySelectorAll('.toolbar');
    for (const tb of toolbars) {
      const text = tb.textContent || '';
      if (
        text.includes('Show exploration gain per item') ||
        text.includes('Hide finished subregions') ||
        text.includes('Show chest / Mora totals')
      ) {
        if (!tb.classList.contains('gte-exp-toolbar')) {
          tb.classList.add('gte-exp-toolbar');
        }
      }
    }
  }

  function detectActiveTab() {
    const buttons = Array.from(document.querySelectorAll('button'));
    const isBtnActive = (btn) =>
      btn &&
      (btn.classList.contains('active') ||
        btn.classList.contains('on') ||
        btn.classList.contains('selected') ||
        btn.getAttribute('aria-selected') === 'true' ||
        btn.getAttribute('aria-pressed') === 'true');

    for (const btn of buttons) {
      const label = (btn.textContent || '').trim().toLowerCase();
      if (label === 'totals' && isBtnActive(btn)) return 'totals';
      if (label === 'region extras' && isBtnActive(btn)) return 'extras';
      if (label === 'exploration' && isBtnActive(btn)) return 'exploration';
    }

    const totwrap = document.querySelector('.totwrap');
    if (totwrap && totwrap.offsetParent !== null) return 'totals';

    const viewport = document.querySelector('.viewport');
    if (viewport && viewport.offsetParent !== null) return 'exploration';

    return 'extras';
  }

  function syncActiveTab() {
    const tab = detectActiveTab();
    if (document.body.dataset.gteTab !== tab) {
      document.body.dataset.gteTab = tab;
    }
    return tab;
  }

  function getRegionKey(groupEl) {
    const clone = groupEl.cloneNode(true);
    const meta = clone.querySelector('.gte-group-meta');
    if (meta) meta.remove();
    const icon = clone.querySelector('.gte-collapse-icon');
    if (icon) icon.remove();
    return (clone.textContent || '').trim().toUpperCase();
  }

  function applyCollapseState() {
    const grid = document.querySelector('.viewport > .grid');
    if (!grid) return;

    const groups = Array.from(grid.querySelectorAll(':scope > .group'));
    if (!groups.length) return;

    let allCollapsed = true;

    for (const group of groups) {
      const key = getRegionKey(group);
      const isCollapsed = collapsedRegions.has(key);
      if (!isCollapsed) allCollapsed = false;

      let count = 0;
      let finishedCount = 0;
      let subtotalEl = null;

      let el = group.nextElementSibling;
      while (el && !el.classList.contains('group')) {
        if (el.classList.contains('data')) {
          count++;
          if (el.classList.contains('finished')) finishedCount++;
          el.classList.toggle('gte-collapsed-row', isCollapsed);
        }
        if (el.classList.contains('subtotal')) {
          subtotalEl = el;
          break;
        }
        if (el.classList.contains('total')) {
          break;
        }
        el = el.nextElementSibling;
      }

      if (subtotalEl) {
        subtotalEl.classList.toggle('gte-subtotal-done', count > 0 && finishedCount === count);
      }

      const countBadge = group.querySelector('.gte-region-count');
      if (countBadge) {
        setText(countBadge, String(count));
      }

      const icon = group.querySelector('.gte-collapse-icon');
      if (icon) {
        setText(icon, isCollapsed ? '▸' : '▾');
      }
      group.setAttribute('aria-expanded', isCollapsed ? 'false' : 'true');
    }

    const btn = document.getElementById(COLLAPSE_ALL_ID);
    if (btn) {
      setText(btn, allCollapsed ? 'Expand all regions' : 'Collapse all regions');
    }
  }

  function setupRegionCollapse() {
    const viewport = document.querySelector('.viewport');
    const grid = viewport && viewport.querySelector(':scope > .grid');
    if (!viewport || !grid) return;

    const groups = Array.from(grid.querySelectorAll(':scope > .group'));
    if (!groups.length) return;

    let btn = document.getElementById(COLLAPSE_ALL_ID);
    if (!btn) {
      btn = document.createElement('button');
      btn.id = COLLAPSE_ALL_ID;
      btn.type = 'button';
      btn.onclick = () => {
        const currentGroups = Array.from(document.querySelectorAll('.viewport > .grid > .group'));
        const keys = currentGroups.map(getRegionKey).filter(Boolean);
        const allCurrentlyCollapsed = keys.length > 0 && keys.every((k) => collapsedRegions.has(k));
        if (allCurrentlyCollapsed) {
          for (const k of keys) collapsedRegions.delete(k);
        } else {
          for (const k of keys) collapsedRegions.add(k);
        }
        saveCollapsedRegions();
        applyCollapseState();
      };
    }
    if (viewport.parentElement && btn.nextElementSibling !== viewport) {
      viewport.parentElement.insertBefore(btn, viewport);
    }

    for (const group of groups) {
      group.classList.add('gte-collapsible');

      // Re-create the badge/icon if the site re-rendered the header and dropped them.
      if (!group.querySelector(':scope > .gte-group-meta')) {
        const meta = document.createElement('span');
        meta.className = 'gte-group-meta';

        const countBadge = document.createElement('span');
        countBadge.className = 'gte-region-count';
        countBadge.textContent = '0';

        const icon = document.createElement('span');
        icon.className = 'gte-collapse-icon';
        icon.textContent = '▾';

        meta.append(countBadge, icon);
        group.appendChild(meta);
      }

      if (group.dataset.gteBound !== '1') {
        group.dataset.gteBound = '1';
        group.addEventListener('click', () => {
          const key = getRegionKey(group);
          if (!key) return;
          if (collapsedRegions.has(key)) {
            collapsedRegions.delete(key);
          } else {
            collapsedRegions.add(key);
          }
          saveCollapsedRegions();
          applyCollapseState();
        });
      }
    }

    applyCollapseState();
  }

  function tagFilterControls() {
    const buttons = document.querySelectorAll('button');
    for (const btn of buttons) {
      if (btn.textContent && btn.textContent.trim() === 'All regions') {
        const chipRow = btn.parentElement;
        if (chipRow && !chipRow.classList.contains('gte-region-chips')) {
          chipRow.classList.add('gte-region-chips');
        }
        const bar = chipRow && chipRow.parentElement;
        if (
          bar &&
          bar.querySelector('input[placeholder*="Search subregions"]') &&
          !bar.classList.contains('gte-filter-bar')
        ) {
          bar.classList.add('gte-filter-bar');
        }
        break;
      }
    }
  }

  function isMobileEnabled() {
    const saved = lsGet(STORAGE_KEY);
    if (saved === '1') return true;
    if (saved === '0') return false;
    return window.innerWidth <= 900;
  }

  function applyToggle(enabled) {
    document.body.classList.toggle('gte-mobile-cards', enabled);
    const btn = document.getElementById(TOGGLE_ID);
    if (!btn) return;
    // icon shows the view you would switch TO
    const want = enabled ? 'list' : 'grid';
    if (btn.dataset.icon !== want) {
      btn.innerHTML = ICON[want];
      btn.dataset.icon = want;
    }
    const t = enabled ? 'Switch to table view' : 'Switch to card view';
    if (btn.title !== t) {
      btn.title = t;
      btn.setAttribute('aria-label', t);
    }
  }

  function addToggleButton() {
    if (document.getElementById(TOGGLE_ID)) return;
    const btn = makeFab(TOGGLE_ID, ICON.grid, 'Switch to card view', 2);
    btn.onclick = () => {
      const next = !document.body.classList.contains('gte-mobile-cards');
      lsSet(STORAGE_KEY, next ? '1' : '0');
      applyToggle(next);
    };
    applyToggle(isMobileEnabled());
  }

  function updateScrollTopVisibility() {
    const btn = document.getElementById(SCROLL_TOP_ID);
    if (!btn) return;
    btn.classList.toggle('gte-visible', window.scrollY > 280);
  }

  function addScrollTopButton() {
    if (document.getElementById(SCROLL_TOP_ID)) return;
    const btn = makeFab(SCROLL_TOP_ID, ICON.up, 'Scroll to top', 1);
    btn.onclick = () => window.scrollTo({ top: 0, behavior: 'smooth' });
    updateScrollTopVisibility();
  }

  let scheduled = false;
  function syncUI() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => {
      scheduled = false;
      tagToolbars();
      tagFilterControls();
      setupRegionCollapse();
      enhanceChestCrossCheck();
      addToggleButton();
      addScrollTopButton();
      if (launcher) {
        launcher.ensureButton();
        launcher.renderProfileBanner();
      }
      syncActiveTab();
      const g = document.querySelector('.grid') ? '1' : '0';
      if (document.body.dataset.gteGrid !== g) document.body.dataset.gteGrid = g;
    });
  }

  injectStyles();
  syncUI();

  window.addEventListener('scroll', updateScrollTopVisibility, { passive: true });

  document.addEventListener('click', (e) => {
    const btn = e.target && e.target.closest && e.target.closest('button');
    if (!btn) return;
    const label = (btn.textContent || '').trim().toLowerCase();
    if (label === 'exploration' || label === 'region extras' || label === 'totals') {
      setTimeout(syncUI, 0);
    }
  });

  const headObserver = new MutationObserver(() => {
    const st = document.getElementById(STYLE_ID);
    if (st && document.head.lastElementChild !== st) {
      headObserver.disconnect();
      document.head.appendChild(st);
      headObserver.observe(document.head, { childList: true });
    }
  });
  headObserver.observe(document.head, { childList: true });

  const bodyObserver = new MutationObserver((muts) => {
    const own = (m) => {
      const t = m.target && m.target.nodeType === 1 ? m.target : m.target && m.target.parentElement;
      return Boolean(t && t.closest && t.closest(OWN_UI));
    };
    if (muts.every(own)) return;
    syncUI();
  });
  bodyObserver.observe(document.body, { childList: true, subtree: true });
}
