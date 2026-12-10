let cleanups = [];
function addCleanup(fn) { cleanups.push(fn); }
function runCleanups() { cleanups.forEach(f => { try { f(); } catch (e) {} }); cleanups = []; }

function toggleFullscreen(force) {
  const wrap = $('#phone-wrap');
  const isFs = typeof force === 'boolean' ? force : !wrap.classList.contains('fullscreen');
  wrap.classList.toggle('fullscreen', isFs);
  document.body.classList.toggle('no-scroll', isFs);
  const btn = $('#fs-btn');
  if (btn) { btn.textContent = isFs ? '✕' : '⛶'; btn.title = isFs ? 'Свернуть' : 'Полный экран'; }
}
document.addEventListener('keydown', e => { if (e.key === 'Escape' && document.getElementById('phone-wrap').classList.contains('fullscreen')) toggleFullscreen(false); });

function applyTheme() {
  document.body.dataset.theme = state.theme;
  document.body.dataset.font = state.font;
  document.body.dataset.radius = state.radius;
  document.body.dataset.density = state.density;
  document.body.dataset.anim = state.anim;
  document.body.dataset.iconStyle = state.iconStyle;
  document.body.dataset.bgPattern = state.bgPattern;
  document.body.dataset.glass = state.glass;
  document.body.dataset.textScale = state.textScale;
  document.documentElement.style.setProperty('--accent', state.accentColor);
  const scr = $('#phone-screen'); if (scr) scr.className = `phone-screen wall-${state.wallpaper}`;
  const dev = $('#phone-device'); if (dev) dev.className = `phone-device ${state.case}`;
  initBgCanvas();
}

function setTheme(t) { state.theme = t; save(); applyTheme(); updateSettingsUI(); if (state.currentApp === 'settings') openApp('settings'); }
function setFont(f) { state.font = f; save(); applyTheme(); updateSettingsUI(); if (state.currentApp === 'settings') openApp('settings'); }
function setRadius(r) { state.radius = r; save(); applyTheme(); updateSettingsUI(); if (state.currentApp === 'settings') openApp('settings'); }
function setDensity(d) { state.density = d; save(); applyTheme(); updateSettingsUI(); if (state.currentApp === 'settings') openApp('settings'); }
function setAnim(a) { state.anim = a; save(); applyTheme(); updateSettingsUI(); if (state.currentApp === 'settings') openApp('settings'); }
function setIconStyle(s) { state.iconStyle = s; save(); applyTheme(); updateSettingsUI(); if (state.currentApp === 'settings') openApp('settings'); }
function setBgPattern(b) { state.bgPattern = b; save(); applyTheme(); updateSettingsUI(); if (state.currentApp === 'settings') openApp('settings'); }
function setGlass(g) { state.glass = g; save(); applyTheme(); updateSettingsUI(); if (state.currentApp === 'settings') openApp('settings'); }
function setTextScale(t) { state.textScale = t; save(); applyTheme(); updateSettingsUI(); if (state.currentApp === 'settings') openApp('settings'); }
function setAccent(c) { state.accentColor = c; save(); applyTheme(); if (state.currentApp === 'settings') openApp('settings'); }

function cycleWallpaper() { state.wallpaper = (state.wallpaper % 5) + 1; save(); applyTheme(); }
function cycleCase() { const c = ['black', 'silver', 'neon']; state.case = c[(c.indexOf(state.case) + 1) % 3]; save(); applyTheme(); }
function toggleThemeModal(force) { const m = $('#theme-modal'); const show = typeof force === 'boolean' ? force : !m.classList.contains('show'); m.classList.toggle('show', show); if(show) updateSettingsUI(); }
function choosePlan(p) { state.plan = p; save(); toast(p === 'free' ? 'Базовый тариф' : p.toUpperCase() + ' активирован', '👑'); if (state.currentApp === 'settings') openApp('settings'); }

const dot = $('#cur-dot'), ring = $('#cur-ring');
let mx = 0, my = 0, rx = 0, ry = 0;
window.addEventListener('mousemove', e => { mx = e.clientX; my = e.clientY; if (dot) dot.style.transform = `translate(${mx}px,${my}px) translate(-50%,-50%)`; });
(function ringLoop() { rx += (mx - rx) * 0.18; ry += (my - ry) * 0.18; if (ring) ring.style.transform = `translate(${rx}px,${ry}px) translate(-50%,-50%)`; requestAnimationFrame(ringLoop); })();

