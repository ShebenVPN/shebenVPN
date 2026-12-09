/* ============ OS LOGIC ============ */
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
  document.documentElement.style.setProperty('--accent', state.accent);
  const scr = $('#phone-screen'); if (scr) scr.className = `phone-screen wall-${state.wallpaper}`;
  const dev = $('#phone-device'); if (dev) dev.className = `phone-device ${state.case}`;
}
function setTheme(t) { state.theme = t; save(); applyTheme(); toggleThemeModal(false); if (state.currentApp === 'settings') openApp('settings'); }
function setFont(f) { state.font = f; save(); applyTheme(); if (state.currentApp === 'settings') openApp('settings'); }
function setRadius(r) { state.radius = r; save(); applyTheme(); if (state.currentApp === 'settings') openApp('settings'); }
function setAccent(c) { state.accent = c; save(); applyTheme(); }
function cycleWallpaper() { state.wallpaper = (state.wallpaper % 5) + 1; save(); applyTheme(); }
function cycleCase() { const c = ['black', 'silver', 'neon']; state.case = c[(c.indexOf(state.case) + 1) % 3]; save(); applyTheme(); }
function toggleThemeModal(force) { const m = $('#theme-modal'); const show = typeof force === 'boolean' ? force : !m.classList.contains('show'); m.classList.toggle('show', show); }
function choosePlan(p) { state.plan = p; save(); toast(p === 'free' ? 'Базовый тариф' : p.toUpperCase() + ' активирован', '👑'); if (state.currentApp === 'settings') openApp('settings'); }

/* CURSOR */
const dot = $('#cur-dot'), ring = $('#cur-ring');
let mx = 0, my = 0, rx = 0, ry = 0;
window.addEventListener('mousemove', e => { mx = e.clientX; my = e.clientY; if (dot) dot.style.transform = `translate(${mx}px,${my}px) translate(-50%,-50%)`; });
(function ringLoop() { rx += (mx - rx) * 0.18; ry += (my - ry) * 0.18; if (ring) ring.style.transform = `translate(${rx}px,${ry}px) translate(-50%,-50%)`; requestAnimationFrame(ringLoop); })();

const revObs = new IntersectionObserver(entries => { entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('in'); }); }, { threshold: 0.08 });
$$('.reveal').forEach(el => revObs.observe(el));
window.addEventListener('scroll', () => { const h = document.documentElement; const p = h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight) * 100; const bar = $('#scroll-progress'); if (bar) bar.style.width = p + '%'; });

function updateClock() { const t = nowTime(); const d = nowDate(); if ($('#phone-time')) $('#phone-time').textContent = t; if ($('#phone-home-clock')) $('#phone-home-clock').textContent = t; if ($('#phone-home-date')) $('#phone-home-date').textContent = d; }
setInterval(updateClock, 1000); updateClock();

/* THEME MODAL SETUP */
document.addEventListener('DOMContentLoaded', () => {
  const tb = $('#theme-btns');
  if (tb) tb.innerHTML = ['violet','pink','lime','ice','gold','mint','rose','sky'].map(t => `<button style="background:${getThemeColor(t)}" onclick="setTheme('${t}')"></button>`).join('');
  const fr = $('#font-row');
  if (fr) fr.innerHTML = ['inter','roboto','montserrat','mono'].map(f => `<button class="${state.font === f ? 'active' : ''}" onclick="setFont('${f}')">${f}</button>`).join('');
  const rr = $('#radius-row');
  if (rr) rr.innerHTML = ['sharp','soft','round','pill'].map(r => `<button class="${state.radius === r ? 'active' : ''}" onclick="setRadius('${r}')">${r}</button>`).join('');
  const ap = $('#accent-picker');
  if (ap) { ap.value = state.accent; ap.oninput = () => setAccent(ap.value); }
});
function getThemeColor(t) { const c = { violet: '#8b5cf6', pink: '#ec4899', lime: '#a3e635', ice: '#38bdf8', gold: '#fbbf24', mint: '#34d399', rose: '#fb7185', sky: '#0ea5e9' }; return c[t] || '#8b5cf6'; }

/* PALETTE */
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

/* BOOT */
function boot() { applyTheme(); renderHome(); }
boot();
