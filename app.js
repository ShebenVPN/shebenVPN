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

function ensurePositions() {
  const positions = state.appPositions || {};
  const occupied = new Set();
  Object.entries(positions).forEach(([id, pos]) => {
    if (APP_ORDER.includes(id)) occupied.add(`${pos.p}-${pos.x}-${pos.y}`);
  });
  let p = 0, x = 0, y = 0;
  APP_ORDER.forEach(id => {
    if (!positions[id]) {
      while (occupied.has(`${p}-${x}-${y}`)) {
        x++;
        if (x >= 4) { x = 0; y++; }
        if (y >= 4) { y = 0; p++; }
      }
      positions[id] = { p, x, y };
      occupied.add(`${p}-${x}-${y}`);
    }
  });
  state.appPositions = positions;
  return positions;
}

function renderHome() {
  ensurePositions();
  const pagesEl = $('#app-pages');
  const dotsEl = $('#page-dots');
  if (!pagesEl) return;

  const positions = state.appPositions;
  let maxPage = 0;
  Object.values(positions).forEach(pos => { if (pos.p > maxPage) maxPage = pos.p; });
  const totalPages = Math.max(1, maxPage + 1);

  let html = '';
  for (let p = 0; p < totalPages; p++) {
    html += `<div class="app-page" data-page="${p}"><div class="app-grid" data-page="${p}">`;
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 4; x++) {
        let appId = null;
        for (const [id, pos] of Object.entries(positions)) {
          if (pos.p === p && pos.x === x && pos.y === y) { appId = id; break; }
        }
        html += `<div class="app-cell" data-page="${p}" data-x="${x}" data-y="${y}">`;
        if (appId && APPS[appId]) {
          html += `<button class="app-icon" data-id="${appId}">
            <span class="box app-${appId}">${APPS[appId].icon}</span>
            <span class="label">${APPS[appId].name}</span>
          </button>`;
        }
        html += '</div>';
      }
    }
    html += '</div></div>';
  }
  pagesEl.innerHTML = html;

  if (dotsEl) {
    dotsEl.innerHTML = Array.from({length: totalPages}).map((_, i) => 
      `<div class="page-dot ${i === 0 ? 'active' : ''}" data-page="${i}" onclick="goToPage(${i})"></div>`
    ).join('');
  }

  const dock = $('#phone-dock');
  if (dock) dock.innerHTML = DOCK.map(id => 
    `<button class="app-icon" onclick="openApp('${id}')"><span class="box app-${id}">${APPS[id].icon}</span></button>`
  ).join('');

  if (!pagesEl.dataset.listener) {
    pagesEl.addEventListener('scroll', updateActiveDot);
    pagesEl.addEventListener('click', onPagesClick);
    pagesEl.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('pointermove', onPointerMove, { passive: false });
    document.addEventListener('pointerup', onPointerUp);
    document.addEventListener('pointercancel', onPointerCancel);
    pagesEl.dataset.listener = 'true';
  }
}

function updateActiveDot() {
  const pagesEl = $('#app-pages');
  if (!pagesEl) return;
  const page = Math.round(pagesEl.scrollLeft / pagesEl.clientWidth);
  document.querySelectorAll('.page-dot').forEach((d, i) => d.classList.toggle('active', i === page));
}

function goToPage(p) {
  const pagesEl = $('#app-pages');
  if (pagesEl) pagesEl.scrollTo({ left: p * pagesEl.clientWidth, behavior: 'smooth' });
}

function resetAppOrder() {
  state.appPositions = null;
  state.appOrder = null;
  save();
  renderHome();
  toast('Раскладка сброшена', '🔄');
}

let dragState = null;
let suppressClickUntil = 0;
let pointerStartX = 0, pointerStartY = 0;

function onPagesClick(e) {
  if (Date.now() < suppressClickUntil) return;
  const icon = e.target.closest('.app-icon');
  if (!icon) return;
  const id = icon.dataset.id;
  if (id) openApp(id);
}

function onPointerDown(e) {
  if (e.pointerType === 'mouse' && e.button !== 0) return;
  pointerStartX = e.clientX;
  pointerStartY = e.clientY;
  
  const icon = e.target.closest('.app-icon');
  if (!icon) return;
  if (!icon.closest('#app-pages')) return;
  if (!icon.dataset.id) return;

  dragState = {
    appId: icon.dataset.id,
    icon,
    startX: e.clientX,
    startY: e.clientY,
    isTouch: e.pointerType !== 'mouse',
    activated: false,
    longPressTimer: null,
    ghost: null
  };

  if (dragState.isTouch) {
    dragState.longPressTimer = setTimeout(() => {
      if (dragState && !dragState.activated) activateDrag(dragState.startX, dragState.startY);
    }, 500);
  }
}

