const $ = s => document.querySelector(s);
const $$ = s => document.querySelectorAll(s);

const state = {
    pro: false, plan: 'free', theme: 'violet', wallpaper: 1, case: 'black',
    currentApp: null, isFullscreen: false
};

function save() { localStorage.setItem('schebenOS_v12', JSON.stringify(state)); }
function load() {
    const d = JSON.parse(localStorage.getItem('schebenOS_v12') || '{}');
    Object.assign(state, d);
    document.body.dataset.theme = state.theme;
    $('#phone-screen').className = `phone-screen wall-${state.wallpaper}`;
    $('#phone-device').className = `phone-device ${state.case}`;
    updatePlanUI();
}
load();

// Кастомный курсор
window.addEventListener('mousemove', e => {
    $('#cur-dot').style.transform = `translate(${e.clientX}px,${e.clientY}px) translate(-50%,-50%)`;
    $('#cur-ring').animate({ transform: `translate(${e.clientX}px,${e.clientY}px) translate(-50%,-50%)` }, { duration: 250, fill: 'forwards' });
});
document.addEventListener('mouseover', e => {
    if(e.target.closest('a, button, .app-icon, .bento-card, .price-card, .game-card')) $('#cur-ring').classList.add('hov');
});
document.addEventListener('mouseout', e => {
    if(e.target.closest('a, button, .app-icon, .bento-card, .price-card, .game-card')) $('#cur-ring').classList.remove('hov');
});

const revObs = new IntersectionObserver(entries => {
    entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('in'); });
}, { threshold: 0.1 });
$$('.reveal').forEach(el => revObs.observe(el));

function updateClock() {
    const n = new Date();
    const t = n.toLocaleTimeString('ru-RU', {hour:'2-digit', minute:'2-digit'});
    const d = n.toLocaleDateString('ru-RU', {weekday:'long', day:'numeric', month:'long'});
    if($('#phone-time')) $('#phone-time').textContent = t;
    if($('#phone-home-clock')) $('#phone-home-clock').textContent = t;
    if($('#phone-home-date')) $('#phone-home-date').textContent = d;
}
setInterval(updateClock, 1000);
updateClock();

// ================== АУДИО ==================
const AC = window.AudioContext || window.webkitAudioContext;
const audioCtx = new AC();
let audioReady = false;
document.body.addEventListener('click', () => { if(!audioReady) { audioCtx.resume(); audioReady = true; } }, { once: true });

const masterGain = audioCtx.createGain();
masterGain.gain.value = 0.4;
const filter = audioCtx.createBiquadFilter();
filter.type = 'lowpass';
filter.frequency.value = 2000;
filter.connect(masterGain);
masterGain.connect(audioCtx.destination);

const delay = audioCtx.createDelay();
delay.delayTime.value = 0.3;
const delayGain = audioCtx.createGain();
delayGain.gain.value = 0.2;
delay.connect(delayGain);
delayGain.connect(masterGain);
delayGain.connect(delay);
filter.connect(delay);

const MUSIC_TRACKS = [
    { name: 'Neon Drift', artist: 'Synthwave', icon: '🌆', bpm: 110, key: 'Am', style: 'synth' },
    { name: 'Gravel Flow', artist: 'Lo-fi', icon: '🌙', bpm: 80, key: 'Dm', style: 'lofi' },
    { name: 'Cyber Rain', artist: 'Ambient', icon: '💧', bpm: 60, key: 'Cm', style: 'ambient' },
    { name: 'Pixel Riot', artist: 'Chiptune', icon: '👾', bpm: 140, key: 'Em', style: 'chip' },
    { name: 'Dark Phonk', artist: 'Phonk', icon: '💀', bpm: 130, key: 'Fm', style: 'phonk' },
    { name: 'Trance Gate', artist: 'Trance', icon: '🌌', bpm: 138, key: 'Gm', style: 'trance' },
    { name: 'Trap Lord', artist: 'Trap', icon: '🔥', bpm: 140, key: 'Am', style: 'trap' }
];

