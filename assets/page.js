(function () {
  const KEY = 'lightcone.theme';
  const btn = document.getElementById('themeToggle');
  const T = (key, fallback) => {
    if (window.LightConeI18n) {
      const value = window.LightConeI18n.t(key);
      if (value && value !== key) return value;
    }
    return fallback;
  };

  function resolveInitialTheme() {
    try {
      return localStorage.getItem(KEY) === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  }

  function applyTheme(theme) {
    const isDark = theme === 'dark';
    if (isDark) {
      document.documentElement.setAttribute('data-theme', 'dark');
    } else {
      document.documentElement.removeAttribute('data-theme');
    }
    if (btn) {
      btn.textContent = isDark ? '☀' : '☾';
      const label = T(
        isDark ? 'theme.toLight' : 'theme.toDark',
        isDark ? 'Switch to light theme' : 'Switch to dark theme',
      );
      btn.setAttribute('aria-label', label);
      btn.title = label;
    }
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', isDark ? '#0a0a0a' : '#ffffff');
    const scheme = document.querySelector('meta[name="color-scheme"]');
    if (scheme) scheme.setAttribute('content', isDark ? 'dark' : 'light');
  }

  let theme = resolveInitialTheme();
  applyTheme(theme);
  if (btn) {
    btn.addEventListener('click', () => {
      theme = theme === 'dark' ? 'light' : 'dark';
      try {
        localStorage.setItem(KEY, theme);
      } catch {
        // Ignore storage failures.
      }
      applyTheme(theme);
    });
  }
  document.addEventListener('lightcone:langchange', () => {
    const current = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    applyTheme(current);
  });
})();
