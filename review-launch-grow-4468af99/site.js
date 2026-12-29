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

// Motion: sections ease in as you scroll, numbers count up once
(() => {
  if (!document.documentElement.classList.contains('motion')) return;
  const $$ = s => [...document.querySelectorAll(s)];
  $$('.menu-links a').forEach((a, i) => a.style.setProperty('--i', i));
  const inView = el => el.getBoundingClientRect().top < innerHeight;

  const seen = new Map(), io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting && e.boundingClientRect.top > 0) return;
    io.unobserve(e.target); e.target.classList.add('in');
  }), { rootMargin: '0px 0px -6% 0px' });
  $$('.offer-head,.sec-head,.offer-foot,.half,.svc-list a,.fix a,.rows>div,.eng-row,.faq>h2,.faq details,.cta h2,.cta-row,.glance dl>div,.plain>div:first-child,.plain-steps>h2,.plain-steps>ol>li,.service>div,.city,.process .h2,.steps>li,.proof-item,.story-body,.quote-block,.next-case')
    .forEach(el => {
      if (inView(el) || el.closest('.reveal')) return;
      const n = seen.get(el.parentNode) || 0; seen.set(el.parentNode, n + 1);
      el.style.setProperty('--d', Math.min(n, 4) * 60 + 'ms'); el.classList.add('mo'); io.observe(el);
      el.addEventListener('animationend', e => { if (e.target === el) el.classList.remove('mo', 'in'); });
    });

  const count = el => {
    const text = el.textContent, m = text.match(/[\d,]*\.?\d+/), end = +m[0].replace(/,/g, ''), dp = (m[0].split('.')[1] || '').length, dur = 1600;
    let t0;
    const step = t => {
      t0 ??= t; const p = Math.min(1, (t - t0) / dur), e = 1 - (1 - p) ** 3;
      el.textContent = p === 1 ? text : text.replace(m[0], (end * e).toLocaleString('en-US', { minimumFractionDigits: dp, maximumFractionDigits: dp }));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  // Rows count together, whichever numbers are on screen
  const nums = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting && e.boundingClientRect.top > 0) return;
    nums.unobserve(e.target); e.target.querySelectorAll('[data-count]').forEach(count);
  }), { threshold: .4 });
  $$('.proof').forEach(el => nums.observe(el));
})();