class MusicPlayer {
    constructor() {
        this.current = 0; this.playing = false; this.step = 0; this.timer = null;
        this.analyser = audioCtx.createAnalyser(); this.analyser.fftSize = 64;
        this.analyser.connect(masterGain);
    }
    midiToFreq(m) { return 440 * Math.pow(2, (m - 69) / 12); }
    playTone(freq, dur, type, vol, isDrum=false) {
        const o = audioCtx.createOscillator(), g = audioCtx.createGain();
        o.type = type;
        if(isDrum) {
            if(type==='kick') {
                o.frequency.setValueAtTime(150, audioCtx.currentTime);
                o.frequency.exponentialRampToValueAtTime(40, audioCtx.currentTime+0.15);
                g.gain.setValueAtTime(1, audioCtx.currentTime);
                g.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime+0.3);
            } else if(type==='snare') {
                const bufferSize = audioCtx.sampleRate * 0.2;
                const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
                const data = buffer.getChannelData(0);
                for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
                const noise = audioCtx.createBufferSource();
                noise.buffer = buffer;
                const noiseFilter = audioCtx.createBiquadFilter();
                noiseFilter.type = 'highpass'; noiseFilter.frequency.value = 1000;
                g.gain.setValueAtTime(0.4, audioCtx.currentTime);
                g.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime+0.2);
                noise.connect(noiseFilter); noiseFilter.connect(g);
                noise.start(); noise.stop(audioCtx.currentTime+0.2);
                return;
            }
        } else {
            o.frequency.setValueAtTime(freq, audioCtx.currentTime);
            g.gain.setValueAtTime(0, audioCtx.currentTime);
            g.gain.linearRampToValueAtTime(vol, audioCtx.currentTime + 0.05);
            g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
        }
        o.connect(g); g.connect(filter);
        o.start(); o.stop(audioCtx.currentTime + (isDrum ? 0.3 : dur));
    }
    playStep(track, step) {
        const dur = (60/track.bpm)/2;
        const isBar = step % 8 === 0;
        const scales = { Am:[57,60,64,67,69], Dm:[50,53,57,60,62], Cm:[48,51,55,58,60], Em:[52,55,59,62,64], Fm:[53,56,60,63,65], Gm:[55,58,62,65,67] };
        const sc = scales[track.key] || scales.Am;
        if (track.style !== 'ambient') {
            if(isBar) this.playTone(0, 0, 'kick', 1, true);
            if(step%4===2) this.playTone(0, 0, 'snare', 1, true);
        }
        const note = sc[Math.floor(step/2) % sc.length];
        if (track.style === 'synth' || track.style === 'trance') this.playTone(this.midiToFreq(note+12), dur*1.5, 'sawtooth', 0.1);
        else if (track.style === 'lofi' && isBar) [0,3,7].forEach(n => this.playTone(this.midiToFreq(sc[0]+n), dur*4, 'sine', 0.15));
        else if (track.style === 'chip' && step%2===0) this.playTone(this.midiToFreq(note+12), dur*0.8, 'square', 0.08);
        else if (track.style === 'phonk' && step%4===0) this.playTone(this.midiToFreq(note+12), dur*1.5, 'triangle', 0.15);
        else if (track.style === 'trap' && step%3===0) this.playTone(this.midiToFreq(note+24), dur*0.8, 'sine', 0.12);
    }
    start() {
        if(!audioReady) { audioCtx.resume(); audioReady = true; }
        this.playing = true; this.step = 0;
        const tick = () => {
            if(!this.playing) return;
            this.playStep(MUSIC_TRACKS[this.current], this.step);
            this.step++; this.updateUI();
            this.timer = setTimeout(tick, (60/MUSIC_TRACKS[this.current].bpm)/2 * 1000);
        };
        tick(); this.updateUI();
    }
    pause() { this.playing = false; clearTimeout(this.timer); this.updateUI(); }
    toggle() { this.playing ? this.pause() : this.start(); }
    next() { this.current = (this.current+1)%MUSIC_TRACKS.length; if(this.playing){this.step=0;this.updateUI();} }
    prev() { this.current = (this.current-1+MUSIC_TRACKS.length)%MUSIC_TRACKS.length; if(this.playing){this.step=0;this.updateUI();} }
    select(i) { this.current = i; this.step = 0; if(!this.playing) this.start(); else this.updateUI(); }
    updateUI() {
        const t = MUSIC_TRACKS[this.current];
        if($('#music-art')) $('#music-art').innerHTML = `<span style="font-size:80px">${t.icon}</span>`;
        if($('#music-name')) $('#music-name').textContent = t.name;
        if($('#music-artist')) $('#music-artist').textContent = t.artist;
        if($('#music-play-btn')) $('#music-play-btn').textContent = this.playing ? '⏸' : '▶';
        $$('.music-track-row').forEach((r, i) => r.classList.toggle('active', i === this.current));
        this.drawViz();
    }
    drawViz() {
        const v = $('#music-viz'); if(!v) return;
        const data = new Uint8Array(this.analyser.frequencyBinCount);
        const loop = () => {
            if(!this.playing) { v.innerHTML = ''; return; }
            this.analyser.getByteFrequencyData(data);
            let html = '';
            for(let i=0;i<16;i++) html += `<div class="bar" style="height:${Math.max(10,(data[i*2]/255)*100)}%"></div>`;
            v.innerHTML = html;
            requestAnimationFrame(loop);
        };
        loop();
    }
}
const player = new MusicPlayer();

// ================== AI АССИСТЕНТ ==================
const AI_RESPONSES = {
    'привет': ['Привет! Я Щебень-ИИ. Чем помочь?', 'Здравствуй! Готов к работе.', 'Привет-привет! 🪨'],
    'как дела': ['Отлично, работаю на 100%!', 'Всё путём, пакеты летают.', 'Хорошо, а у тебя?'],
    'vpn': ['VPN — наша основа. AES-256-GCM, WireGuard, Zero-Logs. Всё шифруется.'],
    'игра': ['У нас есть Змейка, 2048 и Реакция! Открой приложение Games.'],
    'музыка': ['Music — 7 генеративных треков. Web Audio API, всё в реальном времени.'],
    'погода': ['Открой приложение Weather — там погода в 5 городах.'],
    'кто ты': ['Я Щебень-ИИ, локальный ассистент. Работаю без серверов.'],
    'помощь': ['Могу рассказать про VPN, музыку, игры, погоду, тарифы. Спрашивай!'],
    'тариф': ['FREE — бесплатно. PRO — 299₽ (ИИ, игры). ULTRA — 999₽ (всё + сервер).'],
    'спасибо': ['Всегда пожалуйста! 🪨', 'Рад помочь!', 'Обращайся!'],
    'пока': ['До связи! Береги трафик.', 'Пока! VPN не выключай 😉']
};
function aiReply(msg) {
    const m = msg.toLowerCase();
    for (const key in AI_RESPONSES) {
        if (m.includes(key)) {
            const arr = AI_RESPONSES[key];
            return arr[Math.floor(Math.random()*arr.length)];
        }
    }
    const generic = [
        'Интересный вопрос! Расскажи подробнее.',
        'Я ещё учусь. Спроси про VPN, игры, музыку или погоду.',
        'Хм, не уверен. Попробуй переформулировать.',
        'Щебень-ИИ на связи. Могу помочь с навигацией по системе.'
    ];
    return generic[Math.floor(Math.random()*generic.length)];
}

// ================== ЧАТЫ ==================
const CHATS = [
    { id: 'ai', name: 'Щебень-ИИ', avatar: '🤖', last: 'Чем помочь?', messages: [{from:'bot', text:'Привет! Я Щебень-ИИ. Задай вопрос.'}] },
    { id: 'support', name: 'Поддержка', avatar: '🎧', last: 'Мы онлайн 24/7', messages: [{from:'bot', text:'Здравствуйте! Чем можем помочь?'}] },
    { id: 'news', name: 'Новости', avatar: '📰', last: 'v12 ULTRA вышла!', messages: [{from:'bot', text:'SchebenOS v12 ULTRA: ИИ, игры, чаты, погода. Обновляйся!'}] },
    { id: 'friends', name: 'Друзья', avatar: '👥', last: 'Го в 2048?', messages: [{from:'user', text:'Го в 2048?'},{from:'bot', text:'Давай! Открывай Games.'}] }
];
let currentChat = null;

function openChat(id) {
    currentChat = CHATS.find(c => c.id === id);
    renderChat();
}
function renderChat() {
    const c = currentChat;
    if (!c) return;
    $('#app-title').textContent = c.name;
    $('#app-content').innerHTML = `
        <div class="ai-chat">
            <div class="ai-messages" id="chat-messages">
                ${c.messages.map(m => `<div class="ai-msg ${m.from === 'user' ? 'user' : 'bot'}">${m.text}</div>`).join('')}
            </div>
            <div class="ai-input-row">
                <input id="chat-input" placeholder="Сообщение..." onkeydown="if(event.key==='Enter')sendChat()">
                <button onclick="sendChat()">➤</button>
            </div>
        </div>
    `;
    setTimeout(() => {
        const msgs = $('#chat-messages');
        if (msgs) msgs.scrollTop = msgs.scrollHeight;
    }, 50);
}
function sendChat() {
    const inp = $('#chat-input');
    if (!inp || !inp.value.trim()) return;
    const text = inp.value.trim();
    inp.value = '';
    currentChat.messages.push({from:'user', text});
    renderChat();
    setTimeout(() => {
        const reply = currentChat.id === 'ai' ? aiReply(text) :
            currentChat.id === 'support' ? 'Спасибо за обращение! Мы передали в отдел.' :
            currentChat.id === 'news' ? 'Следите за обновлениями!' :
            'Круто! Давай ещё.';
        currentChat.messages.push({from:'bot', text: reply});
        currentChat.last = reply;
        renderChat();
    }, 600 + Math.random()*600);
}

// ================== ПОГОДА ==================
const CITIES = [
    { name: 'Москва', temp: 12, desc: 'Облачно', emoji: '☁️', hum: 65, wind: 4 },
    { name: 'Санкт-Петербург', temp: 8, desc: 'Дождь', emoji: '🌧️', hum: 80, wind: 6 },
    { name: 'Сочи', temp: 24, desc: 'Солнечно', emoji: '☀️', hum: 55, wind: 3 },
    { name: 'Новосибирск', temp: -3, desc: 'Снег', emoji: '❄️', hum: 70, wind: 5 },
    { name: 'Казань', temp: 15, desc: 'Ясно', emoji: '🌤️', hum: 50, wind: 2 }
];
let weatherCity = 0;
function renderWeather() {
    const c = CITIES[weatherCity];
    $('#app-content').innerHTML = `
        <h2 class="p-h1">Погода</h2>
        <p class="p-sub">Актуально сейчас</p>
        <div class="weather-card">
            <div class="weather-city">${c.name}</div>
            <div class="weather-emoji">${c.emoji}</div>
            <div class="weather-temp">${c.temp}°</div>
            <div class="weather-desc">${c.desc}</div>
            <div class="weather-details">
                <div class="weather-detail"><div class="val">${c.hum}%</div><div class="lbl">Влажность</div></div>
                <div class="weather-detail"><div class="val">${c.wind} м/с</div><div class="lbl">Ветер</div></div>
            </div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:16px">
            ${CITIES.map((ci, i) => `<button class="p-btn" onclick="setWeather(${i})" style="${i===weatherCity?'background:var(--pink)':''}">${ci.name}</button>`).join('')}
        </div>
    `;
}
function setWeather(i) { weatherCity = i; renderWeather(); }

// ================== ИГРЫ ==================
function renderGames() {
    $('#app-content').innerHTML = `
        <h2 class="p-h1">Игры</h2>
        <p class="p-sub">Выбери игру</p>
        <div class="game-grid">
            <div class="game-card" onclick="startSnake()"><div class="game-icon">🐍</div><h4>Змейка</h4><p>Классика</p></div>
            <div class="game-card" onclick="start2048()"><div class="game-icon">🔢</div><h4>2048</h4><p>Головоломка</p></div>
            <div class="game-card" onclick="startReaction()"><div class="game-icon">⚡</div><h4>Реакция</h4><p>На скорость</p></div>
        </div>
    `;
}

// ЗМЕЙКА
let snakeGame = null;
function startSnake() {
    $('#app-title').textContent = 'Змейка';
    $('#app-content').innerHTML = `
        <div class="snake-canvas-wrap">
            <canvas id="snake-canvas" width="300" height="300"></canvas>
        </div>
        <div style="text-align:center;margin-top:16px">
            <div class="reaction-score" id="snake-score">Счёт: 0</div>
            <p style="color:var(--dim);font-size:13px;margin-bottom:12px">Управление: стрелки / WASD</p>
            <button class="p-btn full" onclick="startSnake()">Заново</button>
        </div>
    `;
    const canvas = $('#snake-canvas');
    const ctx = canvas.getContext('2d');
    const grid = 15;
    const cells = 20;
    let snake = [{x:10,y:10}];
    let food = {x:15,y:15};
    let dir = {x:1,y:0};
    let score = 0;
    let alive = true;
    let speed = 150;
    let gameLoop = null;

    function draw() {
        ctx.fillStyle = '#0a0b10';
        ctx.fillRect(0,0,300,300);
        ctx.fillStyle = '#ec4899';
        ctx.beginPath();
        ctx.arc(food.x*grid+grid/2, food.y*grid+grid/2, grid/2-2, 0, Math.PI*2);
        ctx.fill();
        snake.forEach((s,i) => {
            ctx.fillStyle = i === 0 ? '#8b5cf6' : '#22d3ee';
            ctx.fillRect(s.x*grid+1, s.y*grid+1, grid-2, grid-2);
        });
    }
    function step() {
        if (!alive) return;
        const head = {x: snake[0].x + dir.x, y: snake[0].y + dir.y};
        if (head.x < 0 || head.x >= cells || head.y < 0 || head.y >= cells) { alive = false; endSnake(score); return; }
        if (snake.some(s => s.x === head.x && s.y === head.y)) { alive = false; endSnake(score); return; }
        snake.unshift(head);
        if (head.x === food.x && head.y === food.y) {
            score += 10;
            $('#snake-score').textContent = 'Счёт: ' + score;
            food = {x: Math.floor(Math.random()*cells), y: Math.floor(Math.random()*cells)};
            if (speed > 60) speed -= 3;
        } else {
            snake.pop();
        }
        draw();
        gameLoop = setTimeout(step, speed);
    }
    function endSnake(s) {
        clearTimeout(gameLoop);
        $('#app-content').innerHTML = `
            <div style="text-align:center;padding:40px 0">
                <div style="font-size:60px">💀</div>
                <h2 class="p-h1">Игра окончена</h2>
                <p class="p-sub">Твой счёт: ${s}</p>
                <button class="p-btn full" onclick="startSnake()" style="margin-top:20px">Играть снова</button>
            </div>
        `;
    }
    const keyHandler = (e) => {
        if (!alive) return;
        if (['ArrowUp','w','W'].includes(e.key) && dir.y === 0) dir = {x:0,y:-1};
        if (['ArrowDown','s','S'].includes(e.key) && dir.y === 0) dir = {x:0,y:1};
        if (['ArrowLeft','a','A'].includes(e.key) && dir.x === 0) dir = {x:-1,y:0};
        if (['ArrowRight','d','D'].includes(e.key) && dir.x === 0) dir = {x:1,y:0};
    };
    document.addEventListener('keydown', keyHandler);
    snakeGame = { cleanup: () => { document.removeEventListener('keydown', keyHandler); clearTimeout(gameLoop); } };
    draw();
    step();
}

// 2048
let g2048 = null;
function start2048() {
    $('#app-title').textContent = '2048';
    let board = Array(4).fill(0).map(() => Array(4).fill(0));
    let score = 0;
    function addTile() {
        const empty = [];
        for (let r=0;r<4;r++) for (let c=0;c<4;c++) if (!board[r][c]) empty.push({r,c});
        if (!empty.length) return;
        const {r,c} = empty[Math.floor(Math.random()*empty.length)];
        board[r][c] = Math.random() < 0.9 ? 2 : 4;
    }
    function draw() {
        $('#app-content').innerHTML = `
            <div class="reaction-score">Счёт: ${score}</div>
            <div class="g2048-grid">
                ${board.flat().map(v => `<div class="g2048-cell" data-v="${v}">${v || ''}</div>`).join('')}
            </div>
            <p style="color:var(--dim);font-size:13px;text-align:center;margin-top:16px">Стрелки / WASD</p>
        `;
    }
    function move(dx, dy) {
        let moved = false;
        const newBoard = Array(4).fill(0).map(() => Array(4).fill(0));
        for (let i=0;i<4;i++) {
            let line = [];
            for (let j=0;j<4;j++) {
                const r = dy ? (dy>0?3-j:j) : i;
                const c = dx ? (dx>0?3-j:j) : i;
                if (board[r][c]) line.push(board[r][c]);
            }
            for (let j=0;j<line.length-1;j++) {
                if (line[j] === line[j+1]) { line[j] *= 2; score += line[j]; line.splice(j+1,1); }
            }
            for (let j=0;j<line.length;j++) {
                const r = dy ? (dy>0?3-j:j) : i;
                const c = dx ? (dx>0?3-j:j) : i;
                newBoard[r][c] = line[j];
            }
        }
        for (let r=0;r<4;r++) for (let c=0;c<4;c++) if (board[r][c] !== newBoard[r][c]) moved = true;
        if (moved) { board = newBoard; addTile(); draw(); }
    }
    addTile(); addTile(); draw();
    const kh = (e) => {
        if (['ArrowUp','w','W'].includes(e.key)) move(0,-1);
        if (['ArrowDown','s','S'].includes(e.key)) move(0,1);
        if (['ArrowLeft','a','A'].includes(e.key)) move(-1,0);
        if (['ArrowRight','d','D'].includes(e.key)) move(1,0);
    };
    document.addEventListener('keydown', kh);
    g2048 = { cleanup: () => document.removeEventListener('keydown', kh) };
}

