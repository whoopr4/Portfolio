// Renders the portfolio from content.json.
// Each work/ai item: { title, description, tag, loop, poster, full, image, tool }
//   loop  – short muted MP4 shown in the window (assets/loops/...)
//   full  – optional link to the full video (opens in the viewer if it's an .mp4 or a YouTube link)
//   image – for still graphics instead of a loop

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function mediaHTML(item) {
  if (item.loop) {
    return `<video src="${esc(item.loop)}" ${item.poster ? `poster="${esc(item.poster)}"` : ''} muted loop playsinline preload="none" data-autoplay></video>`;
  }
  if (item.image) return `<img src="${esc(item.image)}" alt="" loading="lazy">`;
  return `<div class="ph mono">[ CLIP ]</div>`;
}

function card(item, i, dark) {
  const label = dark ? `<div class="mono tool">${esc(item.tool || item.tag || '')}</div>` : '';
  const mediaClass = ['media', item.shape === 'tall' ? 'tall' : '', item.fit === 'contain' ? 'contain' : ''].join(' ');
  return `<button class="win" data-i="${i}" data-set="${dark ? 'ai' : 'work'}">
    ${dark ? '' : `<div class="bar"><span class="dot"></span><span class="dot"></span><span class="dot on"></span><span class="mono tag">${esc((item.tag || '').toUpperCase())}</span></div>`}
    <div class="${mediaClass}">${mediaHTML(item)}</div>
    <div class="win-text">${label}<h3>${esc(item.title)}</h3>${item.badge ? `<div class="mono badge">${esc(item.badge)}</div>` : ''}${dark ? '' : `<p>${esc(item.description)}</p>`}</div>
  </button>`;
}

let data = { work: [], ai: [] };
let filter = 'All';

function renderWork() {
  const items = data.work.map((w, i) => [w, i]).filter(([w]) => filter === 'All' || w.tag === filter);
  const grid = $('workGrid');
  if (!items.length) { grid.innerHTML = `<p class="muted">New work coming soon.</p>`; return; }
  // Masonry that reads left to right like a book: each tile, in order, goes into the
  // column that is currently shortest, so row one is tiles 1, 2, 3 and so on.
  const n = workCols();
  grid.dataset.cols = n;
  grid.innerHTML = Array.from({ length: n }, () => '<div class="grid-col"></div>').join('');
  const cols = [...grid.children];
  const tmp = document.createElement('div');
  for (const [w, i] of items) {
    tmp.innerHTML = card(w, i, false);
    const shortest = cols.reduce((a, b) => (b.offsetHeight < a.offsetHeight ? b : a));
    shortest.appendChild(tmp.firstElementChild);
  }
  watchVideos();
}
// Same column count the old layout used: up to 3 columns, each at least 320px wide
function workCols() {
  const w = $('workGrid').clientWidth || innerWidth;
  return Math.max(1, Math.min(3, Math.floor((w + 28) / (320 + 28))));
}
addEventListener('resize', () => {
  const g = $('workGrid');
  if (g && g.dataset.cols && +g.dataset.cols !== workCols()) renderWork();
});

function renderFilters() {
  const tags = ['All', ...new Set(data.work.map((w) => w.tag).filter(Boolean))];
  if (tags.length < 3) { $('filters').hidden = true; return; }
  $('filters').innerHTML = tags.map((t) => `<button type="button" aria-pressed="${t === filter}">${esc(t)}</button>`).join('');
  $('filters').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => {
    filter = b.textContent; renderFilters(); renderWork();
  }));
}

// Only play loops that are on screen, to save data and battery.
let observer;
function watchVideos() {
  observer?.disconnect();
  observer = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      const v = e.target;
      if (e.isIntersecting) { if (v.preload === 'none') v.preload = 'auto'; v.play().catch(() => {}); }
      else v.pause();
    });
  }, { threshold: 0.25 });
  document.querySelectorAll('video[data-autoplay]').forEach((v) => observer.observe(v));
}

function youTubeId(url) {
  const m = String(url).match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/);
  return m && m[1];
}

function driveId(url) {
  const m = String(url).match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?.*id=)([\w-]{20,})/);
  return m && m[1];
}

function openViewer(item) {
  const box = $('viewerMedia');
  box.classList.toggle('tall', item.shape === 'tall');
  const yt = item.full && youTubeId(item.full);
  const gd = item.full && driveId(item.full);
  if (gd) box.innerHTML = `<iframe src="https://drive.google.com/file/d/${gd}/preview" allow="autoplay; fullscreen" allowfullscreen title="${esc(item.title)}"></iframe>`;
  else if (yt) box.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${yt}?autoplay=1&rel=0" allow="autoplay; fullscreen" allowfullscreen title="${esc(item.title)}"></iframe>`;
  else if (item.full && /\.(mp4|webm)(\?|$)/i.test(item.full)) box.innerHTML = `<video src="${esc(item.full)}" controls autoplay playsinline></video>`;
  else if (item.loop) box.innerHTML = `<video src="${esc(item.loop)}" autoplay muted loop playsinline></video>`;
  else if (item.image) box.innerHTML = `<img src="${esc(item.image)}" alt="${esc(item.title)}">`;
  else box.innerHTML = '';
  // Optional "contact me" note, e.g. for preview-only pieces
  if (item.contact) {
    const mail = `mailto:${data.email || ''}?subject=${encodeURIComponent('Portfolio: ' + (item.title || ''))}`;
    box.insertAdjacentHTML('beforeend', `<div class="viewer-note"><p>${esc(item.contact)}</p><a class="btn btn-solid" href="${esc(mail)}">Contact me</a></div>`);
  }
  $('viewerTitle').textContent = item.title || '';
  $('viewerDesc').textContent = item.description || '';
  const dlg = $('viewer');
  dlg.showModal();
  // Go true full screen where the browser allows it (most Android/desktop browsers)
  dlg.requestFullscreen?.().catch(() => {});
}

