(function () {
  const state = { search: '', provider: 'all', open: false, free: false };
  const search = document.getElementById('directorySearch');
  const provider = document.getElementById('directoryProvider');
  const openOnly = document.getElementById('directoryOpen');
  const freeOnly = document.getElementById('directoryFree');
  const count = document.getElementById('directoryCount');
  const empty = document.getElementById('directoryEmpty');
  const rows = [...document.querySelectorAll('[data-directory-row]')];
  const T = (key, vars) => (window.LightConeI18n ? window.LightConeI18n.t(key, vars) : key);

  function update() {
    const query = state.search.toLowerCase();
    let visible = 0;
    for (const row of rows) {
      if (state.provider !== 'all' && row.dataset.provider !== state.provider) {
        row.hidden = true;
        continue;
      }
      if (state.open && row.dataset.open !== '1') {
        row.hidden = true;
        continue;
      }
      if (state.free && row.dataset.free !== '1') {
        row.hidden = true;
        continue;
      }
      if (query && !(row.dataset.search || '').includes(query)) {
        row.hidden = true;
        continue;
      }
      row.hidden = false;
      visible += 1;
    }
    if (count) count.textContent = T('directory.count', { n: visible });
    if (empty) empty.hidden = visible !== 0;
  }

  const on = (el, event, handler) => {
    if (el) el.addEventListener(event, handler);
  };
  on(search, 'input', () => {
    state.search = search.value.trim();
    update();
  });
  on(provider, 'change', () => {
    state.provider = provider.value;
    update();
  });
  on(openOnly, 'change', () => {
    state.open = openOnly.checked;
    update();
  });
  on(freeOnly, 'change', () => {
    state.free = freeOnly.checked;
    update();
  });
  document.addEventListener('lightcone:langchange', update);
  update();
})();
