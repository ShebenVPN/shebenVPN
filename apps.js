const $ = s => document.querySelector(s);
const $$ = s => document.querySelectorAll(s);
function esc(s) { return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function rand(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }
function nowTime() { return new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }); }
function nowDate() { return new Date().toLocaleDateString('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' }); }
function haptic(ms) { if (navigator.vibrate) navigator.vibrate(ms); }
function flashScreen() {
  const f = document.createElement('div');
  f.className = 'flash-effect';
  document.body.appendChild(f);
  setTimeout(() => f.remove(), 450);
}
let toastTimer = null;
function toast(text, icon = '') {
  let el = document.getElementById('toast-el');
  if (!el) {
    el = document.createElement('div');
    el.id = 'toast-el';
    el.className = 'toast';
    document.body.appendChild(el);
  }
  el.textContent = (icon ? icon + ' ' : '') + text;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2500);
}

let state = {
  vpnConnected: false, vpnServer: 0, volume: 0.6, currentApp: null,
  theme: 'violet', font: 'inter', radius: 'round', density: 'comfortable',
  anim: 'on', iconStyle: 'squircle', bgPattern: 'aurora', glass: 'medium',
  textScale: 'normal', accentColor: '#8b5cf6', wallpaper: 'wall-1',
  case: 'black', plan: 'free', photos: [], notes: '', todos: [],
  iconSize: 'normal'
};
try {
  const saved = JSON.parse(localStorage.getItem('scheben_os_v19') || '{}');
  Object.assign(state, saved);
} catch (e) {}

if (typeof state.wallpaper === 'number') state.wallpaper = 'wall-' + state.wallpaper;
if (!state.wallpaper) state.wallpaper = 'wall-1';
if (!state.iconSize) state.iconSize = 'normal';
function save() {
  try { localStorage.setItem('scheben_os_v19', JSON.stringify(state)); } catch (e) {}
}

const VPN_SERVERS = [
  { flag: '🇳🇱', city: 'Амстердам', country: 'Нидерланды', ping: 23 },
  { flag: '🇩🇪', city: 'Франкфурт', country: 'Германия', ping: 17 },
  { flag: '🇫🇮', city: 'Хельсинки', country: 'Финляндия', ping: 29 },
  { flag: '🇺🇸', city: 'Нью-Йорк', country: 'США', ping: 118 },
  { flag: '🇯🇵', city: 'Токио', country: 'Япония', ping: 182 }
];
let vpnInterval = null, vpnSince = null;

function renderVPN() {
  const on = state.vpnConnected || false;
  return `<div class="vpn-hero"><div class="vpn-orb ${on ? 'on' : ''}" id="vpn-orb"><button class="vpn-power" id="vpn-power">⏻</button></div><div class="vpn-state" id="vpn-state">${on ? 'Защищено' : 'Не защищено'}</div><div class="vpn-sub" id="vpn-sub">${on ? 'Трафик зашифрован' : 'Ваш IP виден'}</div></div>
  <div class="vpn-stats"><div class="stat"><b id="vpn-dl">${on ? '84' : '0'}</b><small>Мбит/с ↓</small></div><div class="stat"><b id="vpn-ul">${on ? '31' : '0'}</b><small>Мбит/с ↑</small></div><div class="stat"><b id="vpn-ping">${VPN_SERVERS[state.vpnServer].ping}</b><small>пинг</small></div></div>
  <div class="card"><div class="card-title">Сервер</div>${VPN_SERVERS.map((v, i) => `<button class="server-row ${i === state.vpnServer ? 'active' : ''}" onclick="selectServer(${i})"><span class="flag">${v.flag}</span><span class="server-info"><b>${v.city}</b><small>${v.country}</small></span><span class="server-ping">${v.ping} мс</span></button>`).join('')}</div>
  <div class="vpn-timer" id="vpn-timer">—</div>`;
}
function initVPN() { $('#vpn-power').onclick = toggleVPN; startVPNTicker(); refreshVPN(); addCleanup(() => clearInterval(vpnInterval)); }
function toggleVPN() { state.vpnConnected = !state.vpnConnected; if (state.vpnConnected) { vpnSince = Date.now(); toast('VPN подключён', '🛡️'); haptic(20); } else { vpnSince = null; toast('VPN отключён', '⚠️'); } save(); startVPNTicker(); refreshVPN(); }
function selectServer(i) { state.vpnServer = i; save(); openApp('vpn'); }
function startVPNTicker() { clearInterval(vpnInterval); updateVPNTicker(); updateVPNStats(); if (state.vpnConnected) vpnInterval = setInterval(() => { updateVPNTicker(); updateVPNStats(); }, 1000); }
function refreshVPN() { if (!$('#vpn-state')) return; const on = !!state.vpnConnected, s = VPN_SERVERS[state.vpnServer]; $('#vpn-state').textContent = on ? 'Защищено' : 'Не защищено'; $('#vpn-sub').textContent = on ? 'Трафик зашифрован · ' + s.city : 'Ваш IP виден провайдеру'; $('#vpn-orb').classList.toggle('on', on); $('#vpn-ping').textContent = s.ping; $$('.server-row').forEach((r, i) => r.classList.toggle('active', i === state.vpnServer)); updateVPNTicker(); updateVPNStats(); }
function updateVPNTicker() { const el = $('#vpn-timer'); if (!el) return; if (!state.vpnConnected || !vpnSince) { el.textContent = '—'; return; } const sec = Math.floor((Date.now() - vpnSince) / 1000); el.textContent = [Math.floor(sec / 3600), Math.floor(sec / 60) % 60, sec % 60].map(n => String(n).padStart(2, '0')).join(':'); }
function updateVPNStats() { if (!$('#vpn-dl')) return; if (state.vpnConnected) { $('#vpn-dl').textContent = rand(60, 95); $('#vpn-ul').textContent = rand(20, 45); } else { $('#vpn-dl').textContent = '0'; $('#vpn-ul').textContent = '0'; } }

function renderMusic() { const tr = player.track; return `<div class="music-app"><div class="music-art" id="music-art" style="background:linear-gradient(135deg,${tr.c1},${tr.c2})">${tr.icon}</div><div><div class="music-name" id="music-name">${tr.name}</div><div class="music-artist" id="music-artist">${tr.artist} · ${tr.bpm} BPM</div></div><div class="music-viz" id="music-viz"></div><div class="music-controls"><button onclick="player.prev()">⏮</button><button class="play-big" id="music-play-btn" onclick="player.toggle()">${player.isPlaying ? '⏸' : '▶'}</button><button onclick="player.next()">⏭</button></div><div class="music-volume-row"><span>🔊</span><input type="range" min="0" max="1" step="0.01" value="${state.volume}" oninput="setVolume(this.value)"></div><div class="music-list">${TRACKS.map((t, i) => `<button class="track-row ${i === player.currentTrack ? 'active' : ''}" onclick="player.select(${i})"><span class="t-ico">${t.icon}</span><span class="t-meta"><span class="t-name">${t.name}</span><span class="t-artist">${t.artist} · ${t.bpm}</span></span></button>`).join('')}</div></div>`; }
function initMusic() { getAE().resume(); player.updateUI(); if (player.isPlaying) player.vizLoop(); addCleanup(() => { cancelAnimationFrame(player.vizRaf); }); }
function setVolume(v) { const vol = Math.max(0, Math.min(1, parseFloat(v) || 0.6)); state.volume = vol; save(); if (AE) AE.setVolume(vol); }

function renderWeather() { return `<div class="p-h1">Погода</div><div class="card" style="text-align:center"><div id="weather-loader">Загрузка данных...</div><div id="weather-data"></div></div>`; }
async function initWeather() {
  const box = $('#weather-data'); if (!box) return;
  try { const res = await fetch('https://api.open-meteo.com/v1/forecast?latitude=55.75&longitude=37.61&current_weather=true'); const data = await res.json(); const w = data.current_weather; box.innerHTML = `<div class="weather-temp">${Math.round(w.temperature)}°C</div><div class="p-sub">Ветер: ${w.windspeed} км/ч</div>`; } catch (e) { box.innerHTML = '<div class="p-sub">Ошибка загрузки</div>'; }
  $('#weather-loader')?.remove();
}

function renderCurrency() { return `<div class="p-h1">Курсы валют</div><div class="card"><div id="currency-loader">Загрузка...</div><div id="currency-data"></div></div>`; }
async function initCurrency() {
  const box = $('#currency-data'); if (!box) return;
  try { const res = await fetch('https://open.er-api.com/v6/latest/USD'); const data = await res.json(); const rates = data.rates; box.innerHTML = ['EUR','GBP','CNY','JPY','RUB'].map(c => `<div class="crypto-item"><b>${c}</b><span>${rates[c]?.toFixed(4) || '—'}</span></div>`).join(''); } catch (e) { box.innerHTML = '<div class="p-sub">Ошибка загрузки</div>'; }
  $('#currency-loader')?.remove();
}

