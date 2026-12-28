/* ==========================================================================
   LinguaPulse Cloud Portal — theme bootstrap
   Runs as a small blocking external script in <head> so the persisted (or
   OS-preferred) colour scheme is applied before the first paint. Kept out of
   the HTML as a separate file so the page needs no inline script and CSP can
   stay at `script-src 'self'`.
   ========================================================================== */
(function applyBootTheme() {
  try {
    var stored = localStorage.getItem('lp_theme');
    var prefersDark = Boolean(
      window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches,
    );
    document.documentElement.setAttribute('data-theme', stored || (prefersDark ? 'dark' : 'light'));
  } catch (err) {
    console.warn('[theme] Failed to read stored theme preference:', err);
  }
})();
