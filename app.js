/* ================= HELPERS ================= */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const clone = o => JSON.parse(JSON.stringify(o));
const rand = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
const pick = a => a[Math.floor(Math.random() * a.length)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nowTime = () => new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });

function toast(msg, icon = '✨') {
  const t = document.createElement('div');
  t.className = 'toast';
  t.innerHTML = `<span>${icon}</span><span>${esc(msg)}</span>`;
  document.body.appendChild(t);
  requestAnimationFrame(() => t.classList.add('show'));
  setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 400); }, 2600);
}

/* ================= STATE ================= */
const STORAGE_KEY = 'scheben_vpn_v12';
const DEFAULT_STATE = {
  theme: 'violet', plan: 'free', wallpaper: 1, case: 'black',
  vpnServer: 0, weatherCity: 0, notes: '', chats: null, ai: null,
  vault: [], best: { snake: 0, reaction: 0, ttt: { w: 0, l: 0, d: 0 } }
};
function loadState() {
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}'); } catch (e) {}
  const s = clone(DEFAULT_STATE);
  Object.assign(s, saved);
  s.best = Object.assign(clone(DEFAULT_STATE.best), saved.best || {});
  s.best.ttt = Object.assign({ w: 0, l: 0, d: 0 }, (saved.best && saved.best.ttt) || {});
  if (!Array.isArray(s.vault)) s.vault = [];
  return s;
}
const state = loadState();
const save = () => { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {} };

/* ================= VISUAL INIT ================= */
document.body.dataset.theme = state.theme;

const dot = $('#cur-dot'), ring = $('#cur-ring');
let mx = 0, my = 0, rx = 0, ry = 0;
window.addEventListener('mousemove', e => {
  mx = e.clientX; my = e.clientY;
  if (dot) dot.style.transform = `translate(${mx}px,${my}px) translate(-50%,-50%)`;
});
(function ringLoop() {
  rx += (mx - rx) * 0.18; ry += (my - ry) * 0.18;
  if (ring) ring.style.transform = `translate(${rx}px,${ry}px) translate(-50%,-50%)`;
  requestAnimationFrame(ringLoop);
})();
document.addEventListener('mouseover', e => {
  if (e.target.closest('a,button,.app-icon,.bento-card,.price-card,.server-row,.chat-row,.track-row')) ring.classList.add('hov');
});
document.addEventListener('mouseout', e => {
  if (e.target.closest('a,button,.app-icon,.bento-card,.price-card,.server-row,.chat-row,.track-row')) ring.classList.remove('hov');
});

const revObs = new IntersectionObserver(entries => {
  entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('in'); });
}, { threshold: 0.08 });
$$('.reveal').forEach(el => revObs.observe(el));

window.addEventListener('scroll', () => {
  const h = document.documentElement;
  const p = h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight) * 100;
  const bar = $('#scroll-progress');
  if (bar) bar.style.width = p + '%';
});

function updateClock() {
  const n = new Date();
  const t = n.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
  const d = n.toLocaleDateString('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' });
  if ($('#phone-time')) $('#phone-time').textContent = t;
  if ($('#phone-home-clock')) $('#phone-home-clock').textContent = t;
  if ($('#phone-home-date')) $('#phone-home-date').textContent = d;
}
setInterval(updateClock, 1000);
updateClock();

/* ================= AUDIO ENGINE ================= */
let audioCtx = null, masterGain = null, filterNode = null, analyser = null, delayNode = null, delayGain = null;