function closeViewer() {
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  $('viewer').close();
}
// Leaving full screen (Esc or the phone's back gesture) also closes the viewer
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && $('viewer').open) $('viewer').close(); });
$('closeViewer').addEventListener('click', closeViewer);
$('viewer').addEventListener('close', () => { $('viewerMedia').innerHTML = ''; });
$('viewer').addEventListener('click', (e) => { if (e.target === $('viewer')) closeViewer(); });

document.addEventListener('click', (e) => {
  const w = e.target.closest('.win');
  if (!w) return;
  openViewer(data[w.dataset.set][+w.dataset.i]);
});

$('year').textContent = new Date().getFullYear();

fetch('content.json', { cache: 'no-cache' })
  .then((r) => r.json())
  .then((json) => {
    data = { work: [], ai: [], ...json };
    $('skills').innerHTML = (data.skills || []).map((s) => `<span>${esc(s)}</span>`).join('');
    $('aiTools').innerHTML = (data.aiTools || []).map((s) => `<span>${esc(s)}</span>`).join('');
    if (data.heroPoster) $('heroVideo').poster = data.heroPoster;
    if (data.heroLoop) $('heroVideo').src = data.heroLoop;
    if (data.heroReel) { $('watchReel').hidden = false; $('watchReel').onclick = () => openViewer(data.heroReel); }
    if (data.linkedin) $('linkedinLink').href = data.linkedin; else $('linkedinLink').hidden = true;
    renderFilters();
    renderWork();
    $('aiGrid').innerHTML = data.ai.length
      ? data.ai.map((a, i) => card(a, i, true)).join('')
      : `<p style="color:rgba(245,243,238,.6)">AI experiments coming soon.</p>`;
    watchVideos();
  })
  .catch(() => { $('workGrid').innerHTML = '<p class="muted">Work is loading – please refresh.</p>'; });

// Glyph field behind the AI Uplink panel: the same drift-and-flicker as the AI Uplink page, minus the projectors
(function aiGlyphs() {
  const cv = $('aiGlyphs'); if (!cv) return;
  const ctx = cv.getContext('2d');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const G = '0123456789ABCDEF:;<>/\\|+=*#%&▲●■✕◆◇○□△▽※∆∑≡≠ΞΨΩ';
  const pick = () => G[(Math.random() * G.length) | 0];
  let CELL = 20, w = 0, h = 0, cols = 0, rows = 0, cells = [], pulses = [], on = false, last = 0;
  function size() {
    const r = cv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 1.5);
    w = r.width; h = r.height; cv.width = w * d; cv.height = h * d; ctx.setTransform(d, 0, 0, d, 0, 0);
    CELL = w < 700 ? 20 : 18; cols = Math.ceil(w / CELL); rows = Math.ceil(h / CELL);
    cells = Array.from({ length: cols * rows }, () => ({ ch: pick(), a: 0.05 + Math.random() * 0.12, t: Math.random() * 3 }));
    pulses = []; draw(0.033);
  }
  function draw(dt) {
    if (!still && Math.random() < 0.3 && pulses.length < cols / 4) pulses.push({ c: (Math.random() * cols) | 0, y: -2, v: 2 + Math.random() * 4, len: 3 + Math.random() * 6, blue: Math.random() < 0.35 });
    pulses.forEach((p) => { p.y += p.v * dt; }); pulses = pulses.filter((p) => p.y - p.len < rows);
    ctx.clearRect(0, 0, w, h);
    ctx.font = `500 ${CELL * 0.72}px ui-monospace, "JetBrains Mono", monospace`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const cell = cells[r * cols + c];
      cell.t -= dt; if (!still && cell.t < 0) { cell.ch = pick(); cell.t = 0.6 + Math.random() * 4; }
      let a = cell.a, blue = false;
      for (const p of pulses) if (p.c === c) { const k = p.y - r; if (k >= 0 && k < p.len) { const pa = 0.55 * (1 - k / p.len); if (pa > a) { a = pa; blue = p.blue; } } }
      ctx.fillStyle = blue ? `rgba(127,162,255,${a})` : `rgba(245,243,238,${a})`;
      ctx.fillText(cell.ch, c * CELL + CELL / 2, r * CELL + CELL / 2);
    }
  }
  function tick(t) {
    if (!on) return; requestAnimationFrame(tick);
    if (t - last < 33) return; const dt = Math.min(0.1, (t - last) / 1000); last = t; draw(dt);
  }
  new IntersectionObserver(([e]) => { on = e.isIntersecting && !still; if (on) { last = performance.now(); requestAnimationFrame(tick); } }).observe(cv);
  addEventListener('resize', size); size();
})();
