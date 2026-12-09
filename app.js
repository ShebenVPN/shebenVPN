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

const WALLPAPERS = [
  { id: 'wall-1', name: 'Violet', type: 'css', preview: 'linear-gradient(135deg,#8b5cf6,#ec4899)' },
  { id: 'wall-2', name: 'Ocean', type: 'css', preview: 'linear-gradient(135deg,#0ea5e9,#22d3ee)' },
  { id: 'wall-3', name: 'Forest', type: 'css', preview: 'linear-gradient(135deg,#22c55e,#a3e635)' },
  { id: 'wall-4', name: 'Sunset', type: 'css', preview: 'linear-gradient(135deg,#fb923c,#f43f5e)' },
  { id: 'wall-5', name: 'Dark', type: 'css', preview: 'linear-gradient(135deg,#1e1b4b,#0f172a)' },
  { id: 'aurora', name: 'Aurora', type: 'css', animated: true, preview: 'linear-gradient(135deg,#8b5cf6,#22d3ee,#ec4899)' },
  { id: 'waves', name: 'Waves', type: 'css', animated: true, preview: 'linear-gradient(135deg,#0ea5e9,#8b5cf6)' },
  { id: 'mesh', name: 'Mesh', type: 'css', animated: true, preview: 'linear-gradient(135deg,#8b5cf6,#22d3ee,#a3e635)' },
  { id: 'particles', name: 'Particles', type: 'canvas', animated: true, preview: 'radial-gradient(circle,#a78bfa,#0a051e)' },
  { id: 'stars', name: 'Stars', type: 'canvas', animated: true, preview: 'radial-gradient(circle,#ffffff,#000000)' }
];
let wallpaperRaf = 0;

function applyWallpaper() {
  const scr = $('#phone-screen');
  if (!scr) return;
  cancelAnimationFrame(wallpaperRaf);
  wallpaperRaf = 0;
  scr.querySelectorAll('.wallpaper-layer, .wallpaper-canvas').forEach(el => el.remove());
  const wpId = state.wallpaper || 'wall-1';
  const cssClass = String(wpId).startsWith('wall-') ? wpId : 'wall-' + wpId;
  scr.className = 'phone-screen ' + cssClass;
  const wp = WALLPAPERS.find(w => w.id === wpId);
  if (!wp) return;
  if (wp.type === 'css') {
    const layer = document.createElement('div');
    layer.className = 'wallpaper-layer';
    scr.prepend(layer);
  } else if (wp.type === 'canvas') {
    const canvas = document.createElement('canvas');
    canvas.className = 'wallpaper-canvas';
    scr.prepend(canvas);
    startCanvasWallpaper(canvas, wp.id);
  }
}

function startCanvasWallpaper(canvas, id) {
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const resize = () => {
    canvas.width = canvas.clientWidth * dpr;
    canvas.height = canvas.clientHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();
  const W = () => canvas.clientWidth;
  const H = () => canvas.clientHeight;
  if (id === 'particles') {
    const N = 60;
    const parts = Array.from({ length: N }, () => ({ x: Math.random() * W(), y: Math.random() * H(), vx: (Math.random() - 0.5) * 0.35, vy: (Math.random() - 0.5) * 0.35, r: Math.random() * 2 + 0.8, hue: 260 + Math.random() * 60 }));
    const loop = () => {
      ctx.fillStyle = 'rgba(10, 5, 30, 0.18)';
      ctx.fillRect(0, 0, W(), H());
      parts.forEach(p => {
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0 || p.x > W()) p.vx *= -1;
        if (p.y < 0 || p.y > H()) p.vy *= -1;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `hsla(${p.hue}, 90%, 70%, 0.85)`;
        ctx.shadowColor = `hsla(${p.hue}, 90%, 70%, 0.9)`;
        ctx.shadowBlur = 12;
        ctx.fill();
      });
      ctx.shadowBlur = 0;
      wallpaperRaf = requestAnimationFrame(loop);
    };
    loop();
  }
  if (id === 'stars') {
    const stars = Array.from({ length: 120 }, () => ({ x: Math.random() * W(), y: Math.random() * H(), r: Math.random() * 1.4 + 0.4, phase: Math.random() * Math.PI * 2, speed: 0.01 + Math.random() * 0.03 }));
    const loop = () => {
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, W(), H());
      stars.forEach(s => {
        s.phase += s.speed;
        const a = 0.4 + Math.sin(s.phase) * 0.6;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255,255,255,${a})`;
        ctx.fill();
      });
      wallpaperRaf = requestAnimationFrame(loop);
    };
    loop();
  }
  const onResize = () => resize();
  window.addEventListener('resize', onResize, { passive: true });
  addCleanup(() => window.removeEventListener('resize', onResize));
}

function setWallpaper(id) { state.wallpaper = id; save(); applyWallpaper(); if (state.currentApp === 'settings') openApp('settings'); }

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
  document.body.dataset.iconSize = state.iconSize || 'normal';
  document.documentElement.style.setProperty('--accent', state.accentColor);
  applyWallpaper();
  const dev = $('#phone-device'); if (dev) dev.className = `phone-device ${state.case}`;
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
  if (bp) bp.innerHTML = ['aurora','grid','dots','none'].map(b => `<button class="${state.bgPattern === b ? 'active' : ''}" onclick="setBgPattern('${b}')">${b}</button>`).join('');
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

function boot() {
  if (typeof renderHome !== 'function' || typeof state === 'undefined') {
    setTimeout(boot, 30);
    return;
  }
  applyTheme();
  renderHome();
  updateSettingsUI();
}
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}
