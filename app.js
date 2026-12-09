/* ============ HELPERS ============ */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const clone = o => JSON.parse(JSON.stringify(o));
const rand = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
const pick = a => a[Math.floor(Math.random() * a.length)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nowTime = () => new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
function haptic(d = 10) { if (navigator.vibrate) try { navigator.vibrate(d); } catch (e) {} }

let fx = null;
function ensureFx() { if (!fx) { const AC = window.AudioContext || window.webkitAudioContext; fx = new AC(); } }
function playClick() {
  try {
    ensureFx(); if (fx.state === 'suspended') fx.resume();
    const o = fx.createOscillator(), g = fx.createGain();
    o.frequency.setValueAtTime(720, fx.currentTime);
    o.frequency.exponentialRampToValueAtTime(360, fx.currentTime + 0.06);
    g.gain.setValueAtTime(0.05, fx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, fx.currentTime + 0.08);
    o.connect(g); g.connect(fx.destination); o.start(); o.stop(fx.currentTime + 0.1);
  } catch (e) {}
}
document.addEventListener('click', e => { if (e.target.closest('button, .app-icon, .palette-item')) playClick(); }, true);

function toast(msg, icon = '✨') {
  const t = document.createElement('div'); t.className = 'toast';
  t.innerHTML = `<span>${icon}</span><span>${esc(msg)}</span>`;
  document.body.appendChild(t);
  requestAnimationFrame(() => t.classList.add('show'));
  setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 400); }, 2400);
}
function flashScreen() {
  const f = document.createElement('div'); f.className = 'flash-effect';
  document.body.appendChild(f); setTimeout(() => f.remove(), 400);
}

/* ============ STATE ============ */
const STORAGE_KEY = 'scheben_vpn_v15';
const DEFAULT_STATE = {
  theme: 'violet', plan: 'free', wallpaper: 1, case: 'black',
  vpnServer: 0, weatherCity: 0, notes: '', chats: null, ai: null,
  vault: [], photos: [], todos: [], volume: 0.6, shuffle: false, repeat: false,
  best: { snake: 0, reaction: 0, ttt: { w: 0, l: 0, d: 0 }, g2048: 0 }
};
function loadState() {
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}'); } catch (e) {}
  const s = clone(DEFAULT_STATE); Object.assign(s, saved);
  s.best = Object.assign(clone(DEFAULT_STATE.best), saved.best || {});
  s.best.ttt = Object.assign({ w: 0, l: 0, d: 0 }, (saved.best && saved.best.ttt) || {});
  ['vault', 'photos', 'todos'].forEach(k => { if (!Array.isArray(s[k])) s[k] = []; });
  return s;
}
const state = loadState();
const save = () => { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {} };

/* ============ VISUAL ============ */
document.body.dataset.theme = state.theme;
const dot = $('#cur-dot'), ring = $('#cur-ring');
let mx = 0, my = 0, rx = 0, ry = 0;
window.addEventListener('mousemove', e => { mx = e.clientX; my = e.clientY; if (dot) dot.style.transform = `translate(${mx}px,${my}px) translate(-50%,-50%)`; });
(function ringLoop() { rx += (mx - rx) * 0.18; ry += (my - ry) * 0.18; if (ring) ring.style.transform = `translate(${rx}px,${ry}px) translate(-50%,-50%)`; requestAnimationFrame(ringLoop); })();
document.addEventListener('mouseover', e => { if (e.target.closest('a,button,.app-icon,.bento-card,.price-card,.server-row,.chat-row,.track-row,.review-card,.palette-item,.game-card,.bot-card')) ring.classList.add('hov'); });
document.addEventListener('mouseout', e => { if (e.target.closest('a,button,.app-icon,.bento-card,.price-card,.server-row,.chat-row,.track-row,.review-card,.palette-item,.game-card,.bot-card')) ring.classList.remove('hov'); });
const revObs = new IntersectionObserver(entries => { entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('in'); }); }, { threshold: 0.08 });
$$('.reveal').forEach(el => revObs.observe(el));
window.addEventListener('scroll', () => {
  const h = document.documentElement;
  const p = h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight) * 100;
  const bar = $('#scroll-progress'); if (bar) bar.style.width = p + '%';
});
function updateClock() {
  const n = new Date();
  const t = n.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
  const d = n.toLocaleDateString('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' });
  if ($('#phone-time')) $('#phone-time').textContent = t;
  if ($('#phone-home-clock')) $('#phone-home-clock').textContent = t;
  if ($('#phone-home-date')) $('#phone-home-date').textContent = d;
}
setInterval(updateClock, 1000); updateClock();

