const newsState = {
  dates: [],
  currentDate: null,
  cache: new Map(),
  items: [],
  index: 0,
  timer: null,
  paused: false,
  currentDataset: null,
};

const T = (key, vars) => (window.LightConeI18n ? window.LightConeI18n.t(key, vars) : key);
const cat = (category) =>
  window.LightConeI18n ? window.LightConeI18n.categoryLabel(category) : category;
const currentLang = () => (window.LightConeI18n ? window.LightConeI18n.getLang() : 'en');
const localizedTitle = (item) =>
  currentLang() === 'zh' ? item.titleZh || item.title : item.title || item.titleZh;
const localizedSummary = (item) =>
  currentLang() === 'zh' ? item.summaryZh || '' : item.summaryEn || '';

const els = {
  themeToggle: document.getElementById('themeToggle'),
  newsMeta: document.getElementById('newsMeta'),
  newsDates: document.getElementById('newsDates'),
  newsEmpty: document.getElementById('newsEmpty'),
  newsLayout: document.getElementById('newsLayout'),
  newsCategory: document.getElementById('newsCategory'),
  newsSlideDate: document.getElementById('newsSlideDate'),
  newsSlideTitle: document.getElementById('newsSlideTitle'),
  newsSlideSummary: document.getElementById('newsSlideSummary'),
  newsOriginalTitle: document.getElementById('newsOriginalTitle'),
  newsSlideMeta: document.getElementById('newsSlideMeta'),
  newsSlideLink: document.getElementById('newsSlideLink'),
  newsPrev: document.getElementById('newsPrev'),
  newsNext: document.getElementById('newsNext'),
  newsDots: document.getElementById('newsDots'),
  newsCounter: document.getElementById('newsCounter'),
  newsSideList: document.getElementById('newsSideList'),
  newsSlide: document.getElementById('newsSlide'),
};

init();