function renderTranslator() { return `<div class="p-h1">Переводчик</div><div class="card"><textarea id="trans-in" style="width:100%;height:80px;background:none;border:none;color:#fff;outline:none;resize:none" placeholder="Введите текст..."></textarea></div><button class="btn-soft" style="width:100%" onclick="doTranslate()">Перевести (RU → EN)</button><div class="card" id="trans-out" style="min-height:80px;display:flex;align-items:center">Результат...</div>`; }
async function doTranslate() { const inp = $('#trans-in'); if (!inp || !inp.value.trim()) return; const out = $('#trans-out'); if (out) out.textContent = 'Перевод...'; try { const res = await fetch(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(inp.value)}&langpair=ru|en`); const data = await res.json(); if (out) out.textContent = data.responseData.translatedText; } catch (e) { if (out) out.textContent = 'Ошибка перевода'; } }

function renderCrypto() { return `<div class="p-h1">Крипто</div><div class="card"><div id="crypto-loader">Загрузка...</div><div id="crypto-data"></div></div>`; }
async function initCrypto() {
  const box = $('#crypto-data'); if (!box) return;
  try { const res = await fetch('https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,solana&vs_currencies=usd&include_24hr_change=true'); const data = await res.json(); box.innerHTML = Object.keys(data).map(k => `<div class="crypto-item"><b>${k.toUpperCase()}</b><span>$${data[k].usd.toLocaleString()} <span class="${data[k].usd_24h_change >= 0 ? 'up' : 'down'}">${data[k].usd_24h_change?.toFixed(2)}%</span></span></div>`).join(''); } catch (e) { box.innerHTML = '<div class="p-sub">Ошибка загрузки</div>'; }
  $('#crypto-loader')?.remove();
}

function renderQR() { return `<div class="p-h1">QR-код</div><div class="card"><input id="qr-text" placeholder="Введите текст..." style="width:100%;background:none;border:none;color:#fff;outline:none" oninput="genQR()"></div><div class="qr-result" id="qr-result"><div class="p-sub">Введите текст для генерации</div></div>`; }
function genQR() { const text = $('#qr-text')?.value || ''; const res = $('#qr-result'); if (!res) return; if (!text) { res.innerHTML = '<div class="p-sub">Введите текст</div>'; return; } res.innerHTML = `<img src="https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(text)}" alt="QR">`; }

function renderEncrypt() { return `<div class="p-h1">Шифрование</div><div class="card"><textarea id="enc-input" style="width:100%;height:100px;background:none;border:none;color:#fff;outline:none" placeholder="Текст..."></textarea></div><div class="card"><input id="enc-key" placeholder="Ключ" style="width:100%;background:none;border:none;color:#fff;outline:none"></div><button class="btn-soft" style="width:100%" onclick="doEncrypt()">Зашифровать</button><div class="card" id="enc-result" style="min-height:60px;word-break:break-all">Результат...</div>`; }
async function doEncrypt() {
  const text = $('#enc-input')?.value || ''; const keyText = $('#enc-key')?.value || ''; const res = $('#enc-result'); if (!res) return;
  if (!text) { res.textContent = 'Введите текст'; return; }
  try { const enc = new TextEncoder(); const keyMaterial = await crypto.subtle.importKey('raw', enc.encode(keyText), { name: 'PBKDF2' }, false, ['deriveKey']); const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: enc.encode('salt'), iterations: 100000, hash: 'SHA-256' }, keyMaterial, { name: 'AES-GCM', length: 256 }, false, ['encrypt']); const iv = crypto.getRandomValues(new Uint8Array(12)); const encrypted = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(text)); const b64 = btoa(String.fromCharCode(...new Uint8Array(encrypted))); res.textContent = btoa(String.fromCharCode(...iv)) + ':' + b64; toast('Зашифровано', '🔒'); } catch (e) { res.textContent = 'Ошибка: ' + e.message; }
}

let cameraStream = null;
function renderCamera() { return `<div class="p-h1">Камера</div><div class="camera-app"><div class="camera-view"><video id="camera-video" autoplay playsinline muted></video></div><div class="camera-hint" id="camera-hint">Разреши доступ</div><button class="camera-shutter" onclick="takeSnap()"></button></div>`; }
function initCamera() { const v = $('#camera-video'); if (!v) return; navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false }).then(s => { cameraStream = s; v.srcObject = s; const h = $('#camera-hint'); if (h) h.textContent = 'Нажми для снимка'; }).catch(() => { const h = $('#camera-hint'); if (h) h.textContent = 'Нет доступа'; }); addCleanup(() => { if (cameraStream) { cameraStream.getTracks().forEach(t => t.stop()); cameraStream = null; } }); }
function takeSnap() { const v = $('#camera-video'); if (!v || !cameraStream) return; const c = document.createElement('canvas'); c.width = v.videoWidth || 320; c.height = v.videoHeight || 240; c.getContext('2d').drawImage(v, 0, 0); const data = c.toDataURL('image/jpeg', 0.7); state.photos.unshift({ data, time: Date.now() }); state.photos = state.photos.slice(0, 30); save(); toast('Снимок сохранён', '📸'); flashScreen(); }

function renderGallery() { if (!state.photos.length) return `<div class="p-h1">Галерея</div><div class="gallery-empty"><div class="big-emoji">📷</div><div>Пока пусто</div></div>`; return `<div class="p-h1">Галерея</div><div class="gallery-grid">${state.photos.map((p, i) => `<img class="gallery-photo" src="${p.data}" onclick="viewPhoto(${i})">`).join('')}</div>`; }
function viewPhoto(i) { const p = state.photos[i]; if (!p) return; const v = document.createElement('div'); v.className = 'photo-viewer'; v.innerHTML = `<div style="display:flex;justify-content:space-between"><button class="back-btn" onclick="this.closest('.photo-viewer').remove()">←</button><button class="back-btn" onclick="state.photos.splice(${i},1);save();openApp('gallery');this.closest('.photo-viewer').remove()">🗑</button></div><img src="${p.data}">`; $('#phone-screen').appendChild(v); }

function renderNotes() { return `<div class="p-h1">Заметки</div><textarea class="note-area" id="note-ta" placeholder="Пиши здесь...">${state.notes || ''}</textarea><button class="btn-soft" onclick="state.notes='';save();openApp('notes')">Очистить</button>`; }
function initNotes() { const ta = $('#note-ta'); if (ta) ta.addEventListener('input', () => { state.notes = ta.value; save(); }); }

function renderTodo() { const todos = state.todos || []; return `<div class="p-h1">Задачи</div><div class="todo-input-row"><input id="todo-input" placeholder="Новая задача..." onkeydown="if(event.key==='Enter')addTodo()"><button class="send-btn" onclick="addTodo()">+</button></div><div class="todo-list">${todos.length ? todos.map((t, i) => `<div class="todo-item ${t.done ? 'done' : ''}"><div class="todo-check" onclick="toggleTodo(${i})">${t.done ? '✓' : ''}</div><div class="todo-text">${esc(t.text)}</div><button class="todo-del" onclick="deleteTodo(${i})">✕</button></div>`).join('') : '<div class="todo-empty">Пока нет задач</div>'}</div>`; }
function initTodo() { const i = $('#todo-input'); if (i) i.focus(); }
function addTodo() { const i = $('#todo-input'); if (!i) return; const text = i.value.trim(); if (!text) return; state.todos.unshift({ text, done: false }); save(); openApp('todo'); }
function toggleTodo(i) { if (state.todos[i]) { state.todos[i].done = !state.todos[i].done; save(); openApp('todo'); } }
function deleteTodo(i) { state.todos.splice(i, 1); save(); openApp('todo'); }

let calcExpr = '';
function renderCalc() { const btns = ['C', '(', ')', '÷', '7', '8', '9', '×', '4', '5', '6', '-', '1', '2', '3', '+', '0', '.', '⌫', '=']; return `<div class="p-h1">Калькулятор</div><div class="calc-display" id="calc-display">${calcExpr || '0'}</div><div class="calc-grid">${btns.map(b => `<button class="${b === '=' ? 'eq' : ['÷', '×', '-', '+', '(', ')'].includes(b) ? 'op' : ''}" onclick="calcPress('${b}')">${b}</button>`).join('')}</div>`; }
function initCalc() { const d = $('#calc-display'); if (d) d.textContent = calcExpr || '0'; }
function calcPress(b) { if (b === 'C') calcExpr = ''; else if (b === '⌫') calcExpr = calcExpr.slice(0, -1); else if (b === '=') { const clean = calcExpr.replace(/×/g, '*').replace(/÷/g, '/').replace(/[^0-9+\-*/().%]/g, ''); try { const r = Function('"use strict";return(' + clean + ')')(); calcExpr = (typeof r === 'number' && isFinite(r)) ? String(+r.toFixed(10)) : 'Ошибка'; } catch (e) { calcExpr = 'Ошибка'; } } else calcExpr += b; const d = $('#calc-display'); if (d) d.textContent = calcExpr || '0'; }

let timerInterval = null, timerState = { running: false, elapsed: 0, mode: 'stopwatch', target: 0, laps: [], startAt: 0 };
function formatTimer(ms) { const total = Math.floor(ms / 1000); const h = Math.floor(total / 3600), m = Math.floor(total / 60) % 60, s = total % 60; const cs = Math.floor((ms % 1000) / 10); return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(cs).padStart(2, '0')}`; }
function renderTimer() { return `<div class="p-h1">Таймер</div><div class="timer-modes"><button class="${timerState.mode === 'stopwatch' ? 'active' : ''}" onclick="setTimerMode('stopwatch')">Секундомер</button><button class="${timerState.mode === 'pomo' ? 'active' : ''}" onclick="setTimerMode('pomo')">Помодоро</button></div><div class="timer-display" id="timer-display">${formatTimer(timerState.mode === 'stopwatch' ? timerState.elapsed : Math.max(0, timerState.target - timerState.elapsed))}</div><div class="timer-ctrl"><button onclick="resetTimer()">⟲</button><button class="t-start" onclick="toggleTimer()" id="timer-toggle">${timerState.running ? '⏸' : '▶'}</button><button onclick="addLap()">🏁</button></div><div class="laps" id="timer-laps">${timerState.laps.map((l, i) => `<div class="lap-row"><b>Круг ${timerState.laps.length - i}</b><span>${formatTimer(l)}</span></div>`).join('')}</div>`; }
function initTimer() { updateTimerDisplay(); addCleanup(() => clearInterval(timerInterval)); if (timerState.running) startTimerLoop(); }
function setTimerMode(mode) { stopTimerLoop(); timerState.mode = mode; timerState.elapsed = 0; timerState.running = false; timerState.target = mode === 'pomo' ? 25 * 60 * 1000 : 0; openApp('timer'); }
function toggleTimer() { if (timerState.running) stopTimerLoop(); else { timerState.running = true; timerState.startAt = Date.now() - timerState.elapsed; startTimerLoop(); } const b = $('#timer-toggle'); if (b) b.textContent = timerState.running ? '⏸' : '▶'; }
function startTimerLoop() { clearInterval(timerInterval); timerInterval = setInterval(() => { timerState.elapsed = Date.now() - timerState.startAt; if (timerState.mode !== 'stopwatch' && timerState.elapsed >= timerState.target) { stopTimerLoop(); toast('Время вышло!', '⏰'); } updateTimerDisplay(); }, 50); }
function stopTimerLoop() { clearInterval(timerInterval); timerState.running = false; const b = $('#timer-toggle'); if (b) b.textContent = '▶'; }
function resetTimer() { stopTimerLoop(); timerState.elapsed = 0; timerState.laps = []; openApp('timer'); }
function addLap() { if (timerState.mode === 'stopwatch' && timerState.elapsed > 0) { timerState.laps.unshift(timerState.elapsed); if (state.currentApp === 'timer') openApp('timer'); } }
function updateTimerDisplay() { const d = $('#timer-display'); if (!d) return; d.textContent = formatTimer(timerState.mode === 'stopwatch' ? timerState.elapsed : Math.max(0, timerState.target - timerState.elapsed)); }

function renderPassword() { return `<div class="p-h1">Пароли</div><div class="card"><input class="pass-out" id="pass-out" readonly value=""><div class="range-row"><span>Длина</span><input type="range" id="pass-len" min="8" max="32" value="16"><b id="pass-len-val">16</b></div><button class="btn-soft" style="width:100%;margin-top:12px" onclick="genPassword()">Сгенерировать</button><button class="btn-soft" style="width:100%;margin-top:8px" onclick="copyPassword()">📋 Скопировать</button></div>`; }
function initPassword() { const len = $('#pass-len'); if (len) len.oninput = () => { const v = $('#pass-len-val'); if (v) v.textContent = len.value; }; genPassword(); }
function genPassword() { const len = +($('#pass-len')?.value || 16); const chars = 'abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789!@#$%^&*'; const arr = new Uint32Array(len); crypto.getRandomValues(arr); let out = ''; for (let i = 0; i < len; i++) out += chars[arr[i] % chars.length]; const el = $('#pass-out'); if (el) el.value = out; }
function copyPassword() { const el = $('#pass-out'); if (el && el.value) navigator.clipboard.writeText(el.value).then(() => toast('Скопировано', '📋')); }

let terminalHistory = [];
function renderTerminal() { return `<div class="p-h1">Терминал</div><div class="terminal"><div class="terminal-output" id="term-output"><div class="term-line term-dim">Щебень Terminal v1.0. 'help'.</div>${terminalHistory.join('')}</div><div class="terminal-input-row"><span class="terminal-prompt">➜</span><input class="terminal-input" id="term-input" onkeydown="if(event.key==='Enter')termRun()"></div></div>`; }
function initTerminal() { const i = $('#term-input'); if (i) i.focus(); }
function termWrite(text, cls = '') { terminalHistory.push(`<div class="term-line ${cls}">${text}</div>`); if (terminalHistory.length > 100) terminalHistory.shift(); const o = $('#term-output'); if (o) { o.innerHTML += `<div class="term-line ${cls}">${text}</div>`; o.scrollTop = o.scrollHeight; } }
function termRun() { const i = $('#term-input'); if (!i) return; const cmd = i.value.trim(); i.value = ''; if (!cmd) return; termWrite(`<span class="term-cmd">➜</span> ${esc(cmd)}`); const [base, ...args] = cmd.toLowerCase().split(' '); switch (base) { case 'help': termWrite('help, clear, date, echo, weather, joke'); break; case 'clear': terminalHistory = []; const o = $('#term-output'); if (o) o.innerHTML = ''; break; case 'date': termWrite(new Date().toLocaleString('ru-RU')); break; case 'echo': termWrite(args.join(' ')); break; case 'weather': termWrite('Открой приложение «Погода»'); break; case 'joke': termWrite('Почему VPN не ходит в спортзал? Потому что качает трафик.'); break; default: termWrite(`команда не найдена: ${base}`, 'term-err'); } }

let flashlightOn = false;
function renderFlashlight() { return `<div class="flashlight ${flashlightOn ? 'on' : ''}" id="flashlight-view"><div class="fl-title">${flashlightOn ? 'ВКЛ' : 'ВЫКЛ'}</div><button class="fl-big-btn" onclick="toggleFlashlight()">${flashlightOn ? '💡' : '🔦'}</button></div>`; }
function initFlashlight() { addCleanup(() => { flashlightOn = false; }); }
function toggleFlashlight() { flashlightOn = !flashlightOn; openApp('flashlight'); }

let matrixRaf = 0;
function renderMatrix() { return `<div class="p-h1">Матрица</div><div class="matrix-app"><canvas id="matrix-canvas"></canvas><div class="matrix-hint">Wake up, Neo...</div></div>`; }
function initMatrix() { const c = $('#matrix-canvas'); if (!c) return; const rect = c.parentElement.getBoundingClientRect(); c.width = rect.width * 2; c.height = rect.height * 2; c.style.width = rect.width + 'px'; c.style.height = rect.height + 'px'; const ctx = c.getContext('2d'); const cols = Math.floor(c.width / 28); const ypos = Array(cols).fill(0); const chars = 'ЩЕБЕНЬVPN01アカサタナ'.split(''); const draw = () => { ctx.fillStyle = 'rgba(0,0,0,.06)'; ctx.fillRect(0, 0, c.width, c.height); ctx.font = '24px monospace'; ctx.fillStyle = '#00ff41'; for (let i = 0; i < ypos.length; i++) { ctx.fillText(pick(chars), i * 28, ypos[i] * 28); if (ypos[i] * 28 > c.height && Math.random() > 0.975) ypos[i] = 0; ypos[i]++; } matrixRaf = requestAnimationFrame(draw); }; draw(); addCleanup(() => cancelAnimationFrame(matrixRaf)); }

function renderSettings() {
  const used = (JSON.stringify(state).length / 1024).toFixed(1);
  return `<div class="p-h1">Настройки</div>
  <div class="card"><div class="card-title">Тариф</div><div style="display:flex;align-items:center;justify-content:space-between"><b style="color:#fff">${state.plan.toUpperCase()}</b><button class="btn-soft" onclick="document.getElementById('pricing').scrollIntoView({behavior:'smooth'});toggleFullscreen(false)">Сменить</button></div></div>
  <div class="card"><div class="card-title">Тема</div><div class="set-row">${['violet','pink','lime','ice','gold','mint','rose','sky','matrix','sunset','ocean','cyberpunk','crimson','amethyst','midnight','forest'].map(t => `<button class="${state.theme === t ? 'active' : ''}" onclick="setTheme('${t}')">${t}</button>`).join('')}</div></div>
  <div class="card"><div class="card-title">Шрифт</div><div class="set-row">${['inter','roboto','montserrat','mono','playfair','sofia','cinzel','poppins','nunito'].map(f => `<button class="${state.font === f ? 'active' : ''}" onclick="setFont('${f}')">${f}</button>`).join('')}</div></div>
  <div class="card"><div class="card-title">Размер иконок</div><div class="set-row">${['small','normal','large','xlarge'].map(s => `<button class="${state.iconSize === s ? 'active' : ''}" onclick="setIconSize('${s}')">${s}</button>`).join('')}</div></div>
  <div class="card"><div class="card-title">Радиус</div><div class="set-row">${['sharp','soft','round','pill'].map(r => `<button class="${state.radius === r ? 'active' : ''}" onclick="setRadius('${r}')">${r}</button>`).join('')}</div></div>
  <div class="card"><div class="card-title">Плотность</div><div class="set-row">${['compact','comfortable','spacious'].map(d => `<button class="${state.density === d ? 'active' : ''}" onclick="setDensity('${d}')">${d}</button>`).join('')}</div></div>
  <div class="card"><div class="card-title">Анимации</div><div class="set-row">${['on','off'].map(a => `<button class="${state.anim === a ? 'active' : ''}" onclick="setAnim('${a}')">${a}</button>`).join('')}</div></div>
  <div class="card"><div class="card-title">Обои</div><div class="wallpaper-grid">${WALLPAPERS.map(w => `<div class="wallpaper-thumb ${state.wallpaper === w.id ? 'active' : ''}" style="background:${w.preview}" onclick="setWallpaper('${w.id}')" title="${w.name}">${w.animated ? '<span class="wp-anim">✨</span>' : ''}<span class="wp-name">${w.name}</span></div>`).join('')}</div></div>
  <div class="card"><div class="card-title">Данные</div><div class="p-sub">Использовано: ${used} КБ</div><button class="btn-soft" style="width:100%;color:#ff9a9a" onclick="resetAll()">Сбросить всё</button></div>`;
}
function resetAll() { if (!confirm('Сбросить все настройки?')) return; localStorage.removeItem('scheben_os_v19'); location.reload(); }

const chatSub = new EventSource('https://ntfy.sh/scheben_os_global_chat_v1/sse');
let onlineMessages = [];
let onlineUsername = localStorage.getItem('scheben_user') || 'Гость_' + Math.floor(Math.random()*1000);
localStorage.setItem('scheben_user', onlineUsername);
chatSub.onmessage = (e) => {
  try {
    const data = JSON.parse(e.data);
    if (data.event === 'message') {
      const msg = JSON.parse(data.message);
      if (msg.user !== onlineUsername) {
        onlineMessages.push(msg);
        if (state.currentApp === 'online') {
          const thread = $('#online-thread');
          if (thread) { thread.innerHTML += renderOnlineMsg(msg); thread.scrollTop = thread.scrollHeight; }
        }
      }
    }
  } catch(err) {}
};
function renderOnlineMsg(m) {
  return `<div class="msg ${m.user === onlineUsername ? 'me' : 'them'}"><div class="bubble"><b style="font-size:9.5px;opacity:.7;display:block;margin-bottom:2px">${esc(m.user)}</b>${esc(m.text)}</div><div class="msg-time">${m.time}</div></div>`;
}
function renderOnline() {
  return `<div class="p-h1">Онлайн-чат</div>
  <div class="p-sub">Ты: <b id="online-me" style="color:var(--violet-neon)">${onlineUsername}</b> <button class="btn-soft" style="padding:4px 8px;font-size:10px;margin-left:8px" onclick="changeName()">Сменить</button></div>
  <div class="online-thread" id="online-thread">${onlineMessages.map(renderOnlineMsg).join('')}</div>
  <div class="chat-input-row"><input id="online-input" placeholder="Сообщение всем..." onkeydown="if(event.key==='Enter')sendOnline()"><button class="send-btn" onclick="sendOnline()">➤</button></div>
  <div class="p-sub" style="margin-top:8px;font-size:10.5px">💡 Отправь ссылку другу, чтобы он зашёл в этот же чат</div>`;
}
function initOnline() { const thread = $('#online-thread'); if (thread) thread.scrollTop = thread.scrollHeight; }
function changeName() { const n = prompt('Введите ваше имя:', onlineUsername); if (n && n.trim()) { onlineUsername = n.trim(); localStorage.setItem('scheben_user', onlineUsername); openApp('online'); } }
function sendOnline() {
  const i = $('#online-input');
  if (!i) return;
  const text = i.value.trim();
  if (!text) return;
  i.value = '';
  const m = { user: onlineUsername, text, time: nowTime() };
  onlineMessages.push(m);
  const thread = $('#online-thread');
  if (thread) { thread.innerHTML += renderOnlineMsg(m); thread.scrollTop = thread.scrollHeight; }
  fetch('https://ntfy.sh/scheben_os_global_chat_v1', { method: 'POST', body: JSON.stringify(m) }).catch(()=>{});
}

let mines = { grid: [], w: 10, h: 10, mines: 15, over: false };
function renderMines() { if (!mines.grid.length) initMines(); return `<div class="p-h1">Сапёр</div><div class="mines-hud"><span>💣 <b>${mines.mines}</b></span><span>${mines.over ? 'Игра окончена' : 'ЛКМ · ПКМ'}</span></div><div class="mines-board" id="mines-board">${renderMinesCells()}</div><button class="btn-soft" style="width:100%" onclick="initMines();openApp('mines')">Новая игра</button>`; }
function renderMinesCells() { return mines.grid.map((row, r) => row.map((c, col) => { if (c.revealed) { if (c.mine) return `<div class="mine-cell revealed mine">💥</div>`; return `<div class="mine-cell revealed ${c.adj > 0 ? 'n'+c.adj : ''}">${c.adj > 0 ? c.adj : ''}</div>`; } if (c.flagged) return `<div class="mine-cell flagged" oncontextmenu="flagMine(event,${r},${col})" onclick="revealMine(${r},${col})">🚩</div>`; return `<div class="mine-cell" oncontextmenu="flagMine(event,${r},${col})" onclick="revealMine(${r},${col})"></div>`; }).join('')).join(''); }
function initMines() { mines = { grid: [], w: 10, h: 10, mines: 15, over: false }; for (let r = 0; r < mines.h; r++) { const row = []; for (let c = 0; c < mines.w; c++) row.push({ mine: false, adj: 0, revealed: false, flagged: false }); mines.grid.push(row); } let placed = 0; while (placed < mines.mines) { const r = rand(0, mines.h-1), c = rand(0, mines.w-1); if (!mines.grid[r][c].mine) { mines.grid[r][c].mine = true; placed++; } } for (let r = 0; r < mines.h; r++) for (let c = 0; c < mines.w; c++) { let n = 0; for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) { if (dr === 0 && dc === 0) continue; const nr = r+dr, nc = c+dc; if (nr >= 0 && nr < mines.h && nc >= 0 && nc < mines.w && mines.grid[nr][nc].mine) n++; } mines.grid[r][c].adj = n; } }
function revealMine(r, c) { if (mines.over) return; const cell = mines.grid[r][c]; if (cell.revealed || cell.flagged) return; cell.revealed = true; if (cell.mine) { mines.over = true; mines.grid.forEach(row => row.forEach(cell => { if (cell.mine) cell.revealed = true; })); toast('Взорвался! 💥', '💣'); const board = $('#mines-board'); if (board) board.innerHTML = renderMinesCells(); return; } if (cell.adj === 0) { for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) { if (dr === 0 && dc === 0) continue; const nr = r+dr, nc = c+dc; if (nr >= 0 && nr < mines.h && nc >= 0 && nc < mines.w) revealMine(nr, nc); } } let unrevealed = 0; mines.grid.forEach(row => row.forEach(cell => { if (!cell.revealed && !cell.mine) unrevealed++; })); if (unrevealed === 0 && !mines.over) { mines.over = true; toast('Победа! 🏆', '💣'); } const board = $('#mines-board'); if (board) board.innerHTML = renderMinesCells(); }
function flagMine(e, r, c) { e.preventDefault(); if (mines.over) return; const cell = mines.grid[r][c]; if (cell.revealed) return; cell.flagged = !cell.flagged; const board = $('#mines-board'); if (board) board.innerHTML = renderMinesCells(); }