/* ============ AUDIO ENGINE & SEQUENCER ============ */
class AudioEngine {
  constructor() {
    const AC = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AC();
    
    // Master chain
    this.master = this.ctx.createGain();
    this.master.gain.value = state.volume;
    
    this.comp = this.ctx.createDynamicsCompressor();
    this.comp.threshold.value = -18;
    this.comp.knee.value = 12;
    this.comp.ratio.value = 4;
    this.comp.attack.value = 0.003;
    this.comp.release.value = 0.25;

    this.master.connect(this.comp);
    this.comp.connect(this.ctx.destination);

    // Reverb Send
    this.reverb = this.ctx.createConvolver();
    this.reverb.buffer = this._makeIR(2.5, 2.0);
    this.revGain = this.ctx.createGain();
    this.revGain.gain.value = 0.3;
    this.revGain.connect(this.reverb);
    this.reverb.connect(this.master);

    // Delay Send
    this.delay = this.ctx.createDelay(1.0);
    this.delay.delayTime.value = 0.375; // 3/16 note at 120bpm
    this.delayFb = this.ctx.createGain();
    this.delayFb.gain.value = 0.35;
    this.delayWet = this.ctx.createGain();
    this.delayWet.gain.value = 0.25;
    this.delay.connect(this.delayFb);
    this.delayFb.connect(this.delay);
    this.delay.connect(this.delayWet);
    this.delayWet.connect(this.master);
    this.delayWet.connect(this.revGain); // Delay into reverb

    // Analyzer
    this.analyser = this.ctx.createAnalyser();
    this.analyser.fftSize = 128;
    this.master.connect(this.analyser);
  }

  resume() { if (this.ctx.state === 'suspended') this.ctx.resume(); }
  setVolume(v) { this.master.gain.setTargetAtTime(v, this.ctx.currentTime, 0.02); }

  _makeIR(duration, decay) {
    const rate = this.ctx.sampleRate;
    const length = rate * duration;
    const impulse = this.ctx.createBuffer(2, length, rate);
    for (let i = 0; i < 2; i++) {
      const channel = impulse.getChannelData(i);
      for (let j = 0; j < length; j++) {
        channel[j] = (Math.random() * 2 - 1) * Math.pow(1 - j / length, decay);
      }
    }
    return impulse;
  }

  midiToFreq(m) { return 440 * Math.pow(2, (m - 69) / 12); }

  playKick(t, vol = 1) {
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(150, t);
    o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.4);
    o.connect(g); g.connect(this.master);
    o.start(t); o.stop(t + 0.45);
  }

  playSnare(t, vol = 1) {
    // Noise part
    const buf = this.ctx.createBuffer(1, this.ctx.sampleRate * 0.2, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource(); src.buffer = buf;
    const bp = this.ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1800;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol * 0.6, t);
    g.gain.exponentialRampToValueAtTime(0.01, t + 0.15);
    src.connect(bp); bp.connect(g); g.connect(this.master);
    g.connect(this.revGain); // Send to reverb
    src.start(t);

    // Body part
    const o = this.ctx.createOscillator(), og = this.ctx.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(180, t);
    o.frequency.exponentialRampToValueAtTime(90, t + 0.1);
    og.gain.setValueAtTime(vol * 0.5, t);
    og.gain.exponentialRampToValueAtTime(0.01, t + 0.1);
    o.connect(og); og.connect(this.master);
    o.start(t); o.stop(t + 0.15);
  }

  playHat(t, vol = 1, open = false) {
    const buf = this.ctx.createBuffer(1, this.ctx.sampleRate * (open ? 0.3 : 0.05), this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource(); src.buffer = buf;
    const hp = this.ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 8000;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol * 0.15, t);
    g.gain.exponentialRampToValueAtTime(0.01, t + (open ? 0.25 : 0.05));
    src.connect(hp); hp.connect(g); g.connect(this.master);
    src.start(t);
  }

  playBass(t, note, dur, vol = 0.4) {
    const o = this.ctx.createOscillator(), g = this.ctx.createGain(), f = this.ctx.createBiquadFilter();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(this.midiToFreq(note), t);
    f.type = 'lowpass';
    f.frequency.setValueAtTime(400, t);
    f.frequency.exponentialRampToValueAtTime(100, t + dur * 0.8);
    f.Q.value = 4;
    
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.01, t + dur);
    
    o.connect(f); f.connect(g); g.connect(this.master);
    o.start(t); o.stop(t + dur + 0.1);

    // Sub layer
    const sub = this.ctx.createOscillator(), subG = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(this.midiToFreq(note - 12), t);
    subG.gain.setValueAtTime(0, t);
    subG.gain.linearRampToValueAtTime(vol * 0.8, t + 0.02);
    subG.gain.exponentialRampToValueAtTime(0.01, t + dur);
    sub.connect(subG); subG.connect(this.master);
    sub.start(t); sub.stop(t + dur + 0.1);
  }

  playPad(t, notes, dur, vol = 0.1) {
    notes.forEach(note => {
      const o = this.ctx.createOscillator(), g = this.ctx.createGain(), f = this.ctx.createBiquadFilter();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(this.midiToFreq(note), t);
      o.detune.setValueAtTime((Math.random() - 0.5) * 20, t); // Detune for chorus effect
      
      f.type = 'lowpass';
      f.frequency.setValueAtTime(1200, t);
      f.Q.value = 1;
      
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.5); // Slow attack
      g.gain.setValueAtTime(vol, t + dur * 0.7);
      g.gain.exponentialRampToValueAtTime(0.01, t + dur);
      
      o.connect(f); f.connect(g); g.connect(this.master);
      g.connect(this.revGain);
      o.start(t); o.stop(t + dur + 0.1);
    });
  }

  playPluck(t, note, vol = 0.2) {
    const o = this.ctx.createOscillator(), g = this.ctx.createGain(), f = this.ctx.createBiquadFilter();
    o.type = 'square';
    o.frequency.setValueAtTime(this.midiToFreq(note), t);
    
    f.type = 'lowpass';
    f.frequency.setValueAtTime(4000, t);
    f.frequency.exponentialRampToValueAtTime(800, t + 0.2);
    
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.01, t + 0.3);
    
    o.connect(f); f.connect(g); g.connect(this.master);
    g.connect(this.delayWet); // Send to delay
    o.start(t); o.stop(t + 0.4);
  }
}

let AE = null;
function getAE() { if (!AE) AE = new AudioEngine(); return AE; }

