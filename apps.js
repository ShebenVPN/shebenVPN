/* ============ APPS ============ */
function renderVPN() { const on = state.vpnConnected || false; return `<div class="vpn-hero"><div class="vpn-orb ${on ? 'on' : ''}" id="vpn-orb"><button class="vpn-power" id="vpn-power">⏻</button></div><div class="vpn-state" id="vpn-state">${on ? 'Защищено' : 'Не защищено'}</div><div class="vpn-sub" id="vpn-sub">${on ? 'Трафик зашифрован' : 'Ваш IP виден'}</div></div><div class="vpn-stats"><div class="stat"><b id="vpn-dl">${on ? '84' : '0'}</b><small>Мбит/с ↓</small></div><div class="stat"><b id="vpn-ul">${on ? '31' : '0'}</b><small>Мбит/с ↑</small></div><div class="stat"><b id="vpn-ping">${VPN_SERVERS[state.vpnServer].ping}</b><small>пинг</small></div></div><div class="card"><div class="card-title">Сервер</div>${VPN_SERVERS.map((v, i) => `<button class="server-row ${i === state.vpnServer ? 'active' : ''}" onclick="selectServer(${i})"><span class="flag">${v.flag}</span><span class="server-info"><b>${v.city}</b><small>${v.country}</small></span><span class="server-ping">${v.ping} мс</span></button>`).join('')}</div><div class="vpn-timer" id="vpn-timer">—</div>`; }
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

const VPN_SERVERS = [
  { flag: '🇳🇱', city: 'Амстердам', country: 'Нидерланды', ping: 23 },
  { flag: '🇩🇪', city: 'Франкфурт', country: 'Германия', ping: 17 },
  { flag: '🇫🇮', city: 'Хельсинки', country: 'Финляндия', ping: 29 },
  { flag: '🇺🇸', city: 'Нью-Йорк', country: 'США', ping: 118 },
  { flag: '🇯🇵', city: 'Токио', country: 'Япония', ping: 182 }
];
let vpnInterval = null, vpnSince = null;

function renderWeather() {
  return `<div class="p-h1">Погода</div><div class="card" style="text-align:center"><div id="weather-loader">Загрузка данных...</div><div id="weather-data"></div></div>`;
}
async function initWeather() {
  const box = $('#weather-data'); if (!box) return;
  try {
    const res = await fetch('https://api.open-meteo.com/v1/forecast?latitude=55.75&longitude=37.61&current_weather=true');
    const data = await res.json();
    const w = data.current_weather;
    box.innerHTML = `<div class="weather-temp">${Math.round(w.temperature)}°C</div><div class="p-sub">Ветер: ${w.windspeed} км/ч</div><div class="p-sub">Код погоды: ${w.weathercode}</div>`;
  } catch (e) { box.innerHTML = '<div class="p-sub">Ошибка загрузки</div>'; }
  $('#weather-loader')?.remove();
}

function renderCurrency() {
  return `<div class="p-h1">Курсы валют</div><div class="card"><div id="currency-loader">Загрузка...</div><div id="currency-data"></div></div>`;
}
async function initCurrency() {
  const box = $('#currency-data'); if (!box) return;
  try {
    const res = await fetch('https://open.er-api.com/v6/latest/USD');
    const data = await res.json();
    const rates = data.rates;
    box.innerHTML = ['EUR','GBP','CNY','JPY','RUB'].map(c => `<div class="crypto-item"><b>${c}</b><span>${rates[c]?.toFixed(4) || '—'}</span></div>`).join('');
  } catch (e) { box.innerHTML = '<div class="p-sub">Ошибка загрузки</div>'; }
  $('#currency-loader')?.remove();
}

