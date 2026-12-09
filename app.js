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
    { name: 'Санкт-Петербург', temp:
