(function () {
  const KEY = 'lightcone.compare';
  const MAX = 4;

  function normalize(value) {
    if (!Array.isArray(value)) return [];
    const seen = new Set();
    const out = [];
    for (const item of value) {
      if (typeof item !== 'string' || !item || seen.has(item)) continue;
      seen.add(item);
      out.push(item);
      if (out.length >= MAX) break;
    }
    return out;
  }

  function load() {
    try {
      return normalize(JSON.parse(localStorage.getItem(KEY) || '[]'));
    } catch {
      return [];
    }
  }

  let ids = load();

  function persist() {
    try {
      localStorage.setItem(KEY, JSON.stringify(ids));
    } catch {
      // Ignore storage failures (private mode / quota).
    }
  }

  function emit() {
    document.dispatchEvent(
      new CustomEvent('lightcone:comparechange', { detail: { ids: [...ids] } }),
    );
  }

  function setIds(next) {
    ids = normalize(next);
    persist();
    emit();
    return [...ids];
  }

  function add(id) {
    if (typeof id !== 'string' || !id || ids.includes(id) || ids.length >= MAX) return [...ids];
    ids = [...ids, id];
    persist();
    emit();
    return [...ids];
  }

  function remove(id) {
    if (!ids.includes(id)) return [...ids];
    ids = ids.filter((item) => item !== id);
    persist();
    emit();
    return [...ids];
  }

  function toggle(id) {
    return ids.includes(id) ? remove(id) : add(id);
  }

  function getIds() {
    return [...ids];
  }

  function has(id) {
    return ids.includes(id);
  }

  function count() {
    return ids.length;
  }

  function isFull() {
    return ids.length >= MAX;
  }

  window.addEventListener('storage', (event) => {
    if (event.key !== KEY) return;
    ids = load();
    emit();
  });

  window.LightConeCompare = {
    MAX,
    getIds,
    setIds,
    add,
    remove,
    toggle,
    has,
    count,
    isFull,
  };
})();