let puzzle = { tiles: [], moves: 0 };
function renderPuzzle() { if (!puzzle.tiles.length) initPuzzle(); return `<div class="p-h1">Пятнашки</div><div class="mines-hud"><span>Ходы: <b>${puzzle.moves}</b></span><span>${isPuzzleSolved() ? '🏆 Решено!' : 'Собери по порядку'}</span></div><div class="puzzle-board" id="puzzle-board">${renderPuzzleTiles()}</div><button class="btn-soft" style="width:100%" onclick="initPuzzle();openApp('puzzle')">Перемешать</button>`; }
function renderPuzzleTiles() { return puzzle.tiles.map((v, i) => { if (v === 0) return `<div class="puzzle-tile empty" data-i="${i}"></div>`; return `<div class="puzzle-tile" data-i="${i}" onclick="movePuzzleTile(${i})">${v}</div>`; }).join(''); }
function initPuzzle() { puzzle = { tiles: Array.from({length:16}, (_,i) => i), moves: 0 }; for (let i = 0; i < 100; i++) { const empty = puzzle.tiles.indexOf(0); const neighbors = getPuzzleNeighbors(empty); const pickIdx = pick(neighbors); [puzzle.tiles[empty], puzzle.tiles[pickIdx]] = [puzzle.tiles[pickIdx], puzzle.tiles[empty]]; } }
function getPuzzleNeighbors(i) { const r = Math.floor(i/4), c = i%4; const n = []; if (r > 0) n.push(i-4); if (r < 3) n.push(i+4); if (c > 0) n.push(i-1); if (c < 3) n.push(i+1); return n; }
function movePuzzleTile(i) { const empty = puzzle.tiles.indexOf(0); if (!getPuzzleNeighbors(empty).includes(i)) return; [puzzle.tiles[empty], puzzle.tiles[i]] = [puzzle.tiles[i], puzzle.tiles[empty]]; puzzle.moves++; const board = $('#puzzle-board'); if (board) board.innerHTML = renderPuzzleTiles(); }
function isPuzzleSolved() { return puzzle.tiles.every((v, i) => v === i); }

let memory = { cards: [], flipped: [], matched: [], moves: 0 };
const MEMORY_ICONS = ['🍎','🍌','🍇','🍓','🍒','🍑','🥝','🍍'];
function renderMemory() { if (!memory.cards.length) initMemory(); return `<div class="p-h1">Memory</div><div class="mines-hud"><span>Ходы: <b>${memory.moves}</b></span><span>Пары: ${memory.matched.length/2}/8</span></div><div class="memory-grid">${memory.cards.map((c, i) => `<div class="memory-card ${c.flipped || c.matched ? 'flipped' : ''} ${c.matched ? 'matched' : ''}" onclick="flipMemory(${i})">${c.flipped || c.matched ? c.icon : '?'}</div>`).join('')}</div><button class="btn-soft" style="width:100%" onclick="initMemory();openApp('memory')">Новая игра</button>`; }
function initMemory() { const icons = [...MEMORY_ICONS, ...MEMORY_ICONS].map(i => ({ icon: i, flipped: false, matched: false })); memory = { cards: icons.sort(() => Math.random() - 0.5), flipped: [], matched: [], moves: 0 }; }
function flipMemory(i) { const c = memory.cards[i]; if (c.flipped || c.matched || memory.flipped.length >= 2) return; c.flipped = true; memory.flipped.push(i); const grid = $('.memory-grid'); if (grid) grid.innerHTML = memory.cards.map((c, i) => `<div class="memory-card ${c.flipped || c.matched ? 'flipped' : ''} ${c.matched ? 'matched' : ''}" onclick="flipMemory(${i})">${c.flipped || c.matched ? c.icon : '?'}</div>`).join(''); if (memory.flipped.length === 2) { memory.moves++; const [a, b] = memory.flipped; if (memory.cards[a].icon === memory.cards[b].icon) { memory.cards[a].matched = memory.cards[b].matched = true; memory.matched.push(a, b); memory.flipped = []; if (memory.matched.length === 16) toast('Победа! 🏆', '🎴'); setTimeout(() => openApp('memory'), 400); } else { setTimeout(() => { memory.cards[a].flipped = memory.cards[b].flipped = false; memory.flipped = []; openApp('memory'); }, 800); } } }