function activateDrag(cx, cy) {
  if (!dragState || dragState.activated) return;
  dragState.activated = true;
  clearTimeout(dragState.longPressTimer);

  const ghost = dragState.icon.cloneNode(true);
  ghost.classList.add('drag-ghost');
  ghost.style.cssText = `
    position: fixed;
    left: 0; top: 0;
    pointer-events: none;
    z-index: 99999;
    transform: translate(${cx - 32}px, ${cy - 46}px) scale(1.15);
    opacity: 0.92;
    filter: drop-shadow(0 22px 34px rgba(0,0,0,0.65));
    transition: transform 0.06s linear;
  `;
  document.body.appendChild(ghost);
  dragState.ghost = ghost;
  dragState.icon.style.opacity = '0.25';

  const pagesEl = $('#app-pages');
  if (pagesEl) pagesEl.style.touchAction = 'none';
  document.body.style.cursor = 'grabbing';
  haptic(15);
}

function onPointerMove(e) {
  if (!dragState) return;
  const dx = e.clientX - dragState.startX;
  const dy = e.clientY - dragState.startY;
  const dist = Math.sqrt(dx*dx + dy*dy);

  if (!dragState.activated) {
    if (dragState.isTouch) {
      if (dist > 10) { clearTimeout(dragState.longPressTimer); dragState = null; }
    } else {
      if (dist > 5) activateDrag(e.clientX, e.clientY);
    }
    return;
  }

  e.preventDefault();

  if (dragState.ghost) {
    dragState.ghost.style.transform = `translate(${e.clientX - 32}px, ${e.clientY - 46}px) scale(1.15)`;
  }

  const pagesEl = $('#app-pages');
  if (pagesEl) {
    const rect = pagesEl.getBoundingClientRect();
    if (e.clientX < rect.left + 60) pagesEl.scrollLeft -= 14;
    else if (e.clientX > rect.right - 60) pagesEl.scrollLeft += 14;
  }

  if (dragState.ghost) dragState.ghost.style.display = 'none';
  const el = document.elementFromPoint(e.clientX, e.clientY);
  if (dragState.ghost) dragState.ghost.style.display = '';

  const cell = el?.closest('.app-cell');
  document.querySelectorAll('.app-cell.drag-target').forEach(c => c.classList.remove('drag-target'));
  if (cell) cell.classList.add('drag-target');
}

function onPointerUp(e) {
  const totalDx = e.clientX - pointerStartX;
  const totalDy = e.clientY - pointerStartY;
  const totalDist = Math.sqrt(totalDx*totalDx + totalDy*totalDy);
  
  if (totalDist > 10) suppressClickUntil = Date.now() + 400;
  
  if (!dragState) return;
  clearTimeout(dragState.longPressTimer);

  if (dragState.activated) {
    suppressClickUntil = Date.now() + 400;

    if (dragState.ghost) dragState.ghost.style.display = 'none';
    const el = document.elementFromPoint(e.clientX, e.clientY);
    const cell = el?.closest('.app-cell');

    if (cell) {
      const p = +cell.dataset.page;
      const x = +cell.dataset.x;
      const y = +cell.dataset.y;
      moveAppTo(dragState.appId, p, x, y);
    }

    if (dragState.ghost) dragState.ghost.remove();
    if (dragState.icon) dragState.icon.style.opacity = '';

    const pagesEl = $('#app-pages');
    if (pagesEl) pagesEl.style.touchAction = '';
    document.body.style.cursor = '';
    document.querySelectorAll('.app-cell.drag-target').forEach(c => c.classList.remove('drag-target'));
  }

  dragState = null;
}

function onPointerCancel() {
  if (!dragState) return;
  clearTimeout(dragState.longPressTimer);
  if (dragState.activated) {
    if (dragState.ghost) dragState.ghost.remove();
    if (dragState.icon) dragState.icon.style.opacity = '';
    const pagesEl = $('#app-pages');
    if (pagesEl) pagesEl.style.touchAction = '';
    document.body.style.cursor = '';
    document.querySelectorAll('.app-cell.drag-target').forEach(c => c.classList.remove('drag-target'));
  }
  dragState = null;
}

function moveAppTo(appId, p, x, y) {
  const positions = state.appPositions;
  const current = positions[appId] || { p: 0, x: 0, y: 0 };

  let occupant = null;
  for (const [id, pos] of Object.entries(positions)) {
    if (id !== appId && pos.p === p && pos.x === x && pos.y === y) { occupant = id; break; }
  }

  positions[appId] = { p, x, y };
  if (occupant) positions[occupant] = current;

  state.appPositions = positions;
  save();
  renderHome();
  haptic(20);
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
