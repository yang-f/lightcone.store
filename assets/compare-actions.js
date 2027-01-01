(function () {
  const store = window.LightConeCompare;
  if (!store) return;
  const T = (key, vars) => (window.LightConeI18n ? window.LightConeI18n.t(key, vars) : key);

  function refresh() {
    const ids = store.getIds();
    const full = store.isFull();
    for (const el of document.querySelectorAll('[data-compare-id]')) {
      const id = el.getAttribute('data-compare-id');
      if (!id) continue;
      const selected = ids.includes(id);
      if (el.tagName === 'BUTTON') {
        el.textContent = T(selected ? 'action.compared' : 'action.compare');
        el.setAttribute('aria-pressed', String(selected));
        el.disabled = !selected && full;
        el.title = el.disabled
          ? T('action.maxCompareTitle')
          : selected
            ? T('action.removeCompareTitle')
            : T('action.addCompareTitle');
      } else {
        el.textContent = T(selected ? 'action.compared' : 'action.compare');
      }
      el.classList.toggle('active', selected);
    }
    for (const el of document.querySelectorAll('[data-compare-view]')) {
      el.textContent = T('compare.view', { n: ids.length });
      el.hidden = ids.length === 0;
    }
  }

  document.addEventListener('click', (event) => {
    const target = event.target instanceof Element ? event.target.closest('[data-compare-id]') : null;
    if (!target) return;
    if (target.tagName === 'BUTTON' && target.disabled) return;
    event.preventDefault();
    const id = target.getAttribute('data-compare-id');
    if (!id) return;
    store.toggle(id);
  });

  document.addEventListener('lightcone:comparechange', refresh);
  document.addEventListener('lightcone:langchange', refresh);

  window.LightConeCompareActions = { refresh };
  refresh();
})();