function ensureAudio() {
  if (audioCtx) { if (audioCtx.state === 'suspended') audioCtx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  audioCtx = new AC();
  masterGain = audioCtx.createGain(); masterGain.gain.value = 0.34;
  filterNode = audioCtx.createBiquadFilter(); filterNode.type = 'lowpass'; filterNode.frequency.value = 2600; filterNode.Q.value = 0.7;
  delayNode = audioCtx.createDelay(); delayNode.delayTime.value = 0.28;
  delayGain = audioCtx.createGain(); delayGain.gain.value = 0.18;
  analyser = audioCtx.createAnalyser(); analyser.fftSize = 128;
  filterNode.connect(masterGain);
  masterGain.connect(analyser);
  analyser.connect(audioCtx.destination);
  filterNode.connect(delayNode);
  delayNode.connect(delayGain);
  delayGain.connect(masterGain);
}

const MUSIC_TRACKS = [
  { name: 'Neon Drift', artist: 'Synthwave', icon: '🌆', bpm: 110, key: 'Am', style: 'synth', c1: '#8b5cf6', c2: '#22d3ee' },
  { name: 'Gravel Flow', artist: 'Lo-fi', icon: '🌙', bpm: 80, key: 'Dm', style: 'lofi', c1: '#6366f1', c2: '#ec4899' },
  { name: 'Cyber Rain', artist: 'Ambient', icon: '💧', bpm: 64, key: 'Cm', style: 'ambient', c1: '#0ea5e9', c2: '#22d3ee' },
  { name: 'Pixel Riot', artist: 'Chiptune', icon: '👾', bpm: 140, key: 'Em', style: 'chip', c1: '#a3e635', c2: '#22d3ee' },
  { name: 'Dark Phonk', artist: 'Phonk', icon: '💀', bpm: 132, key: 'Fm', style: 'phonk', c1: '#f43f5e', c2: '#8b5cf6' },
  { name: 'Trance Gate', artist: 'Trance', icon: '🌌', bpm: 138, key: 'Gm', style: 'trance', c1: '#8b5cf6', c2: '#ec4899' },
  { name: 'Trap Lord', artist: 'Trap', icon: '🔥', bpm: 142, key: 'Am', style: 'trap', c1: '#fb923c', c2: '#f43f5e' },
  { name: 'Deep Space', artist: 'Drum & Bass', icon: '🛸', bpm: 174, key: 'Dm', style: 'dnb', c1: '#22d3ee', c2: '#a3e635' }
];

class MusicPlayer {
  constructor() { this.current = 0; this.playing = false; this.step = 0; this.timer = null; this.vizRaf = 0; }
  midiToFreq(m) { return 440 * Math.pow(2, (m - 69) / 12); }

  playTone(freq, dur, type, vol, isDrum = false) {
    if (!audioCtx) return;
    const t = audioCtx.currentTime;
    if (isDrum) {
      if (type === 'kick') {
        const o = audioCtx.createOscillator(), g = audioCtx.createGain();
        o.type = 'sine'; o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(44, t + 0.15);
        g.gain.setValueAtTime(0.9, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
        o.connect(g); g.connect(masterGain); o.start(t); o.stop(t + 0.34);
        return;
      }
      if (type === 'snare' || type === 'hat') {
        const len = type === 'hat' ? 0.05 : 0.18;
        const buf = audioCtx.createBuffer(1, Math.floor(audioCtx.sampleRate * len), audioCtx.sampleRate);
        const d = buf.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
        const src = audioCtx.createBufferSource(); src.buffer = buf;
        const bp = audioCtx.createBiquadFilter();
        bp.type = type === 'hat' ? 'highpass' : 'bandpass';
        bp.frequency.value = type === 'hat' ? 7200 : 1900;
        const g = audioCtx.createGain(); g.gain.value = type === 'hat' ? 0.1 : 0.32;
        src.connect(bp); bp.connect(g); g.connect(filterNode); src.start(t);
        return;
      }
    }
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.025);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(filterNode);
    o.start(t); o.stop(t + dur + 0.05);
  }

  playStep(track, step) {
    const scales = {
      Am: [57, 60, 64, 67, 69], Dm: [50, 53, 57, 60, 62], Cm: [48, 51, 55, 58, 60],
      Em: [52, 55, 59, 62, 64], Fm: [53, 56, 60, 63, 65], Gm: [55, 58, 62, 65, 67]
    };
    const sc = scales[track.key] || scales.Am;
    const stepDur = (60 / track.bpm) / 2;
    const bar = step % 8 === 0;
    const note = sc[Math.floor(step / 2) % sc.length];

    if (track.style !== 'ambient') {
      if (step % 4 === 0) this.playTone(0, 0, 'kick', 1, true);
      if (step % 8 === 4) this.playTone(0, 0, 'snare', 1, true);
      if (step % 2 === 1 && track.style !== 'lofi') this.playTone(0, 0, 'hat', 1, true);
    }
    if (track.style === 'lofi' && bar) {
      [0, 3, 7].forEach(n => this.playTone(this.midiToFreq(sc[0] + n), stepDur * 6, 'sine', 0.13));
    } else if (track.style === 'synth' || track.style === 'trance') {
      this.playTone(this.midiToFreq(note + 12), stepDur * 1.6, 'sawtooth', 0.08);
      if (bar) this.playTone(this.midiToFreq(sc[0] - 12), stepDur * 3, 'triangle', 0.14);
    } else if (track.style === 'chip') {
      if (step % 2 === 0) this.playTone(this.midiToFreq(note + 12), stepDur * 0.8, 'square', 0.06);
    } else if (track.style === 'phonk' && step % 4 === 0) {
      this.playTone(this.midiToFreq(note + 12), stepDur * 1.6, 'triangle', 0.12);
    } else if (track.style === 'trap' && step % 3 === 0) {
      this.playTone(this.midiToFreq(note + 24), stepDur * 0.8, 'sine', 0.1);
    } else if (track.style === 'dnb') {
      if (step % 2 === 0) this.playTone(this.midiToFreq(note + 12), stepDur, 'square', 0.05);
      if (bar) this.playTone(this.midiToFreq(sc[0] - 12), stepDur * 2, 'sawtooth', 0.12);
    } else if (track.style === 'ambient') {
      if (bar) this.playTone(this.midiToFreq(note + 12), stepDur * 8, 'sine', 0.1);
    }
  }

  start() {
    ensureAudio();
    this.playing = true;
    if (!this.step) this.step = 0;
    const tick = () => {
      if (!this.playing) return;
      this.playStep(MUSIC_TRACKS[this.current], this.step);
      this.step++;
      this.updateUI();
      this.timer = setTimeout(tick, (60 / MUSIC_TRACKS[this.current].bpm) / 2 * 1000);
    };
    clearTimeout(this.timer);
    tick();
    this.updateUI();
  }
  pause() { this.playing = false; clearTimeout(this.timer); this.updateUI(); }
  toggle() { this.playing ? this.pause() : this.start(); }
  next() { this.current = (this.current + 1) % MUSIC_TRACKS.length; this.step = 0; this.updateUI(); if (this.playing) this.start(); }
  prev() { this.current = (this.current - 1 + MUSIC_TRACKS.length) % MUSIC_TRACKS.length; this.step = 0; this.updateUI(); if (this.playing) this.start(); }
  select(i) { this.current = i; this.step = 0; if (!this.playing) this.start(); else { this.updateUI(); this.start(); } }

  updateUI() {
    const t = MUSIC_TRACKS[this.current];
    const art = $('#music-art');
    if (art) { art.style.background = `linear-gradient(135deg,${t.c1},${t.c2})`; art.textContent = t.icon; }
    if ($('#music-name')) $('#music-name').textContent = t.name;
    if ($('#music-artist')) $('#music-artist').textContent = t.artist;
    if ($('#music-play-btn')) $('#music-play-btn').textContent = this.playing ? '⏸' : '▶';
    $$('.track-row').forEach((r, i) => r.classList.toggle('active', i === this.current));
    this.drawViz();
  }

  drawViz() {
    cancelAnimationFrame(this.vizRaf);
    const loop = () => {
      const v = $('#music-viz');
      if (!this.playing || !v || !analyser) return;
      const data = new Uint8Array(analyser.frequencyBinCount);
      analyser.getByteFrequencyData(data);
      let html = '';
      for (let i = 0; i < 18; i++) {
        const val = data[Math.min(data.length - 1, i * 2)] / 255;
        html += `<div class="bar" style="height:${Math.max(8, val * 100)}%"></div>`;
      }
      v.innerHTML = html;
      this.vizRaf = requestAnimationFrame(loop);
    };
    loop();
  }
}
const player = new MusicPlayer();
window.player = player;

/* ================= DATA ================= */
const VPN_SERVERS = [
  { flag: '🇳🇱', city: 'Амстердам', country: 'Нидерланды', ping: 23 },
  { flag: '🇩🇪', city: 'Франкфурт', country: 'Германия', ping: 17 },
  { flag: '🇫🇮', city: 'Хельсинки', country: 'Финляндия', ping: 29 },
  { flag: '🇺🇸', city: 'Нью-Йорк', country: 'США', ping: 118 },
  { flag: '🇯🇵', city: 'Токио', country: 'Япония', ping: 182 }
];

const WEATHER_CITIES = [
  { name: 'Москва', flag: '🇷🇺', base: 9, hum: 64 },
  { name: 'Санкт-Петербург', flag: '🇷🇺', base: 7, hum: 78 },
  { name: 'Сочи', flag: '🇷🇺', base: 21, hum: 70 },
  { name: 'Екатеринбург', flag: '🇷🇺', base: 5, hum: 58 },
  { name: 'Новосибирск', flag: '🇷🇺', base: 3, hum: 61 }
];
const COND = [
  { icon: '☀️', text: 'Ясно' }, { icon: '🌤️', text: 'Малооблачно' },
  { icon: '⛅', text: 'Переменная облачность' }, { icon: '🌥️', text: 'Облачно' },
  { icon: '🌦️', text: 'Небольшой дождь' }, { icon: '🌧️', text: 'Дождь' },
  { icon: '⛈️', text: 'Гроза' }, { icon: '🌫️', text: 'Туман' }
];

const CONTACTS = [
  { id: 'gravel', name: 'Гравий Иванов', avatar: '🪨', color: '#8b5cf6' },
  { id: 'kira', name: 'Кира', avatar: '🦊', color: '#ec4899' },
  { id: 'bot', name: 'Щебень Bot', avatar: '🤖', color: '#22d3ee' },
  { id: 'team', name: 'Команда Щебня', avatar: '🛠️', color: '#a3e635' },
  { id: 'anon', name: 'Аноним', avatar: '👤', color: '#fb923c' }
];
const REPLY_POOL = {
  gravel: ['Ку! Всё чётко, VPN держит 👍', 'Го вечером в игры?', 'Слышал, у Щебня новый тариф — огонь', 'Ага, пинг 23 мс, летает'],
  kira: ['Привет! 😊', 'Ты уже пробовал ИИ-ассистента?', 'Мне нравится трек Neon Drift', 'Скинь потом пароль от вайфая 😅'],
  bot: ['Я Щебень Bot. Чем помочь?', 'Могу рассказать про тарифы, погоду или VPN.', 'Мои алгоритмы — щебень высшей пробы.'],
  team: ['Спасибо за отзыв! Мы передали команде.', 'Обновление v12 уже доступно.', 'Если найдёшь баг — напиши сюда.'],
  anon: ['...', 'Ты уверен, что хочешь это знать?', 'Анонимность — это свобода.', 'Кто ты?']
};
const JOKES = [
  'Почему VPN не ходит в спортзал? Потому что он и так качает трафик.',
  'Мой интернет такой быстрый, что уже пришёл в будущее и вернулся.',
  '— Как называется камень, который всё знает? — Щебень-эрудит.',
  'Программист ставит VPN. Теперь его никто не видит, даже баги.',
  '— Почему пакеты не ссорятся? — Потому что они всегда идут по маршруту.',
  'Мой пароль — «12345». Шучу, он зашифрован AES-256.',
  'Что сказал файрвол, когда его взломали? «Я всё видел... но уже поздно».',
  'Щебень VPN такой приватный, что даже я не знаю, кто ты.'
];
const PHRASES = [
  { ru: 'Привет, как дела?', en: 'Hi, how are you?' },
  { ru: 'Мне нужен VPN', en: 'I need a VPN' },
  { ru: 'Где ближайший сервер?', en: 'Where is the nearest server?' },
  { ru: 'Спасибо за помощь', en: 'Thank you for your help' },
  { ru: 'Сколько это стоит?', en: 'How much does it cost?' },
  { ru: 'До встречи', en: 'See you later' }
];

function hashStr(s) { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; }
function pseudo(seed) { const x = Math.sin(seed * 12.9898) * 43758.5453; return x - Math.floor(x); }

function getWeather(ci) {
  const c = WEATHER_CITIES[ci] || WEATHER_CITIES[0];
  const day = Math.floor(Date.now() / 86400000);
  const seed = hashStr(c.name) + day;
  const now = Math.round(c.base + pseudo(seed) * 6 - 3);
  const cond = COND[Math.floor(pseudo(seed + 1) * COND.length)];
  const wind = (1 + pseudo(seed + 2) * 8).toFixed(1);
  const hum = Math.round(c.hum + pseudo(seed + 3) * 14 - 7);
  const feels = Math.round(now - 1 + pseudo(seed + 4) * 3);
  const days = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
  const todayIdx = (new Date().getDay() + 6) % 7;
  const forecast = Array.from({ length: 5 }, (_, i) => {
    const s = seed + i + 10;
    const cc = COND[Math.floor(pseudo(s) * COND.length)];
    return {
      d: days[(todayIdx + i) % 7], icon: cc.icon,
      min: Math.round(c.base - 4 + pseudo(s + 1) * 4),
      max: Math.round(c.base + 3 + pseudo(s + 2) * 6)
    };
  });
  return { city: c, now, cond, wind, hum, feels, forecast };
}

/* ================= VPN APP ================= */
let vpnInterval = null, vpnSince = null;

function renderVPN() {
  const on = state.vpnConnected || false;
  return `
  <div class="vpn-hero">
    <div class="vpn-orb ${on ? 'on' : ''}" id="vpn-orb">
      <button class="vpn-power" id="vpn-power">⏻</button>
    </div>
    <div class="vpn-state" id="vpn-state">${on ? 'Защищено' : 'Не защищено'}</div>
    <div class="vpn-sub" id="vpn-sub">${on ? 'Трафик зашифрован' : 'Ваш IP виден провайдеру'}</div>
  </div>
  <div class="vpn-stats">
    <div class="stat"><b id="vpn-dl">${on ? '84' : '0'}</b><small>Мбит/с ↓</small></div>
    <div class="stat"><b id="vpn-ul">${on ? '31' : '0'}</b><small>Мбит/с ↑</small></div>
    <div class="stat"><b id="vpn-ping">${VPN_SERVERS[state.vpnServer].ping}</b><small>пинг, мс</small></div>
  </div>
  <div class="card">
    <div class="card-title">Сервер</div>
    ${VPN_SERVERS.map((v, i) => `
      <button class="server-row ${i === state.vpnServer ? 'active' : ''}" onclick="selectServer(${i})">
        <span class="flag">${v.flag}</span>
        <span class="server-info"><b>${v.city}</b><small>${v.country}</small></span>
        <span class="server-ping">${v.ping} мс</span>
        ${i === state.vpnServer ? '<span class="check">✓</span>' : ''}
      </button>`).join('')}
  </div>
  <div class="vpn-timer" id="vpn-timer">—</div>`;
}

function initVPN() {
  $('#vpn-power').onclick = toggleVPN;
  startVPNTicker();
  refreshVPN();
  addCleanup(() => clearInterval(vpnInterval));
}

function toggleVPN() {
  state.vpnConnected = !state.vpnConnected;
  if (state.vpnConnected) { vpnSince = Date.now(); toast('VPN подключён', '🛡️'); }
  else { vpnSince = null; toast('VPN отключён', '⚠️'); }
  startVPNTicker();
  refreshVPN();
}

function selectServer(i) {
  state.vpnServer = i;
  save();
  openApp('vpn');
}

function startVPNTicker() {
  clearInterval(vpnInterval);
  updateVPNTicker();
  updateVPNStats();
  if (state.vpnConnected) {
    vpnInterval = setInterval(() => { updateVPNTicker(); updateVPNStats(); }, 1000);
  }
}

function refreshVPN() {
  if (!$('#vpn-state')) return;
  const on = !!state.vpnConnected;
  const s = VPN_SERVERS[state.vpnServer];
  $('#vpn-state').textContent = on ? 'Защищено' : 'Не защищено';
  $('#vpn-sub').textContent = on ? 'Трафик зашифрован · ' + s.city : 'Ваш IP виден провайдеру';
  $('#vpn-orb').classList.toggle('on', on);
  $('#vpn-ping').textContent = s.ping;
  $$('.server-row').forEach((r, i) => r.classList.toggle('active', i === state.vpnServer));
  updateVPNTicker();
  updateVPNStats();
}

function updateVPNTicker() {
  const el = $('#vpn-timer');
  if (!el) return;
  if (!state.vpnConnected || !vpnSince) { el.textContent = '—'; return; }
  const sec = Math.floor((Date.now() - vpnSince) / 1000);
  el.textContent = [Math.floor(sec / 3600), Math.floor(sec / 60) % 60, sec % 60]
    .map(n => String(n).padStart(2, '0')).join(':');
}

function updateVPNStats() {
  if (!$('#vpn-dl')) return;
  if (state.vpnConnected) {
    $('#vpn-dl').textContent = rand(60, 95);
    $('#vpn-ul').textContent = rand(20, 45);
  } else {
    $('#vpn-dl').textContent = '0';
    $('#vpn-ul').textContent = '0';
  }
}

/* ================= WEATHER APP ================= */
function renderWeather() {
  const w = getWeather(state.weatherCity);
  return `
  <div class="p-h1">Погода</div>
  <div class="city-chips">
    ${WEATHER_CITIES.map((c, i) => `<button class="chip ${i === state.weatherCity ? 'active' : ''}" onclick="setWeatherCity(${i})">${c.flag} ${c.name}</button>`).join('')}
  </div>
  <div class="weather-now">
    <div class="weather-top">
      <div>
        <div class="weather-temp">${w.now > 0 ? '+' : ''}${w.now}°</div>
        <div class="weather-cond">${w.cond.text} · ощущается ${w.feels > 0 ? '+' : ''}${w.feels}°</div>
      </div>
      <div class="weather-icon">${w.cond.icon}</div>
    </div>
    <div class="weather-details">
      <div><b>${w.wind}</b><small>ветер, м/с</small></div>
      <div><b>${w.hum}%</b><small>влажность</small></div>
      <div><b>${w.city.name}</b><small>город</small></div>
    </div>
  </div>
  <div class="card">
    <div class="card-title">Прогноз на 5 дней</div>
    ${w.forecast.map(f => `
      <div class="forecast-row">
        <span>${f.d}</span>
        <span class="f-icon">${f.icon}</span>
        <span class="f-temp">${f.min > 0 ? '+' : ''}${f.min}° / ${f.max > 0 ? '+' : ''}${f.max}°</span>
      </div>`).join('')}
  </div>`;
}
function setWeatherCity(i) { state.weatherCity = i; save(); openApp('weather'); }

/* ================= CHAT APP ================= */
function defaultChats() {
  return {
    gravel: [
      { from: 'them', text: 'Здарова! Как VPN?', time: '09:12' },
      { from: 'me', text: 'Летает, 23 мс до Амстердама', time: '09:13' },
      { from: 'them', text: 'Красота 🪨', time: '09:14' }
    ],
    kira: [
      { from: 'them', text: 'Привет! Ты уже видел новый дизайн?', time: 'Вчера' },
      { from: 'me', text: 'Да, выглядит космос 🚀', time: 'Вчера' }
    ],
    bot: [{ from: 'them', text: 'Я Щебень Bot. Напиши «помощь», чтобы узнать возможности.', time: '08:00' }],
    team: [{ from: 'them', text: 'Добро пожаловать в Щебень VPN!', time: 'Пн' }],
    anon: [{ from: 'them', text: 'Твой секрет в безопасности.', time: '??:??' }]
  };
}
function ensureChats() {
  if (!state.chats || !Object.keys(state.chats).length) state.chats = defaultChats();
  CONTACTS.forEach(c => { if (!state.chats[c.id]) state.chats[c.id] = []; });
}
function ensureAI() {
  if (!state.ai || !state.ai.length) {
    state.ai = [{ role: 'ai', text: 'Привет! Я Щебень AI — ассистент внутри Щебень VPN. Спроси про тарифы, VPN, погоду или попроси посчитать пример.' }];
  }
}

function renderChat() {
  if (!state.activeChat) return chatListHTML();
  return chatThreadHTML(state.activeChat);
}
function chatListHTML() {
  return `
  <div class="p-h1">Сообщения</div>
  <div class="p-sub">${CONTACTS.length} диалогов · E2E-шифрование</div>
  ${CONTACTS.map(c => {
    const msgs = state.chats[c.id] || [];
    const last = msgs[msgs.length - 1];
    return `<button class="chat-row" onclick="openChat('${c.id}')">
      <span class="chat-avatar" style="background:${c.color}22;border-color:${c.color}66">${c.avatar}</span>
      <span class="chat-main">
        <span class="chat-name">${esc(c.name)}</span>
        <span class="chat-last">${last ? esc(last.text.slice(0, 36)) : 'Нет сообщений'}</span>
      </span>
      <span class="chat-meta">${last ? last.time : ''}</span>
    </button>`;
  }).join('')}`;
}
function chatThreadHTML(id) {
  const c = CONTACTS.find(x => x.id === id);
  const msgs = state.chats[id] || [];
  return `
  <div class="chat-thread-wrap">
    <div class="chat-head">
      <button class="back-btn" onclick="backToChats()">←</button>
      <span class="chat-avatar" style="background:${c.color}22;border-color:${c.color}66">${c.avatar}</span>
      <div><div class="chat-name">${esc(c.name)}</div><div class="chat-online">в сети</div></div>
    </div>
    <div class="chat-thread" id="chat-thread">
      ${msgs.map(m => `<div class="msg ${m.from === 'me' ? 'me' : 'them'}">
        <div class="bubble">${esc(m.text)}</div>
        <div class="msg-time">${m.time}</div>
      </div>`).join('')}
    </div>
    <div class="chat-input-row">
      <input id="chat-input" placeholder="Сообщение..." onkeydown="if(event.key==='Enter')sendChat()">
      <button class="send-btn" onclick="sendChat()">➤</button>
    </div>
  </div>`;
}
function initChat() {
  const th = $('#chat-thread');
  if (th) th.scrollTop = th.scrollHeight;
  const inp = $('#chat-input');
  if (inp) inp.focus();
}
function refreshChat() {
  if (state.currentApp !== 'chat') return;
  const c = $('#app-content');
  if (!c) return;
  c.innerHTML = `<div class="app-scroll no-scroll-y">${renderChat()}</div>`;
  const th = $('#chat-thread'); if (th) th.scrollTop = th.scrollHeight;
  const inp = $('#chat-input'); if (inp) inp.focus();
}
function openChat(id) { state.activeChat = id; refreshChat(); }
function backToChats() { state.activeChat = null; refreshChat(); }
function sendChat() {
  const inp = $('#chat-input');
  if (!inp) return;
  const text = inp.value.trim();
  if (!text || !state.activeChat) return;
  const id = state.activeChat;
  state.chats[id].push({ from: 'me', text, time: nowTime() });
  inp.value = '';
  save();
  refreshChat();
  setTimeout(() => {
    if (!state.chats[id]) return;
    state.chats[id].push({ from: 'them', text: pick(REPLY_POOL[id] || ['👍']), time: nowTime() });
    save();
    refreshChat();
  }, 900 + Math.random() * 1000);
}

/* ================= AI APP ================= */
let aiTyping = false, aiTimer = null;

function renderAI() {
  return `
  <div class="ai-wrap">
    <div class="ai-head">
      <div class="ai-avatar">🤖</div>
      <div><div class="chat-name">Щебень AI</div><div class="chat-online">онлайн · отвечает мгновенно</div></div>
    </div>
    <div class="ai-thread" id="ai-thread">
      ${state.ai.map(m => `<div class="ai-msg ${m.role === 'me' ? 'user' : 'bot'}">${esc(m.text)}</div>`).join('')}
      ${aiTyping ? `<div class="ai-msg bot typing"><i></i><i></i><i></i></div>` : ''}
    </div>
    <div class="chat-input-row">
      <input id="ai-input" placeholder="Спроси о чём угодно..." onkeydown="if(event.key==='Enter')sendAI()">
      <button class="send-btn" onclick="sendAI()">➤</button>
    </div>
  </div>`;
}
function initAI() {
  const th = $('#ai-thread'); if (th) th.scrollTop = th.scrollHeight;
  const inp = $('#ai-input'); if (inp) inp.focus();
}
function refreshAI() {
  if (state.currentApp !== 'ai') return;
  const c = $('#app-content');
  if (!c) return;
  c.innerHTML = `<div class="app-scroll no-scroll-y">${renderAI()}</div>`;
  const th = $('#ai-thread'); if (th) th.scrollTop = th.scrollHeight;
  const inp = $('#ai-input'); if (inp) inp.focus();
}
function sendAI() {
  const inp = $('#ai-input');
  if (!inp) return;
  const text = inp.value.trim();
  if (!text) return;
  state.ai.push({ role: 'me', text });
  aiTyping = true;
  inp.value = '';
  save();
  refreshAI();
  clearTimeout(aiTimer);
  aiTimer = setTimeout(() => {
    const reply = aiReply(text);
    state.ai.push({ role: 'ai', text: reply });
    aiTyping = false;
    save();
    refreshAI();
  }, 700 + Math.random() * 700);
}
function aiReply(input) {
  const q = input.toLowerCase().trim();

  if (/^[\d\s+\-*/().,^%]+$/.test(q) && /\d/.test(q) && /[+\-*/^]/.test(q)) {
    try {
      const expr = q.replace(/,/g, '.').replace(/\^/g, '**');
      const r = Function('"use strict";return(' + expr + ')')();
      if (typeof r === 'number' && isFinite(r)) return 'Получается ' + (+r.toFixed(6));
    } catch (e) {}
  }
  if (/^(привет|здравствуй|хай|ку|hello|hi)/.test(q)) return 'Привет! 👋 Я Щебень AI. Могу посчитать пример, рассказать про тарифы, VPN, погоду, музыку или игры.';
  if (q.includes('тариф') || q.includes('цен') || q.includes('pro') || q.includes('подписк')) return 'Тарифы Щебня:\n• Free — 0 ₽: 10 серверов, базовый AI.\n• Pro — 299 ₽/мес: 120+ серверов, AI без ограничений, 5 устройств.\n• Ultra — 699 ₽/мес: выделенные серверы и кастомные конфиги.\nАктивировать можно в разделе «Тарифы».';
  if (q.includes('vpn') || q.includes('впн') || q.includes('сервер')) return 'VPN уже внутри ЩебеньPhone. Открой приложение «VPN», выбери сервер (Амстердам, Франкфурт, Хельсинки, Нью-Йорк или Токио) и нажми кнопку питания. Трафик шифруется AES-256-GCM.';
  if (q.includes('погод')) {
    const w = getWeather(state.weatherCity);
    return `В ${w.city.name} сейчас ${w.now > 0 ? '+' : ''}${w.now}°, ${w.cond.text.toLowerCase()}. Ветер ${w.wind} м/с, влажность ${w.hum}%.`;
  }
  if (q.includes('музык') || q.includes('трек')) return 'В приложении «Музыка» 8 генеративных треков: от Synthwave и Lo-fi до Phonk и Drum & Bass. Можно слушать и смотреть визуализатор.';
  if (q.includes('игр')) return 'Доступны три игры: Змейка, крестики-нолики и тест реакции. Рекорды сохраняются.';
  if (q.includes('шутк') || q.includes('анекдот')) return pick(JOKES);
  if (q.includes('кто ты') || q.includes('что ты')) return 'Я Щебень AI — ассистент внутри Щебень VPN. Работаю офлайн, отвечаю на вопросы и помогаю с приложениями.';
  if (q.includes('помощь') || q.includes('help') || q.includes('что умеешь')) return 'Умею:\n• считать примеры (например, 12*8+4);\n• рассказывать про VPN и тарифы;\n• показывать погоду;\n• подсказывать по музыке и играм.\nПросто напиши вопрос.';
  const fallback = [
    'Интересный вопрос! В демо-версии я знаю про VPN, тарифы, погоду, музыку и игры.',
    'Хм, давай проще: спроси про VPN, тарифы или погоду.',
    'Я ещё учусь, но могу посчитать пример или рассказать про серверы.',
    'Звучит как повод открыть «Игры» и немного отвлечься 🎮'
  ];
  return pick(fallback);
}

/* ================= BOTS APP ================= */
let botView = null, jokeIndex = 0;

function renderBots() {
  if (!botView) {
    return `
    <div class="p-h1">Боты</div>
    <div class="p-sub">Пять помощников на любой случай</div>
    ${[
      { id: 'currency', emoji: '💱', name: 'Курс валют', desc: 'Курсы ЦБ на сегодня' },
      { id: 'weather', emoji: '🌦️', name: 'Погода-бот', desc: 'Сводка по Москве' },
      { id: 'jokes', emoji: '😂', name: 'Шутник', desc: 'Анекдоты про VPN и код' },
      { id: 'translate', emoji: '🌐', name: 'Переводчик', desc: 'Русский → English' },
      { id: 'crypto', emoji: '📈', name: 'Крипто-бот', desc: 'Курсы BTC, ETH, SOL' }
    ].map(b => `
      <button class="bot-card" onclick="openBot('${b.id}')">
        <span class="bot-emoji">${b.emoji}</span>
        <span class="bot-info"><b>${b.name}</b><small>${b.desc}</small></span>
        <span style="color:var(--dim)">→</span>
      </button>`).join('')}`;
  }

  if (botView === 'currency') {
    const day = Math.floor(Date.now() / 86400000);
    const base = { USD: 92.4, EUR: 99.1, CNY: 12.7, GBP: 117.2, JPY: 0.61 };
    const rows = Object.entries(base).map(([k, v]) => {
      const p = pseudo(hashStr(k) + day);
      const val = v * (0.97 + p * 0.06);
      const ch = (p * 4 - 2).toFixed(2);
      return `<tr><td>${k}</td><td>${val.toFixed(2)} ₽</td><td class="${ch >= 0 ? 'up' : 'down'}">${ch >= 0 ? '+' : ''}${ch}%</td></tr>`;
    }).join('');
    return `<div class="game-head"><button class="back-btn" onclick="backBots()">←</button><div class="p-h1">Курс валют</div></div>
      <div class="card"><table class="rates-table">${rows}</table></div>
      <div class="p-sub">Данные демонстрационные</div>`;
  }

  if (botView === 'weather') {
    const w = getWeather(0);
    return `<div class="game-head"><button class="back-btn" onclick="backBots()">←</button><div class="p-h1">Погода-бот</div></div>
      <div class="weather-now">
        <div class="weather-top">
          <div><div class="weather-temp">${w.now > 0 ? '+' : ''}${w.now}°</div><div class="weather-cond">${w.cond.text}</div></div>
          <div class="weather-icon">${w.cond.icon}</div>
        </div>
        <div class="weather-details">
          <div><b>${w.wind}</b><small>ветер</small></div>
          <div><b>${w.hum}%</b><small>влажность</small></div>
          <div><b>${w.city.name}</b><small>город</small></div>
        </div>
      </div>
      <button class="btn-soft" onclick="openBot('weather')">Обновить</button>`;
  }

  if (botView === 'jokes') {
    return `<div class="game-head"><button class="back-btn" onclick="backBots()">←</button><div class="p-h1">Шутник</div></div>
      <div class="joke-box">${esc(JOKES[jokeIndex])}</div>
      <button class="btn-soft" onclick="nextJoke()">Ещё шутку 😄</button>`;
  }

  if (botView === 'translate') {
    return `<div class="game-head"><button class="back-btn" onclick="backBots()">←</button><div class="p-h1">Переводчик</div></div>
      ${PHRASES.map(p => `<div class="phrase-row"><div class="ru">${esc(p.ru)}</div><div class="en">${esc(p.en)}</div></div>`).join('')}`;
  }

  if (botView === 'crypto') {
    const day = Math.floor(Date.now() / 86400000);
    const base = { BTC: 68000, ETH: 3550, SOL: 168, TON: 6.8 };
    const rows = Object.entries(base).map(([k, v]) => {
      const p = pseudo(hashStr(k + 'c') + day);
      const val = v * (0.96 + p * 0.08);
      const ch = (p * 8 - 3).toFixed(2);
      return `<tr><td>${k}</td><td>$${val.toFixed(2)}</td><td class="${ch >= 0 ? 'up' : 'down'}">${ch >= 0 ? '+' : ''}${ch}%</td></tr>`;
    }).join('');
    return `<div class="game-head"><button class="back-btn" onclick="backBots()">←</button><div class="p-h1">Крипто-бот</div></div>
      <div class="card"><table class="rates-table">${rows}</table></div>
      <div class="p-sub">Данные демонстрационные</div>`;
  }
  return '';
}
function openBot(v) { botView = v; openApp('bots'); }
function backBots() { botView = null; openApp('bots'); }
function nextJoke() { jokeIndex = (jokeIndex + 1) % JOKES.length; if (state.currentApp === 'bots') openApp('bots'); }

/* ================= GAMES APP ================= */
let gameView = null;
let snakeCtx = null, snakeTimer = null, snakeState = null, keyHandler = null;
let ttt = { board: Array(9).fill(''), over: false, msg: '' };
let reaction = { state: 'idle', t0: 0, timeout: null };

function renderGames() {
  if (!gameView) {
    return `<div class="p-h1">Игры</div>
    <div class="p-sub">Три мини-игры прямо в телефоне</div>
    <div class="game-grid">
      <button class="game-card" onclick="openGame('snake')"><span class="emoji">🐍</span><b>Змейка</b><small>Рекорд: ${state.best.snake}</small></button>
      <button class="game-card" onclick="openGame('ttt')"><span class="emoji">⭕</span><b>Крестики-нолики</b><small>${state.best.ttt.w}П · ${state.best.ttt.l}П · ${state.best.ttt.d}Н</small></button>
      <button class="game-card" onclick="openGame('react')"><span class="emoji">⚡</span><b>Реакция</b><small>Рекорд: ${state.best.reaction || '—'} мс</small></button>
    </div>`;
  }
  if (gameView === 'snake') {
    return `<div class="game-head"><button class="back-btn" onclick="openGame(null)">←</button><div class="p-h1">Змейка</div></div>
    <canvas id="snake-canvas" width="300" height="300"></canvas>
    <div class="snake-hud"><span>Счёт: <b id="snake-score">0</b></span><span>Рекорд: <b>${state.best.snake}</b></span></div>
    <div id="snake-status" class="p-sub" style="text-align:center">Нажми «Играть»</div>
    <button class="btn-soft" id="snake-start">Играть</button>
    <div class="snake-pad">
      <span></span><button data-dir="up">▲</button><span></span>
      <button data-dir="left">◀</button><button data-dir="down">▼</button><button data-dir="right">▶</button>
    </div>`;
  }
  if (gameView === 'ttt') {
    return `<div class="game-head"><button class="back-btn" onclick="openGame(null)">←</button><div class="p-h1">Крестики-нолики</div></div>
    <div class="ttt-board">
      ${ttt.board.map((v, i) => `<button class="ttt-cell ${v === 'X' ? 'x' : v === 'O' ? 'o' : ''}" onclick="tttMove(${i})">${v}</button>`).join('')}
    </div>
    <div class="p-sub" style="text-align:center">${ttt.over ? ttt.msg : 'Твой ход: X'}</div>
    <button class="btn-soft" onclick="resetTTT()">Новая игра</button>`;
  }
  if (gameView === 'react') {
    return `<div class="game-head"><button class="back-btn" onclick="openGame(null)">←</button><div class="p-h1">Реакция</div></div>
    <div class="p-sub">Нажми на поле, как только оно станет зелёным</div>
    <div class="react-area" id="react-area">Нажми «Старт»</div>
    <div class="p-sub" id="react-result" style="text-align:center">Рекорд: ${state.best.reaction || '—'} мс</div>
    <button class="btn-soft" id="react-start">Старт</button>`;
  }
  return '';
}
function openGame(v) { gameView = v; openApp('games'); }
function refreshGames() { if (state.currentApp === 'games') openApp('games'); }

function initGames() {
  if (gameView === 'snake') initSnake();
  if (gameView === 'ttt') { /* inline handlers */ }
  if (gameView === 'react') initReaction();
}

/* --- Snake --- */
function initSnake() {
  const cv = $('#snake-canvas');
  if (!cv) return;
  snakeCtx = cv.getContext('2d');
  if (!snakeState) snakeState = { body: [], dir: { x: 1, y: 0 }, nextDir: { x: 1, y: 0 }, food: null, score: 0, running: false };
  drawSnake();
  $('#snake-start').onclick = startSnake;
  $$('.snake-pad [data-dir]').forEach(b => b.onclick = () => setSnakeDir(b.dataset.dir));
  keyHandler = e => {
    const map = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right', ц: 'up', ы: 'down', ф: 'left', в: 'right' };
    const d = map[e.key];
    if (d && snakeState && snakeState.running) { e.preventDefault(); setSnakeDir(d); }
  };
  window.addEventListener('keydown', keyHandler);
  addCleanup(() => {
    stopSnake();
    window.removeEventListener('keydown', keyHandler);
  });
}
function setSnakeDir(dir) {
  if (!snakeState) return;
  const d = snakeState.dir;
  if (dir === 'up' && d.y !== 1) snakeState.nextDir = { x: 0, y: -1 };
  if (dir === 'down' && d.y !== -1) snakeState.nextDir = { x: 0, y: 1 };
  if (dir === 'left' && d.x !== 1) snakeState.nextDir = { x: -1, y: 0 };
  if (dir === 'right' && d.x !== -1) snakeState.nextDir = { x: 1, y: 0 };
}
function placeFood() {
  const free = [];
  for (let x = 0; x < 15; x++) for (let y = 0; y < 15; y++) {
    if (!snakeState.body.some(s => s.x === x && s.y === y)) free.push({ x, y });
  }
  snakeState.food = free.length ? pick(free) : { x: 0, y: 0 };
}
function startSnake() {
  snakeState.body = [{ x: 7, y: 7 }, { x: 6, y: 7 }, { x: 5, y: 7 }];
  snakeState.dir = { x: 1, y: 0 };
  snakeState.nextDir = { x: 1, y: 0 };
  snakeState.score = 0;
  snakeState.running = true;
  placeFood();
  if ($('#snake-score')) $('#snake-score').textContent = '0';
  if ($('#snake-status')) $('#snake-status').textContent = 'Играем!';
  clearInterval(snakeTimer);
  snakeTimer = setInterval(snakeStep, 135);
  drawSnake();
}
function stopSnake() {
  clearInterval(snakeTimer);
  if (snakeState) snakeState.running = false;
}
function snakeStep() {
  if (!snakeState || !snakeState.running) return;
  snakeState.dir = snakeState.nextDir;
  const head = { x: snakeState.body[0].x + snakeState.dir.x, y: snakeState.body[0].y + snakeState.dir.y };
  if (head.x < 0 || head.x > 14 || head.y < 0 || head.y > 14 ||
      snakeState.body.some(s => s.x === head.x && s.y === head.y)) {
    stopSnake();
    if ($('#snake-status')) $('#snake-status').textContent = 'Игра окончена · Счёт ' + snakeState.score;
    if (snakeState.score > state.best.snake) {
      state.best.snake = snakeState.score;
      save();
      toast('Новый рекорд в Змейке: ' + snakeState.score, '🏆');
    }
    drawSnake(true);
    return;
  }
  snakeState.body.unshift(head);
  if (snakeState.food && head.x === snakeState.food.x && head.y === snakeState.food.y) {
    snakeState.score += 10;
    if ($('#snake-score')) $('#snake-score').textContent = snakeState.score;
    placeFood();
  } else {
    snakeState.body.pop();
  }
  drawSnake();
}
function drawSnake(dead = false) {
  if (!snakeCtx) return;
  const ctx = snakeCtx;
  ctx.clearRect(0, 0, 300, 300);
  ctx.fillStyle = 'rgba(255,255,255,.015)';
  ctx.fillRect(0, 0, 300, 300);
  ctx.strokeStyle = 'rgba(255,255,255,.04)';
  for (let i = 0; i <= 15; i++) {
    ctx.beginPath(); ctx.moveTo(i * 20, 0); ctx.lineTo(i * 20, 300); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i * 20); ctx.lineTo(300, i * 20); ctx.stroke();
  }
  if (!snakeState || !snakeState.body.length) {
    ctx.fillStyle = 'rgba(255,255,255,.35)';
    ctx.font = '600 15px "Space Grotesk", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Нажми «Играть»', 150, 155);
    return;
  }
  if (snakeState.food) {
    ctx.fillStyle = '#f43f5e';
    ctx.beginPath();
    ctx.arc(snakeState.food.x * 20 + 10, snakeState.food.y * 20 + 10, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  snakeState.body.forEach((s, i) => {
    const t = i / Math.max(1, snakeState.body.length);
    ctx.fillStyle = i === 0 ? '#22d3ee' : `hsl(${265 - t * 70} 85% ${62 - t * 18}%)`;
    ctx.fillRect(s.x * 20 + 2, s.y * 20 + 2, 16, 16);
  });
  if (dead) {
    ctx.fillStyle = 'rgba(0,0,0,.55)';
    ctx.fillRect(0, 0, 300, 300);
    ctx.fillStyle = '#fff';
    ctx.font = '700 20px "Space Grotesk", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Игра окончена', 150, 145);
    ctx.font = '500 14px "Inter", sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,.7)';
    ctx.fillText('Счёт: ' + snakeState.score, 150, 170);
  }
}

/* --- Tic-tac-toe --- */
const TTT_LINES = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
function tttWinner(b) {
  for (const [a, c, d] of TTT_LINES) if (b[a] && b[a] === b[c] && b[a] === b[d]) return b[a];
  return b.every(Boolean) ? 'draw' : null;
}
function tttFindWin(b, p) {
  for (const line of TTT_LINES) {
    const vals = line.map(i => b[i]);
    if (vals.filter(v => v === p).length === 2 && vals.includes('')) return line[vals.indexOf('')];
  }
  return null;
}
function tttMove(i) {
  if (ttt.over || ttt.board[i]) return;
  ttt.board[i] = 'X';
  const w = tttWinner(ttt.board);
  if (w) { finishTTT(w); return; }
  refreshGames();
  setTimeout(() => {
    if (state.currentApp !== 'games' || gameView !== 'ttt' || ttt.over) return;
    botTTT();
  }, 380);
}
function botTTT() {
  const b = ttt.board;
  let move = tttFindWin(b, 'O');
  if (move === null) move = tttFindWin(b, 'X');
  if (move === null && b[4] === '') move = 4;
  if (move === null) {
    const corners = [0, 2, 6, 8].filter(i => b[i] === '');
    move = corners.length ? pick(corners) : b.findIndex(v => v === '');
  }
  if (move === null || move < 0) return;
  b[move] = 'O';
  const w = tttWinner(b);
  if (w) { finishTTT(w); return; }
  refreshGames();
}
function finishTTT(w) {
  ttt.over = true;
  if (w === 'X') { ttt.msg = 'Ты победил! 🎉'; state.best.ttt.w++; toast('Победа в крестиках-ноликах', '🏆'); }
  else if (w === 'O') { ttt.msg = 'Победил бот 🤖'; state.best.ttt.l++; }
  else { ttt.msg = 'Ничья 🤝'; state.best.ttt.d++; }
  save();
  refreshGames();
}
function resetTTT() {
  ttt = { board: Array(9).fill(''), over: false, msg: '' };
  refreshGames();
}

/* --- Reaction --- */
function initReaction() {
  const area = $('#react-area');
  if (!area) return;
  area.onclick = reactClick;
  $('#react-start').onclick = startReaction;
  addCleanup(() => clearTimeout(reaction.timeout));
}
function startReaction() {
  clearTimeout(reaction.timeout);
  const area = $('#react-area');
  if (!area) return;
  reaction.state = 'wait';
  area.className = 'react-area wait';
  area.textContent = 'Ждите...';
  const res = $('#react-result');
  if (res) res.textContent = '';
  reaction.timeout = setTimeout(() => {
    reaction.state = 'go';
    reaction.t0 = performance.now();
    const a = $('#react-area');
    if (!a) return;
    a.className = 'react-area go';
    a.textContent = 'ЖМИ!';
  }, 1200 + Math.random() * 2500);
}
function reactClick() {
  const area = $('#react-area');
  if (!area) return;
  if (reaction.state === 'wait') {
    clearTimeout(reaction.timeout);
    reaction.state = 'idle';
    area.className = 'react-area';
    area.textContent = 'Слишком рано!';
    const res = $('#react-result');
    if (res) res.textContent = 'Подожди зелёного сигнала';
  } else if (reaction.state === 'go') {
    const ms = Math.round(performance.now() - reaction.t0);
    reaction.state = 'idle';
    area.className = 'react-area done';
    area.textContent = ms + ' мс';
    const res = $('#react-result');
    if (res) res.textContent = (!state.best.reaction || ms < state.best.reaction) ? '🏆 Новый рекорд!' : 'Рекорд: ' + state.best.reaction + ' мс';
    if (!state.best.reaction || ms < state.best.reaction) { state.best.reaction = ms; save(); }
  }
}