function renderTranslator() {
  return `<div class="p-h1">Переводчик</div><div class="card"><textarea id="trans-in" style="width:100%;height:80px;background:none;border:none;color:#fff;outline:none;resize:none" placeholder="Введите текст..."></textarea></div><button class="btn-soft" style="width:100%" onclick="doTranslate()">Перевести (RU → EN)</button><div class="card" id="trans-out" style="min-height:80px;display:flex;align-items:center">Результат...</div>`;
}
async function doTranslate() {
  const inp = $('#trans-in'); if (!inp || !inp.value.trim()) return;
  const out = $('#trans-out'); if (out) out.textContent = 'Перевод...';
  try {
    const res = await fetch(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(inp.value)}&langpair=ru|en`);
    const data = await res.json();
    if (out) out.textContent = data.responseData.translatedText;
  } catch (e) { if (out) out.textContent = 'Ошибка перевода'; }
}

function renderCrypto() {
  return `<div class="p-h1">Крипто</div><div class="card"><div id="crypto-loader">Загрузка...</div><div id="crypto-data"></div></div>`;
}
async function initCrypto() {
  const box = $('#crypto-data'); if (!box) return;
  try {
    const res = await fetch('https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,solana&vs_currencies=usd&include_24hr_change=true');
    const data = await res.json();
    box.innerHTML = Object.keys(data).map(k => `<div class="crypto-item"><b>${k.toUpperCase()}</b><span>$${data[k].usd.toLocaleString()} <span class="${data[k].usd_24h_change >= 0 ? 'up' : 'down'}">${data[k].usd_24h_change?.toFixed(2)}%</span></span></div>`).join('');
  } catch (e) { box.innerHTML = '<div class="p-sub">Ошибка загрузки (лимит API)</div>'; }
  $('#crypto-loader')?.remove();
}

function renderQR() {
  return `<div class="p-h1">QR-код</div><div class="card"><input id="qr-text" placeholder="Введите текст или ссылку..." style="width:100%;background:none;border:none;color:#fff;outline:none" oninput="genQR()"></div><div class="qr-result" id="qr-result"><div class="p-sub">Введите текст для генерации</div></div>`;
}
function genQR() {
  const text = $('#qr-text')?.value || '';
  const res = $('#qr-result');
  if (!res) return;
  if (!text) { res.innerHTML = '<div class="p-sub">Введите текст</div>'; return; }
  res.innerHTML = `<img src="https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(text)}" alt="QR">`;
}

function renderEncrypt() {
  return `<div class="p-h1">Шифрование</div><div class="card"><textarea id="enc-input" style="width:100%;height:100px;background:none;border:none;color:#fff;outline:none" placeholder="Текст для шифрования..."></textarea></div><div class="card"><input id="enc-key" placeholder="Ключ" style="width:100%;background:none;border:none;color:#fff;outline:none"></div><button class="btn-soft" style="width:100%" onclick="doEncrypt()">Зашифровать (AES-GCM)</button><div class="card" id="enc-result" style="min-height:60px;word-break:break-all">Результат...</div>`;
}
async function doEncrypt() {
  const text = $('#enc-input')?.value || '';
  const keyText = $('#enc-key')?.value || '';
  const res = $('#enc-result'); if (!res) return;
  if (!text) { res.textContent = 'Введите текст'; return; }
  try {
    const enc = new TextEncoder();
    const keyMaterial = await crypto.subtle.importKey('raw', enc.encode(keyText), { name: 'PBKDF2' }, false, ['deriveKey']);
    const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: enc.encode('salt'), iterations: 100000, hash: 'SHA-256' }, keyMaterial, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const encrypted = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(text));
    const b64 = btoa(String.fromCharCode(...new Uint8Array(encrypted)));
    res.textContent = btoa(String.fromCharCode(...iv)) + ':' + b64;
    toast('Зашифровано', '🔒');
  } catch (e) { res.textContent = 'Ошибка: ' + e.message; }
}

function renderCamera() { return `<div class="p-h1">Камера</div><div class="camera-app"><div class="camera-view"><video id="camera-video" autoplay playsinline muted></video></div><div class="camera-hint" id="camera-hint">Разреши доступ</div><button class="camera-shutter" onclick="takeSnap()"></button></div>`; }
function initCamera() {
  const v = $('#camera-video'); if (!v) return;
  navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false }).then(s => { cameraStream = s; v.srcObject = s; const h = $('#camera-hint'); if (h) h.textContent = 'Нажми для снимка'; }).catch(() => { const h = $('#camera-hint'); if (h) h.textContent = 'Нет доступа'; });
  addCleanup(() => { if (cameraStream) { cameraStream.getTracks().forEach(t => t.stop()); cameraStream = null; } });
}
function takeSnap() { const v = $('#camera-video'); if (!v || !cameraStream) return; const c = document.createElement('canvas'); c.width = v.videoWidth || 320; c.height = v.videoHeight || 240; c.getContext('2d').drawImage(v, 0, 0); const data = c.toDataURL('image/jpeg', 0.7); state.photos.unshift({ data, time: Date.now() }); state.photos = state.photos.slice(0, 30); save(); toast('Снимок сохранён', '📸'); flashScreen(); }
let cameraStream = null;

function renderGallery() { if (!state.photos.length) return `<div class="p-h1">Галерея</div><div class="gallery-empty"><div class="big-emoji">📷</div><div>Пока пусто</div></div>`; return `<div class="p-h1">Галерея</div><div class="gallery-grid">${state.photos.map((p, i) => `<img class="gallery-photo" src="${p.data}" onclick="viewPhoto(${i})">`).join('')}</div>`; }
function viewPhoto(i) { const p = state.photos[i]; if (!p) return; const v = document.createElement('div'); v.className = 'photo-viewer'; v.innerHTML = `<div style="display:flex;justify-content:space-between"><button class="back-btn" onclick="this.closest('.photo-viewer').remove()">←</button><button class="back-btn" onclick="state.photos.splice(${i},1);save();openApp('gallery');this.closest('.photo-viewer').remove()">🗑</button></div><img src="${p.data}">`; $('#phone-screen').appendChild(v); }

function renderNotes() { return `<div class="p-h1">Заметки</div><textarea class="note-area" id="note-ta" placeholder="Пиши здесь...">${state.notes || ''}</textarea><button class="btn-soft" onclick="state.notes='';save();openApp('notes')">Очистить</button>`; }
function initNotes() { const ta = $('#note-ta'); if (ta) ta.addEventListener('input', () => { state.notes = ta.value; save(); }); }

function renderTodo() { const todos = state.todos || []; return `<div class="p-h1">Задачи</div><div class="todo-input-row"><input id="todo-input" placeholder="Новая задача..." onkeydown="if(event.key==='Enter')addTodo()"><button class="send-btn" onclick="addTodo()">+</button></div><div class="todo-list">${todos.length ? todos.map((t, i) => `<div class="todo-item ${t.done ? 'done' : ''}"><div class="todo-check" onclick="toggleTodo(${i})">${t.done ? '✓' : ''}</div><div class="todo-text">${esc(t.text)}</div><button class="todo-del" onclick="deleteTodo(${i})">✕</button></div>`).join('') : '<div class="todo-empty">Пока нет задач</div>'}</div>`; }
function initTodo() { const i = $('#todo-input'); if (i) i.focus(); }
function addTodo() { const i = $('#todo-input'); if (!i) return; const text = i.value.trim(); if (!text) return; state.todos.unshift({ text, done: false }); save(); openApp('todo'); }
function toggleTodo(i) { if (state.todos[i]) { state.todos[i].done = !state.todos[i].done; save(); openApp('todo'); } }
function deleteTodo(i) { state.todos.splice(i, 1); save(); openApp('todo'); }

function renderCalc() { const btns = ['C', '(', ')', '÷', '7', '8', '9', '×', '4', '5', '6', '-', '1', '2', '3', '+', '0', '.', '⌫', '=']; return `<div class="p-h1">Калькулятор</div><div class="calc-display" id="calc-display">${calcExpr || '0'}</div><div class="calc-grid">${btns.map(b => `<button class="${b === '=' ? 'eq' : ['÷', '×', '-', '+', '(', ')'].includes(b) ? 'op' : ''}" onclick="calcPress('${b}')">${b}</button>`).join('')}</div>`; }
function initCalc() { const d = $('#calc-display'); if (d) d.textContent = calcExpr || '0'; }
let calcExpr = '';
function calcPress(b) { if (b === 'C') calcExpr = ''; else if (b === '⌫') calcExpr = calcExpr.slice(0, -1); else if (b === '=') { const clean = calcExpr.replace(/×/g, '*').replace(/÷/g, '/').replace(/[^0-9+\-*/().%]/g, ''); try { const r = Function('"use strict";return(' + clean + ')')(); calcExpr = (typeof r === 'number' && isFinite(r)) ? String(+r.toFixed(10)) : 'Ошибка'; } catch (e) { calcExpr = 'Ошибка'; } } else calcExpr += b; const d = $('#calc-display'); if (d) d.textContent = calcExpr || '0'; }

function renderTimer() { return `<div class="p-h1">Таймер</div><div class="timer-modes"><button class="${timerState.mode === 'stopwatch' ? 'active' : ''}" onclick="setTimerMode('stopwatch')">Секундомер</button><button class="${timerState.mode === 'pomo' ? 'active' : ''}" onclick="setTimerMode('pomo')">Помодоро</button></div><div class="timer-display" id="timer-display">${formatTimer(timerState.mode === 'stopwatch' ? timerState.elapsed : Math.max(0, timerState.target - timerState.elapsed))}</div><div class="timer-ctrl"><button onclick="resetTimer()">⟲</button><button class="t-start" onclick="toggleTimer()" id="timer-toggle">${timerState.running ? '⏸' : '▶'}</button><button onclick="addLap()">🏁</button></div><div class="laps" id="timer-laps">${timerState.laps.map((l, i) => `<div class="lap-row"><b>Круг ${timerState.laps.length - i}</b><span>${formatTimer(l)}</span></div>`).join('')}</div>`; }
let timerInterval = null, timerState = { running: false, elapsed: 0, mode: 'stopwatch', target: 0, laps: [], startAt: 0 };
function initTimer() { updateTimerDisplay(); addCleanup(() => clearInterval(timerInterval)); if (timerState.running) startTimerLoop(); }
function formatTimer(ms) { const total = Math.floor(ms / 1000); const h = Math.floor(total / 3600), m = Math.floor(total / 60) % 60, s = total % 60; const cs = Math.floor((ms % 1000) / 10); return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(cs).padStart(2, '0')}`; }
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

function renderTerminal() { return `<div class="p-h1">Терминал</div><div class="terminal"><div class="terminal-output" id="term-output"><div class="term-line term-dim">Щебень Terminal v1.0. 'help'.</div>${terminalHistory.join('')}</div><div class="terminal-input-row"><span class="terminal-prompt">➜</span><input class="terminal-input" id="term-input" onkeydown="if(event.key==='Enter')termRun()"></div></div>`; }
let terminalHistory = [];
function initTerminal() { const i = $('#term-input'); if (i) i.focus(); }
function termWrite(text, cls = '') { terminalHistory.push(`<div class="term-line ${cls}">${text}</div>`); if (terminalHistory.length > 100) terminalHistory.shift(); const o = $('#term-output'); if (o) { o.innerHTML += `<div class="term-line ${cls}">${text}</div>`; o.scrollTop = o.scrollHeight; } }
function termRun() { const i = $('#term-input'); if (!i) return; const cmd = i.value.trim(); i.value = ''; if (!cmd) return; termWrite(`<span class="term-cmd">➜</span> ${esc(cmd)}`); const [base, ...args] = cmd.toLowerCase().split(' '); switch (base) { case 'help': termWrite('help, clear, date, echo, weather, joke'); break; case 'clear': terminalHistory = []; const o = $('#term-output'); if (o) o.innerHTML = ''; break; case 'date': termWrite(new Date().toLocaleString('ru-RU')); break; case 'echo': termWrite(args.join(' ')); break; case 'weather': termWrite('Открой приложение «Погода»'); break; case 'joke': termWrite('Почему VPN не ходит в спортзал? Потому что качает трафик.'); break; default: termWrite(`команда не найдена: ${base}`, 'term-err'); } }

function renderFlashlight() { return `<div class="flashlight ${flashlightOn ? 'on' : ''}" id="flashlight-view"><div class="fl-title">${flashlightOn ? 'ВКЛ' : 'ВЫКЛ'}</div><button class="fl-big-btn" onclick="toggleFlashlight()">${flashlightOn ? '💡' : '🔦'}</button></div>`; }
let flashlightOn = false;
function initFlashlight() { addCleanup(() => { flashlightOn = false; }); }
function toggleFlashlight() { flashlightOn = !flashlightOn; openApp('flashlight'); }

function renderMatrix() { return `<div class="p-h1">Матрица</div><div class="matrix-app"><canvas id="matrix-canvas"></canvas><div class="matrix-hint">Wake up, Neo...</div></div>`; }
let matrixRaf = 0;
function initMatrix() { const c = $('#matrix-canvas'); if (!c) return; const rect = c.parentElement.getBoundingClientRect(); c.width = rect.width * 2; c.height = rect.height * 2; c.style.width = rect.width + 'px'; c.style.height = rect.height + 'px'; const ctx = c.getContext('2d'); const cols = Math.floor(c.width / 28); const ypos = Array(cols).fill(0); const chars = 'ЩЕБЕНЬVPN01アカサタナ'.split(''); const draw = () => { ctx.fillStyle = 'rgba(0,0,0,.06)'; ctx.fillRect(0, 0, c.width, c.height); ctx.font = '24px monospace'; ctx.fillStyle = '#00ff41'; for (let i = 0; i < ypos.length; i++) { ctx.fillText(pick(chars), i * 28, ypos[i] * 28); if (ypos[i] * 28 > c.height && Math.random() > 0.975) ypos[i] = 0; ypos[i]++; } matrixRaf = requestAnimationFrame(draw); }; draw(); addCleanup(() => cancelAnimationFrame(matrixRaf)); }

function renderSettings() { const used = (JSON.stringify(state).length / 1024).toFixed(1); return `<div class="p-h1">Настройки</div><div class="card"><div class="card-title">Тариф</div><div style="display:flex;align-items:center;justify-content:space-between"><b style="color:#fff">${state.plan.toUpperCase()}</b><button class="btn-soft" onclick="document.getElementById('pricing').scrollIntoView({behavior:'smooth'});toggleFullscreen(false)">Сменить</button></div></div><div class="card"><div class="card-title">Тема</div><div class="set-row">${['violet','pink','lime','ice','gold','mint','rose','sky'].map(t => `<button class="${state.theme === t ? 'active' : ''}" onclick="setTheme('${t}')">${t}</button>`).join('')}</div></div><div class="card"><div class="card-title">Шрифт</div><div class="set-row">${['inter','roboto','montserrat','mono'].map(f => `<button class="${state.font === f ? 'active' : ''}" onclick="setFont('${f}')">${f}</button>`).join('')}</div></div><div class="card"><div class="card-title">Радиус</div><div class="set-row">${['sharp','soft','round','pill'].map(r => `<button class="${state.radius === r ? 'active' : ''}" onclick="setRadius('${r}')">${r}</button>`).join('')}</div></div><div class="card"><div class="card-title">Данные</div><div class="p-sub">Использовано: ${used} КБ</div><button class="btn-soft" style="width:100%;color:#ff9a9a" onclick="resetAll()">Сбросить всё</button></div>`; }
function resetAll() { if (!confirm('Сбросить все настройки?')) return; localStorage.removeItem('scheben_os_v17'); location.reload(); }

/* ============ APPS LIST ============ */
const APPS = {
  vpn: { name: 'VPN', icon: '🛡️', render: renderVPN, init: initVPN },
  music: { name: 'Музыка', icon: '🎵', render: renderMusic, init: initMusic },
  weather: { name: 'Погода', icon: '🌤️', render: renderWeather, init: initWeather },
  currency: { name: 'Валюты', icon: '💱', render: renderCurrency, init: initCurrency },
  translator: { name: 'Перевод', icon: '🌐', render: renderTranslator, init: () => {} },
  crypto: { name: 'Крипто', icon: '📈', render: renderCrypto, init: initCrypto },
  qr: { name: 'QR-код', icon: '🔳', render: renderQR, init: () => {} },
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
  settings: { name: 'Настройки', icon: '⚙️', render: renderSettings, init: () => {} }
};
const APP_ORDER = ['vpn', 'music', 'weather', 'currency', 'translator', 'crypto', 'qr', 'encrypt', 'camera', 'gallery', 'notes', 'todo', 'calc', 'timer', 'password', 'terminal', 'flashlight', 'matrix', 'settings'];
const DOCK = ['vpn', 'music', 'camera', 'settings'];

function renderHome() { const grid = $('#app-grid'); const dock = $('#phone-dock'); if (grid) grid.innerHTML = APP_ORDER.map(id => `<button class="app-icon" onclick="openApp('${id}')"><span class="box app-${id}">${APPS[id].icon}</span><span class="label">${APPS[id].name}</span></button>`).join(''); if (dock) dock.innerHTML = DOCK.map(id => `<button class="app-icon" onclick="openApp('${id}')"><span class="box app-${id}">${APPS[id].icon}</span></button>`).join(''); }
function openApp(id) { runCleanups(); const a = APPS[id]; if (!a) return; state.currentApp = id; $('#app-title').textContent = a.name; const c = $('#app-content'); c.innerHTML = `<div class="app-scroll">${a.render()}</div>`; c.scrollTop = 0; $('#app-screen').classList.add('active'); if (a.init) a.init(); }
function closeApp() { runCleanups(); state.currentApp = null; $('#app-screen').classList.remove('active'); }