// РЕАКЦИЯ
let reactionTimer = null;
function startReaction() {
    $('#app-title').textContent = 'Реакция';
    let score = 0;
    let timeouts = [];
    function spawn() {
        $('#app-content').innerHTML = `
            <div class="reaction-score">Счёт: ${score}</div>
            <div class="reaction-area" id="reaction-area"></div>
        `;
        const area = $('#reaction-area');
        const dot = document.createElement('div');
        dot.className = 'reaction-dot';
        dot.textContent = '🎯';
        const maxX = area.clientWidth - 60;
        const maxY = area.clientHeight - 60;
        dot.style.left = Math.random()*maxX + 'px';
        dot.style.top = Math.random()*maxY + 'px';
        dot.onclick = (e) => {
            e.stopPropagation();
            score++;
            dot.remove();
            spawnDot();
        };
        area.appendChild(dot);
        function spawnDot() {
            const d2 = document.createElement('div');
            d2.className = 'reaction-dot';
            d2.textContent = '🎯';
            d2.style.left = Math.random()*maxX + 'px';
            d2.style.top = Math.random()*maxY + 'px';
            d2.onclick = (e) => { e.stopPropagation(); score++; d2.remove(); spawnDot(); };
            area.appendChild(d2);
        }
    }
    spawn();
    reactionTimer = { cleanup: () => { timeouts.forEach(t=>clearTimeout(t)); } };
}

// ================== ПРИЛОЖЕНИЯ ==================
const APPS = {
    vpn: { name: 'VPN', icon: '🔒', render: () => `<h2 class="p-h1">VPN</h2><p class="p-sub">Статус: Уязвим</p><div style="text-align:center;margin:30px 0"><button class="p-btn" style="width:140px;height:140px;border-radius:50%;font-size:18px;background:var(--glass-2);border:2px solid var(--violet);color:#fff;margin:0 auto;">ВКЛ</button></div>` },
    music: { name: 'Music', icon: '🎵', render: () => `
        <div class="music-app-phone">
            <div class="music-art-big" id="music-art"></div>
            <div class="music-info-phone"><h3 id="music-name"></h3><div class="artist" id="music-artist"></div></div>
            <div class="music-viz-phone" id="music-viz"></div>
            <div class="music-controls-phone">
                <button onclick="player.prev()">⏮</button><button class="play-big" id="music-play-btn" onclick="player.toggle()">▶</button><button onclick="player.next()">⏭</button>
            </div>
            <div class="music-tracks-phone">
                ${MUSIC_TRACKS.map((tr, i) => `<div class="music-track-row" onclick="player.select(${i})"><div class="ico">${tr.icon}</div><div class="info"><div class="name">${tr.name}</div><div class="artist">${tr.artist}</div></div></div>`).join('')}
            </div>
        </div>
    `},
    calc: { name: 'Calculator', icon: '🧮', render: () => `<h2 class="p-h1">Calculator</h2><div class="calc-display" id="calc-display" style="background:var(--bg-3);padding:20px;border-radius:12px;text-align:right;font-size:28px;margin-bottom:16px">0</div><div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px">${['C','(',')','÷','7','8','9','×','4','5','6','-','1','2','3','+','0','.','⌫','='].map(b => `<button class="p-btn" onclick="calcClick('${b}')">${b}</button>`).join('')}</div>` },
    notes: { name: 'Notes', icon: '📝', render: () => `<h2 class="p-h1">Notes</h2><textarea id="note-ta" style="width:100%;height:350px;background:var(--bg-2);border:1px solid var(--border);border-radius:12px;padding:16px;color:#fff;outline:none;resize:none;font-size:16px"></textarea>` },
    settings: { name: 'Settings', icon: '⚙️', render: () => `
        <h2 class="p-h1">Settings</h2>
        <div class="p-card"><div style="color:#fff;font-weight:600;margin-bottom:12px">Обои</div><div style="display:flex;gap:10px">${[1,2,3,4,5].map(n => `<button class="p-btn" onclick="setWall(${n})" style="flex:1;background:var(--bg-3)">${n}</button>`).join('')}</div></div>
        <div class="p-card"><div style="color:#fff;font-weight:600;margin-bottom:12px">Корпус</div><div style="display:flex;gap:10px"><button class="p-btn" onclick="setCase('black')" style="flex:1;background:#111">Черный</button><button class="p-btn" onclick="setCase('silver')" style="flex:1;background:#ddd;color:#000">Серебро</button><button class="p-btn" onclick="setCase('neon')" style="flex:1;background:var(--pink);color:#000">Неон</button></div></div>
    `},
    ai: { name: 'AI', icon: '🤖', render: () => `
        <h2 class="p-h1">ИИ-Ассистент</h2>
        <p class="p-sub">Локальный помощник</p>
        <div class="ai-chat">
            <div class="ai-messages" id="ai-messages">
                <div class="ai-msg bot">Привет! Я Щебень-ИИ. Спроси про VPN, игры, музыку, погоду или тарифы.</div>
            </div>
            <div class="ai-input-row">
                <input id="ai-input" placeholder="Спроси что-нибудь..." onkeydown="if(event.key==='Enter')sendAI()">
                <button onclick="sendAI()">➤</button>
            </div>
        </div>
    `},
    chats: { name: 'Chats', icon: '💬', render: () => `
        <h2 class="p-h1">Чаты</h2>
        <p class="p-sub">Выбери собеседника</p>
        <div class="chat-list">
            ${CHATS.map(c => `<div class="chat-item" onclick="openChat('${c.id}')">
                <div class="chat-avatar">${c.avatar}</div>
                <div class="chat-info"><div class="chat-name">${c.name}</div><div class="chat-last">${c.last}</div></div>
            </div>`).join('')}
        </div>
    `},
    games: { name: 'Games', icon: '🎮', render: () => '' },
    weather: { name: 'Weather', icon: '🌤️', render: () => '' },
    pricing: { name: 'Tariffs', icon: '💎', render: () => `
        <h2 class="p-h1">Тарифы</h2>
        <p class="p-sub">Выбери план</p>
        <div class="p-card" style="text-align:center">
            <h3 style="color:#fff">FREE</h3>
            <div class="price" style="font-size:32px;margin:12px 0">0₽</div>
            <button class="p-btn full" onclick="selectPlan('free')">Текущий</button>
        </div>
        <div class="p-card" style="text-align:center;border-color:var(--gold)">
            <h3 style="color:var(--gold)">PRO</h3>
            <div class="price" style="font-size:32px;margin:12px 0">299₽</div>
            <button class="p-btn full primary" onclick="selectPlan('pro')">Выбрать</button>
        </div>
        <div class="p-card" style="text-align:center;border-color:var(--violet)">
            <h3 style="color:var(--violet)">ULTRA</h3>
            <div class="price" style="font-size:32px;margin:12px 0">999₽</div>
            <button class="p-btn full primary" onclick="selectPlan('ultra')">Выбрать</button>
        </div>
    `}
};