/* ================= VAULT APP ================= */
function renderVault() {
  return `<div class="p-h1">Сейф паролей</div>
  <div class="p-sub">Генератор на crypto.getRandomValues</div>
  <div class="card">
    <input class="pass-out" id="vault-out" readonly value="">
    <div class="range-row"><span>Длина</span><input type="range" id="vault-len" min="8" max="32" value="16"><b id="vault-len-val">16</b></div>
    <div class="opt-row">
      <label><input type="checkbox" id="opt-upper" checked> A-Z</label>
      <label><input type="checkbox" id="opt-digits" checked> 0-9</label>
      <label><input type="checkbox" id="opt-symbols"> !@#$</label>
    </div>
    <div style="display:flex;gap:8px;margin-top:12px">
      <button class="btn-soft" style="flex:1" onclick="genPassword()">Сгенерировать</button>
      <button class="btn-soft" onclick="copyPassword()">📋</button>
    </div>
  </div>
  <div class="card"><div class="card-title">История</div><div class="vault-history">${state.vault.length ? state.vault.map(p => `<code>${esc(p)}</code>`).join('') : '<div class="p-sub">Пока пусто</div>'}</div></div>`;
}
function initVault() {
  const len = $('#vault-len');
  if (len) len.oninput = () => { const v = $('#vault-len-val'); if (v) v.textContent = len.value; };
  genPassword(true);
}
function genPassword(silent) {
  const lenEl = $('#vault-len');
  const len = lenEl ? +lenEl.value : 16;
  let chars = 'abcdefghijkmnopqrstuvwxyz';
  if ($('#opt-upper') && $('#opt-upper').checked) chars += 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  if ($('#opt-digits') && $('#opt-digits').checked) chars += '23456789';
  if ($('#opt-symbols') && $('#opt-symbols').checked) chars += '!@#$%^&*()-_=+';
  const arr = new Uint32Array(len);
  crypto.getRandomValues(arr);
  let out = '';
  for (let i = 0; i < len; i++) out += chars[arr[i] % chars.length];
  const el = $('#vault-out');
  if (el) el.value = out;
  if (!silent) {
    state.vault.unshift(out);
    state.vault = state.vault.slice(0, 5);
    save();
    openApp('vault');
  }
}
function copyPassword() {
  const el = $('#vault-out');
  if (!el || !el.value) return;
  if (navigator.clipboard) navigator.clipboard.writeText(el.value).then(() => toast('Скопировано', '📋')).catch(() => {});
  else { el.select(); document.execCommand('copy'); toast('Скопировано', '📋'); }
}