const revObs = new IntersectionObserver(entries => { entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('in'); }); }, { threshold: 0.08 });
$$('.reveal').forEach(el => revObs.observe(el));
window.addEventListener('scroll', () => { const h = document.documentElement; const p = h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight) * 100; const bar = $('#scroll-progress'); if (bar) bar.style.width = p + '%'; });

function updateClock() { const t = nowTime(); const d = nowDate(); if ($('#phone-time')) $('#phone-time').textContent = t; if ($('#phone-home-clock')) $('#phone-home-clock').textContent = t; if ($('#phone-home-date')) $('#phone-home-date').textContent = d; }
setInterval(updateClock, 1000); updateClock();

const THEMES = [
  { id: 'violet', c: '#8b5cf6' }, { id: 'pink', c: '#ec4899' }, { id: 'lime', c: '#a3e635' }, { id: 'ice', c: '#38bdf8' },
  { id: 'gold', c: '#fbbf24' }, { id: 'mint', c: '#34d399' }, { id: 'rose', c: '#fb7185' }, { id: 'sky', c: '#0ea5e9' },
  { id: 'matrix', c: '#00ff41' }, { id: 'sunset', c: '#fb923c' }, { id: 'ocean', c: '#06b6d4' }, { id: 'cyberpunk', c: '#f0abfc' },
  { id: 'crimson', c: '#ef4444' }, { id: 'amethyst', c: '#c084fc' }, { id: 'midnight', c: '#6366f1' }, { id: 'forest', c: '#22c55e' }
];

const BG_PATTERNS = [
  { id: 'aurora', label: 'Аврора' }, { id: 'grid', label: 'Сетка' }, { id: 'dots', label: 'Точки' },
  { id: 'waves', label: 'Волны' }, { id: 'gradient', label: 'Градиент' }, { id: 'particles', label: 'Частицы' },
  { id: 'stars', label: 'Звёзды' }, { id: 'matrix', label: 'Матрица' }, { id: 'mesh', label: 'Меш' },
  { id: 'lines', label: 'Линии' }, { id: 'nebula', label: 'Небула' }, { id: 'none', label: 'Нет' }
];

function updateSettingsUI() {
  const tb = $('#theme-btns');
  if (tb) tb.innerHTML = THEMES.map(t => `<button style="background:${t.c}" class="${state.theme === t.id ? 'active' : ''}" onclick="setTheme('${t.id}')"></button>`).join('');
  const fr = $('#font-row');
  if (fr) fr.innerHTML = ['inter','roboto','montserrat','mono','playfair','sofia','cinzel','poppins','nunito'].map(f => `<button class="${state.font === f ? 'active' : ''}" onclick="setFont('${f}')">${f}</button>`).join('');
  const rr = $('#radius-row');
  if (rr) rr.innerHTML = ['sharp','soft','round','pill'].map(r => `<button class="${state.radius === r ? 'active' : ''}" onclick="setRadius('${r}')">${r}</button>`).join('');
  const is = $('#icon-style-row');
  if (is) is.innerHTML = ['square','squircle','round'].map(s => `<button class="${state.iconStyle === s ? 'active' : ''}" onclick="setIconStyle('${s}')">${s}</button>`).join('');
  const bp = $('#bg-pattern-row');
  if (bp) bp.innerHTML = BG_PATTERNS.map(b => `<button class="${state.bgPattern === b.id ? 'active' : ''}" onclick="setBgPattern('${b.id}')" style="min-width:auto;padding:8px 10px">${b.label}</button>`).join('');
  const gl = $('#glass-row');
  if (gl) gl.innerHTML = ['low','medium','high'].map(g => `<button class="${state.glass === g ? 'active' : ''}" onclick="setGlass('${g}')">${g}</button>`).join('');
  const ts = $('#text-scale-row');
  if (ts) ts.innerHTML = ['small','normal','large'].map(t => `<button class="${state.textScale === t ? 'active' : ''}" onclick="setTextScale('${t}')">${t}</button>`).join('');
  const dr = $('#density-row');
  if (dr) dr.innerHTML = ['compact','comfortable','spacious'].map(d => `<button class="${state.density === d ? 'active' : ''}" onclick="setDensity('${d}')">${d}</button>`).join('');
  const ar = $('#anim-row');
  if (ar) ar.innerHTML = ['on','off'].map(a => `<button class="${state.anim === a ? 'active' : ''}" onclick="setAnim('${a}')">${a}</button>`).join('');
  const ap = $('#accent-picker');
  if (ap) { ap.value = state.accentColor; ap.oninput = () => setAccent(ap.value); }
}