// The numbers row: a signal travels along the line. Where it passes, the drawing builds and the number lights up.
document.querySelectorAll('canvas[data-numbers]').forEach(cv => {
  const ctx = cv.getContext('2d'), still = !document.documentElement.classList.contains('motion');
  const box = cv.closest('.num-scroll'), cols = [...cv.parentNode.querySelectorAll('[data-g]')];
  const H = 100, LINE = 118, TALL = 126, GAP = 620, LOOP = 9500, INK = [12, 13, 14], BLUE = [42, 143, 196];
  const ease = p => 1 - (1 - Math.min(1, Math.max(0, p))) ** 3, part = (p, i, n, w = .45) => ease((p - (i / n) * (1 - w)) / w);
  const mix = (h, a = 1) => `rgba(${INK.map((v, i) => Math.round(v + (BLUE[i] - v) * h))},${a})`;
  const nums = cols.map(c => { const el = c.querySelector('dd'), text = el.textContent, m = text.match(/[\d,]*\.?\d+/)[0]; return { el, text, m, end: +m.replace(/,/g, ''), dp: (m.split('.')[1] || '').length, done: false }; });
  const dot = (x, y, r, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, Math.max(0, r), 0, 7); ctx.fill(); };
  const bar = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
  // Every drawing gets: its width, how far it has built (0 to 1), how lit it is (0 to 1), and the clock
  const line = (x1, y1, x2, y2, c, lw = 1.5) => { ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); };
  // Land on a 4 degree grid, from 102 W to 66 E and 62 N down to 6 N (Natural Earth, public domain)
  const LAND = [7799929106431, 7756710946815, 8656506740735, 8778913284095, 8787503218687, 8778913623423, 8727373949951, 8727374053631, 8383776686063, 6597071863799, 6665791340412, 8254929240056, 824635817888, 60131639280, 66572976096].map(n => n.toString(2).padStart(43, '0'));
  const CITIES = [[-74, 40.7], [2.3, 48.9], [35.5, 33.9], [55.3, 25.2]];
  // One quiet language for all seven: hairlines and small dots, with blue only where it means something
  let mask; document.fonts?.load('800 100px Archivo').then(() => (mask = null, w && draw(clock)));
  const sign = (cols, rows, g) => {
    if (mask?.key === cols) return mask;
    const k = 4, c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }); c.width = cols * k; c.height = rows * k;
    x.font = `800 ${rows * k * 1.12}px Archivo, Arial, sans-serif`; x.textAlign = 'center'; const b = x.measureText('$'); x.fillText('$', c.width / 2, (c.height + b.actualBoundingBoxAscent - b.actualBoundingBoxDescent) / 2);
    const d = x.getImageData(0, 0, c.width, c.height).data; mask = Array.from({ length: cols * rows }, (_, i) => d[(((i / cols | 0) * k + k / 2) * c.width + (i % cols) * k + k / 2) * 4 + 3] > 110); mask.key = cols; return mask;
  };
  const art = {
    dollar(w, p, hot, t) { // ad revenue: a dollar sign picked out of a field of dots, filling from the bottom
      const g = 4.6, cols = Math.floor((w - 3) / g) + 1, rows = 22, m = sign(cols, rows, g);
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
        const px = 1.5 + x * g, py = H - 1.5 - (rows - 1 - y) * g, up = (rows - 1 - y) / rows;
        if (!m[y * cols + x]) { dot(px, py, .75, mix(hot, .2 + .1 * hot)); continue; }
        const a = Math.min(1, Math.max(0, (ease(p) * 1.25 - up) / .25)), wave = Math.max(0, Math.sin(t / 700 - up * 5 - x * .06)) ** 5;
        dot(px, py, .75 + (1.05 + .5 * wave) * a, mix(a, .2 + (.62 + .38 * Math.max(hot, wave)) * a));
      }
    },
    hundred(w, p, hot, t) { // 100 clients, 100 dots
      const s = (w - 5) / 13, gap = Math.min(s, 11.4), x0 = 2.5; let n = 0;
      for (let y = 0; y < 8; y++) for (let x = 0; x < 13 && n < 100; x++, n++) { const a = part(p, x + y, 21, .3), g = Math.max(0, Math.sin(t / 900 - x * .38 - (7 - y) * .38)) ** 6, k = Math.max(hot, g); dot(x0 + x * s, H - 3 - y * gap, (1.7 + 1.2 * g) * a, mix(k, .42 + .58 * k)); }
    },
    frames(w, p, hot, t) { // 26 case studies, 26 frames
      const c = 9, s = w / c, fw = s - 5, fh = 25, lit = Math.floor(t / 420) % 26, u = (t / 420) % 1;
      for (let i = 0; i < 26; i++) { const x = (i % c) * s + .75, y = H - .75 - fh - (i / c | 0) * (fh + 6.5), a = part(p, i, 26, .3), g = i === lit ? 1 : i === (lit + 25) % 26 ? 1 - u : 0; ctx.globalAlpha = a; if (g) { ctx.fillStyle = mix(1, g); ctx.fillRect(x, y, fw, fh); } ctx.strokeStyle = mix(Math.max(hot, g), .42 + .5 * Math.max(hot, g)); ctx.lineWidth = 1; ctx.strokeRect(x, y, fw, fh); ctx.globalAlpha = 1; }
    },
    world(w, p, hot, t) { // the four offices on the map
      const s = w / 43, v = s * 1.22, y0 = H - 15 * v - 2, xy = ([lon, lat]) => [((lon + 102) / 4 + .5) * s, y0 + ((62 - lat) / 4 + .5) * v], at = CITIES.map(xy);
      LAND.forEach((r, y) => { for (let x = 0; x < 43; x++) if (r[x] === '1') { const a = part(p, x, 43, .4); if (a) dot((x + .5) * s, y0 + (y + .5) * v, s * .36 * a, mix(hot, .3 + .2 * hot)); } });
      at.slice(1).forEach((b, i) => { // every route starts in New York
        const a = at[0], q = part(p, i + 1.4, 5), mx = (a[0] + b[0]) / 2, my = Math.min(a[1], b[1]) - 34 - i * 7, pt = u => [(1 - u) ** 2 * a[0] + 2 * u * (1 - u) * mx + u * u * b[0], (1 - u) ** 2 * a[1] + 2 * u * (1 - u) * my + u * u * b[1]];
        ctx.strokeStyle = mix(1, .75); ctx.lineWidth = 1; ctx.beginPath(); for (let k = 0; k <= 24; k++) ctx.lineTo(...pt(k / 24 * q)); if (q) ctx.stroke();
        if (q >= .99) dot(...pt((t / 2100 + i / 3) % 1), 2.2, mix(1));
      });
      at.forEach(([x, y], i) => { const a = part(p, i + 1, 5), k = (t / 2000 + i / 4) % 1; if (!a) return; ctx.strokeStyle = mix(1, (1 - k) * .7); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(x, y, 3 + 8 * k, 0, 7); ctx.stroke(); dot(x, y, 2.8 * a, mix(1)); });
    },
    arcs(w, p, hot, t) { // 100 dots, 250 sign-ups each. The thin line is the 20,000 goal; everything past it is blue.
      const rows = [12, 14, 16, 18, 20, 20], cx = w / 2, cy = H + 3, R = i => w * (.17 + i * .057) + (i === 5 ? w * .04 : 0), A = .1, tall = Math.min(1.7, 98 / R(5)), on = ease(p) * 100; let n = 0;
      rows.forEach((c, i) => { for (let k = 0; k < c; k++, n++) { const th = Math.PI * (1 + A + (1 - 2 * A) * k / (c - 1)), full = Math.min(1, Math.max(0, on - n)), g = Math.max(0, Math.sin(t / 800 - i * .7)) ** 6, x = cx + Math.cos(th) * R(i), y = cy + Math.sin(th) * R(i) * tall; dot(x, y, 1.5, mix(0, .16)); if (full) dot(x, y, 1.9 * full + .5 * g, i === 5 ? mix(1) : mix(Math.max(hot, g * .7), .45 + .3 * g)); } });
      const r = (R(4) + R(5)) / 2; ctx.strokeStyle = mix(0, .55 * Math.min(1, p * 3)); ctx.lineWidth = 1; ctx.beginPath(); for (let k = 0; k <= 48; k++) { const th = Math.PI * (1 + A * .7 + (1 - 1.4 * A) * k / 48); ctx.lineTo(cx + Math.cos(th) * r, cy + Math.sin(th) * r * tall); } ctx.stroke();
    },
    curve(w, p, hot, t) { // the email list over the year: from 100 to 134.6, drawn to scale
      if (!p) return;
      const base = H - 62, y = u => base - 62 * .346 * (u ** 1.7) * 1 - 1.2 * Math.sin(u * 8 + t / 700) * u * (1 - u) * 2, q = ease(p), W = w - 6, n = 25;
      for (let i = 0; i < n; i++) { const u = i / (n - 1); if (u > q + .001) break; const g = Math.max(0, Math.sin(t / 750 - i * .3)) ** 8; line(u * W + 1, H, u * W + 1, base, mix(hot, .16 + .2 * hot), 1); if (y(u) < base - .5) line(u * W + 1, base, u * W + 1, y(u), mix(1, .55 + .45 * g), 1); }
      line(1, base, 1 + W * q, base, mix(0, .28), 1);
      ctx.strokeStyle = mix(1); ctx.lineWidth = 1.6; ctx.beginPath(); for (let k = 0; k <= 48; k++) ctx.lineTo(1 + k / 48 * q * W, y(k / 48 * q)); if (q) ctx.stroke();
      if (q) { const k = (t / 1900) % 1; dot(1 + q * W, y(q), 2.8, mix(1)); ctx.strokeStyle = mix(1, (1 - k) * .6); ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(1 + q * W, y(q), 3 + 5 * k, 0, 7); ctx.stroke(); }
    },
    dial(w, p, hot, t) { // promo revenue: a full circle of 100 marks, then 27 more
      const cx = 49, cy = H - 49, on = ease(p) * 127, sweep = (t / 45) % 150;
      for (let i = 0; i < 127; i++) { const a = Math.min(1, Math.max(0, on - i)); if (!a) break; const more = i >= 100, th = (i % 100) / 100 * Math.PI * 2 - Math.PI / 2, g = Math.max(0, 1 - Math.abs(i - sweep) / 7), r0 = more ? 41 : 29, r1 = r0 + 8 * a, k = Math.max(hot, g); line(cx + Math.cos(th) * r0, cy + Math.sin(th) * r0, cx + Math.cos(th) * r1, cy + Math.sin(th) * r1, more ? mix(1) : mix(k, .32 + .5 * k), more ? 1.6 : 1.1); }
    }
  };
  let w, on = false, raf, clock = 0, last, held = false;
  ['pointerdown', 'wheel', 'touchstart', 'keydown'].forEach(e => box.addEventListener(e, () => (held = true), { passive: true }));
  const draw = t => {
    ctx.clearRect(0, 0, w, TALL);
    const cw = w / cols.length, pass = Math.floor(t / LOOP), now = t % LOOP, sig = still ? -9 : (now - 250) / GAP * cw;
    bar(0, LINE, w, 1, mix(0, .18));
    if (sig > 0 && sig < w + 420) { const g = ctx.createLinearGradient(sig - 420, 0, sig, 0); g.addColorStop(0, mix(1, 0)); g.addColorStop(1, mix(1)); ctx.fillStyle = g; ctx.fillRect(Math.max(0, sig - 420), LINE - .5, Math.min(w, sig) - Math.max(0, sig - 420), 2); if (sig < w) { dot(sig, LINE + .5, 6.4, mix(1, .25)); dot(sig, LINE + .5, 4, mix(1)); } }
    cols.forEach((c, i) => {
      const s = now - 250 - i * GAP, first = !pass;
      let p = still ? 1 : s < 0 ? (first ? 0 : 1) : s < 220 && !first ? 1 - s / 220 : (s - (first ? 0 : 220)) / 1300;
      const hot = still || s < 0 ? 0 : s < 1300 ? Math.min(1, s / 150) : Math.max(0, 1 - (s - 1300) / 1500), n = nums[i];
      ctx.save(); ctx.translate(i * cw, 0); art[c.dataset.g](Math.min(cw - 34, 168), Math.min(1, Math.max(0, p)), hot, still ? 0 : t); ctx.restore();
      dot(i * cw + 3, LINE + .5, 3, mix(Math.max(hot, 0), hot ? 1 : .35));
      c.classList.toggle('hot', hot > .75);
      if (!still && !n.done) { const e = ease(p); n.done = p >= 1; n.el.textContent = n.done ? n.text : n.text.replace(n.m, (n.end * e).toLocaleString('en-US', { minimumFractionDigits: n.dp, maximumFractionDigits: n.dp })); }
    });
    // Small screens: the row follows the signal until someone takes over
    const room = box.scrollWidth - box.clientWidth;
    if (!still && !held && room > 4) { const back = Math.max(0, (now - 6800) / 1400), x = Math.min(room, Math.max(0, sig - box.clientWidth * .45)); box.scrollLeft = back ? room * (1 - ease(back)) : x; }
  };
  const loop = t => { if (!on) return; clock += Math.min(60, t - (last ?? t)); last = t; draw(clock); raf = requestAnimationFrame(loop); };
  new ResizeObserver(() => { const d = Math.min(2, devicePixelRatio || 1); w = cv.clientWidth; cv.width = w * d; cv.height = TALL * d; ctx.setTransform(d, 0, 0, d, 0, 0); draw(clock); }).observe(cv);
  if (!still) new IntersectionObserver(([e]) => { on = e.isIntersecting; last = undefined; cancelAnimationFrame(raf); if (on) raf = requestAnimationFrame(loop); }, { threshold: .4 }).observe(cv.parentNode.parentNode);
});

