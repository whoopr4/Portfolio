// AI Uplink: renders projects.json and runs the glyph field that "projects" each screen.
const $ = (s, el = document) => el.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Our own glyph set: hex, timecode digits, controller symbols and a few marks. No katakana.
const GLYPHS = '0123456789ABCDEF:;<>/\\|+=*#%&▲●■✕◆◇○□△▽※∆∑≡≠ΞΨΩ';
const pick = () => GLYPHS[(Math.random() * GLYPHS.length) | 0];

/* ---------- Render the projects ---------- */
const statusClass = (s) => (/playable/i.test(s) ? 'playable' : /progress|concept/i.test(s) ? 'progress' : '');

function mediaHTML(p) {
  const m = p.media || {};
  const corners = '<i class="corner c1"></i><i class="corner c2"></i><i class="corner c3"></i><i class="corner c4"></i>';
  if (m.type === 'video') return `${corners}<video muted loop playsinline preload="none" poster="${esc(m.poster || '')}" src="${esc(m.src)}"></video>`;
  if (m.type === 'image') return `${corners}<img src="${esc(m.src)}" alt="${esc(p.title)}" loading="lazy">`;
  const g = Array.from({ length: 10 }, pick).join('');
  return `${corners}<div class="ph"><div class="glyphs" data-ph>${esc(g)}</div><div class="msg mono">${esc(m.label || 'Signal incoming')}</div></div>`;
}

function linkHTML(l) {
  if (l.disabled) return `<span class="btn" aria-disabled="true">${esc(l.label)}</span>`;
  if (l.video) return `<button type="button" class="btn" data-video="${esc(l.video)}">▶ ${esc(l.label)}</button>`;
  return `<a class="btn${l.primary ? ' primary' : ''}" href="${esc(l.href)}" target="_blank" rel="noopener">${esc(l.label)} ↗</a>`;
}

function projectHTML(p) {
  const gal = p.media && p.media.gallery;
  const thumbs = gal ? `<div class="thumbs" role="group" aria-label="Views">
      <button type="button" aria-pressed="true" data-view="video" aria-label="Demo video"><img src="${esc(p.media.poster)}" alt=""></button>
      ${gal.map((g) => `<button type="button" aria-pressed="false" data-view="${esc(g.src)}" aria-label="${esc(g.label)}"><img src="${esc(g.src)}" alt=""></button>`).join('')}
    </div>` : '';
  return `<section class="proj" id="${esc(p.id)}" aria-label="${esc(p.title)}">
    <div class="stage">
      <div class="screen">${mediaHTML(p)}</div>
      <div class="info">
        <div class="meta-row"><span class="status mono ${statusClass(p.status)}">${esc(p.status.toUpperCase())}</span><span class="kind mono">${esc(p.kind.toUpperCase())}</span></div>
        <h3>${esc(p.title)}${p.version ? `<span class="ver mono">${esc(p.version)}</span>` : ''}</h3>
        <p class="line">${esc(p.line)}</p>
        ${p.stat ? `<p class="stat"><b class="mono">STAT</b>${esc(p.stat)}</p>` : ''}
        <ul class="built" aria-label="Built with">${(p.built || []).map((b) => `<li>${esc(b)}</li>`).join('')}</ul>
        ${p.ai ? `<p class="ai"><b class="mono">HOW I USED AI</b>${esc(p.ai)}</p>` : ''}
        ${thumbs}
        ${(p.links || []).length ? `<div class="btns">${p.links.map(linkHTML).join('')}</div>` : ''}
      </div>
    </div>
  </section>`;
}

