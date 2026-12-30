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
  if (m.type === 'video') return `${corners}<video muted loop playsinline preload="none" poster="${esc(m.poster || '')}" src="${esc(m.src)}"${m.full ? ` data-full="${esc(m.full)}"` : ''}></video><span class="expand mono" aria-hidden="true">⛶ FULL SCREEN</span>`;
  if (m.type === 'youtube') return `${corners}<img src="https://i.ytimg.com/vi/${esc(m.id)}/maxresdefault.jpg" onerror="if(!this.dataset.f){this.dataset.f=1;this.src='https://i.ytimg.com/vi/${esc(m.id)}/hqdefault.jpg'}else{this.onerror=null;this.src='${esc(m.fallback || '')}'}" alt="${esc(p.title)} trailer" loading="lazy"><span class="yt-play" aria-hidden="true">▶</span><span class="expand mono yt-label" aria-hidden="true">▶ WATCH TRAILER</span><span class="expand mono img-label" aria-hidden="true">⛶ FULL SCREEN</span>`;
  if (m.type === 'image') return `${corners}<img src="${esc(m.src)}" alt="${esc(p.title)}" loading="lazy">`;
  const g = Array.from({ length: 10 }, pick).join('');
  return `${corners}<div class="ph"><div class="glyphs" data-ph>${esc(g)}</div><div class="msg mono">${esc(m.label || 'Signal incoming')}</div></div>`;
}

function linkHTML(l) {
  if (l.disabled) return `<span class="btn" aria-disabled="true">${esc(l.label)}</span>`;
  if (l.youtube) return `<button type="button" class="btn" data-yt="${esc(l.youtube)}">▶ ${esc(l.label)}</button>`;
  if (l.video) return `<button type="button" class="btn" data-video="${esc(l.video)}">▶ ${esc(l.label)}</button>`;
  return `<a class="btn${l.primary ? ' primary' : ''}" href="${esc(l.href)}" target="_blank" rel="noopener">${esc(l.label)} ↗</a>`;
}

function projectHTML(p) {
  const gal = p.media && p.media.gallery;
  const thumbs = gal ? `<div class="thumbs" role="group" aria-label="Views">
      ${p.media.type === 'youtube'
        ? `<button type="button" aria-pressed="true" data-view="main" aria-label="${esc(p.media.label || 'Trailer')}" title="${esc(p.media.label || 'Trailer')}"><img src="https://i.ytimg.com/vi/${esc(p.media.id)}/mqdefault.jpg" onerror="this.onerror=null;this.src='${esc(p.media.fallback || '')}'" alt=""></button>`
        : p.media.type === 'image'
        ? `<button type="button" aria-pressed="true" data-view="${esc(p.media.src)}" aria-label="${esc(p.media.label || p.title)}" title="${esc(p.media.label || p.title)}"><img src="${esc(p.media.src)}" alt=""></button>`
        : `<button type="button" aria-pressed="true" data-view="video" data-vsrc="${esc(p.media.src)}" data-poster="${esc(p.media.poster || '')}" aria-label="${esc(p.media.label || 'Demo video')}" title="${esc(p.media.label || 'Demo video')}"><img src="${esc(p.media.poster)}" alt=""></button>`}
      ${gal.map((g) => g.video
        ? `<button type="button" aria-pressed="false" data-view="video" data-vsrc="${esc(g.video)}" data-poster="${esc(g.poster || '')}" aria-label="${esc(g.label)}" title="${esc(g.label)}"><img src="${esc(g.poster)}" alt=""></button>`
        : `<button type="button" aria-pressed="false" data-view="${esc(g.src)}" aria-label="${esc(g.label)}" title="${esc(g.label)}"><img src="${esc(g.src)}" alt=""></button>`).join('')}
    </div>` : '';
  return `<section class="proj" id="${esc(p.id)}" aria-label="${esc(p.title)}">
    <div class="stage">
      <div class="screen-col">
      <div class="screen${p.media && p.media.type !== 'placeholder' ? ' clickable' : ''}"${p.media && p.media.type === 'youtube' ? ` data-yt="${esc(p.media.id)}"` : ''} ${p.media && p.media.type !== 'placeholder' ? `role="button" tabindex="0" aria-label="Open ${esc(p.title)} full screen"` : ''}>${mediaHTML(p)}</div>
      ${thumbs}
      </div>
      <div class="info">
        <div class="meta-row"><span class="status mono ${statusClass(p.status)}">${esc(p.status.toUpperCase())}</span><span class="kind mono">${esc(p.kind.toUpperCase())}</span></div>
        <h3>${esc(p.title)}${p.version ? `<span class="ver mono">${esc(p.version)}</span>` : ''}</h3>
        <p class="line">${esc(p.line)}</p>
        ${p.stat ? `<p class="stat"><b class="mono">STAT</b>${esc(p.stat)}</p>` : ''}
        ${p.role ? `<p class="stat"><b class="mono">ROLE</b>${esc(p.role)}</p>` : ''}
        ${(p.points || []).length ? `<ul class="points">${p.points.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
        <ul class="built" aria-label="Built with">${(p.built || []).map((b) => `<li>${esc(b)}</li>`).join('')}</ul>
        ${p.ai ? `<p class="ai"><b class="mono">HOW I USED AI</b>${esc(p.ai)}</p>` : ''}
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
    if (b.dataset.view === 'main') { img?.remove(); return; }
    if (b.dataset.view === 'video') {
      img?.remove(); v.hidden = false;
      if (b.dataset.vsrc && v.getAttribute('src') !== b.dataset.vsrc) { v.poster = b.dataset.poster || ''; v.src = b.dataset.vsrc; v.dataset.swapped = '1'; }
      v.play().catch(() => {}); return;
    }
    if (v) { v.pause(); v.hidden = true; }
    if (!img) { img = document.createElement('img'); img.className = 'view'; screen.appendChild(img); }
    img.src = b.dataset.view; img.alt = b.getAttribute('aria-label');
  }));
  stages = [...document.querySelectorAll('.stage')];
  onScroll();
}