let paletteActive = 0;
function openPalette() { const o = $('#palette-overlay'); if (o) o.classList.add('show'); renderPalette(''); setTimeout(() => { const i = $('#palette-input'); if (i) { i.value = ''; i.focus(); } }, 50); }
function closePalette() { const o = $('#palette-overlay'); if (o) o.classList.remove('show'); }
function renderPalette(query) {
  const list = $('#palette-list'); if (!list) return;
  const q = (query || '').toLowerCase().trim();
  const items = [];
  APP_ORDER.forEach(id => { if (!q || APPS[id].name.toLowerCase().includes(q)) items.push({ icon: APPS[id].icon, name: APPS[id].name, act: () => { openApp(id); closePalette(); } }); });
  if (!items.length) { list.innerHTML = '<div class="palette-empty">Ничего не найдено</div>'; return; }
  paletteActive = 0;
  list.innerHTML = items.map((it, i) => `<button class="palette-item ${i === 0 ? 'active' : ''}" data-i="${i}"><span class="pi-ico">${it.icon}</span><span class="pi-name">${it.name}</span></button>`).join('');
  window._paletteItems = items;
  list.querySelectorAll('.palette-item').forEach(b => { b.onclick = () => items[+b.dataset.i].act(); });
}
document.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key === 'k') { e.preventDefault(); openPalette(); }
  if (e.key === 'Escape') closePalette();
});
document.addEventListener('input', e => { if (e.target.id === 'palette-input') renderPalette(e.target.value); });

let bgRaf = 0;
function initBgCanvas() {
  const c = $('#bg-canvas');
  if (!c) return;
  const pattern = state.bgPattern;
  const isCanvasPattern = ['particles', 'stars', 'matrix'].includes(pattern);
  c.style.display = isCanvasPattern ? 'block' : 'none';
  cancelAnimationFrame(bgRaf);
  if (!isCanvasPattern) return;
  
  const ctx = c.getContext('2d');
  function resize() { c.width = window.innerWidth; c.height = window.innerHeight; }
  resize();
  window.addEventListener('resize', resize);
  
  const particles = [];
  if (pattern === 'particles') {
    for (let i = 0; i < 90; i++) particles.push({ x: Math.random() * c.width, y: Math.random() * c.height, vx: (Math.random() - 0.5) * 0.4, vy: (Math.random() - 0.5) * 0.4, r: Math.random() * 2 + 0.5 });
  } else if (pattern === 'stars') {
    for (let i = 0; i < 250; i++) particles.push({ x: Math.random() * c.width, y: Math.random() * c.height, r: Math.random() * 1.8 + 0.3, t: Math.random() * Math.PI * 2 });
  } else if (pattern === 'matrix') {
    const cols = Math.floor(c.width / 20);
    for (let i = 0; i < cols; i++) particles.push({ x: i * 20, y: Math.random() * c.height, speed: Math.random() * 2 + 1 });
  }
  const chars = 'ЩЕБЕНЬVPN01アカサタナ'.split('');
  
  function draw() {
    ctx.clearRect(0, 0, c.width, c.height);
    if (pattern === 'particles') {
      ctx.fillStyle = '#fff';
      particles.forEach(p => {
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0 || p.x > c.width) p.vx *= -1;
        if (p.y < 0 || p.y > c.height) p.vy *= -1;
        ctx.globalAlpha = 0.4;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      });
    } else if (pattern === 'stars') {
      ctx.fillStyle = '#fff';
      particles.forEach(p => {
        p.t += 0.015;
        ctx.globalAlpha = 0.3 + Math.sin(p.t) * 0.4;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      });
    } else if (pattern === 'matrix') {
      ctx.font = '16px monospace'; ctx.fillStyle = '#00ff41';
      particles.forEach(p => {
        ctx.globalAlpha = 0.85;
        ctx.fillText(chars[Math.floor(Math.random() * chars.length)], p.x, p.y);
        p.y += p.speed;
        if (p.y > c.height) { p.y = -20; p.x = Math.random() * c.width; }
      });
    }
    bgRaf = requestAnimationFrame(draw);
  }
  draw();
  addCleanup(() => cancelAnimationFrame(bgRaf));
}