/* ============ TRACKS & SEQUENCER ============ */
const TRACKS = [
  { 
    name: 'Neon Drift', artist: 'Synthwave', bpm: 110, icon: '🌆', c1: '#8b5cf6', c2: '#22d3ee', swing: 0.1,
    chords: [[57,60,64],[53,57,60],[48,52,55],[55,59,62]], // Am, F, C, G
    bass: [45, 41, 36, 43],
    arp: [0, 1, 2, 1, 0, 2, 1, 2, 0, 1, 2, 1, 0, 2, 1, 2],
    drums: { kick: 'x.......x.......', snare: '....x.......x...', hat: '..x...x...x...x.' }
  },
  { 
    name: 'Gravel Flow', artist: 'Lo-fi', bpm: 82, icon: '🌙', c1: '#6366f1', c2: '#ec4899', swing: 0.25,
    chords: [[50,53,57],[46,50,53],[48,52,55],[43,46,50]], // Dm, Bb, C, Gm
    bass: [38, 34, 36, 31],
    arp: [0, 0, 0, 0, 1, 0, 0, 0, 2, 0, 0, 0, 1, 0, 0, 0], // sparse
    drums: { kick: 'x.....x.x.......', snare: '....x.......x...', hat: '..x...x...x...x.' }
  },
  { 
    name: 'Cyber Rain', artist: 'Ambient', bpm: 65, icon: '💧', c1: '#0ea5e9', c2: '#22d3ee', swing: 0,
    chords: [[48,51,55,58],[46,50,53,57],[43,46,50,53],[41,45,48,52]],
    bass: [36, 34, 31, 29],
    arp: [], // no arp
    drums: { kick: 'x...............', snare: '................', hat: '..x.......x.....' }
  },
  { 
    name: 'Pixel Riot', artist: 'Chiptune', bpm: 140, icon: '👾', c1: '#a3e635', c2: '#22d3ee', swing: 0,
    chords: [[52,55,59],[55,59,62],[48,52,55],[50,53,57]], // Em, G, C, D
    bass: [40, 43, 36, 38],
    arp: [0, 1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3],
    drums: { kick: 'x...x...x...x.x.', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.' }
  },
  { 
    name: 'Dark Phonk', artist: 'Phonk', bpm: 132, icon: '💀', c1: '#f43f5e', c2: '#8b5cf6', swing: 0.15,
    chords: [[53,56,60],[53,56,60],[51,55,58],[51,55,58]], // Fm, Eb
    bass: [41, 41, 39, 39],
    arp: [],
    drums: { kick: 'x..x..x...x..x..', snare: '....x.......x...', hat: '..x...x...x...x.' }
  },
  { 
    name: 'Deep Space', artist: 'Drum & Bass', bpm: 174, icon: '🛸', c1: '#22d3ee', c2: '#a3e635', swing: 0.05,
    chords: [[50,53,57],[50,53,57],[48,52,55],[46,50,53]],
    bass: [38, 38, 36, 34],
    arp: [0, 1, 2, 1, 0, 1, 2, 1, 0, 1, 2, 1, 0, 1, 2, 1],
    drums: { kick: 'x.....x.x.......', snare: '....x.....x.x...', hat: 'x.xxx.xxx.xxx.xx' }
  }
];

class Sequencer {
  constructor() {
    this.currentTrack = 0;
    this.isPlaying = false;
    this.current16thNote = 0;
    this.nextNoteTime = 0;
    this.timerID = null;
    this.lookahead = 25.0; // ms
    this.scheduleAheadTime = 0.1; // sec
    this.vizRaf = 0;
  }

  get track() { return TRACKS[this.currentTrack]; }

  nextNote() {
    const secondsPerBeat = 60.0 / this.track.bpm;
    this.nextNoteTime += 0.25 * secondsPerBeat; // 16th note
    this.current16thNote = (this.current16thNote + 1) % 16;
  }

  scheduleNote(beatNumber, time) {
    const tr = this.track;
    const ae = getAE();

    // Apply swing (delay off-beats)
    let swingOffset = 0;
    if (beatNumber % 2 !== 0) {
      swingOffset = (60.0 / tr.bpm) * 0.25 * (tr.swing || 0);
    }
    const t = time + swingOffset;

    // Drums
    if (tr.drums.kick[beatNumber] === 'x') ae.playKick(t, 0.8);
    if (tr.drums.snare[beatNumber] === 'x') ae.playSnare(t, 0.7);
    if (tr.drums.hat[beatNumber] === 'x') ae.playHat(t, 0.6, false);

    // Bass (on every quarter note)
    if (beatNumber % 4 === 0) {
      const chordIndex = Math.floor(beatNumber / 4);
      const rootNote = tr.bass[chordIndex % tr.bass.length];
      if (rootNote) ae.playBass(t, rootNote, 0.4); // duration roughly 0.4s
    }

    // Chords (on bar start)
    if (beatNumber === 0) {
      const chord = tr.chords[Math.floor(Math.random() * tr.chords.length)]; // Random chord from progression
      ae.playPad(t, chord.map(n => n + 12), 3.0, 0.08);
    }

    // Arp / Lead
    if (tr.arp.length > 0) {
      const arpNote = tr.arp[beatNumber];
      const chordIndex = Math.floor(beatNumber / 4);
      const chord = tr.chords[chordIndex % tr.chords.length];
      const noteToPlay = chord[arpNote] + 24; // Up 2 octaves
      ae.playPluck(t, noteToPlay, 0.15);
    }
  }

  draw() {
    if (!this.isPlaying) return;
    const time = getAE().ctx.currentTime;
    while (this.nextNoteTime < time + this.scheduleAheadTime) {
      this.scheduleNote(this.current16thNote, this.nextNoteTime);
      this.nextNote();
    }
    this.timerID = setTimeout(() => this.draw(), this.lookahead);
  }

  start() {
    const ae = getAE();
    ae.resume();
    this.isPlaying = true;
    this.current16thNote = 0;
    this.nextNoteTime = ae.ctx.currentTime + 0.05;
    this.draw();
    this.updateUI();
    this.vizLoop();
  }

  stop() {
    this.isPlaying = false;
    clearTimeout(this.timerID);
    cancelAnimationFrame(this.vizRaf);
    this.updateUI();
  }

  toggle() { this.isPlaying ? this.stop() : this.start(); }
  
  next() {
    this.currentTrack = (this.currentTrack + 1) % TRACKS.length;
    if (this.isPlaying) { this.current16thNote = 0; this.nextNoteTime = getAE().ctx.currentTime + 0.05; }
    this.updateUI();
  }
  
  prev() {
    this.currentTrack = (this.currentTrack - 1 + TRACKS.length) % TRACKS.length;
    if (this.isPlaying) { this.current16thNote = 0; this.nextNoteTime = getAE().ctx.currentTime + 0.05; }
    this.updateUI();
  }
  
  select(i) {
    this.currentTrack = i;
    if (this.isPlaying) { this.current16thNote = 0; this.nextNoteTime = getAE().ctx.currentTime + 0.05; }
    else this.start();
    this.updateUI();
  }

  updateUI() {
    const tr = this.track;
    const art = $('#music-art'); 
    if (art) { art.style.background = `linear-gradient(135deg,${tr.c1},${tr.c2})`; art.textContent = tr.icon; }
    if ($('#music-name')) $('#music-name').textContent = tr.name;
    if ($('#music-artist')) $('#music-artist').textContent = tr.artist + ' · ' + tr.bpm + ' BPM';
    if ($('#music-play-btn')) $('#music-play-btn').textContent = this.isPlaying ? '⏸' : '▶';
    $$('.track-row').forEach((r, i) => r.classList.toggle('active', i === this.currentTrack));
    updateNowPlayingBar();
  }

  vizLoop() {
    cancelAnimationFrame(this.vizRaf);
    const loop = () => {
      if (!this.isPlaying) return;
      const v = $('#music-viz');
      if (v && AE) {
        const data = new Uint8Array(AE.analyser.frequencyBinCount);
        AE.analyser.getByteFrequencyData(data);
        let html = '';
        for (let i = 0; i < 18; i++) { 
          const val = data[i * 2] / 255; 
          html += `<div class="bar" style="height:${Math.max(8, val * 100)}%"></div>`; 
        }
        v.innerHTML = html;
      }
      this.vizRaf = requestAnimationFrame(loop);
    };
    loop();
  }
}
const player = new Sequencer();
window.player = player;

function updateNowPlayingBar() {
  const el = $('#now-playing');
  if (!el) return;
  if (player.isPlaying && state.currentApp !== 'music') {
    el.classList.add('show');
    const tr = player.track;
    const ico = el.querySelector('.np-ico'); if (ico) { ico.style.background = `linear-gradient(135deg,${tr.c1},${tr.c2})`; ico.textContent = tr.icon; }
    const nm = el.querySelector('.np-name'); if (nm) nm.textContent = tr.name;
    const ar = el.querySelector('.np-artist'); if (ar) ar.textContent = tr.artist;
    const ctrl = el.querySelector('.np-ctrl'); if (ctrl) ctrl.textContent = '⏸';
  } else el.classList.remove('show');
}

/* ============ MUSIC APP UI ============ */
function renderMusic() {
  const tr = player.track;
  return `<div class="music-app">
    <div class="music-art" id="music-art" style="background:linear-gradient(135deg,${tr.c1},${tr.c2})">${tr.icon}</div>
    <div><div class="music-name" id="music-name">${tr.name}</div><div class="music-artist" id="music-artist">${tr.artist} · ${tr.bpm} BPM</div></div>
    <div class="music-viz" id="music-viz"></div>
    <div class="music-progress-row"><div class="music-progress-bar"><div class="music-progress-fill" id="music-progress-fill"></div></div><div class="music-progress-times"><span>Live Loop</span><span>${tr.bpm} BPM</span></div></div>
    <div class="music-controls"><button onclick="player.prev()">⏮</button><button class="play-big" id="music-play-btn" onclick="player.toggle()">${player.isPlaying ? '⏸' : '▶'}</button><button onclick="player.next()">⏭</button></div>
    <div class="music-volume-row"><span>🔊</span><input type="range" min="0" max="1" step="0.01" value="${state.volume}" oninput="setVolume(this.value)"></div>
    <div class="music-list">${TRACKS.map((t, i) => `<button class="track-row ${i === player.currentTrack ? 'active' : ''}" onclick="player.select(${i})"><span class="t-ico">${t.icon}</span><span class="t-meta"><span class="t-name">${t.name}</span><span class="t-artist">${t.artist} · ${t.bpm}</span></span></button>`).join('')}</div>
  </div>`;
}
function initMusic() { getAE().resume(); player.updateUI(); if (player.isPlaying) player.vizLoop(); addCleanup(() => { cancelAnimationFrame(player.vizRaf); }); }
function setVolume(v) { state.volume = +v; save(); if (AE) AE.setVolume(+v); }

/* ============ APPS REGISTRY ============ */
const APPS = {
  vpn: { name: 'VPN', icon: '🛡️', render: renderVPN, init: initVPN },
  music: { name: 'Музыка', icon: '🎵', render: renderMusic, init: initMusic },
  synth: { name: 'Синтез', icon: '🎹', render: renderSynth, init: initSynth },
  drum: { name: 'Драм', icon: '🥁', render: renderDrum, init: initDrum },
  camera: { name: 'Камера', icon: '📷', render: renderCamera, init: initCamera },
  gallery: { name: 'Галерея', icon: '🖼️', render: renderGallery },
  recorder: { name: 'Диктофон', icon: '🎙️', render: renderRecorder, init: initRecorder },
  weather: { name: 'Погода', icon: '🌤️', render: renderWeather },
  chat: { name: 'Чаты', icon: '💬', render: renderChat, init: initChat },
  ai: { name: 'AI', icon: '🤖', render: renderAI, init: initAI },
  bots: { name: 'Боты', icon: '🦾', render: renderBots },
  games: { name: 'Игры', icon: '🎮', render: renderGames, init: initGames },
  draw: { name: 'Рисовалка', icon: '🎨', render: renderDraw, init: initDraw },
  todo: { name: 'Задачи', icon: '✅', render: renderTodo, init: initTodo },
  timer: { name: 'Таймер', icon: '⏱️', render: renderTimer, init: initTimer },
  terminal: { name: 'Терминал', icon: '💻', render: renderTerminal, init: initTerminal },
  flashlight: { name: 'Фонарик', icon: '🔦', render: renderFlashlight, init: initFlashlight },
  matrix: { name: 'Матрица', icon: '🟢', render: renderMatrix, init: initMatrix },
  calc: { name: 'Калькулятор', icon: '🧮', render: renderCalc, init: initCalc },
  notes: { name: 'Заметки', icon: '📝', render: renderNotes, init: initNotes },
  vault: { name: 'Сейф', icon: '🔑', render: renderVault, init: initVault },
  speed: { name: 'Спидтест', icon: '📈', render: renderSpeed, init: initSpeed },
  settings: { name: 'Настройки', icon: '⚙️', render: renderSettings }
};
const APP_ORDER = ['vpn', 'music', 'synth', 'drum', 'camera', 'gallery', 'recorder', 'weather', 'chat', 'ai', 'bots', 'games', 'draw', 'todo', 'timer', 'terminal', 'flashlight', 'matrix', 'calc', 'notes', 'vault', 'speed', 'settings'];
const DOCK = ['vpn', 'music', 'camera', 'chat'];

/* ============ PHONE LOGIC ============ */
let cleanups = [];
function addCleanup(fn) { cleanups.push(fn); }
function runCleanups() { cleanups.forEach(f => { try { f(); } catch (e) {} }); cleanups = []; }

function renderHome() {
  const grid = $('#app-grid'); const dock = $('#phone-dock');
  if (grid) grid.innerHTML = APP_ORDER.map(id => `<button class="app-icon" onclick="openApp('${id}')"><span class="box app-${id}">${APPS[id].icon}</span><span class="label">${APPS[id].name}</span></button>`).join('');
  if (dock) dock.innerHTML = DOCK.map(id => `<button class="app-icon" onclick="openApp('${id}')"><span class="box app-${id}">${APPS[id].icon}</span></button>`).join('');
}
function openApp(id) {
  runCleanups();
  const a = APPS[id]; if (!a) return;
  state.currentApp = id;
  $('#app-title').textContent = a.name;
  const c = $('#app-content');
  const noScroll = ['chat', 'ai', 'terminal', 'flashlight', 'matrix', 'camera', 'draw'].includes(id);
  c.innerHTML = `<div class="app-scroll ${noScroll ? 'no-scroll-y' : ''}">${a.render()}</div>`;
  c.scrollTop = 0;
  $('#app-screen').classList.add('active');
  if (a.init) a.init();
  updateNowPlayingBar();
}
function closeApp() { runCleanups(); state.currentApp = null; $('#app-screen').classList.remove('active'); updateNowPlayingBar(); }

function toggleFullscreen(force) {
  const wrap = $('#phone-wrap');
  state.isFullscreen = typeof force === 'boolean' ? force : !state.isFullscreen;
  wrap.classList.toggle('fullscreen', state.isFullscreen);
  document.body.classList.toggle('no-scroll', state.isFullscreen);
  const btn = $('#fs-btn');
  if (btn) { btn.textContent = state.isFullscreen ? '✕' : '⛶'; btn.title = state.isFullscreen ? 'Свернуть' : 'Развернуть'; }
}
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && state.isFullscreen && !$('#palette-overlay').classList.contains('show')) toggleFullscreen(false);
});
$('#phone-wrap').addEventListener('click', e => { if (state.isFullscreen && e.target === $('#phone-wrap')) toggleFullscreen(false); });

