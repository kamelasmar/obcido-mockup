(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const nav = $('#nav'), scrolled = () => nav.classList.toggle('scrolled', scrollY > 10);
  addEventListener('scroll', scrolled, { passive: true }); scrolled();
  $$(`[data-nav="${document.body.dataset.page}"]`).forEach(a => a.setAttribute('aria-current', 'page'));

  // Phone menu
  const menu = $('#menu'), openB = $('#menuOpen'), closeB = $('#menuClose');
  const set = o => {
    if (o) { menu.hidden = false; requestAnimationFrame(() => menu.classList.add('open')); closeB.focus(); }
    else { menu.classList.remove('open'); setTimeout(() => (menu.hidden = true), 350); openB.focus(); }
    openB.setAttribute('aria-expanded', o); document.documentElement.classList.toggle('menu-lock', o);
  };
  openB.onclick = () => set(true); closeB.onclick = () => set(false);
  $$('a', menu).forEach(a => a.addEventListener('click', () => set(false)));
  menu.addEventListener('keydown', e => {
    if (e.key === 'Escape') return set(false);
    if (e.key !== 'Tab') return;
    const f = $$('a,button', menu), a = f[0], z = f[f.length - 1];
    if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
    else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
  });

  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.08 });
  $$('.reveal').forEach(el => io.observe(el));

  const tick = () => $$('.clock[data-tz]').forEach(c => c.textContent = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: c.dataset.tz }).format(new Date()) + ' local');
  tick(); setInterval(tick, 30000);

  // Dot map. "new": one point appears on the map. "run": the points keep spreading.
  $$('canvas[data-map]').forEach(cv => {
    const run = cv.dataset.map === 'run', ctx = cv.getContext('2d'), gap = 22;
    let w, h, on = false, raf;
    const size = () => { const d = Math.min(2, devicePixelRatio || 1); w = cv.clientWidth; h = cv.clientHeight; cv.width = w * d; cv.height = h * d; ctx.setTransform(d, 0, 0, d, 0, 0); draw(still ? 4200 : performance.now()); };
    const noise = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5; return s - Math.floor(s); };
    const draw = t => {
      ctx.clearRect(0, 0, w, h);
      const cx = Math.round(w * .68 / gap) * gap, cy = Math.round(h * .3 / gap) * gap;
      const p = (t % 9000) / 9000, reach = run ? 50 + Math.min(1, p * 1.35) * Math.max(w, h) * .62 : 0;
      const fade = run && p > .9 ? (1 - p) * 10 : 1;
      for (let x = gap / 2 + (cx % gap) - gap / 2; x < w; x += gap) for (let y = (cy % gap); y < h; y += gap) {
        const d = Math.hypot(x - cx, y - cy), low = y / h, dim = low > .5 ? Math.max(.12, 1 - (low - .5) * 3) : 1;
        let r = 1.5, c = run ? `rgba(255,255,255,${.2 * dim})` : `rgba(12,13,14,${.2 * dim})`;
        if (run && d < reach && noise(x, y) > .42 + d / 900) {
          const a = Math.min(1, (reach - d) / 90) * fade * dim;
          r = 1.5 + a * (1.5 + 3 * noise(y, x)); c = `rgba(111,193,234,${.2 + .8 * a})`;
        }
        ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
      }
      if (!run) for (let i = 0; i < 3; i++) {
        const q = ((t / 4200) + i / 3) % 1;
        ctx.strokeStyle = `rgba(23,102,143,${.55 * (1 - q)})`; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(cx, cy, 12 + q * 100, 0, 7); ctx.stroke();
      }
      ctx.fillStyle = run ? '#6fc1ea' : '#17668f'; ctx.beginPath(); ctx.arc(cx, cy, run ? 8 : 11, 0, 7); ctx.fill();
    };
    const loop = t => { if (!on) return; draw(t); raf = requestAnimationFrame(loop); };
    new ResizeObserver(size).observe(cv);
    if (!still) new IntersectionObserver(([e]) => { on = e.isIntersecting; cancelAnimationFrame(raf); if (on) raf = requestAnimationFrame(loop); }).observe(cv);
  });

  // Work filter
  const chips = $$('.chip'), cards = $$('#grid .wcard');
  chips.forEach(c => c.onclick = () => {
    chips.forEach(x => x.setAttribute('aria-pressed', x === c));
    const f = c.dataset.filter;
    cards.forEach(k => { k.hidden = !(f === 'all' || k.dataset.sector === f || k.dataset.offer === f); k.classList.add('in'); });
  });

  // Contact form: preview opens the visitor's email app
  const form = $('#contactForm');
  if (form) {
    const want = new URLSearchParams(location.search).get('for');
    if (want) $$('option', form).forEach(o => { if (o.dataset.for === want) o.selected = true; });
    form.addEventListener('submit', e => {
      e.preventDefault();
      const v = n => (form.elements[n].value || '').trim();
      location.href = `mailto:${form.dataset.to}?subject=${encodeURIComponent(`Website inquiry: ${v('interest')} (${v('org') || v('name')})`)}&body=${encodeURIComponent(`Name: ${v('name')}\nEmail: ${v('email')}\nBusiness: ${v('org')}\nInterested in: ${v('interest')}\n\n${v('msg')}`)}`;
      $('.cf-ok', form).hidden = false;
    });
  }
})();