let draggedApp = null;
function handleDragStart(e) {
  draggedApp = e.target.closest('.app-icon').dataset.id;
  e.dataTransfer.effectAllowed = 'move';
}
function handleDragOver(e) {
  e.preventDefault();
  e.dataTransfer.dropEffect = 'move';
}
function handleDrop(e) {
  e.preventDefault();
  const target = e.target.closest('.app-icon');
  if (!target || !draggedApp) return;
  const targetApp = target.dataset.id;
  if (draggedApp === targetApp) return;

  const order = state.appOrder || [...APP_ORDER];
  const fromIdx = order.indexOf(draggedApp);
  const toIdx = order.indexOf(targetApp);
  if (fromIdx === -1 || toIdx === -1) return;

  order.splice(fromIdx, 1);
  order.splice(toIdx, 0, draggedApp);
  state.appOrder = order;
  save();
  renderHome();
}

function renderHome() {
  const pagesEl = $('#app-pages');
  const dotsEl = $('#page-dots');
  if (!pagesEl) return;

  const order = state.appOrder || [...APP_ORDER];
  const perPage = 16;
  const totalPages = Math.ceil(order.length / perPage);
  let html = '';
  
  for (let p = 0; p < totalPages; p++) {
    const pageApps = order.slice(p * perPage, (p + 1) * perPage);
    html += `<div class="app-page" data-page="${p}">
      <div class="app-grid">
        ${pageApps.map(id => `<button class="app-icon" draggable="true" data-id="${id}" onclick="openApp('${id}')"><span class="box app-${id}">${APPS[id].icon}</span><span class="label">${APPS[id].name}</span></button>`).join('')}
      </div>
    </div>`;
  }
  
  pagesEl.innerHTML = html;
  
  if (dotsEl) {
    dotsEl.innerHTML = Array.from({length: totalPages}).map((_, i) => `<div class="page-dot ${i === 0 ? 'active' : ''}" data-page="${i}" onclick="goToPage(${i})"></div>`).join('');
  }
  
  const dock = $('#phone-dock');
  if (dock) dock.innerHTML = DOCK.map(id => `<button class="app-icon" onclick="openApp('${id}')"><span class="box app-${id}">${APPS[id].icon}</span></button>`).join('');
  
  if (!pagesEl.dataset.listener) {
    pagesEl.addEventListener('scroll', () => {
      const page = Math.round(pagesEl.scrollLeft / pagesEl.clientWidth);
      document.querySelectorAll('.page-dot').forEach((d, i) => d.classList.toggle('active', i === page));
    });
    pagesEl.addEventListener('dragstart', handleDragStart);
    pagesEl.addEventListener('dragover', handleDragOver);
    pagesEl.addEventListener('drop', handleDrop);
    pagesEl.dataset.listener = 'true';
  }
}

function goToPage(p) {
  const pagesEl = $('#app-pages');
  if (pagesEl) pagesEl.scrollTo({ left: p * pagesEl.clientWidth, behavior: 'smooth' });
}

function resetAppOrder() {
  state.appOrder = null;
  save();
  renderHome();
  toast('Раскладка сброшена', '🔄');
}

function openApp(id) { 
  runCleanups(); 
  const a = APPS[id]; if (!a) return; 
  state.currentApp = id; 
  $('#app-title').textContent = a.name; 
  const c = $('#app-content'); 
  c.innerHTML = `<div class="app-scroll">${a.render()}</div>`; 
  c.scrollTop = 0; 
  $('#app-screen').classList.add('active'); 
  if (a.init) a.init(); 
}
function closeApp() { 
  runCleanups(); 
  state.currentApp = null; 
  $('#app-screen').classList.remove('active'); 
}

function boot() { applyTheme(); renderHome(); updateSettingsUI(); }
boot();
