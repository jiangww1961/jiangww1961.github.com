(() => {
  const $ = s => document.querySelector(s);
  const en = document.documentElement.lang === 'en';
  const t = (english, chinese) => en ? english : chinese;
  const menu = $('.menu');
  function setMenu(open) {
    $('#nav').classList.toggle('open', open);
    menu.setAttribute('aria-expanded', open);
  }
  menu.onclick = () => setMenu(!$('#nav').classList.contains('open'));
  document.addEventListener('click', e => {
    if (!menu.contains(e.target)) setMenu(false);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && $('#nav').classList.contains('open')) {
      setMenu(false);
      menu.focus();
    }
  });
  const lang = $('.lang');
  const languageURL = lang.getAttribute('href');
  const syncLanguage = () => {
    lang.setAttribute('href',languageURL + location.hash);
  };
  syncLanguage();
  window.addEventListener('hashchange',syncLanguage);

  const copy = $('.copy');
  if (copy) {
    let timer;
    copy.onclick = async () => {
      const email = $('#address');
      const status = $('.copied');
      cancel();
      try {
        await navigator.clipboard.writeText(email.textContent);
        status.textContent = t('Copied!', '已复制');
      } catch {
        const selection = window.getSelection();
        const range = document.createRange();
        range.selectNodeContents(email);
        selection.removeAllRanges();
        selection.addRange(range);
        let ok = false;
        try { ok = document.execCommand('copy'); } catch {}
        status.textContent = ok ? t('Copied!', '已复制') : t('Select and copy the email address.', '请选中地址后复制');
      }
      timer = setTimeout(cancel, 3800);
      function cancel() { clearTimeout(timer); status.textContent = ''; }
    };
  }

  const query = $('#query');
  if (!query) return;
  const faq = $('.faq');
  const title = $('#results');
  const original = title.textContent;
  const entries = [...document.querySelectorAll('details')];
  const cards = [...document.querySelectorAll('.topic')];
  const matches = $('#matches');
  const all = $('.all');
  const clean = s => s.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
  const keywords = entries.flatMap(item => item.dataset.terms.split(' ')).filter(term => /[一-鿿]/.test(term));
  const words = new Map(entries.map(item => [item, clean(item.textContent+' '+item.dataset.terms)]));
  function search(value) {
    const v = clean(value);
    if (!v) return [];
    const terms = v.split(' ').filter(w => !['how','a','the','to','can','do','my','i','is','what','are','why','get'].includes(w));
    if (!terms.length) return [];
    return entries.filter(item => terms.every(w => words.get(item).includes(w) ||
      keywords.some(term => w.includes(term) && item.dataset.terms.includes(term)) ||
      (w.length > 3 && w.endsWith('s') && words.get(item).includes(w.slice(0,-1)))));
  }
  function list(items, heading, active = '') {
    title.textContent = heading;
    for (const card of cards) {
      card.classList.toggle('active',card.dataset.topic === active);
      if (card.classList.contains('active')) card.setAttribute('aria-current','true');
      else card.removeAttribute('aria-current');
    }
    entries.forEach(item => {
      item.hidden = !items.includes(item);
      item.open = false;
    });
    $('.answers').hidden = !items.length;
    $('.empty').hidden = !!items.length;
    all.hidden = false;
    all.href = items.length === entries.length ? '#questions' : '#all';
    all.firstChild.textContent = items.length === entries.length ? original : t('View all', '查看全部');
  }
  function reveal(element) {
    element.focus({preventScroll:true});
    element.scrollIntoView({block:'start'});
  }
  function hide() { matches.hidden = true; }
  function route() {
    hide();
    const hash = location.hash.slice(1);
    if (['contact','top','main'].includes(hash)) {
      if (all.hidden) list(entries.slice(0,6),original);
      return;
    }
    const item = entries.find(el => el.id === hash);
    const category = cards.find(card => 'topic-'+card.dataset.topic === hash);
    if (hash.startsWith('search=')) {
      const value = new URLSearchParams(hash).get('search').slice(0,100);
      query.value = value;
      const results = search(value);
      list(results,t('Results','搜索结果')+' ('+results.length+')');
    } else {
      query.value = '';
      if (category) {
        const slug = category.dataset.topic;
        list(entries.filter(el => el.dataset.category === slug),category.querySelector('strong').textContent,slug);
      } else if (hash === 'all' || item) {
        list(entries,t('All questions', '全部问题'));
      } else {
        list(entries.slice(0,6),original);
        if (hash !== 'questions') return;
      }
    }
    if (item) {
      item.open = true;
      reveal(item.querySelector('summary'));
    } else {
      if (hash.startsWith('search=')) title.textContent += ' · “'+query.value+'”';
      reveal(faq);
    }
  }
  for (const item of entries) {
    item.addEventListener('toggle', () => {
      if (item.open) lang.setAttribute('href',languageURL+'#'+item.id);
      else if (lang.hash === '#'+item.id) syncLanguage();
    });
  }
  window.addEventListener('hashchange',route);
  route();
  function suggestions() {
    const value = query.value.trim();
    matches.replaceChildren();
    if (!value) { hide(); return; }
    const results = search(value);
    for (const item of results.slice(0,4)) {
      const link = document.createElement('a');
      link.href = '#'+item.id;
      link.append($('.search .i-search').cloneNode(true),item.querySelector('summary').textContent);
      matches.append(link);
    }
    if (!results.length) {
      const p = document.createElement('p');
      p.textContent = t('No match. Try “shield” or “save”.','没有找到相关问题，试试「护盾」或「存档」。');
      matches.append(p);
    }
    const more = document.createElement('a');
    more.href = results.length ? '#search='+encodeURIComponent(value) : '#contact';
    more.textContent = results.length ? t('Show results','查看搜索结果')+' ('+results.length+')' : t('Contact support','联系支持');
    matches.append(more);
    matches.hidden = false;
  }
  query.oninput = suggestions;
  query.onfocus = suggestions;
  const form = query.closest('form');
  form.onsubmit = e => {
    e.preventDefault();
    const text = query.value.trim();
    const hash = text ? '#search='+encodeURIComponent(text) : '#all';
    if (location.hash === hash) route();
    else location.hash = hash;
  };
  form.onkeydown = e => {
    if (e.isComposing) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      query.focus();
      hide();
    } else if (!matches.hidden && ['ArrowUp','ArrowDown'].includes(e.key)) {
      e.preventDefault();
      const targets = [query,...matches.querySelectorAll('a')];
      targets[(targets.indexOf(e.target)+(e.key === 'ArrowDown'?1:-1)+targets.length)%targets.length].focus();
    }
  };
  document.addEventListener('click', e => {
    const anchor = e.target.closest('a');
    if (!form.contains(e.target) || anchor) hide();
    if (anchor && anchor.hash && anchor.hash === location.hash && anchor.pathname === location.pathname) route();
  });
  document.addEventListener('focusin',e => { if (!form.contains(e.target)) hide(); });
})();
