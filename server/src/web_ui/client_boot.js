/* ==========================================================================
   LinguaPulse Cloud Portal — bootstrap
   Runs last in the assembled script so every constant declared by earlier
   modules (resourceCache, resourceState, accountProfile…) is initialized
   before loaders or route handlers are invoked.
   ========================================================================== */
'use strict';

installDelegatedActions();
applyTheme();
dicWave = new Wave($id('dicWave'), 56);
spkWave = new Wave($id('spkWave'), 56);
updateAuthUi();
initUserMenuEvents();
initAdminEvents();
resolveEnglishVoice();
loadPublicSiteInfo();
loadPreferredVoice();

let bootResizeTimer = 0;
window.addEventListener('resize', () => {
  clearTimeout(bootResizeTimer);
  bootResizeTimer = setTimeout(() => { dicWave.resize(); spkWave.resize(); }, 120);
});
document.addEventListener('keydown', onKeydown);
window.addEventListener('popstate', handleRoutePopState);

loadLessons();
loadFriendLinks();

/* Boot directly on the workspace addressed by the URL, e.g. /daily.
   If the path is not canonical (or the admin workspace is not allowed for
   this visitor) replace the history entry so the URL always matches. */
const bootRequestedTab = tabFromPathname(window.location.pathname);
const bootAccess = resolveTabAccess(bootRequestedTab);
const bootNeedsReplace =
  bootAccess.denied || window.location.pathname !== routePathForTab(bootAccess.tab);
switchTab(bootRequestedTab, null, {
  history: bootNeedsReplace ? 'replace' : 'none',
  scroll: false,
  notify: bootAccess.denied,
});

/* Dismiss the server-rendered boot screen once the first workspace paint is
   committed. A short minimum keeps the brand moment from flickering; the
   CSS fallback still hides it after 6s if this script fails to run. */
function dismissBootScreen() {
  const boot = $id('appBoot');
  if (!boot) return;
  const reduceMotion = Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const minVisibleMs = reduceMotion ? 60 : 460;
  const wait = Math.max(0, minVisibleMs - performance.now());
  window.setTimeout(() => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        boot.classList.add('is-leaving');
        boot.setAttribute('aria-hidden', 'true');
        window.setTimeout(() => {
          if (boot.parentNode) boot.parentNode.removeChild(boot);
        }, reduceMotion ? 40 : 420);
      });
    });
  }, wait);
}

if (state.token) {
  fetchLevelAndHistory();
  // Returning signed-in visitor: converge the wordbook with the cloud copy.
  if (typeof syncWordbookWithCloud === 'function') {
    syncWordbookWithCloud().catch((err) => {
      console.warn('wordbook sync skipped:', err && err.message ? err.message : err);
    });
  }
}
dismissBootScreen();

// PWA: register the offline shell. Registration failures never break the page.
if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch((err) => {
      console.warn('service worker registration failed:', err && err.message ? err.message : err);
    });
  });
}

// Global search shortcut (/).
if (typeof document !== 'undefined' && typeof onGlobalSearchKeydown === 'function') {
  document.addEventListener('keydown', onGlobalSearchKeydown);
}