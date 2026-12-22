import { lsSet, resolveOriginalUi } from './saved-settings.js';
import { consumePending } from './send-data-to-site.js';
import { FALLBACK_KEY, ensureFallbackHost, manualFallback, setFallbackActive, whenSiteReady } from './fallback-mode.js';
import { ICON, createLauncher, initOriginalDock, injectUiStyles, makeFab, toast } from './floating-buttons-and-refresh-menu.js';
import { initMobileUI } from './mobile-layout.js';

// Fallback: no restyling, no profile banner, no page dock. Just the refresh button in an isolated shadow-root menu.
function startFallback(message) {
  setFallbackActive(true);
  ensureFallbackHost();
  injectUiStyles();
  const launcher = createLauncher();
  launcher.ensureButton();
  const upBtn = makeFab('gte-scroll-top-btn', ICON.up, 'Scroll to top', 1);
  upBtn.onclick = () => window.scrollTo({ top: 0, behavior: 'smooth' });
  const syncUp = () => upBtn.classList.toggle('gte-visible', window.scrollY > 280);
  window.addEventListener('scroll', syncUp, { passive: true });
  syncUp();
  if (message) toast(message, 5000);
}

function startNormal(originalUi) {
  injectUiStyles();
  const launcher = createLauncher();
  if (originalUi) initOriginalDock(launcher);
  else initMobileUI(launcher);
}

if (typeof GM_registerMenuCommand === 'function') {
  GM_registerMenuCommand('Fallback mode: toggle (reloads page)', () => {
    lsSet(FALLBACK_KEY, manualFallback() ? '0' : '1');
    location.reload();
  });
}

const originalUi = resolveOriginalUi();
consumePending();
if (manualFallback()) {
  startFallback('Fallback mode is ON (basic refresh menu only). Turn it off in the refresh menu.');
} else if (originalUi) {
  startNormal(true);
} else {
  whenSiteReady(
    () => startNormal(false),
    () => startFallback('Site layout not recognised: fallback mode (refresh menu only). Reload to retry.')
  );
}