function applyVisuals() {
  document.body.dataset.theme = state.theme;
  const scr = $('#phone-screen'); if (scr) scr.className = `phone-screen wall-${state.wallpaper}`;
  const dev = $('#phone-device'); if (dev) dev.className = `phone-device ${state.case}`;
  updatePlanUI();
}
function cycleWallpaper() { state.wallpaper = (state.wallpaper % 5) + 1; save(); applyVisuals(); }
function cycleCase() { const c = ['black', 'silver', 'neon']; state.case = c[(c.indexOf(state.case) + 1) % 3]; save(); applyVisuals(); }
function setWall(n) { state.wallpaper = n; save(); applyVisuals(); if (state.currentApp === 'settings') openApp('settings'); }
function setCase(c) { state.case = c; save(); applyVisuals(); if (state.currentApp === 'settings') openApp('settings'); }
function setTheme(t) { state.theme = t; save(); document.body.dataset.theme = t; toggleThemeModal(false); if (state.currentApp === 'settings') openApp('settings'); }
function toggleThemeModal(force) { const m = $('#theme-modal'); if (!m) return; const show = typeof force === 'boolean' ? force : !m.classList.contains('show'); m.classList.toggle('show', show); }
function updatePlanUI() { const badge = $('#pro-badge'); if (!badge) return; badge.className = 'pro-badge ' + state.plan; badge.textContent = state.plan === 'free' ? 'FREE' : state.plan === 'pro' ? '👑 PRO' : '💎 ULTRA'; }
function choosePlan(p) { state.plan = p; save(); updatePlanUI(); toast(p === 'free' ? 'Базовый тариф' : p.toUpperCase() + ' активирован', p === 'free' ? '🪨' : '👑'); haptic(30); if (state.currentApp === 'settings') openApp('settings'); }

