const STORAGE_KEY = 'scheben_os_v21';
const DEFAULT_STATE = {
  theme: 'violet', plan: 'free', wallpaper: 1, case: 'black',
  font: 'inter', radius: 'round', density: 'comfortable', anim: 'on',
  iconStyle: 'squircle', bgPattern: 'aurora', glass: 'medium', textScale: 'normal',
  accentColor: '#8b5cf6', appOrder: null, appPositions: null,
  vpnServer: 0, vpnConnected: false, weatherCity: 'Москва',
  notes: '', chats: null, ai: null, vault: [], photos: [], todos: [],
  volume: 0.6, best: { snake: 0, reaction: 0, ttt: { w: 0, l: 0, d: 0 }, g2048: 0 }
};
function loadState() {
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}'); } catch (e) {}
  const s = Object.assign({}, DEFAULT_STATE, saved);
  s.best = Object.assign({}, DEFAULT_STATE.best, saved.best || {});
  ['vault', 'photos', 'todos'].forEach(k => { if (!Array.isArray(s[k])) s[k] = []; });
  if (typeof s.volume !== 'number' || isNaN(s.volume)) s.volume = 0.6;
  return s;
}
const state = loadState();
const save = () => { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {} };

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const clone = o => JSON.parse(JSON.stringify(o));
const rand = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
const pick = a => a[Math.floor(Math.random() * a.length)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nowTime = () => new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
const nowDate = () => new Date().toLocaleDateString('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' });
function haptic(d = 10) { if (navigator.vibrate) try { navigator.vibrate(d); } catch (e) {} }
let fx = null;
function ensureFx() { if (!fx) { const AC = window.AudioContext || window.webkitAudioContext; fx = new AC(); } }
function toast(msg, icon = '✨') {
  const t = document.createElement('div'); t.className = 'toast';
  t.innerHTML = `<span>${icon}</span><span>${esc(msg)}</span>`;
  document.body.appendChild(t);
  requestAnimationFrame(() => t.classList.add('show'));
  setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 400); }, 2400);
}