function init() {
  applyTheme(document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light');
  document.addEventListener('lightcone:langchange', () => {
    const current = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    applyTheme(current);
    if (newsState.currentDataset) {
      const data = newsState.currentDataset;
      els.newsMeta.textContent = T('news.meta', {
        date: data.date,
        count: newsState.items.length,
        time: formatDateTime(data.updatedAt),
      });
      renderAll();
    }
  });
  if (els.themeToggle) {
    els.themeToggle.addEventListener('click', () => {
      const current = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
      const next = current === 'dark' ? 'light' : 'dark';
      try {
        localStorage.setItem('lightcone.theme', next);
      } catch {
        // Ignore storage failures.
      }
      applyTheme(next);
    });
  }
  els.newsPrev.addEventListener('click', () => moveSlide(-1));
  els.newsNext.addEventListener('click', () => moveSlide(1));
  els.newsLayout.addEventListener('mouseenter', () => {
    newsState.paused = true;
  });
  els.newsLayout.addEventListener('mouseleave', () => {
    newsState.paused = false;
  });
  els.newsLayout.addEventListener('focusin', () => {
    newsState.paused = true;
  });
  els.newsLayout.addEventListener('focusout', (event) => {
    if (!els.newsLayout.contains(event.relatedTarget)) newsState.paused = false;
  });
  loadDates();
}

function applyTheme(theme) {
  const isDark = theme === 'dark';
  if (isDark) {
    document.documentElement.setAttribute('data-theme', 'dark');
  } else {
    document.documentElement.removeAttribute('data-theme');
  }
  if (els.themeToggle) {
    els.themeToggle.textContent = isDark ? '☀' : '☾';
    const label = T(isDark ? 'theme.toLight' : 'theme.toDark');
    els.themeToggle.setAttribute('aria-label', label);
    els.themeToggle.title = label;
  }
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  if (themeMeta) themeMeta.setAttribute('content', isDark ? '#0a0a0a' : '#ffffff');
  const schemeMeta = document.querySelector('meta[name="color-scheme"]');
  if (schemeMeta) schemeMeta.setAttribute('content', isDark ? 'dark' : 'light');
}

function formatDateTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const pad = (v) => String(v).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function clearElement(el) {
  while (el.firstChild) el.removeChild(el.firstChild);
}

async function loadDates() {
  try {
    const res = await fetch('assets/news-index.json', { cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    newsState.dates = Array.isArray(data.dates) ? data.dates : [];
    if (newsState.dates.length === 0) throw new Error('empty archive index');
    newsState.currentDate = newsState.dates[0];
    renderDates();
    await loadDate(newsState.currentDate);
  } catch (err) {
    els.newsMeta.textContent = '';
    els.newsEmpty.hidden = false;
  }
}

function renderDates() {
  clearElement(els.newsDates);
  for (const date of newsState.dates) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = date === newsState.currentDate ? 'chip active' : 'chip';
    btn.textContent = date;
    btn.addEventListener('click', () => {
      newsState.currentDate = date;
      renderDates();
      loadDate(date);
    });
    els.newsDates.appendChild(btn);
  }
}

async function loadDate(date) {
  els.newsMeta.textContent = T('news.loading');
  try {
    let data = newsState.cache.get(date);
    if (!data) {
      const res = await fetch(`assets/news/${date}.json`, { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      data = await res.json();
      newsState.cache.set(date, data);
    }
    const items = Array.isArray(data.items) ? data.items : [];
    if (items.length === 0) throw new Error('empty news');
    newsState.items = items;
    newsState.index = 0;
    newsState.currentDataset = data;
    els.newsMeta.textContent = T('news.meta', {
      date: data.date,
      count: items.length,
      time: formatDateTime(data.updatedAt),
    });
    els.newsEmpty.hidden = true;
    els.newsLayout.hidden = false;
    renderAll();
    startTimer();
  } catch (err) {
    els.newsMeta.textContent = '';
    els.newsEmpty.hidden = false;
    els.newsLayout.hidden = true;
  }
}

function renderAll() {
  renderSlide();
  renderDots();
  renderSideList();
}

function renderSlide() {
  const item = newsState.items[newsState.index];
  if (!item) return;
  const lang = currentLang();
  const summary = localizedSummary(item);
  els.newsCategory.textContent = cat(item.category || '其他');
  els.newsSlideDate.textContent = formatDateTime(item.publishedAt);
  els.newsSlideTitle.textContent = localizedTitle(item);
  els.newsSlideSummary.textContent = summary;
  els.newsSlideSummary.hidden = !summary;
  els.newsOriginalTitle.textContent = item.title || '';
  const originalRow = els.newsOriginalTitle.closest('.news-slide-original');
  if (originalRow) originalRow.hidden = lang !== 'zh';
  els.newsSlideMeta.textContent = T('news.sourceMeta', {
    source: item.source,
    time: formatDateTime(item.publishedAt),
  });
  els.newsSlideLink.href = item.url;
  els.newsCounter.textContent = `${newsState.index + 1} / ${newsState.items.length}`;
  els.newsPrev.disabled = newsState.items.length <= 1;
  els.newsNext.disabled = newsState.items.length <= 1;
}

function renderDots() {
  clearElement(els.newsDots);
  newsState.items.forEach((item, index) => {
    const dot = document.createElement('button');
    dot.type = 'button';
    dot.className = index === newsState.index ? 'news-dot active' : 'news-dot';
    dot.setAttribute('aria-label', T('news.dotLabel', { n: index + 1, title: localizedTitle(item) }));
    dot.addEventListener('click', () => goToSlide(index));
    els.newsDots.appendChild(dot);
  });
}

function renderSideList() {
  clearElement(els.newsSideList);
  newsState.items.forEach((item, index) => {
    const li = document.createElement('li');
    li.className = index === newsState.index ? 'news-side-item active' : 'news-side-item';
    const btn = document.createElement('button');
    btn.type = 'button';
    const no = document.createElement('span');
    no.className = 'news-side-no';
    no.textContent = String(index + 1);
    const body = document.createElement('span');
    body.className = 'news-side-body';
    const title = document.createElement('span');
    title.className = 'news-side-title';
    title.textContent = localizedTitle(item);
    const meta = document.createElement('span');
    meta.className = 'news-side-meta';
    meta.textContent = `${item.source} · ${cat(item.category || '其他')}`;
    body.appendChild(title);
    body.appendChild(meta);
    btn.appendChild(no);
    btn.appendChild(body);
    btn.addEventListener('click', () => goToSlide(index));
    li.appendChild(btn);
    els.newsSideList.appendChild(li);
  });
}

function goToSlide(index) {
  newsState.index = (index + newsState.items.length) % newsState.items.length;
  renderSlide();
  renderDots();
  renderSideList();
  startTimer();
}

function moveSlide(delta) {
  goToSlide(newsState.index + delta);
}

function startTimer() {
  if (newsState.timer) clearInterval(newsState.timer);
  newsState.timer = null;
  const reduceMotion =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduceMotion || newsState.items.length <= 1) return;
  newsState.timer = setInterval(() => {
    if (newsState.paused || document.hidden) return;
    newsState.index = (newsState.index + 1) % newsState.items.length;
    renderSlide();
    renderDots();
    renderSideList();
  }, 8000);
}
