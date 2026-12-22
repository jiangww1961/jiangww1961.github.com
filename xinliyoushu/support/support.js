(() => {
  const $ = selector => document.querySelector(selector);
  const theme = $('#theme');
  const preference = window.matchMedia('(prefers-color-scheme: dark)');
  const root = document.documentElement;
  let mode = root.dataset.theme;
  function applyTheme() {
    const current = mode || (preference.matches ? 'dark' : 'light');
    root.dataset.theme = current;
    const dark = current === 'dark';
    theme.querySelector('use').setAttribute('href', dark ? '#sun' : '#moon');
    theme.title = dark ? '切换到浅色模式' : '切换到深色模式';
    theme.setAttribute('aria-label', theme.title);
  }
  applyTheme();
  theme.hidden = false;
  theme.onclick = () => {
    mode = root.dataset.theme === 'light' ? 'dark' : 'light';
    applyTheme();
    try { localStorage.setItem('mind-support-theme', mode); } catch {}
  };
  preference.addEventListener('change', applyTheme);

  const query = $('#query');
  const clear = $('#clear');
  const groups = [...document.querySelectorAll('[data-group]')];
  const clean = text => text.normalize('NFKC').toLowerCase().replace(/[，。？「」？！、]/g,'').trim();
  const items = [...document.querySelectorAll('details')].map(item => ({
    item,
    text: clean(item.textContent + ' ' + item.dataset.tags)
  }));
  let group = 'all';
  function update() {
    const keyword = clean(query.value);
    const terms = keyword.split(/\s+/);
    let visible = 0;
    for (const {item,text} of items) {
      const selected = group === 'all' || group === item.dataset.topic;
      item.hidden = !selected || !terms.every(term => text.includes(term));
      if (!item.hidden) visible++;
      if (item.hidden || keyword) item.open = false;
    }
    groups.forEach(button => button.setAttribute('aria-pressed', String(group === button.dataset.group)));
    $('#count').textContent = keyword || group !== 'all' ? '找到 ' + visible + ' 个问题' : '';
    $('#faq-title').textContent = keyword ? '搜索结果' : '常见问题';
    $('#none').hidden = visible > 0;
    clear.hidden = !query.value;
    $('kbd').hidden = !clear.hidden;
  }
  function showResults() {
    query.blur();
    $('#faq').scrollIntoView({block:'start'});
  }
  function reset() {
    group = 'all';
    query.value = '';
    update();
  }
  query.oninput = () => { group = 'all'; update(); };
  clear.onclick = () => { reset(); query.focus(); };
  $('#reset').onclick = () => { reset(); groups[0].focus({preventScroll:true}); showResults(); };
  $('#search-form').onsubmit = event => { event.preventDefault(); update(); showResults(); };
  document.querySelectorAll('[data-query]').forEach(button => {
    button.onclick = () => { group = 'all'; query.value = button.dataset.query; update(); showResults(); };
  });
  groups.forEach(button => {
    button.onclick = () => { group = button.dataset.group; query.value = ''; update(); };
  });
  $('nav a[href="#faq"]').addEventListener('click',reset);
  document.addEventListener('keydown',event => {
    if (event.isComposing || event.ctrlKey || event.altKey || event.metaKey) return;
    if (event.key === '/' && document.activeElement !== query) {
      event.preventDefault();
      query.focus();
    } else if (event.key === 'Escape' && document.activeElement === query) {
      reset(); query.blur();
    }
  });
  $('.lookup').hidden = false;
  $('#filters').hidden = false;
  update();

  const copy = $('#copy');
  const status = $('#status');
  const address = $('#address');
  let timer;
  copy.hidden = false;
  copy.onclick = async () => {
    clearTimeout(timer);
    let ok = false;
    try {
      await navigator.clipboard.writeText(address.textContent);
      ok = true;
    } catch {
      const selection = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(address);
      selection.removeAllRanges();
      selection.addRange(range);
      try { ok = document.execCommand('copy'); } catch {}
      if (ok) selection.removeAllRanges();
    }
    status.textContent = ok ? '邮箱地址已复制' : '请长按或选中上方邮箱地址，手动复制。';
    copy.querySelector('use').setAttribute('href',ok ? '#check' : '#copy-icon');
    timer = setTimeout(() => {
      status.textContent = '';
      copy.querySelector('use').setAttribute('href','#copy-icon');
    },ok ? 2400 : 8000);
  };
})();