/* ================= SPEEDTEST APP ================= */
let speedTimer = null;
function renderSpeed() {
  return `<div class="p-h1">Спидтест</div>
  <div class="p-sub">Проверка скорости соединения</div>
  <div class="card">
    <div style="display:flex;justify-content:space-between;font-size:12px;color:var(--dim)"><span>Прогресс</span><b id="speed-pct">0%</b></div>
    <div class="speed-progress"><div id="speed-progress"></div></div>
    <button class="btn-soft" id="speed-btn" style="width:100%;margin-top:10px">Начать тест</button>
  </div>
  <div class="speed-results">
    <div><b id="speed-ping">—</b><small>пинг, мс</small></div>
    <div><b id="speed-dl">—</b><small>скачивание</small></div>
    <div><b id="speed-ul">—</b><small>загрузка</small></div>
  </div>`;
}
function initSpeed() {
  const btn = $('#speed-btn');
  if (btn) btn.onclick = startSpeedtest;
  addCleanup(() => clearInterval(speedTimer));
}
function startSpeedtest() {
  clearInterval(speedTimer);
  const btn = $('#speed-btn');
  if (btn) btn.disabled = true;
  let p = 0;
  const bar = $('#speed-progress');
  const pct = $('#speed-pct');
  speedTimer = setInterval(() => {
    p += rand(3, 9);
    if (p >= 100) { p = 100; clearInterval(speedTimer); finishSpeed(); }
    if (bar) bar.style.width = p + '%';
    if (pct) pct.textContent = p + '%';
  }, 120);
}
function finishSpeed() {
  if ($('#speed-ping')) $('#speed-ping').textContent = rand(8, 38);
  if ($('#speed-dl')) $('#speed-dl').textContent = rand(280, 940) + ' Мб';
  if ($('#speed-ul')) $('#speed-ul').textContent = rand(90, 420) + ' Мб';
  const btn = $('#speed-btn');
  if (btn) btn.disabled = false;
  toast('Спидтест завершён', '📈');
}

