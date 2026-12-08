const $ = s => document.querySelector(s);
const $$ = s => document.querySelectorAll(s);

const state = {
    pro: false, theme: 'violet', wallpaper: 1, case: 'black',
    currentApp: null, isFullscreen: false
};

function save() { localStorage.setItem('schebenOS_v11', JSON.stringify(state)); }
function load() {
    const d = JSON.parse(localStorage.getItem('schebenOS_v11') || '{}');
    Object.assign(state, d);
    document.body.dataset.theme = state.theme;
    $('#phone-screen').className = `phone-screen wall-${state.wallpaper}`;
    $('#phone-device').className = `phone-device ${state.case}`;
    if(state.pro) updateProUI();
}
load();

// Кастомный курсор
window.addEventListener('mousemove', e => {
    $('#cur-dot').style.transform = `translate(${e.clientX}px,${e.clientY}px) translate(-50%,-50%)`;
    $('#cur-ring').animate({ transform: `translate(${e.clientX}px,${e.clientY}px) translate(-50%,-50%)` }, { duration: 250, fill: 'forwards' });
});
document.addEventListener('mouseover', e => {
    if(e.target.closest('a, button, .app-icon, .bento-card')) $('#cur-ring').classList.add('hov');
});
document.addEventListener('mouseout', e => {
    if(e.target.closest('a, button, .app-icon, .bento-card')) $('#cur-ring').classList.remove('hov');
});

// Scroll Reveal
const revObs = new IntersectionObserver(entries => {
    entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('in'); });
}, { threshold: 0.1 });
$$('.reveal').forEach(el => revObs.observe(el));

// Часы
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

// ================== АУДИО ДВИЖОК (КАЧЕСТВЕННЫЙ) ==================
const AC = window.AudioContext || window.webkitAudioContext;
const audioCtx = new AC();
let audioReady = false;
document.body.addEventListener('click', () => { if(!audioReady) { audioCtx.resume(); audioReady = true; } }, { once: true });

// Создаем реверберацию и фильтр для мягкого звука
const masterGain = audioCtx.createGain();
masterGain.gain.value = 0.4;
const filter = audioCtx.createBiquadFilter();
filter.type = 'lowpass';
filter.frequency.value = 2000; // Срезаем резкие высокие частоты
filter.connect(masterGain);
masterGain.connect(audioCtx.destination);

// Эффект эха (Delay)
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
                // Шум для снейра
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
    `}
};

function renderAppGrid() {
    $('#app-grid').innerHTML = ['vpn','music','calc','notes','settings'].map(id => `
        <div class="app-icon" onclick="openApp('${id}')">
            <div class="box">${APPS[id].icon}</div>
            <div class="label">${APPS[id].name}</div>
        </div>
    `).join('');
    $('#phone-dock').innerHTML = ['vpn','music','calc','settings'].map(id => `
        <div class="app-icon" onclick="openApp('${id}')"><div class="box">${APPS[id].icon}</div></div>
    `).join('');
}
renderAppGrid();

function openApp(id) {
    state.currentApp = id;
    $('#app-title').textContent = APPS[id].name;
    $('#app-content').innerHTML = APPS[id].render();
    $('#app-screen').classList.add('active');
    if (id === 'music') setTimeout(() => player.updateUI(), 50);
    if (id === 'notes') {
        const ta = $('#note-ta'); ta.value = localStorage.getItem('scheben_note') || '';
        ta.addEventListener('input', () => localStorage.setItem('scheben_note', ta.value));
    }
}
function closeApp() {
    state.currentApp = null;
    $('#app-screen').classList.remove('active');
}

let calcExpr = '';
function calcClick(b) {
    if (b === 'C') calcExpr = '';
    else if (b === '⌫') calcExpr = calcExpr.slice(0, -1);
    else if (b === '=') { try { calcExpr = String(eval(calcExpr.replace(/÷/g,'/').replace(/×/g,'*'))); } catch { calcExpr = 'Ошибка'; } }
    else calcExpr += b;
    $('#calc-display').textContent = calcExpr || '0';
}

// ================== FULLSCREEN & УТИЛИТЫ ==================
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
    // Перерисовываем визуализатор при изменении размера
    setTimeout(() => { if(state.currentApp === 'music') player.drawViz(); }, 600);
}

// Закрытие Fullscreen по Esc
document.addEventListener('keydown', e => {
    if(e.key === 'Escape' && state.isFullscreen) toggleFullscreen();
});

function cycleWallpaper() { state.wallpaper = (state.wallpaper % 5) + 1; $('#phone-screen').className = `phone-screen wall-${state.wallpaper}`; save(); }
function cycleCase() { const c = ['black','silver','neon']; state.case = c[(c.indexOf(state.case)+1)%3]; $('#phone-device').className = `phone-device ${state.case}`; save(); }
function setWall(n) { state.wallpaper = n; $('#phone-screen').className = `phone-screen wall-${n}`; save(); }
function setCase(c) { state.case = c; $('#phone-device').className = `phone-device ${c}`; save(); }

function toggleThemeModal() { $('#theme-modal').classList.toggle('show'); }
function setTheme(t) { state.theme = t; document.body.dataset.theme = t; save(); toggleThemeModal(); }
function updateProUI() { $('#pro-badge').className = 'pro-badge pro'; $('#pro-badge').textContent = '👑 PRO'; }
function activatePro() { state.pro = true; save(); updateProUI(); alert('PRO активирован!'); }

function switchDoc(id, btn) {
    $$('.doc-btn').forEach(b => b.classList.remove('active'));
    $$('.doc-art').forEach(a => a.classList.remove('active'));
    btn.classList.add('active');
    $(`#doc-${id}`).classList.add('active');
}