function renderAppGrid() {
    const appIds = ['vpn','music','ai','chats','games','weather','calc','notes','settings','pricing'];
    $('#app-grid').innerHTML = appIds.map(id => `
        <div class="app-icon" onclick="openApp('${id}')">
            <div class="box">${APPS[id].icon}</div>
            <div class="label">${APPS[id].name}</div>
        </div>
    `).join('');
    $('#phone-dock').innerHTML = ['vpn','music','ai','chats'].map(id => `
        <div class="app-icon" onclick="openApp('${id}')"><div class="box">${APPS[id].icon}</div></div>
    `).join('');
}
renderAppGrid();

function openApp(id) {
    if (snakeGame) { snakeGame.cleanup(); snakeGame = null; }
    if (g2048) { g2048.cleanup(); g2048 = null; }
    if (reactionTimer) { reactionTimer.cleanup(); reactionTimer = null; }
    state.currentApp = id;
    $('#app-title').textContent = APPS[id].name;
    $('#app-content').innerHTML = '';
    if (id === 'games') {
        $('#app-content').innerHTML = `<h2 class="p-h1">Игры</h2><p class="p-sub">Выбери игру</p>
            <div class="game-grid">
                <div class="game-card" onclick="startSnake()"><div class="game-icon">🐍</div><h4>Змейка</h4><p>Классика</p></div>
                <div class="game-card" onclick="start2048()"><div class="game-icon">🔢</div><h4>2048</h4><p>Головоломка</p></div>
                <div class="game-card" onclick="startReaction()"><div class="game-icon">⚡</div><h4>Реакция</h4><p>На скорость</p></div>
            </div>`;
    } else if (id === 'weather') {
        renderWeather();
    } else {
        $('#app-content').innerHTML = APPS[id].render();
    }
    $('#app-screen').classList.add('active');
    if (id === 'music') setTimeout(() => player.updateUI(), 50);
    if (id === 'notes') {
        const ta = $('#note-ta'); if (ta) { ta.value = localStorage.getItem('scheben_note') || ''; ta.addEventListener('input', () => localStorage.setItem('scheben_note', ta.value)); }
    }
    if (id === 'ai') {
        setTimeout(() => { const inp = $('#ai-input'); if (inp) inp.focus(); }, 100);
    }
}
function closeApp() {
    if (snakeGame) { snakeGame.cleanup(); snakeGame = null; }
    if (g2048) { g2048.cleanup(); g2048 = null; }
    if (reactionTimer) { reactionTimer.cleanup(); reactionTimer = null; }
    state.currentApp = null;
    $('#app-screen').classList.remove('active');
}
function sendAI() {
    const inp = $('#ai-input');
    if (!inp || !inp.value.trim()) return;
    const text = inp.value.trim();
    inp.value = '';
    const msgs = $('#ai-messages');
    msgs.innerHTML += `<div class="ai-msg user">${text}</div>`;
    msgs.scrollTop = msgs.scrollHeight;
    setTimeout(() => {
        msgs.innerHTML += `<div class="ai-msg bot">${aiReply(text)}</div>`;
        msgs.scrollTop = msgs.scrollHeight;
    }, 500);
}