/* ---------- Video player ---------- */
const dlg = $('#player');
function openYouTube(id) {
  $('#playerMedia').innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0&playsinline=1" title="Trailer" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`;
  dlg.showModal();
}
function openPlayer(src, isImage, alt) {
  $('#playerMedia').innerHTML = isImage
    ? `<img src="${esc(src)}" alt="${esc(alt || '')}">`
    : `<video src="${esc(src)}" controls autoplay playsinline></video>`;
  dlg.showModal();
}
function openScreen(screen) {
  const img = screen.querySelector('img.view');
  if (img) return openPlayer(img.getAttribute('src'), true, img.alt);
  if (screen.dataset.yt) return openYouTube(screen.dataset.yt);
  const v = screen.querySelector('video');
  if (v) return openPlayer(v.dataset.full && !v.dataset.swapped ? v.dataset.full : v.getAttribute('src'));
  const pic = screen.querySelector('img');
  if (pic) openPlayer(pic.getAttribute('src'), true, pic.alt);
}
document.addEventListener('click', (e) => {
  const y = e.target.closest('button[data-yt]');
  if (y) return openYouTube(y.dataset.yt);
  const b = e.target.closest('[data-video]');
  if (b) return openPlayer(b.dataset.video);
  const sc = e.target.closest('.screen.clickable');
  if (sc) openScreen(sc);
});
document.addEventListener('keydown', (e) => {
  const sc = e.target.closest && e.target.closest('.screen.clickable');
  if (sc && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openScreen(sc); }
});
$('#closePlayer').addEventListener('click', () => dlg.close());
dlg.addEventListener('close', () => { $('#playerMedia').innerHTML = ''; });

/* ---------- Scroll: how "projected" each screen is ---------- */
let stages = [];
let active = null; // { rect, p }
function onScroll() {
  const vh = innerHeight; let best = null;
  for (const s of stages) {
    // Based on where the screen sits in the layout. The screen's own scale/tilt animation is left out
    // of the measurement, otherwise the animation would feed back into itself and jump.
    const scr = s.querySelector('.screen'), st = s.getBoundingClientRect();
    const mid = st.top + scr.parentElement.offsetTop + scr.offsetTop + scr.offsetHeight / 2;
    const off = Math.abs(mid - vh * 0.45);
    const d = Math.max(0, off - vh * 0.3) / (vh * 0.45);
    let p = Math.max(0, Math.min(1, 1 - d));
    p = reduce ? 1 : p * p * (3 - 2 * p);
    s.style.setProperty('--p', p.toFixed(3));
    // the text fades only as it enters at the bottom or leaves past the top, so it never vanishes mid-read
    const info = s.querySelector('.info'), ir = info.getBoundingClientRect(), edge = vh * 0.18;
    const q = Math.max(0, Math.min(1, (vh - ir.top) / edge, ir.bottom / edge));
    info.style.setProperty('--q', reduce ? 1 : q.toFixed(3));
    const v = s.querySelector('.screen video');
    if (v && !v.hidden) { if (p > 0.2) { if (v.preload === 'none') v.preload = 'auto'; v.play().catch(() => {}); } else v.pause(); }
    const th = s.querySelector('.thumbs');
    if (!best || p > best.p) best = { p, rect: scr.getBoundingClientRect(), extra: th ? th.offsetTop + th.offsetHeight - (scr.offsetTop + scr.offsetHeight) : 0 };
  }
  active = best && best.p > 0.01 ? best : null;
}
addEventListener('scroll', onScroll, { passive: true });
// Also re-check every frame, so momentum scrolling and late-loading fonts or media never leave a screen stuck
(function follow() { onScroll(); requestAnimationFrame(follow); })();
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
  // The projector: a small cluster of pure white glyphs below the screen
  const src = R && { x: R.left + R.width / 2, y: Math.min(H - CELL, R.bottom + (A.extra || 0) + (narrow ? 46 : Math.min(130, H * 0.15))), w: narrow ? Math.min(R.width * 0.26, 96) : Math.min(R.width * 0.18, 132), h: CELL * (narrow ? 1.6 : 2.4) };
  const lamp = [];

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
          if (!reduce && Math.random() < 0.12) cell.ch = pick();
          lamp.push([cell.ch, x, y]); continue;
        }
      }
      fx.fillStyle = blue ? `rgba(${143 - 60 * blue | 0},${180 - 40 * blue | 0},255,${a})` : `rgba(238,243,255,${a})`;
      fx.fillText(cell.ch, x, y);
    }
  }

  // Projector light: a white beam from the lamp glyphs, cooling to blue as it reaches the screen
  bx.clearRect(0, 0, W, H);
  if (src && A.p > 0.02) {
    const P = A.p * (reduce ? 1 : 0.93 + 0.07 * Math.sin(now / 90) * Math.sin(now / 37));
    const sy = src.y - src.h * 0.45, top = R.bottom - 2, lx = src.x - src.w * 0.32, rx = src.x + src.w * 0.32;
    bx.save(); bx.globalCompositeOperation = 'lighter';
    const cone = (x0, x1, spreadL, spreadR, a0, a1) => {
      const g = bx.createLinearGradient(0, sy, 0, top);
      g.addColorStop(0, `rgba(255,255,255,${a0 * P})`); g.addColorStop(0.55, `rgba(190,212,255,${a0 * 0.45 * P})`); g.addColorStop(1, `rgba(120,160,255,${a1 * P})`);
      bx.fillStyle = g; bx.beginPath(); bx.moveTo(x0, sy); bx.lineTo(spreadL, top); bx.lineTo(spreadR, top); bx.lineTo(x1, sy); bx.closePath(); bx.fill();
    };
    cone(lx, rx, R.left, R.right, 0.30, 0.10);                                                     // full beam
    cone(src.x - src.w * 0.12, src.x + src.w * 0.12, R.left + R.width * 0.2, R.right - R.width * 0.2, 0.32, 0.06); // bright core
    // dust in the beam
    if (!reduce) for (let k = 0; k < 14; k++) {
      const u = ((now / 4000 + k * 0.137) % 1), s = (Math.sin(k * 91.7) + 1) / 2;
      const y = sy + (top - sy) * u, half = (src.w * 0.32) * (1 - u) + (R.width / 2) * u;
      bx.fillStyle = `rgba(255,255,255,${0.5 * P * Math.sin(u * Math.PI)})`;
      bx.fillRect(src.x - half + 2 * half * s, y, 1.5, 1.5);
    }
    // lamp glow
    const rg = bx.createRadialGradient(src.x, sy, 0, src.x, sy, src.w * 0.55);
    rg.addColorStop(0, `rgba(255,255,255,${0.4 * P})`); rg.addColorStop(1, 'rgba(255,255,255,0)');
    bx.fillStyle = rg; bx.fillRect(src.x - src.w, src.y - src.w, src.w * 2, src.w * 2);
    bx.restore();
    // the lamp's glyphs, pure white with a glow
    bx.save(); bx.font = fx.font; bx.textAlign = 'center'; bx.textBaseline = 'middle';
    bx.shadowColor = 'rgba(255,255,255,.95)'; bx.shadowBlur = 10; bx.fillStyle = `rgba(255,255,255,${Math.min(1, P * 1.1)})`;
    for (const [ch, x, y] of lamp) bx.fillText(ch, x, y);
    bx.restore();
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