/* ============ PALETTE ============ */
let paletteActive = 0;
function openPalette() { const o = $('#palette-overlay'); if (!o) return; o.classList.add('show'); renderPalette(''); setTimeout(() => { const i = $('#palette-input'); if (i) { i.value = ''; i.focus(); } }, 50); }
function closePalette() { const o = $('#palette-overlay'); if (o) o.classList.remove('show'); }
function renderPalette(query) {
  const list = $('#palette-list'); if (!list) return;
  const q = (query || '').toLowerCase().trim();
  const items = [];
  APP_ORDER.forEach(id => { if (!q || APPS[id].name.toLowerCase().includes(q) || id.includes(q)) items.push({ icon: APPS[id].icon, name: APPS[id].name, cat: 'Приложение', act: () => { openApp(id); closePalette(); } }); });
  [['#features', 'Возможности'], ['#phone', 'Устройство'], ['#pricing', 'Тарифы'], ['#reviews', 'Отзывы']].forEach(([href, name]) => { if (!q || name.toLowerCase().includes(q)) items.push({ icon: '📄', name, cat: 'Раздел', act: () => { closePalette(); document.querySelector(href).scrollIntoView({ behavior: 'smooth' }); } }); });
  if (!items.length) { list.innerHTML = '<div class="palette-empty">Ничего не найдено</div>'; return; }
  paletteActive = 0;
  list.innerHTML = items.map((it, i) => `<button class="palette-item ${i === 0 ? 'active' : ''}" data-i="${i}"><span class="pi-ico">${it.icon}</span><span class="pi-name">${it.name}</span><span class="pi-cat">${it.cat}</span></button>`).join('');
  window._paletteItems = items;
  list.querySelectorAll('.palette-item').forEach(b => { b.onclick = () => items[+b.dataset.i].act(); });
}
document.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key === 'k') { e.preventDefault(); openPalette(); }
  if (e.key === 'Escape') closePalette();
  const o = $('#palette-overlay');
  if (o && o.classList.contains('show')) {
    const items = window._paletteItems || [];
    if (e.key === 'ArrowDown') { e.preventDefault(); paletteActive = Math.min(items.length - 1, paletteActive + 1); updatePaletteActive(); }
    if (e.key === 'ArrowUp') { e.preventDefault(); paletteActive = Math.max(0, paletteActive - 1); updatePaletteActive(); }
    if (e.key === 'Enter' && items[paletteActive]) { e.preventDefault(); items[paletteActive].act(); }
  }
});
document.addEventListener('input', e => { if (e.target.id === 'palette-input') renderPalette(e.target.value); });
function updatePaletteActive() { $$('.palette-item').forEach((b, i) => b.classList.toggle('active', i === paletteActive)); const active = $$('.palette-item')[paletteActive]; if (active) active.scrollIntoView({ block: 'nearest' }); }

/* ============ INIT ============ */
function boot() {
  ensureChats();
  ensureAI();
  applyVisuals();
  renderHome();
}
boot();