/* ================= NOTES APP ================= */
function renderNotes() {
  return `<div class="p-h1">Заметки</div>
  <div class="p-sub">Автосохранение в localStorage</div>
  <textarea class="note-area" id="note-ta" placeholder="Пиши здесь..."></textarea>
  <div class="p-sub" id="note-count">0 символов</div>
  <button class="btn-soft" onclick="clearNote()">Очистить</button>`;
}
function initNotes() {
  const ta = $('#note-ta');
  if (!ta) return;
  ta.value = state.notes || '';
  const count = () => { const c = $('#note-count'); if (c) c.textContent = ta.value.length + ' символов'; };
  count();
  ta.addEventListener('input', () => {
    state.notes = ta.value;
    save();
    count();
  });
}
function clearNote() {
  state.notes = '';
  save();
  openApp('notes');
}

/* ================= CALC APP ================= */
let calcExpr = '';
function renderCalc() {
  const btns = ['C', '(', ')', '÷', '7', '8', '9', '×', '4', '5', '6', '-', '1', '2', '3', '+', '0', '.', '⌫', '='];
  return `<div class="p-h1">Калькулятор</div>
  <div class="calc-display" id="calc-display">0</div>
  <div class="calc-grid">
    ${btns.map(b => `<button class="${b === '=' ? 'eq' : ['÷', '×', '-', '+', '(', ')'].includes(b) ? 'op' : ''}" onclick="calcPress('${b}')">${b}</button>`).join('')}
  </div>`;
}
function initCalc() {
  const d = $('#calc-display');
  if (d) d.textContent = calcExpr || '0';
}
function calcPress(b) {
  if (b === 'C') calcExpr = '';
  else if (b === '⌫') calcExpr = calcExpr.slice(0, -1);
  else if (b === '=') {
    const clean = calcExpr.replace(/×/g, '*').replace(/÷/g, '/').replace(/[^0-9+\-*/().%]/g, '');
    try {
      const r = Function('"use strict";return(' + clean + ')')();
      calcExpr = (typeof r === 'number' && isFinite(r)) ? String(+r.toFixed(10)) : 'Ошибка';
    } catch (e) { calcExpr = 'Ошибка'; }
  } else calcExpr += b;
  const d = $('#calc-display');
  if (d) d.textContent = calcExpr || '0';
}

/* ================= SETTINGS APP ================= */
function renderSettings() {
  const used = (JSON.stringify(state).length / 1024).toFixed(1);
  const planName = state.plan === 'free' ? 'FREE' : state.plan === 'pro' ? 'PRO' : 'ULTRA';
  return `<div class="p-h1">Настройки</div>
  <div class="card">
    <div class="card-title">Тариф</div>
    <div style="display:flex;align-items:center;justify-content:space-between">
      <b style="color:#fff;font-family:var(--f-d)">${planName}</b>
      <button class="btn-soft" onclick="document.getElementById('pricing').scrollIntoView({behavior:'smooth'});toggleFullscreen(false)">Сменить</button>
    </div>
  </div>
  <div class="card">
    <div class="card-title">Тема</div>
    <div class="set-row">
      <button class="${state.theme === 'violet' ? 'active' : ''}" onclick="setTheme('violet')">Violet</button>
      <button class="${state.theme === 'pink' ? 'active' : ''}" onclick="setTheme('pink')">Pink</button>
      <button class="${state.theme === 'lime' ? 'active' : ''}" onclick="setTheme('lime')">Lime</button>
      <button class="${state.theme === 'ice' ? 'active' : ''}" onclick="setTheme('ice')">Ice</button>
    </div>
  </div>
  <div class="card">
    <div class="card-title">Обои</div>
    <div class="set-row">
      ${[1,2,3,4,5].map(n => `<button class="sw ${state.wallpaper === n ? 'active' : ''}" onclick="setWall(${n})">${n}</button>`).join('')}
    </div>
  </div>
  <div class="card">
    <div class="card-title">Корпус</div>
    <div class="set-row">
      <button class="${state.case === 'black' ? 'active' : ''}" onclick="setCase('black')">Чёрный</button>
      <button class="${state.case === 'silver' ? 'active' : ''}" onclick="setCase('silver')">Серебро</button>
      <button class="${state.case === 'neon' ? 'active' : ''}" onclick="setCase('neon')">Неон</button>
    </div>
  </div>
  <div class="card">
    <div class="card-title">Данные</div>
    <div class="p-sub" style="margin-bottom:10px">Использовано: ${used} КБ</div>
    <button class="btn-soft" style="width:100%;color:#ff9a9a" onclick="resetAll()">Сбросить всё</button>
  </div>`;
}
function resetAll() {
  if (!confirm('Сбросить все настройки, чаты и заметки?')) return;
  localStorage.removeItem(STORAGE_KEY);
  location.reload();
}