let calcExpr = '';
function calcClick(b) {
    if (b === 'C') calcExpr = '';
    else if (b === '⌫') calcExpr = calcExpr.slice(0, -1);
    else if (b === '=') { try { calcExpr = String(eval(calcExpr.replace(/÷/g,'/').replace(/×/g,'*'))); } catch { calcExpr = 'Ошибка'; } }
    else calcExpr += b;
    const d = $('#calc-display'); if (d) d.textContent = calcExpr || '0';
}

// ================== FULLSCREEN FIX (ПК) ==================
function toggleFullscreen() {
    const wrap = $('#phone-wrap');
    state.isFullscreen = !state.isFullscreen;
    if (state.isFullscreen) {
        wrap.classList.add('fullscreen');
        document.body.classList.add('no-scroll');
        $('#fs-btn').textContent = '✕';
        $('#fs-btn').title = 'Свернуть';
    } else {
        wrap.classList.remove('fullscreen');
        document.body.classList.remove('no-scroll');
        $('#fs-btn').textContent = '⛶';
        $('#fs-btn').title = 'Развернуть в планшет';
    }
    setTimeout(() => {
        if (state.currentApp === 'music') player.drawViz();
        if (state.currentApp === 'weather') renderWeather();
        if (state.currentApp === 'games') renderGames();
        if (snakeGame) { /* re-render canvas */ }
    }, 600);
}
document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && state.isFullscreen) toggleFullscreen();
});

function cycleWallpaper() { state.wallpaper = (state.wallpaper % 5) + 1; $('#phone-screen').className = `phone-screen wall-${state.wallpaper}`; save(); }
function cycleCase() { const c = ['black','silver','neon']; state.case = c[(c.indexOf(state.case)+1)%3]; $('#phone-device').className = `phone-device ${state.case}`; save(); }
function setWall(n) { state.wallpaper = n; $('#phone-screen').className = `phone-screen wall-${n}`; save(); }
function setCase(c) { state.case = c; $('#phone-device').className = `phone-device ${c}`; save(); }

function toggleThemeModal() { $('#theme-modal').classList.toggle('show'); }
function setTheme(t) { state.theme = t; document.body.dataset.theme = t; save(); toggleThemeModal(); }

function updatePlanUI() {
    const b = $('#pro-badge');
    if (state.plan === 'pro') { b.className = 'pro-badge pro'; b.textContent = '👑 PRO'; }
    else if (state.plan === 'ultra') { b.className = 'pro-badge ultra'; b.textContent = '💎 ULTRA'; }
    else { b.className = 'pro-badge free'; b.textContent = 'FREE'; }
}
function selectPlan(p) {
    state.plan = p;
    state.pro = p !== 'free';
    save();
    updatePlanUI();
    closePricing();
    alert(p === 'free' ? 'Тариф FREE активирован' : p === 'pro' ? '👑 PRO активирован!' : '💎 ULTRA активирован!');
}
function openPricing() { $('#pricing-modal').classList.add('show'); }
function closePricing() { $('#pricing-modal').classList.remove('show'); }

function switchDoc(id, btn) {
    $$('.doc-btn').forEach(b => b.classList.remove('active'));
    $$('.doc-art').forEach(a => a.classList.remove('active'));
    btn.classList.add('active');
    $(`#doc-${id}`).classList.add('active');
}
