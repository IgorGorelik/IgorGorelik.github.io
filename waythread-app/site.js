// Сайт Waythread. Без скрипта каждая страница читается целиком.
{
  const fold = s => s.toLocaleLowerCase(root.lang).replace(/[’‘ʼ׳]/g, "'");
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement, rtl = root.dir === 'rtl';
  const keep = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch { return null; } };
  if (new URLSearchParams(location.search).get('app')) root.classList.add('app');

  // Кнопка под устройство: App Store или файл для Android; на другом компьютере остаются обе.
  const ua = navigator.userAgent, mine = /Android/i.test(ua) ? 'android' : /iPhone|iPad|iPod|Macintosh/.test(ua) ? 'apple' : '';
  if (mine) $$('[data-for]').forEach(x => x.hidden = x.dataset.for !== mine);
  // Метки «Скоро» — про версию в App Store, на Android они неверны.
  if (mine === 'android' && $('[data-for=android]')) root.classList.add('droid');

  // Другой язык страницы предлагается, а не навязывается.
  const bar = $('.suggest'), langs = $$('#langs a');
  if (!keep('lang')) {
    const have = Object.fromEntries(langs.map(a => [a.lang, a]));
    const pick = (navigator.languages || []).map(l => l === 'iw' ? 'he' : /^pt/.test(l) ? 'pt-BR' : l.slice(0, 2)).find(l => have[l]);
    if (pick && pick !== root.lang) {
      const a = $('a', bar);
      a.href = have[pick].href; a.lang = pick; a.textContent = have[pick].dataset.say;
      a.onclick = () => { keep('lang', pick); a.hash = location.hash; };
      $('button', bar).onclick = () => { keep('lang', root.lang); bar.hidden = true; };
      bar.hidden = false;
    }
  }
  langs.forEach(a => a.addEventListener('click', () => { keep('lang', a.lang); if (location.hash) a.hash = location.hash; }));
  document.addEventListener('click', e => $$('.top details[open]').forEach(d => d.contains(e.target) && !e.target.closest('a[href^="#"]') || (d.open = false)));
  addEventListener('keydown', e => e.key === 'Escape' && $$('.top details[open]').forEach(d => d.open = false));

  const dash = (p, len) => { p.style.strokeDasharray = len; p.style.strokeDashoffset = len; };
  const seek = (p, len, ok) => { let lo = 0, hi = len; for (let i = 0; i < 14; i++) { const m = (lo + hi) / 2; ok(p.getPointAtLength(m)) ? lo = m : hi = m; } return lo; };
  const move = root.classList.contains('move'), jobs = [];

  // День у моря: прокрутка ведёт по фотографиям и по нити.
  const sea = $('.sea');
  if (sea && move) {
    const hold = $('.hold', sea), scenes = $$('.scene', sea), svg = $('.line', sea), n = scenes.length;
    let len = 0, w = 0, path, knots = [];
    const X = i => { const x = .06 + .88 * i / (n - 1); return w * (rtl ? 1 - x : x); };
    const measure = () => {
      sea.classList.add('on');
      // Маленькое окно или крупный шрифт: текст не помещается, сцены идут просто друг за другом.
      if (scenes.some(s => { const b = $('.say', s); return b.offsetTop < 60 || b.offsetHeight > hold.clientHeight - 60; })) { sea.classList.remove('on'); len = 0; return; }
      w = svg.clientWidth;
      const from = rtl ? w + 20 : -20;
      let d = `M${from} 36`, q = [from, 36];
      for (let i = 0; i < n; i++) { const x = X(i), y = 60 + (i % 2 ? -24 : 24), h = (x - q[0]) / 2; d += `C${q[0] + h} ${q[1]} ${x - h} ${y} ${x} ${y}`; q = [x, y]; }
      svg.innerHTML = `<path d="${d}" stroke="#fff" stroke-opacity=".5" stroke-width="4" stroke-dasharray="1 12" stroke-linecap="round"/><path d="${d}" stroke="#e9b850" stroke-width="7" stroke-linecap="round"/>`
        + scenes.map((_, i) => `<circle cx="${X(i)}" cy="${60 + (i % 2 ? -24 : 24)}" r="10" stroke="#e9b850" stroke-width="4"/>`).join('');
      path = svg.children[1]; knots = $$('circle', svg); len = path.getTotalLength(); dash(path, len);
    };
    const draw = () => {
      if (!len) return;
      const r = sea.getBoundingClientRect(); if (r.bottom < 0) return;
      const f = Math.min(n - 1, Math.max(0, -r.top / (r.height - innerHeight) * (n - 1)));
      scenes.forEach((s, i) => {
        const a = f - i, say = Math.max(0, 1 - Math.max(0, Math.abs(a) - .18) / .2);
        s.style.setProperty('--pic', i ? Math.min(1, Math.max(0, (a + .65) / .3)) : 1);
        s.style.setProperty('--zoom', 1.1 - Math.min(1, Math.max(0, a + 1)) * .06);
        s.style.setProperty('--say', say); s.style.setProperty('--vis', say ? 'visible' : 'hidden');
        s.classList.toggle('now', Math.abs(a) < .4);
        // Слова поверх всех снимков, иначе следующая фотография их закроет.
        $('.say', s).style.zIndex = 2;
      });
      const x = w * (.06 + .88 * f / (n - 1));
      path.style.strokeDashoffset = len - seek(path, len, p => (rtl ? w - p.x : p.x) < x);
      knots.forEach((k, i) => k.setAttribute('fill', i <= f + .05 ? '#e9b850' : '#0b2b28'));
    };
    jobs.push([measure, draw]);
  }

  // Нить страницы: от клубка через узлы разделов.
  const thread = $('.thread');
  $$('.stop').forEach((s, i) => i % 2 && s.classList.add('flip'));
  if (thread) {
    const svg = $('.run', thread); let path, len = 0;
    jobs.push([() => {
      const o = thread.getBoundingClientRect(), b = $('.spool .ball').getBoundingClientRect(), wide = innerWidth > 820;
      const pt = [[b.left - o.left + b.width / 2, b.bottom - o.top - 12]];
      $$('.knot', thread).forEach(k => { const r = k.getBoundingClientRect(); pt.push([r.left - o.left, r.top - o.top]); });
      let d = 'M' + pt[0];
      for (let i = 1; i < pt.length; i++) { const [a, c] = pt[i - 1], [x, y] = pt[i], h = (y - c) / 2, k = (wide ? 46 : 8) * (i % 2 ? 1 : -1); d += `C${a + k} ${c + h} ${x + k} ${y - h} ${x} ${y}`; }
      svg.setAttribute('viewBox', `0 0 ${o.width} ${o.height}`);
      svg.innerHTML = `<path d="${d}" stroke="var(--line)" stroke-width="5" stroke-dasharray="1 14"/><path d="${d}" stroke="var(--gold)" stroke-width="7"/>` + pt.slice(1).map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="13" fill="var(--bg)" stroke="var(--gold)" stroke-width="6"/>`).join('');
      path = svg.children[1]; len = path.getTotalLength(); if (move) dash(path, len);
    }, () => {
      if (!move || !len) return;
      const y = innerHeight * .72 - thread.getBoundingClientRect().top;
      path.style.strokeDashoffset = len - seek(path, len, p => p.y < y);
    }]);
  }
  if (jobs.length) {
    let asked = false;
    const draw = () => { asked = false; jobs.forEach(j => j[1]()); };
    const all = () => { jobs.forEach(j => j[0]()); draw(); };
    all(); addEventListener('scroll', () => asked || (asked = true, requestAnimationFrame(draw)), { passive: true });
    let wide = innerWidth, tall = document.body.offsetHeight;
    new ResizeObserver(() => { if (innerWidth !== wide || document.body.offsetHeight !== tall) { all(); wide = innerWidth; tall = document.body.offsetHeight; } }).observe(document.body);
    addEventListener('load', all); document.fonts.ready.then(all);
    if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' });
  }
  if (move) {
    const io = new IntersectionObserver(es => es.forEach(x => x.isIntersecting && (x.target.classList.add('seen'), io.unobserve(x.target))), { threshold: .15 });
    $$('.thread .pics, .thread .txt').forEach(x => { x.classList.add('rise'); io.observe(x); });
  }

  // День, который двигают ползунком.
  const tryit = $('.try');
  if (tryit) {
    const T = JSON.parse($('script', tryit).textContent), D = T.day, time = $('input', tryit), svg = $('.route', tryit), pic = $('.pic', tryit), img = $('img', pic);
    const [say, name, note] = ['span', 'h3', 'p'].map(s => $('.b ' + s, tryit)), up = document.querySelector('script[src$="site.js"]').getAttribute('src').replace('site.js', '');
    const files = Object.fromEntries($$('.scene img').map((i, k) => [`img/day-${k + 1}.webp`, i.src]));   // на личной странице снимки вшиты
    $('source', pic)?.remove();
    const hm = m => Math.floor(m / 60) + ':' + String(Math.floor(m % 60)).padStart(2, '0'), K = [0, .15, .33, .5, .66, .82, 1];
    const R = 'M40 210C100 90 150 90 190 150S270 290 330 220 390 60 470 80 540 250 600 230 690 120 720 90';
    svg.innerHTML = `<path d="${R}" fill="none" stroke="var(--mut)" stroke-opacity=".5" stroke-width="6" stroke-linecap="round" stroke-dasharray="1 15"/><path d="${R}" fill="none" stroke="var(--gold)" stroke-width="8" stroke-linecap="round"/>`;
    const road = svg.children[1], len = road.getTotalLength(); dash(road, len);
    svg.insertAdjacentHTML('beforeend', D.map((s, i) => { const p = road.getPointAtLength(len * K[i]), y = p.y + ([1, 0, 0, 1, 0, 1, 0][i] ? 36 : -26); return `<circle cx="${p.x}" cy="${p.y}" r="10" stroke="var(--gold)" stroke-width="4"/><text x="${p.x}" y="${y}" text-anchor="middle">${hm(s[0])}</text>`; }).join('') + '<circle r="17" fill="var(--teal)" stroke="var(--card)" stroke-width="6"/>');
    const knots = $$('circle', svg), me = knots.pop();
    const show = () => {
      const m = +time.value, i = D.findLastIndex(s => s[0] <= m), s = D[i], last = i === D.length - 1, at = m < s[1] || last, to = at ? s : D[i + 1];
      const f = at ? K[i] : K[i] + (K[i + 1] - K[i]) * (m - s[1]) / (to[0] - s[1]), p = road.getPointAtLength(len * f), left = at ? s[1] - m : to[0] - m;
      road.style.strokeDashoffset = len * (1 - f); me.setAttribute('cx', p.x); me.setAttribute('cy', p.y);
      knots.forEach((k, j) => k.setAttribute('fill', K[j] <= f + .001 ? 'var(--gold)' : 'var(--soft)'));
      $('output', tryit).textContent = hm(m); time.setAttribute('aria-valuetext', `${hm(m)}, ${to[2]}`);
      say.textContent = left > 0 ? (at ? T.here : T.next).replace('{n}', left) : T.done;
      name.textContent = to[2]; note.textContent = at ? to[3] : T.at.replace('{t}', hm(to[0]));
      img.hidden = !to[4]; if (to[4]) img.src = files[to[4]] || up + to[4];
    };
    time.addEventListener('input', show); show();
  }

  // Руководство: главы на нити, потом одна глава; устройство; поиск.
  const chaps = $$('.chap');
  if (chaps.length) {
    const later = 'onbeforematch' in root, boxes = $$('input[type=search]'), toc = $$('.toc a'), found = $('.found'), list = $('ol', found);
    const fits = x => { for (let y = x.closest('[data-devs]'); y; y = y.parentElement.closest('[data-devs]')) if (!y.dataset.devs.split(' ').includes(root.dataset.dev)) return false; return true; };
    const title = c => $('h2', c).textContent, ok = d => d === 'iphone' || d === 'watch';
    let now = null;
    const set = (d, save) => { root.dataset.dev = d; $$('.devs button').forEach(b => b.setAttribute('aria-pressed', b.dataset.d === d)); if (save) { keep('dev', d); open(now && fits(now) ? now : null); } };
    const open = c => {
      now = c; root.classList.toggle('open', !!c); if (c) $$('img[loading=lazy]', c).forEach(x => x.loading = 'eager');
      chaps.forEach(x => { x.classList.toggle('on', x === c); if (later) x === c ? x.removeAttribute('hidden') : x.setAttribute('hidden', 'until-found'); });
      toc.forEach(a => c && a.hash.slice(1) === c.id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
      if (!c) return;
      const mine = chaps.filter(fits), i = mine.indexOf(c);
      [['.back', mine[i - 1]], ['.next', mine[i + 1]]].forEach(([s, x]) => { const a = $('.turn ' + s); a.hidden = !x; if (x) { a.href = '#' + x.id; a.textContent = title(x); } });
    };
    const clear = () => { root.classList.remove('seek'); found.hidden = true; boxes.forEach(b => b.value = ''); };
    const reach = x => {
      clear();
      if (!fits(x)) set(x.closest('[data-devs]').dataset.devs.split(' ')[0]);
      const c = x.closest('.chap'); open(c);
      x === c || x.matches('.at') ? scrollTo({ top: 0, behavior: 'instant' }) : x.scrollIntoView({ block: x.matches('h3') ? 'start' : 'center', behavior: 'instant' });
    };
    // Из приложения: ?app=1#раздел. #iphone и #watch выбирают устройство.
    const go = () => {
      const id = decodeURIComponent(location.hash.slice(1)), x = id ? document.getElementById(id) : null;
      if (ok(id)) set(id, true);
      if (x?.closest('.chap')) return reach(x);
      if (id === 'apps') return x.scrollIntoView({ behavior: 'instant' });   // полка: открытая глава остаётся
      clear(); open(null); scrollTo({ top: 0, behavior: 'instant' });
    };
    // Поиск до абзаца. Окончание длинного слова открыто: «размер шрифта» находит «размера шрифта».
    const points = chaps.flatMap(c => $$('p, li, h3', c).map(x => { const h = $('h3', x.closest('section') || document.createElement('i')), text = x.textContent.trim(), where = title(c) + (h && h !== x ? ' › ' + h.textContent : ''); return { x, text, where, low: fold(text + ' ' + where) }; }));
    const lit = (s, words) => {
      const f = document.createDocumentFragment(), low = fold(s); let i = 0;
      for (;;) { const k = words.map(w => [low.indexOf(w, i), w.length]).filter(a => a[0] >= 0).sort((a, b) => a[0] - b[0] || b[1] - a[1])[0]; if (!k) break; const m = document.createElement('mark'); m.textContent = s.slice(k[0], k[0] + k[1]); f.append(s.slice(i, k[0]), m); i = k[0] + k[1]; }
      f.append(s.slice(i)); return f;
    };
    const search = text => {
      const words = fold(text).split(/\s+/).filter(Boolean).map(w => w.length > 5 ? w.slice(0, -2) : w.length > 4 ? w.slice(0, -1) : w);
      boxes.forEach(b => b.value === text || (b.value = text)); root.classList.toggle('seek', words.length > 0); found.hidden = !words.length;
      if (!words.length) return;
      const rate = p => (fits(p.x) ? 0 : 10) + (words.every(w => fold(p.text).includes(w)) ? 0 : 3) + (p.x.matches('h3') ? 0 : 1);
      const hits = points.filter(p => words.every(w => p.low.includes(w))).map(p => [rate(p), p]).sort((a, b) => a[0] - b[0]).slice(0, 40);
      list.replaceChildren(...hits.map(([, p]) => {
        const li = document.createElement('li'), a = document.createElement('a'), s = document.createElement('small'), t = document.createElement('span');
        const low = fold(p.text), k = Math.max(0, Math.min(...words.map(w => low.indexOf(w)).map(n => n < 0 ? 1e9 : n)) % 1e9), from = k > 90 ? p.text.lastIndexOf(' ', k - 50) + 1 : 0;
        a.href = '#' + p.x.closest('.chap').id; s.textContent = p.where; t.append(from ? '… ' : '', lit(p.text.slice(from, from + 190), words), from + 190 < p.text.length ? '…' : '');
        a.append(s, t); a.onclick = e => { e.preventDefault(); history.pushState(null, '', a.hash); reach(p.x); p.x.classList.add('hit'); setTimeout(() => p.x.classList.remove('hit'), 2000); };
        li.append(a); return li;
      }));
      $('p', found).hidden = hits.length > 0;
    };
    boxes.forEach(b => { b.addEventListener('input', () => search(b.value)); b.addEventListener('keydown', e => { if (e.key === 'Escape') clear(); if (e.key === 'Enter' && !found.hidden) $('a', list)?.click(); }); });
    chaps.forEach(c => c.addEventListener('beforematch', () => { const x = document.getElementById(location.hash.slice(1)); if (x && c.contains(x)) return; clear(); open(c); history.replaceState(null, '', '#' + c.id); }));
    document.addEventListener('click', e => { const b = e.target.closest('.devs button'); if (b) { const q = boxes[0].value; set(b.dataset.d, true); if (q) search(q); } });
    const h = location.hash.slice(1), d = ok(h) ? h : keep('dev');
    set(ok(d) ? d : /Watch/i.test(navigator.userAgent) ? 'watch' : 'iphone');
    if (later) root.classList.add('later');
    go(); addEventListener('hashchange', go); addEventListener('popstate', () => location.hash || go());
    $('.up').addEventListener('click', e => { e.preventDefault(); history.pushState(null, '', location.pathname + location.search); go(); });
  }

  // Праздники языка и страны посетителя: FestiveKit. В обычный день ничего нет.
  addEventListener('DOMContentLoaded', () => {
    if (!window.Festive || !sea) return;
    const fest = Festive.start({ hero: $('.hold', sea), caps: '.pill', words: '.say', dark: true, page: '.thread > .in, .try > *, .start > *, .quiet > *, .ask > *, .end > *, .apps > *, footer > *', holiday: new URLSearchParams(location.search).get('holiday') || undefined });
    if (!fest.holiday) return;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'fest'; b.setAttribute('role', 'switch'); b.textContent = fest.label;
    const show = () => { b.setAttribute('aria-checked', fest.on); root.classList.toggle('party', fest.on); }; b.onclick = () => { fest.toggle(); show(); }; show();
    $('.more div').append(b); const c = b.cloneNode(true); c.onclick = () => { b.click(); c.setAttribute('aria-checked', fest.on); }; $('.top nav').append(c);
  });
}