/* ================= MUSIC APP ================= */
function renderMusic() {
  const t = MUSIC_TRACKS[player.current];
  return `<div class="music-app">
    <div class="music-art" id="music-art" style="background:linear-gradient(135deg,${t.c1},${t.c2})">${t.icon}</div>
    <div><div class="music-name" id="music-name">${t.name}</div><div class="music-artist" id="music-artist">${t.artist}</div></div>
    <div class="music-viz" id="music-viz"></div>
    <div class="music-controls">
      <button onclick="player.prev()">⏮</button>
      <button class="play-big" id="music-play-btn" onclick="player.toggle()">${player.playing ? '⏸' : '▶'}</button>
      <button onclick="player.next()">⏭</button>
    </div>
    <div class="music-list">
      ${MUSIC_TRACKS.map((tr, i) => `<button class="track-row ${i === player.current ? 'active' : ''}" onclick="player.select(${i})">
        <span class="t-ico">${tr.icon}</span>
        <span class="t-meta"><span class="t-name">${tr.name}</span><span class="t-artist">${tr.artist}</span></span>
      </button>`).join('')}
    </div>
  </div>`;
}
function initMusic() {
  ensureAudio();
  player.updateUI();
  player.drawViz();
  addCleanup(() => cancelAnimationFrame(player.vizRaf));
}

/* ================= APPS REGISTRY ================= */
const APPS = {
  vpn: { name: 'VPN', icon: '🛡️', render: renderVPN, init: initVPN },
  music: { name: 'Музыка', icon: '🎵', render: renderMusic, init: initMusic },
  weather: { name: 'Погода', icon: '🌤️', render: renderWeather },
  chat: { name: 'Чаты', icon: '💬', render: renderChat, init: initChat },
  ai: { name: 'Щебень AI', icon: '🤖', render: renderAI, init: initAI },
  bots: { name: 'Боты', icon: '🦾', render: renderBots },
  games: { name: 'Игры', icon: '🎮', render: renderGames, init: initGames },
  calc: { name: 'Калькулятор', icon: '🧮', render: renderCalc, init: initCalc },
  notes: { name: 'Заметки', icon: '📝', render: renderNotes, init: initNotes },
  vault: { name: 'Сейф', icon: '🔑', render: renderVault, init: initVault },
  speed: { name: 'Спидтест', icon: '📈', render: renderSpeed, init: initSpeed },
  settings: { name: 'Настройки', icon: '⚙️', render: renderSettings }
};
const APP_ORDER = ['vpn', 'music', 'weather', 'chat', 'ai', 'bots', 'games', 'calc', 'notes', 'vault', 'speed', 'settings'];
const DOCK = ['vpn', 'music', 'chat', 'ai'];

/* ================= PHONE LOGIC ================= */
let cleanups = [];
function addCleanup(fn) { cleanups.push(fn); }
function runCleanups() { cleanups.forEach(f => { try { f(); } catch (e) {} }); cleanups = []; }

function renderHome() {
  const grid = $('#app-grid');
  const dock = $('#phone-dock');
  if (grid) {
    grid.innerHTML = APP_ORDER.map(id => {
      const a = APPS[id];
      return `<button class="app-icon" onclick="openApp('${id}')">
        <span class="box app-${id}">${a.icon}</span>
        <span class="label">${a.name}</span>
      </button>`;
    }).join('');
  }
  if (dock) {
    dock.innerHTML = DOCK.map(id => `<button class="app-icon" onclick="openApp('${id}')"><span class="box app-${id}">${APPS[id].icon}</span></button>`).join('');
  }
}

function openApp(id) {
  runCleanups();
  const a = APPS[id];
  if (!a) return;
  state.currentApp = id;
  $('#app-title').textContent = a.name;
  const c = $('#app-content');
  const noScroll = id === 'chat' || id === 'ai';
  c.innerHTML = `<div class="app-scroll ${noScroll ? 'no-scroll-y' : ''}">${a.render()}</div>`;
  c.scrollTop = 0;
  $('#app-screen').classList.add('active');
  if (a.init) a.init();
}
function closeApp() {
  runCleanups();
  state.currentApp = null;
  $('#app-screen').classList.remove('active');
}

/* fullscreen */
function toggleFullscreen(force) {
  const wrap = $('#phone-wrap');
  state.isFullscreen = typeof force === 'boolean' ? force : !state.isFullscreen;
  wrap.classList.toggle('fullscreen', state.isFullscreen);
  document.body.classList.toggle('no-scroll', state.isFullscreen);
  const btn = $('#fs-btn');
  if (btn) {
    btn.textContent = state.isFullscreen ? '✕' : '⛶';
    btn.title = state.isFullscreen ? 'Свернуть' : 'Развернуть';
  }
  setTimeout(() => { if (state.currentApp === 'music') player.drawViz(); }, 350);
}
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && state.isFullscreen) toggleFullscreen(false);
});
$('#phone-wrap').addEventListener('click', e => {
  if (state.isFullscreen && e.target === $('#phone-wrap')) toggleFullscreen(false);
});

/* wallpapers / cases / themes */
function applyVisuals() {
  document.body.dataset.theme = state.theme;
  const scr = $('#phone-screen');
  if (scr) scr.className = `phone-screen wall-${state.wallpaper}`;
  const dev = $('#phone-device');
  if (dev) dev.className = `phone-device ${state.case}`;
  updatePlanUI();
}
function cycleWallpaper() { state.wallpaper = (state.wallpaper % 5) + 1; save(); applyVisuals(); }
function cycleCase() { const c = ['black', 'silver', 'neon']; state.case = c[(c.indexOf(state.case) + 1) % 3]; save(); applyVisuals(); }
function setWall(n) { state.wallpaper = n; save(); applyVisuals(); if (state.currentApp === 'settings') openApp('settings'); }
function setCase(c) { state.case = c; save(); applyVisuals(); if (state.currentApp === 'settings') openApp('settings'); }
function setTheme(t) {
  state.theme = t; save(); document.body.dataset.theme = t;
  toggleThemeModal(false);
  if (state.currentApp === 'settings') openApp('settings');
}
function toggleThemeModal(force) {
  const m = $('#theme-modal');
  if (!m) return;
  const show = typeof force === 'boolean' ? force : !m.classList.contains('show');
  m.classList.toggle('show', show);
}
function updatePlanUI() {
  const badge = $('#pro-badge');
  if (!badge) return;
  badge.className = 'pro-badge ' + state.plan;
  badge.textContent = state.plan === 'free' ? 'FREE' : state.plan === 'pro' ? '👑 PRO' : '💎 ULTRA';
}
function choosePlan(p) {
  state.plan = p;
  save();
  updatePlanUI();
  toast(p === 'free' ? 'Базовый тариф активен' : 'Тариф ' + p.toUpperCase() + ' активирован (демо)', p === 'free' ? '🪨' : '👑');
  if (state.currentApp === 'settings') openApp('settings');
}

/* docs */
function switchDoc(id, btn) {
  $$('.doc-btn').forEach(b => b.classList.remove('active'));
  $$('.doc-art').forEach(a => a.classList.remove('active'));
  if (btn) btn.classList.add('active');
  const el = $('#doc-' + id);
  if (el) el.classList.add('active');
}

/* ================= BOOT ================= */
ensureChats();
ensureAI();
applyVisuals();
renderHome();