let sudoku = { grid: [], initial: [], selected: null };
function renderSudoku() { if (!sudoku.grid.length) initSudoku(); return `<div class="p-h1">Судоку</div><div class="sudoku-grid">${sudoku.grid.map((row, r) => row.map((v, c) => { const isInit = sudoku.initial[r][c]; return `<div class="sudoku-cell ${isInit ? 'init' : ''} ${sudoku.selected && sudoku.selected.r === r && sudoku.selected.c === c ? 'sel' : ''}" onclick="selectSudoku(${r},${c})">${v || ''}</div>`; }).join('')).join('')}</div><div class="sudoku-num-pad">${[1,2,3,4,5,6,7,8,9].map(n => `<button onclick="sudokuInput(${n})">${n}</button>`).join('')}<button onclick="sudokuInput(0)">✕</button></div><button class="btn-soft" style="width:100%;margin-top:8px" onclick="sudokuCheck()">Проверить</button>`; }
function initSudoku() { const base = [[5,3,4,6,7,8,9,1,2],[6,7,2,1,9,5,3,4,8],[1,9,8,3,4,2,5,6,7],[8,5,9,7,6,1,4,2,3],[4,2,6,8,5,3,7,9,1],[7,1,3,9,2,4,8,5,6],[9,6,1,5,3,7,2,8,4],[2,8,7,4,1,9,6,3,5],[3,4,5,2,8,6,1,7,9]]; sudoku.initial = base.map(row => row.map(() => Math.random() < 0.35)); sudoku.grid = base.map((row, r) => row.map((v, c) => sudoku.initial[r][c] ? v : 0)); sudoku.selected = null; }
function selectSudoku(r, c) { if (sudoku.initial[r][c]) return; sudoku.selected = { r, c }; openApp('sudoku'); }
function sudokuInput(n) { if (!sudoku.selected) return; const { r, c } = sudoku.selected; sudoku.grid[r][c] = n; openApp('sudoku'); }
function sudokuCheck() { for (let r = 0; r < 9; r++) { const seen = new Set(); for (let c = 0; c < 9; c++) { const v = sudoku.grid[r][c]; if (!v) return toast('Заполни все клетки', '⚠️'); if (seen.has(v)) return toast('Ошибка в строке ' + (r+1), '❌'); seen.add(v); } } for (let c = 0; c < 9; c++) { const seen = new Set(); for (let r = 0; r < 9; r++) { const v = sudoku.grid[r][c]; if (seen.has(v)) return toast('Ошибка в столбце ' + (c+1), '❌'); seen.add(v); } } toast('Решено верно! 🏆', '🎉'); }