function render(data) {
  const list = data.projects || [];
  const games = list.filter((p) => p.kind === 'Game');
  const tools = list.filter((p) => p.kind !== 'Game');
  const group = (id, title, n) => `<div class="group" id="${id}"><span class="mono">// ${String(n).padStart(2, '0')}</span><h2>${title}</h2></div>`;
  $('#projects').innerHTML =
    (games.length ? group('games', 'Games', 1) + games.map(projectHTML).join('') : '') +
    (tools.length ? group('tools', 'Tools', 2) + tools.map(projectHTML).join('') : '');
  $('#indexList').innerHTML = [...games, ...tools].map((p, i) =>
    `<li><a href="#${esc(p.id)}"><span class="n mono">${String(i + 1).padStart(2, '0')}</span><span class="t">${esc(p.title)}<small>${esc(p.kind)}</small></span><span class="s mono">${esc(p.status.toUpperCase())}</span></a></li>`).join('');

  // Gallery thumbnails swap what the screen shows
  document.querySelectorAll('.thumbs').forEach((t) => t.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const screen = t.closest('.stage').querySelector('.screen');
    t.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    const v = screen.querySelector('video');
    let img = screen.querySelector('img.view');
    if (b.dataset.view === 'video') { img?.remove(); v.hidden = false; v.play().catch(() => {}); return; }
    v.pause(); v.hidden = true;
    if (!img) { img = document.createElement('img'); img.className = 'view'; screen.appendChild(img); }
    img.src = b.dataset.view; img.alt = b.getAttribute('aria-label');
  }));
  stages = [...document.querySelectorAll('.stage')];
  onScroll();
}

/* ---------- Video player ---------- */
const dlg = $('#player');
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-video]'); if (!b) return;
  $('#playerMedia').innerHTML = `<video src="${esc(b.dataset.video)}" controls autoplay playsinline></video>`;
  dlg.showModal();
});
$('#closePlayer').addEventListener('click', () => dlg.close());
dlg.addEventListener('close', () => { $('#playerMedia').innerHTML = ''; });

/* ---------- Scroll: how "projected" each screen is ---------- */
let stages = [];
let active = null; // { rect, p }
function onScroll() {
  const vh = innerHeight; let best = null;
  for (const s of stages) {
    const r = s.getBoundingClientRect();
    const d = Math.abs(r.top + r.height / 2 - vh / 2) / (vh * 0.8);
    let p = Math.max(0, Math.min(1, 1 - d));
    p = reduce ? 1 : p * p * (3 - 2 * p);
    s.style.setProperty('--p', p.toFixed(3));
    const v = s.querySelector('.screen video');
    if (v && !v.hidden) { if (p > 0.35) { if (v.preload === 'none') v.preload = 'auto'; v.play().catch(() => {}); } else v.pause(); }
    if (!best || p > best.p) best = { p, rect: s.querySelector('.screen').getBoundingClientRect() };
  }
  active = best && best.p > 0.01 ? best : null;
}
addEventListener('scroll', onScroll, { passive: true });
addEventListener('resize', () => { onScroll(); sizeCanvas(); });

/* ---------- Glyph field ---------- */
const field = $('#field'), beams = $('#beams');
const fx = field.getContext('2d'), bx = beams.getContext('2d');
let W = 0, H = 0, DPR = 1, CELL = 18, cols = 0, rows = 0, cells = [], pulses = [];

function sizeCanvas() {
  DPR = Math.min(devicePixelRatio || 1, 1.5);
  W = innerWidth; H = innerHeight;
  CELL = W < 700 ? 20 : 18;
  for (const c of [field, beams]) { c.width = W * DPR; c.height = H * DPR; }
  fx.setTransform(DPR, 0, 0, DPR, 0, 0); bx.setTransform(DPR, 0, 0, DPR, 0, 0);
  cols = Math.ceil(W / CELL); rows = Math.ceil(H / CELL);
  cells = Array.from({ length: cols * rows }, () => ({ ch: pick(), a: 0.03 + Math.random() * 0.09, t: Math.random() * 3 }));
  pulses = [];
}
sizeCanvas();

let last = 0;
function frame(now) {
  requestAnimationFrame(frame);
  if (!reduce && now - last < 33) return; // ~30 fps is plenty for this
  const dt = Math.min(0.1, (now - last) / 1000 || 0.033); last = now;
  if (document.hidden) return;

  // Slow pulses that drift down a column and fade; sparse, so it reads as a field, not rain
  if (!reduce && Math.random() < 0.35 && pulses.length < cols / 4) pulses.push({ c: (Math.random() * cols) | 0, y: -2, v: 2 + Math.random() * 4, len: 3 + Math.random() * 6 });
  pulses.forEach((p) => { p.y += p.v * dt; });
  pulses = pulses.filter((p) => p.y - p.len < rows);

  fx.clearRect(0, 0, W, H);
  fx.font = `500 ${CELL * 0.72}px "JetBrains Mono", monospace`;
  fx.textAlign = 'center'; fx.textBaseline = 'middle';

  const A = active, R = A && A.rect, pad = CELL * 1.5;
  // The source cluster below the screen that the projection comes from
  const narrow = W < 820;
  const src = R && !narrow && { x: R.left + R.width / 2, y: Math.min(H - CELL, R.bottom + Math.min(140, H * 0.16)), w: Math.min(R.width * 0.22, 160), h: CELL * 2.5 };

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cell = cells[r * cols + c];
      cell.t -= dt;
      if (!reduce && cell.t < 0) { cell.ch = pick(); cell.t = 0.6 + Math.random() * 4; }
      const x = c * CELL + CELL / 2, y = r * CELL + CELL / 2;
      let a = cell.a, blue = 0;
      for (const p of pulses) if (p.c === c) { const d = p.y - r; if (d >= 0 && d < p.len) a = Math.max(a, 0.5 * (1 - d / p.len)); }
      if (R) {
        // glyphs around the screen's frame light up blue as it forms
        const inX = x > R.left - pad && x < R.right + pad, inY = y > R.top - pad && y < R.bottom + pad;
        if (inX && inY) {
          const edge = Math.min(Math.abs(x - R.left), Math.abs(x - R.right), Math.abs(y - R.top), Math.abs(y - R.bottom));
          const k = Math.max(0, 1 - edge / (pad * 1.6));
          a = Math.max(a, A.p * (0.18 + 0.6 * k)); blue = Math.max(blue, A.p);
          if (!reduce && k > 0.4 && Math.random() < 0.08) cell.ch = pick();
        }
        // the source cluster
        if (src && Math.abs(x - src.x) < src.w / 2 && Math.abs(y - src.y) < src.h / 2) {
          a = Math.max(a, A.p * 0.95); blue = 1;
          if (!reduce && Math.random() < 0.15) cell.ch = pick();
        }
      }
      fx.fillStyle = blue ? `rgba(${143 - 60 * blue | 0},${180 - 40 * blue | 0},255,${a})` : `rgba(238,243,255,${a})`;
      fx.fillText(cell.ch, x, y);
    }
  }

  // Projection beams from the cluster to the screen
  bx.clearRect(0, 0, W, H);
  if (src && A.p > 0.02) {
    const g = bx.createLinearGradient(src.x, src.y, src.x, R.bottom);
    g.addColorStop(0, `rgba(61,123,255,${0.28 * A.p})`); g.addColorStop(1, `rgba(61,123,255,${0.04 * A.p})`);
    bx.fillStyle = g;
    bx.beginPath(); bx.moveTo(src.x - src.w / 2, src.y); bx.lineTo(R.left, R.bottom); bx.lineTo(R.right, R.bottom); bx.lineTo(src.x + src.w / 2, src.y); bx.closePath(); bx.fill();
    bx.strokeStyle = `rgba(143,180,255,${0.35 * A.p})`; bx.lineWidth = 1;
    bx.beginPath();
    for (const [cx, cy] of [[R.left, R.top], [R.right, R.top], [R.left, R.bottom], [R.right, R.bottom]]) { bx.moveTo(src.x, src.y); bx.lineTo(cx, cy); }
    bx.stroke();
  }

  // placeholder screens keep cycling their glyphs
  if (!reduce) document.querySelectorAll('[data-ph]').forEach((el) => { if (Math.random() < 0.3) el.textContent = Array.from({ length: 10 }, pick).join(''); });
}
requestAnimationFrame(frame);

/* ---------- Title decode ---------- */
document.querySelectorAll('[data-scramble]').forEach((el, i) => {
  const word = el.dataset.scramble; if (reduce) return;
  let n = 0; const total = 22 + i * 8;
  const t = setInterval(() => {
    n++;
    el.textContent = [...word].map((ch, k) => (n > total * (k + 1) / word.length ? ch : pick())).join('');
    if (n >= total) { el.textContent = word; clearInterval(t); }
  }, 45);
});

fetch('projects.json', { cache: 'no-cache' }).then((r) => r.json()).then(render)
  .catch(() => { $('#projects').innerHTML = '<p style="text-align:center;color:#999">Signal lost – please refresh.</p>'; });