// Testimonials: one at a time, moving on by themselves until paused
document.querySelectorAll('[data-voices]').forEach(box => {
  const figs = [...box.querySelectorAll('figure')], tabs = [...box.querySelectorAll('.voices-tabs button')], play = box.querySelector('.voices-play');
  const still = !document.documentElement.classList.contains('motion'), HOLD = 7500;
  let at = 0, spent = 0, last, raf, seen = false, over = false, stopped = still;
  figs.forEach(f => f.querySelectorAll('blockquote span').forEach((w, i) => w.style.setProperty('--n', i)));
  const show = i => { at = (i + figs.length) % figs.length; spent = 0; figs.forEach((f, k) => f.classList.toggle('now', k === at)); tabs.forEach((t, k) => { t.setAttribute('aria-pressed', k === at); t.style.setProperty('--p', still || stopped ? 1 : 0); }); };
  const label = () => { play.textContent = stopped ? 'Play' : 'Pause'; };
  const loop = t => { if (!seen) return; const dt = Math.min(60, t - (last ?? t)); last = t; if (!stopped && !over) { spent += dt; if (spent >= HOLD) show(at + 1); tabs[at].style.setProperty('--p', spent / HOLD); } raf = requestAnimationFrame(loop); };
  box.classList.add('on'); box.querySelector('.voices-nav').hidden = false; play.hidden = still; label(); show(0);
  tabs.forEach((t, i) => t.addEventListener('click', () => { stopped = true; label(); show(i); }));
  play.addEventListener('click', () => { stopped = !stopped; label(); tabs[at].style.setProperty('--p', stopped ? 1 : 0); spent = 0; });
  const stage = box.querySelector('.voices-stage'); stage.addEventListener('mouseenter', () => (over = true)); stage.addEventListener('mouseleave', () => (over = false));
  let x0; stage.addEventListener('touchstart', e => (x0 = e.touches[0].clientX), { passive: true });
  stage.addEventListener('touchend', e => { const d = e.changedTouches[0].clientX - x0; if (Math.abs(d) > 45) { stopped = true; label(); show(at + (d < 0 ? 1 : -1)); } });
  if (!still) new IntersectionObserver(([e]) => { if (e.isIntersecting === seen) return; seen = e.isIntersecting; last = undefined; cancelAnimationFrame(raf); if (seen) { if (!spent) show(at); raf = requestAnimationFrame(loop); } }, { threshold: .3 }).observe(box);
});

// Milestones: the line follows the scroll and the big year keeps up
document.querySelectorAll('.story').forEach(box => {
  if (!document.documentElement.classList.contains('motion')) return;
  const line = box.querySelector('.story-line'), fill = line.firstElementChild, ms = [...box.querySelectorAll('.ms')], big = box.querySelector('.story-year');
  let year = big.textContent, busy = false; box.classList.add('on');
  const update = () => {
    busy = false; const r = line.getBoundingClientRect(), mark = innerHeight * .62;
    fill.style.transform = `scaleY(${Math.min(1, Math.max(0, (mark - r.top) / r.height))})`;
    let now = ms[0]; ms.forEach(m => { const lit = m.getBoundingClientRect().top + 12 < mark; m.classList.toggle('lit', lit); if (lit) now = m; });
    const y = now.closest('.yr').dataset.year; if (y !== year) { const s = document.createElement('span'); s.textContent = y; s.style.animation = `${y > year ? 'year' : 'yearup'} .55s var(--ease)`; big.replaceChildren(s); year = y; }
  };
  const ask = () => { if (!busy) { busy = true; requestAnimationFrame(update); } };
  addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); update();
});