function renderPong() { return `<div class="p-h1">Понг</div><canvas id="pong-canvas" style="width:100%;aspect-ratio:1.5;background:#000;border-radius:16px;border:1px solid var(--border)"></canvas><div class="p-sub" style="text-align:center">Управляй мышью</div><button class="btn-soft" style="width:100%" onclick="initPong();openApp('pong')">Перезапустить</button>`; }
function initPong() { const c = $('#pong-canvas'); if (!c) return; const rect = c.getBoundingClientRect(); c.width = rect.width * 2; c.height = rect.width * 1.3; const ctx = c.getContext('2d'); const W = c.width, H = c.height; const paddle = { x: W/2 - 60, y: H - 40, w: 120, h: 16 }; const ball = { x: W/2, y: H/2, vx: 6, vy: 6, r: 12 }; let score = 0, raf = 0, over = false; const move = (e) => { const r = c.getBoundingClientRect(); const x = (e.touches ? e.touches[0].clientX : e.clientX) - r.left; paddle.x = Math.max(0, Math.min(W - paddle.w, (x / r.width) * W - paddle.w/2)); }; c.addEventListener('mousemove', move); c.addEventListener('touchmove', move, { passive: true }); const loop = () => { if (over) return; ctx.fillStyle = 'rgba(0,0,0,0.15)'; ctx.fillRect(0,0,W,H); ball.x += ball.vx; ball.y += ball.vy; if (ball.x < ball.r || ball.x > W - ball.r) ball.vx *= -1; if (ball.y < ball.r) ball.vy *= -1; if (ball.y > H - ball.r) { over = true; ctx.fillStyle = '#fff'; ctx.font = 'bold 50px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('Игра окончена', W/2, H/2); toast('Понг: ' + score, '🏓'); return; } if (ball.y + ball.r > paddle.y && ball.y - ball.r < paddle.y + paddle.h && ball.x > paddle.x && ball.x < paddle.x + paddle.w) { ball.vy = -Math.abs(ball.vy); score++; ball.vx *= 1.03; ball.vy *= 1.03; } ctx.fillStyle = '#22d3ee'; ctx.beginPath(); ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI*2); ctx.fill(); ctx.fillStyle = '#ec4899'; ctx.fillRect(paddle.x, paddle.y, paddle.w, paddle.h); ctx.fillStyle = '#fff'; ctx.font = 'bold 40px sans-serif'; ctx.textAlign = 'left'; ctx.fillText(score, 30, 55); raf = requestAnimationFrame(loop); }; loop(); addCleanup(() => cancelAnimationFrame(raf)); }

function renderBreakout() { return `<div class="p-h1">Breakout</div><canvas id="brk-canvas" style="width:100%;aspect-ratio:1;background:#000;border-radius:16px;border:1px solid var(--border)"></canvas><div class="p-sub" style="text-align:center">Разбей все блоки</div><button class="btn-soft" style="width:100%" onclick="initBreakout();openApp('breakout')">Перезапустить</button>`; }
function initBreakout() { const c = $('#brk-canvas'); if (!c) return; const rect = c.getBoundingClientRect(); c.width = rect.width * 2; c.height = rect.width * 2; const ctx = c.getContext('2d'); const W = c.width, H = c.height; const paddle = { x: W/2 - 60, y: H - 30, w: 120, h: 14 }; const ball = { x: W/2, y: H/2, vx: 5, vy: -5, r: 12 }; const bricks = []; for (let r = 0; r < 5; r++) for (let col = 0; col < 8; col++) { bricks.push({ x: col*W/8, y: r*40 + 30, w: W/8 - 2, h: 30, c: `hsl(${r*60}, 80%, 60%)`, alive: true }); } let score = 0, raf = 0, over = false; const move = (e) => { const r = c.getBoundingClientRect(); const x = (e.touches ? e.touches[0].clientX : e.clientX) - r.left; paddle.x = Math.max(0, Math.min(W - paddle.w, (x / r.width) * W - paddle.w/2)); }; c.addEventListener('mousemove', move); c.addEventListener('touchmove', move, { passive: true }); const loop = () => { if (over) return; ctx.fillStyle = 'rgba(0,0,0,0.15)'; ctx.fillRect(0,0,W,H); ball.x += ball.vx; ball.y += ball.vy; if (ball.x < ball.r || ball.x > W - ball.r) ball.vx *= -1; if (ball.y < ball.r) ball.vy *= -1; if (ball.y > H - ball.r) { over = true; ctx.fillStyle = '#fff'; ctx.font = 'bold 50px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('Конец: ' + score, W/2, H/2); return; } if (ball.y + ball.r > paddle.y && ball.x > paddle.x && ball.x < paddle.x + paddle.w) ball.vy = -Math.abs(ball.vy); bricks.forEach(b => { if (!b.alive) return; if (ball.x > b.x && ball.x < b.x + b.w && ball.y > b.y && ball.y < b.y + b.h) { b.alive = false; ball.vy *= -1; score += 10; } }); if (bricks.every(b => !b.alive) && !over) { over = true; toast('Победа!', '🎉'); } ctx.fillStyle = '#22d3ee'; ctx.beginPath(); ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI*2); ctx.fill(); ctx.fillStyle = '#ec4899'; ctx.fillRect(paddle.x, paddle.y, paddle.w, paddle.h); bricks.forEach(b => { if (b.alive) { ctx.fillStyle = b.c; ctx.fillRect(b.x, b.y, b.w, b.h); } }); ctx.fillStyle = '#fff'; ctx.font = 'bold 30px sans-serif'; ctx.textAlign = 'left'; ctx.fillText(score, 15, 30); raf = requestAnimationFrame(loop); }; loop(); addCleanup(() => cancelAnimationFrame(raf)); }

const TETROMINOES = [ { shape: [[1,1,1,1]], color: '#22d3ee' }, { shape: [[1,1],[1,1]], color: '#fbbf24' }, { shape: [[0,1,0],[1,1,1]], color: '#a78bfa' }, { shape: [[1,0,0],[1,1,1]], color: '#f43f5e' }, { shape: [[0,0,1],[1,1,1]], color: '#a3e635' }, { shape: [[1,1,0],[0,1,1]], color: '#fb923c' }, { shape: [[0,1,1],[1,1,0]], color: '#ec4899' } ];
function renderTetris() { return `<div class="p-h1">Тетрис</div><canvas id="tetris-canvas" style="width:100%;max-width:280px;aspect-ratio:1/2;background:#000;border-radius:16px;border:1px solid var(--border);display:block;margin:0 auto"></canvas><div class="p-sub" style="text-align:center">Стрелки / WASD</div>`; }
function initTetris() {
  const c = $('#tetris-canvas'); if (!c) return; c.width = 280; c.height = 560;
  const ctx = c.getContext('2d'); const COLS = 10, ROWS = 20, S = 28;
  const state = { grid: Array.from({length: ROWS}, () => Array(COLS).fill(null)), piece: null, px: 0, py: 0, score: 0, over: false };
  function spawn() { const t = pick(TETROMINOES); state.piece = t; state.px = Math.floor((COLS - t.shape[0].length) / 2); state.py = 0; if (state.grid[0].some(c => c)) { state.over = true; toast('Игра окончена', '🎮'); } }
  spawn();
  const draw = () => { ctx.fillStyle = '#000'; ctx.fillRect(0,0,280,560); for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { if (state.grid[r][c]) { ctx.fillStyle = state.grid[r][c]; ctx.fillRect(c*S, r*S, S-1, S-1); } } if (state.piece) { ctx.fillStyle = state.piece.color; state.piece.shape.forEach((row, r) => row.forEach((v, c) => { if (v) ctx.fillRect((state.px + c)*S, (state.py + r)*S, S-1, S-1); })); } ctx.fillStyle = '#fff'; ctx.font = 'bold 18px sans-serif'; ctx.fillText('Score: ' + state.score, 10, 24); };
  draw();
  const collide = () => state.piece.shape.some((row, r) => row.some((v, c) => { if (!v) return false; const nx = state.px + c, ny = state.py + r; if (nx < 0 || nx >= COLS || ny >= ROWS) return true; return state.grid[ny]?.[nx]; }));
  const merge = () => { state.piece.shape.forEach((row, r) => row.forEach((v, c) => { if (v) state.grid[state.py + r][state.px + c] = state.piece.color; })); for (let r = ROWS - 1; r >= 0; r--) { if (state.grid[r].every(c => c)) { state.grid.splice(r, 1); state.grid.unshift(Array(COLS).fill(null)); state.score += 100; r++; } } spawn(); };
  let timerId;
  const step = () => { if (state.over) return; state.py++; if (collide()) { state.py--; merge(); } draw(); timerId = setTimeout(step, 500); };
  timerId = setTimeout(step, 500);
  const onKey = (e) => { if (state.over) return; if (e.key === 'ArrowLeft' || e.key === 'a') { state.px--; if (collide()) state.px++; } if (e.key === 'ArrowRight' || e.key === 'd') { state.px++; if (collide()) state.px--; } if (e.key === 'ArrowDown' || e.key === 's') { state.py++; if (collide()) state.py--; } if (e.key === 'ArrowUp' || e.key === 'w') { const m = state.piece.shape[0].map((_, i) => state.piece.shape.map(r => r[i]).reverse()); const old = state.piece.shape; state.piece = { ...state.piece, shape: m }; if (collide()) state.piece.shape = old; } draw(); e.preventDefault(); };
  window.addEventListener('keydown', onKey);
  addCleanup(() => { clearTimeout(timerId); window.removeEventListener('keydown', onKey); });
}

const NAME_PARTS = { 'Киберпанк': { pre: ['Neo','Cyber','Net','Data','Byte','Ghost'], suf: ['Runner','Hacker','Wraith','Netrunner','Glitch','Punk'] }, 'Фэнтези': { pre: ['Ael','Thal','Mor','El','Arag','Lyr'], suf: ['ion','wyn','dor','iel','ath','or'] }, 'Футуризм': { pre: ['Nova','Stel','Vox','Aero','Zeit','Solar'], suf: ['prime','nova','flux','core','verse','axis'] }, 'Хакер': { pre: ['r00t','null','0x','root','sudo','bin'], suf: ['_h4x','_sys','_ghost','0x','_d3v','_null'] } };
function renderNameGen() { return `<div class="p-h1">Генератор ников</div><div class="p-sub">Выбери стиль</div><div class="set-row" style="margin-bottom:12px">${Object.keys(NAME_PARTS).map(s => `<button onclick="genName('${s}')">${s}</button>`).join('')}</div><div class="card" style="text-align:center;padding:36px"><div style="font-family:var(--f-d);font-size:28px;color:var(--violet-neon);font-weight:700" id="name-out">—</div></div><button class="btn-primary" style="width:100%;margin-top:12px" onclick="genName('Случайный')">🎲 Случайный</button>`; }
function genName(style) { const s = style === 'Случайный' ? pick(Object.keys(NAME_PARTS)) : style; const p = NAME_PARTS[s]; const el = $('#name-out'); if (el) el.textContent = pick(p.pre) + pick(p.suf); }

let choiceList = ['Пицца', 'Суши', 'Бургеры', 'Паста', 'Салат'];
function renderChoice() { return `<div class="p-h1">Случайный выбор</div><div class="card"><textarea id="choice-input" style="width:100%;height:120px;background:none;border:none;color:#fff;outline:none;resize:none;font-size:13px" placeholder="По одному на строку">${choiceList.join('\n')}</textarea></div><button class="btn-primary" style="width:100%;margin-top:12px" onclick="doChoice()">🎲 Выбрать</button><div class="card" style="text-align:center;padding:30px;margin-top:12px"><div style="font-family:var(--f-d);font-size:28px;color:var(--violet-neon);font-weight:700" id="choice-result">—</div></div>`; }
function doChoice() { const ta = $('#choice-input'); if (!ta) return; choiceList = ta.value.split('\n').filter(x => x.trim()); if (!choiceList.length) return; const r = $('#choice-result'); if (r) r.textContent = pick(choiceList); }

function renderDateCalc() { const today = new Date().toISOString().split('T')[0]; return `<div class="p-h1">Разница дат</div><div class="card"><label class="p-sub">От</label><input type="date" id="date-from" value="${today}" style="width:100%;background:rgba(0,0,0,0.3);border:1px solid var(--border);border-radius:8px;padding:10px;color:#fff;margin-top:6px"></div><div class="card"><label class="p-sub">До</label><input type="date" id="date-to" value="${today}" style="width:100%;background:rgba(0,0,0,0.3);border:1px solid var(--border);border-radius:8px;padding:10px;color:#fff;margin-top:6px"></div><button class="btn-soft" style="width:100%;margin-top:12px" onclick="calcDate()">Рассчитать</button><div class="card" style="text-align:center;padding:30px;margin-top:12px" id="date-result"><div class="p-sub">Нажми «Рассчитать»</div></div>`; }
function calcDate() { const f = new Date($('#date-from').value); const t = new Date($('#date-to').value); const diff = Math.round((t - f) / (1000*60*60*24)); const r = $('#date-result'); if (r) r.innerHTML = `<div style="font-family:var(--f-d);font-size:44px;color:var(--violet-neon);font-weight:700">${Math.abs(diff)}</div><div class="p-sub">${Math.abs(diff) === 1 ? 'день' : (Math.abs(diff) < 5 && Math.abs(diff) > 0) ? 'дня' : 'дней'}</div>`; }

const CONVERSIONS = { 'Км→Мили': v => v * 0.621371, 'Мили→Км': v => v / 0.621371, 'Кг→Фунты': v => v * 2.20462, 'Фунты→Кг': v => v / 2.20462, '°C→°F': v => v * 9/5 + 32, '°F→°C': v => (v - 32) * 5/9, 'М→Футы': v => v * 3.28084, 'Футы→М': v => v / 3.28084 };
let convCur = 'Км→Мили';
function renderConvert() { return `<div class="p-h1">Конвертер</div><div class="card"><input id="conv-val" type="number" placeholder="0" style="width:100%;background:none;border:none;color:#fff;outline:none;font-size:26px;font-family:var(--f-d);text-align:right" oninput="doConvert()"></div><div class="set-row" style="margin-top:12px">${Object.keys(CONVERSIONS).map(k => `<button onclick="convPick('${k}')" class="${convCur === k ? 'active' : ''}">${k}</button>`).join('')}</div><div class="card" style="text-align:center;padding:30px;margin-top:12px"><div style="font-family:var(--f-d);font-size:36px;color:var(--violet-neon);font-weight:700" id="conv-result">0</div></div>`; }
function convPick(k) { convCur = k; openApp('convert'); doConvert(); }
function doConvert() { const v = parseFloat($('#conv-val')?.value || 0); const r = $('#conv-result'); if (r) r.textContent = CONVERSIONS[convCur](v).toFixed(3); }

let breathTimer = null, breathRunning = false;
function renderBreath() { return `<div class="p-h1">Дыхание 4-7-8</div><div class="breath-circle" id="breath-circle"><div id="breath-label">Готов?</div></div><div class="p-sub" style="text-align:center">Вдох 4с · Задержка 7с · Выдох 8с</div><button class="btn-primary" style="width:100%;margin-top:20px" onclick="toggleBreath()" id="breath-btn">▶ Старт</button>`; }
function toggleBreath() { const circle = $('#breath-circle'), label = $('#breath-label'), btn = $('#breath-btn'); if (!circle) return; if (breathRunning) { clearInterval(breathTimer); breathRunning = false; circle.className = 'breath-circle'; label.textContent = 'Готов?'; btn.textContent = '▶ Старт'; return; } breathRunning = true; btn.textContent = '⏸ Стоп'; let phase = 'inhale', t = 0; const tick = () => { t++; if (phase === 'inhale' && t > 4) { phase = 'hold'; t = 1; } if (phase === 'hold' && t > 7) { phase = 'exhale'; t = 1; } if (phase === 'exhale' && t > 8) { phase = 'inhale'; t = 1; } circle.className = 'breath-circle ' + phase; label.textContent = phase === 'inhale' ? 'Вдох' : phase === 'hold' ? 'Держи' : 'Выдох'; }; tick(); breathTimer = setInterval(tick, 1000); addCleanup(() => { clearInterval(breathTimer); breathRunning = false; }); }

function renderCompass() { return `<div class="p-h1">Компас</div><div class="compass-wrap"><div class="compass-ring" id="compass-ring"><div class="compass-arrow">▲</div></div><div class="compass-deg" id="compass-deg">—</div></div><div class="p-sub" style="text-align:center" id="compass-hint">Запрос доступа к датчикам...</div>`; }
function initCompass() { const ring = $('#compass-ring'), hint = $('#compass-hint'); if (!ring) return; const handler = (e) => { let heading = e.webkitCompassHeading || (e.alpha != null ? 360 - e.alpha : null); if (heading == null) return; ring.style.transform = `rotate(${-heading}deg)`; const d = $('#compass-deg'); if (d) d.textContent = Math.round(heading) + '°'; if (hint) hint.textContent = 'Показывай на север'; }; if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') { DeviceOrientationEvent.requestPermission().then(s => { if (s === 'granted') window.addEventListener('deviceorientation', handler); else if (hint) hint.textContent = 'Нет доступа'; }).catch(() => { if (hint) hint.textContent = 'Компас недоступен'; }); } else { window.addEventListener('deviceorientation', handler); if (hint) hint.textContent = 'Компас работает на устройствах с датчиками'; } addCleanup(() => window.removeEventListener('deviceorientation', handler)); }

function renderQRScan() { return `<div class="p-h1">QR-сканер</div><div class="camera-app"><div class="camera-view"><video id="qr-video" autoplay playsinline muted></video></div><div class="p-sub" id="qr-hint" style="text-align:center">Наведи камеру на QR-код</div></div>`; }
function initQRScan() { const v = $('#qr-video'); if (!v) return; const hint = $('#qr-hint'); if (!('BarcodeDetector' in window)) { if (hint) hint.textContent = 'QR-сканер не поддерживается в этом браузере (только Chrome/Edge)'; return; } navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }).then(stream => { v.srcObject = stream; const detector = new BarcodeDetector({ formats: ['qr_code'] }); const scan = async () => { if (!v.srcObject) return; try { const codes = await detector.detect(v); if (codes.length > 0) { if (hint) hint.innerHTML = `✅ <b>${esc(codes[0].rawValue)}</b>`; toast('QR распознан', '✅'); v.srcObject.getTracks().forEach(t => t.stop()); return; } } catch(e) {} requestAnimationFrame(scan); }; scan(); }).catch(() => { if (hint) hint.textContent = 'Нет доступа к камере'; }); addCleanup(() => { if (v.srcObject) v.srcObject.getTracks().forEach(t => t.stop()); }); }

let audioNotes = [], audioRecorder = null, audioStream = null, audioChunks = [];
function renderAudioNotes() { return `<div class="p-h1">Аудио-заметки</div><div class="recorder-app"><div class="recorder-timer" id="audio-timer">0:00</div><button class="recorder-btn" id="audio-btn" onclick="toggleAudioRec()">🎙️</button><div class="recorder-list">${audioNotes.length ? audioNotes.map((n, i) => `<div class="recorder-item"><span class="rec-time">#${i+1}</span><audio controls src="${n.url}"></audio></div>`).join('') : '<div class="p-sub" style="text-align:center">Записей нет</div>'}</div></div>`; }
function initAudioNotes() { addCleanup(() => { if (audioStream) audioStream.getTracks().forEach(t => t.stop()); }); }
async function toggleAudioRec() { if (audioRecorder && audioRecorder.state === 'recording') { audioRecorder.stop(); if (audioStream) audioStream.getTracks().forEach(t => t.stop()); const btn = $('#audio-btn'); if (btn) btn.classList.remove('recording'); return; } try { audioStream = await navigator.mediaDevices.getUserMedia({ audio: true }); audioRecorder = new MediaRecorder(audioStream); audioChunks = []; audioRecorder.ondataavailable = e => audioChunks.push(e.data); audioRecorder.onstop = () => { const blob = new Blob(audioChunks, { type: 'audio/webm' }); audioNotes.unshift({ url: URL.createObjectURL(blob) }); openApp('audioNotes'); }; audioRecorder.start(); const btn = $('#audio-btn'); if (btn) btn.classList.add('recording'); let sec = 0; const timer = setInterval(() => { sec++; const t = $('#audio-timer'); if (t) t.textContent = Math.floor(sec/60) + ':' + String(sec%60).padStart(2,'0'); if (!audioRecorder || audioRecorder.state !== 'recording') clearInterval(timer); }, 1000); } catch (e) { toast('Нет микрофона', '⚠️'); } }

const APPS = {
  vpn: { name: 'VPN', icon: '🛡️', render: renderVPN, init: initVPN },
  music: { name: 'Музыка', icon: '🎵', render: renderMusic, init: initMusic },
  weather: { name: 'Погода', icon: '🌤️', render: renderWeather, init: initWeather },
  currency: { name: 'Валюты', icon: '💱', render: renderCurrency, init: initCurrency },
  translator: { name: 'Перевод', icon: '🌐', render: renderTranslator, init: () => {} },
  crypto: { name: 'Крипто', icon: '📈', render: renderCrypto, init: initCrypto },
  qr: { name: 'QR-код', icon: '🔳', render: renderQR, init: () => {} },
  qrScan: { name: 'QR-скан', icon: '📷', render: renderQRScan, init: initQRScan },
  encrypt: { name: 'Шифр', icon: '🔒', render: renderEncrypt, init: () => {} },
  camera: { name: 'Камера', icon: '📷', render: renderCamera, init: initCamera },
  gallery: { name: 'Галерея', icon: '🖼️', render: renderGallery, init: () => {} },
  notes: { name: 'Заметки', icon: '📝', render: renderNotes, init: initNotes },
  todo: { name: 'Задачи', icon: '✅', render: renderTodo, init: initTodo },
  calc: { name: 'Калькулятор', icon: '🧮', render: renderCalc, init: initCalc },
  timer: { name: 'Таймер', icon: '⏱️', render: renderTimer, init: initTimer },
  password: { name: 'Пароли', icon: '🔑', render: renderPassword, init: initPassword },
  terminal: { name: 'Терминал', icon: '💻', render: renderTerminal, init: initTerminal },
  flashlight: { name: 'Фонарик', icon: '🔦', render: renderFlashlight, init: initFlashlight },
  matrix: { name: 'Матрица', icon: '🟢', render: renderMatrix, init: initMatrix },
  settings: { name: 'Настройки', icon: '⚙️', render: renderSettings, init: () => {} },
  online: { name: 'Онлайн', icon: '🌐', render: renderOnline, init: initOnline },
  audioNotes: { name: 'Аудио', icon: '🎤', render: renderAudioNotes, init: initAudioNotes },
  mines: { name: 'Сапёр', icon: '💣', render: renderMines, init: () => {} },
  puzzle: { name: 'Пятнашки', icon: '🔢', render: renderPuzzle, init: () => {} },
  memory: { name: 'Memory', icon: '🎴', render: renderMemory, init: () => {} },
  sudoku: { name: 'Судоку', icon: '🎯', render: renderSudoku, init: () => {} },
  pong: { name: 'Понг', icon: '🏓', render: renderPong, init: initPong },
  breakout: { name: 'Breakout', icon: '🧱', render: renderBreakout, init: initBreakout },
  tetris: { name: 'Тетрис', icon: '🔲', render: renderTetris, init: initTetris },
  nameGen: { name: 'Ники', icon: '✨', render: renderNameGen, init: () => {} },
  choice: { name: 'Выбор', icon: '🎲', render: renderChoice, init: () => {} },
  dateCalc: { name: 'Даты', icon: '📅', render: renderDateCalc, init: () => {} },
  convert: { name: 'Конвертер', icon: '📏', render: renderConvert, init: () => {} },
  breath: { name: 'Дыхание', icon: '🧘', render: renderBreath, init: () => {} },
  compass: { name: 'Компас', icon: '🧭', render: renderCompass, init: initCompass }
};
const APP_ORDER = [
  'online', 'vpn', 'music', 'audioNotes', 'weather', 'currency', 'translator', 'crypto', 'qr', 'qrScan',
  'encrypt', 'camera', 'gallery', 'notes', 'todo', 'calc', 'timer', 'password', 'terminal',
  'mines', 'puzzle', 'memory', 'sudoku', 'pong', 'breakout', 'tetris',
  'nameGen', 'choice', 'dateCalc', 'convert', 'breath', 'compass',
  'flashlight', 'matrix', 'settings'
];
const DOCK = ['online', 'vpn', 'music', 'camera'];

function renderHome() {
  const pagesEl = $('#app-pages');
  const dotsEl = $('#page-dots');
  if (!pagesEl) return;
  const perPage = 16;
  const totalPages = Math.ceil(APP_ORDER.length / perPage);
  let html = '';
  for (let p = 0; p < totalPages; p++) {
    const pageApps = APP_ORDER.slice(p * perPage, (p + 1) * perPage);
    html += `<div class="app-page" data-page="${p}"><div class="app-grid">${pageApps.map(id => `<button class="app-icon" data-app-id="${id}" onclick="openApp('${id}')"><span class="box app-${id}">${APPS[id].icon}</span><span class="label">${APPS[id].name}</span></button>`).join('')}</div></div>`;
  }
  pagesEl.innerHTML = html;
  if (dotsEl) dotsEl.innerHTML = Array.from({length: totalPages}).map((_, i) => `<div class="page-dot ${i === 0 ? 'active' : ''}" data-page="${i}" onclick="goToPage(${i})"></div>`).join('');
  const dock = $('#phone-dock');
  if (dock) dock.innerHTML = DOCK.map(id => `<button class="app-icon" onclick="openApp('${id}')"><span class="box app-${id}">${APPS[id].icon}</span></button>`).join('');
  if (!pagesEl.dataset.listener) {
    pagesEl.addEventListener('scroll', () => {
      const page = Math.round(pagesEl.scrollLeft / pagesEl.clientWidth);
      document.querySelectorAll('.page-dot').forEach((d, i) => d.classList.toggle('active', i === page));
    }, { passive: true });
    pagesEl.dataset.listener = 'true';
  }
  setupDragDrop();
}

function goToPage(p) {
  const pagesEl = $('#app-pages');
  if (pagesEl) pagesEl.scrollTo({ left: p * pagesEl.clientWidth, behavior: 'smooth' });
}

let drag = null;
function setupDragDrop() {
  const pagesEl = $('#app-pages');
  if (!pagesEl || pagesEl.dataset.dragSetup) return;
  pagesEl.dataset.dragSetup = 'true';
  pagesEl.addEventListener('pointerdown', onDragDown);
}
function onDragDown(e) {
  const icon = e.target.closest('.app-icon');
  if (!icon || !icon.dataset.appId) return;
  const rect = icon.getBoundingClientRect();
  drag = { icon, appId: icon.dataset.appId, startX: e.clientX, startY: e.clientY, offsetX: e.clientX - rect.left, offsetY: e.clientY - rect.top, width: rect.width, height: rect.height, ghost: null, dropTarget: null, started: false, longTimer: setTimeout(() => beginDragVisual(), 350) };
  document.addEventListener('pointermove', onDragMove, { passive: false });
  document.addEventListener('pointerup', onDragUp);
  document.addEventListener('pointercancel', onDragUp);
}
function beginDragVisual() {
  if (!drag || drag.started) return;
  drag.started = true;
  const g = drag.icon.cloneNode(true);
  g.classList.add('app-ghost');
  g.style.width = drag.width + 'px';
  g.style.height = drag.height + 'px';
  g.style.left = (drag.startX - drag.offsetX) + 'px';
  g.style.top = (drag.startY - drag.offsetY) + 'px';
  document.body.appendChild(g);
  drag.ghost = g;
  drag.icon.classList.add('dragging');
  if (navigator.vibrate) navigator.vibrate(18);
}
function onDragMove(e) {
  if (!drag) return;
  const dx = e.clientX - drag.startX;
  const dy = e.clientY - drag.startY;
  if (!drag.started) {
    if (Math.hypot(dx, dy) > 10) { clearTimeout(drag.longTimer); cleanupDrag(); }
    return;
  }
  e.preventDefault();
  if (drag.ghost) { drag.ghost.style.left = (e.clientX - drag.offsetX) + 'px'; drag.ghost.style.top = (e.clientY - drag.offsetY) + 'px'; }
  const el = document.elementFromPoint(e.clientX, e.clientY);
  const target = el?.closest('.app-icon');
  document.querySelectorAll('.app-icon.drag-over').forEach(n => n.classList.remove('drag-over'));
  if (target && target !== drag.icon && target.dataset.appId) { target.classList.add('drag-over'); drag.dropTarget = target; }
  else drag.dropTarget = null;
  const pagesEl = $('#app-pages');
  if (pagesEl) { const r = pagesEl.getBoundingClientRect(); const edge = 40; if (e.clientX < r.left + edge) pagesEl.scrollLeft -= 8; else if (e.clientX > r.right - edge) pagesEl.scrollLeft += 8; }
}
function onDragUp() {
  if (!drag) return;
  if (drag.started && drag.dropTarget && drag.dropTarget.dataset.appId) {
    const from = APP_ORDER.indexOf(drag.appId);
    const to = APP_ORDER.indexOf(drag.dropTarget.dataset.appId);
    if (from !== -1 && to !== -1 && from !== to) {
      APP_ORDER.splice(from, 1);
      APP_ORDER.splice(to, 0, drag.appId);
      save();
      renderHome();
      toast('Переставлено', '✋');
    }
  }
  cleanupDrag();
}
function cleanupDrag() {
  if (drag?.longTimer) clearTimeout(drag.longTimer);
  if (drag?.ghost) drag.ghost.remove();
  if (drag?.icon) drag.icon.classList.remove('dragging');
  document.querySelectorAll('.app-icon.drag-over').forEach(n => n.classList.remove('drag-over'));
  document.removeEventListener('pointermove', onDragMove);
  document.removeEventListener('pointerup', onDragUp);
  document.removeEventListener('pointercancel', onDragUp);
  drag = null;
}

function setIconSize(s) { state.iconSize = s; save(); applyTheme(); if (state.currentApp === 'settings') openApp('settings'); }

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


/* ===== SCHEBEN SELF-BOOT (auto) ===== */
(function () {
  function schebenBoot() {
    try { if (typeof renderHome === "function") renderHome(); }
    catch (e) { console.error("[scheben] renderHome error:", e); }
    try { if (typeof updateSettingsUI === "function") updateSettingsUI(); }
    catch (e) {}
    try { if (typeof applyTheme === "function") applyTheme(); }
    catch (e) {}
    try {
      var el = document.getElementById("app-pages");
      if (el && !el.children.length) {
        console.warn(
          "[scheben] #app-pages is empty. Проверь: 1) в index.html есть <div id=\"app-pages\"></div>; " +
          "2) в Network все скрипты загружены; 3) в Console нет других ошибок выше."
        );
      }
    } catch (e) {}
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", schebenBoot);
  } else {
    schebenBoot();
  }
})();
