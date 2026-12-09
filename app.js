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
const STORAGE_KEY = 'scheben_vpn_v14';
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

/* ============ AUDIO ENGINE ============ */
class AudioEngine {
  constructor() {
    const AC = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AC();
    this.master = this.ctx.createGain(); this.master.gain.value = state.volume;
    this.comp = this.ctx.createDynamicsCompressor();
    this.comp.threshold.value = -18; this.comp.ratio.value = 6;
    this.comp.attack.value = 0.005; this.comp.release.value = 0.3;
    this.lp = this.ctx.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 14000;
    this.reverb = this.ctx.createConvolver(); this.reverb.buffer = this._makeIR(3, 2.5);
    this.revGain = this.ctx.createGain(); this.revGain.gain.value = 0.28;
    this.delay = this.ctx.createDelay(1); this.delay.delayTime.value = 0.375;
    this.delayFb = this.ctx.createGain(); this.delayFb.gain.value = 0.32;
    this.delayWet = this.ctx.createGain(); this.delayWet.gain.value = 0.18;
    this.analyser = this.ctx.createAnalyser(); this.analyser.fftSize = 128;
    this.lp.connect(this.comp); this.comp.connect(this.master);
    this.master.connect(this.analyser); this.analyser.connect(this.ctx.destination);
    this.revGain.connect(this.reverb); this.reverb.connect(this.comp);
    this.delay.connect(this.delayFb); this.delayFb.connect(this.delay);
    this.delay.connect(this.delayWet); this.delayWet.connect(this.comp);
  }
  resume() { if (this.ctx.state === 'suspended') this.ctx.resume(); }
  setVolume(v) { this.master.gain.setTargetAtTime(v, this.ctx.currentTime, 0.02); }
  _makeIR(dur, decay) {
    const rate = this.ctx.sampleRate, len = rate * dur;
    const buf = this.ctx.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
    }
    return buf;
  }
  midi(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  kick(t, gain = 1) {
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    const click = this.ctx.createOscillator(), cg = this.ctx.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
    click.type = 'triangle'; click.frequency.value = 900;
    cg.gain.setValueAtTime(0.25, t); cg.gain.exponentialRampToValueAtTime(0.001, t + 0.02);
    o.connect(g); g.connect(this.lp); click.connect(cg); cg.connect(this.lp);
    o.start(t); o.stop(t + 0.45); click.start(t); click.stop(t + 0.03);
  }
  snare(t, gain = 1) {
    const noise = this.ctx.createBufferSource();
    const buf = this.ctx.createBuffer(1, this.ctx.sampleRate * 0.2, this.ctx.sampleRate);
    const d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    noise.buffer = buf;
    const bp = this.ctx.createBiquadFilter(); bp.type = 'highpass'; bp.frequency.value = 1500;
    const ng = this.ctx.createGain(); ng.gain.setValueAtTime(gain * 0.5, t); ng.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    noise.connect(bp); bp.connect(ng); ng.connect(this.lp);
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = 'triangle'; o.frequency.setValueAtTime(180, t); o.frequency.exponentialRampToValueAtTime(90, t + 0.08);
    g.gain.setValueAtTime(gain * 0.4, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
    o.connect(g); g.connect(this.lp);
    noise.start(t); o.start(t); o.stop(t + 0.12);
    const send = this.ctx.createGain(); send.gain.value = 0.15; ng.connect(send); send.connect(this.revGain);
  }
  hat(t, open = false, gain = 1) {
    const len = open ? 0.3 : 0.05;
    const buf = this.ctx.createBuffer(1, this.ctx.sampleRate * len, this.ctx.sampleRate);
    const d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource(); src.buffer = buf;
    const hp = this.ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 8000;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain * 0.08, t); g.gain.exponentialRampToValueAtTime(0.001, t + len);
    src.connect(hp); hp.connect(g); g.connect(this.lp); src.start(t);
  }
  clap(t) {
    for (let i = 0; i < 3; i++) {
      const dt = t + i * 0.012;
      const buf = this.ctx.createBuffer(1, this.ctx.sampleRate * 0.03, this.ctx.sampleRate);
      const d = buf.getChannelData(0); for (let j = 0; j < d.length; j++) d[j] = Math.random() * 2 - 1;
      const src = this.ctx.createBufferSource(); src.buffer = buf;
      const bp = this.ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1200; bp.Q.value = 1.2;
      const g = this.ctx.createGain(); g.gain.setValueAtTime(0.22, dt); g.gain.exponentialRampToValueAtTime(0.001, dt + 0.06);
      src.connect(bp); bp.connect(g); g.connect(this.lp); src.start(dt);
    }
  }
  synth(t, freq, dur, type = 'sawtooth', gain = 0.12, opts = {}) {
    const o = this.ctx.createOscillator(), g = this.ctx.createGain(), f = this.ctx.createBiquadFilter();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (opts.detune) o.detune.value = opts.detune;
    f.type = 'lowpass'; f.frequency.setValueAtTime(opts.cutoff || 2200, t);
    if (opts.cutoffEnd) f.frequency.exponentialRampToValueAtTime(opts.cutoffEnd, t + dur);
    f.Q.value = opts.q || 1;
    const a = opts.attack || 0.01, r = opts.release || 0.1;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + a);
    g.gain.setValueAtTime(gain, t + dur * 0.6);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + r);
    o.connect(f); f.connect(g); g.connect(this.lp);
    if (opts.reverb) { const s = this.ctx.createGain(); s.gain.value = opts.reverb; g.connect(s); s.connect(this.revGain); }
    if (opts.delay) { const s = this.ctx.createGain(); s.gain.value = opts.delay; g.connect(s); s.connect(this.delay); }
    o.start(t); o.stop(t + dur + r + 0.05);
  }
  bass(t, midi, dur, gain = 0.22) {
    this.synth(t, this.midi(midi), dur, 'sawtooth', gain, { cutoff: 400, cutoffEnd: 120, q: 6, release: 0.06 });
    this.synth(t, this.midi(midi) / 2, dur, 'sine', gain * 0.6, { cutoff: 200, release: 0.04 });
  }
}
let AE = null;
function getAE() { if (!AE) AE = new AudioEngine(); return AE; }

/* ============ TRACKS ============ */
const TRACKS = [
  { name: 'Neon Drift', artist: 'Synthwave', icon: '🌆', bpm: 108, c1: '#8b5cf6', c2: '#22d3ee',
    chords: [[57,60,64],[53,57,60],[48,52,55],[55,59,62]],
    patterns: { kick: 'x...x...x...x...', snare: '....x.......x...', hat: '..x...x...x...x.', ohat: '', clap: '' },
    bass: [45,45,41,41,36,36,43,43], lead: [69,72,76,72,74,76,81,76,74,72,69,64,74,72,64,69], leadType: 'sawtooth', leadGain: 0.08, rev: 0.3 },
  { name: 'Gravel Flow', artist: 'Lo-fi', icon: '🌙', bpm: 78, c1: '#6366f1', c2: '#ec4899',
    chords: [[50,53,57],[46,50,53],[48,52,55],[43,46,50]],
    patterns: { kick: 'x.....x.x.......', snare: '....x.......x...', hat: '..x...x...x...x.', ohat: '', clap: '' },
    bass: [38,38,34,34,36,36,31,31], lead: [62,65,69,65,67,69,74,69,67,65,62,57,67,65,57,62], leadType: 'sine', leadGain: 0.06, rev: 0.4 },
  { name: 'Cyber Rain', artist: 'Ambient', icon: '💧', bpm: 60, c1: '#0ea5e9', c2: '#22d3ee',
    chords: [[48,51,55,58],[46,50,53,57],[43,46,50,53],[41,45,48,52]],
    patterns: { kick: 'x...............', snare: '', hat: '..x.......x.....', ohat: '', clap: '' },
    bass: [36,36,34,34,31,31,29,29], lead: [], leadType: 'sine', leadGain: 0, rev: 0.7 },
  { name: 'Pixel Riot', artist: 'Chiptune', icon: '👾', bpm: 140, c1: '#a3e635', c2: '#22d3ee',
    chords: [[52,55,59],[55,59,62],[48,52,55],[50,53,57]],
    patterns: { kick: 'x...x...x...x.x.', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.', ohat: '', clap: '' },
    bass: [40,40,43,43,36,36,38,38], lead: [76,79,83,79,81,83,88,83,81,79,76,71,81,79,71,76], leadType: 'square', leadGain: 0.06, rev: 0.2 },
  { name: 'Dark Phonk', artist: 'Phonk', icon: '💀', bpm: 132, c1: '#f43f5e', c2: '#8b5cf6',
    chords: [[53,56,60],[53,56,60],[51,55,58],[51,55,58]],
    patterns: { kick: 'x..x..x...x..x..', snare: '....x.......x...', hat: '..x...x...x...x.', ohat: '', clap: '....x.......x...' },
    bass: [41,41,41,41,39,39,39,39], lead: [65,68,72,68,65,68,63,68], leadType: 'triangle', leadGain: 0.1, rev: 0.3 },
  { name: 'Trance Gate', artist: 'Trance', icon: '🌌', bpm: 138, c1: '#8b5cf6', c2: '#ec4899',
    chords: [[55,58,62],[53,57,60],[50,53,57],[48,52,55]],
    patterns: { kick: 'x...x...x...x...', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.', ohat: '......x.......x.', clap: '' },
    bass: [43,43,41,41,38,38,36,36], lead: [79,79,82,79,81,79,77,74,72,74,77,79,81,82,81,79], leadType: 'sawtooth', leadGain: 0.09, rev: 0.3 },
  { name: 'Trap Lord', artist: 'Trap', icon: '🔥', bpm: 142, c1: '#fb923c', c2: '#f43f5e',
    chords: [[57,60,64],[57,60,64],[55,59,62],[53,57,60]],
    patterns: { kick: 'x.....x...x.....', snare: '....x.......x...', hat: 'x.xxx.x.xx.x.x.x', ohat: '', clap: '....x.......x...' },
    bass: [45,45,0,45,43,43,0,43], lead: [76,0,0,76,0,79,0,76,0,76,0,79,81,79,76,74], leadType: 'sine', leadGain: 0.1, rev: 0.25 },
  { name: 'Deep Space', artist: 'Drum & Bass', icon: '🛸', bpm: 174, c1: '#22d3ee', c2: '#a3e635',
    chords: [[50,53,57],[50,53,57],[48,52,55],[46,50,53]],
    patterns: { kick: 'x.....x.x.......', snare: '....x.....x.x...', hat: 'x.xxx.xxx.xxx.xx', ohat: '', clap: '' },
    bass: [38,50,38,38,36,48,36,36], lead: [], leadType: 'sawtooth', leadGain: 0, rev: 0.2 },
  { name: 'Sunset Drive', artist: 'Chillwave', icon: '🌅', bpm: 92, c1: '#fb923c', c2: '#ec4899',
    chords: [[52,55,59],[48,52,55],[50,53,57],[47,50,55]],
    patterns: { kick: 'x...x...x...x...', snare: '....x.......x...', hat: '..x...x...x...x.', ohat: '', clap: '' },
    bass: [40,40,36,36,38,38,35,35], lead: [76,79,83,79,76,74,71,74,76,79,83,86,83,79,76,74], leadType: 'triangle', leadGain: 0.07, rev: 0.4 },
  { name: 'Crystal Cavern', artist: 'Fantasy', icon: '💎', bpm: 100, c1: '#22d3ee', c2: '#a78bfa',
    chords: [[57,60,64],[53,57,60],[48,52,55],[55,59,62]],
    patterns: { kick: 'x.......x.......', snare: '....x.......x...', hat: '..x...x...x...x.', ohat: '', clap: '' },
    bass: [45,45,41,41,36,36,43,43], lead: [81,84,88,84,86,88,93,88,86,84,81,76,86,84,76,81], leadType: 'sine', leadGain: 0.06, rev: 0.5 },
  { name: 'Bass Assault', artist: 'Dubstep', icon: '⚡', bpm: 140, c1: '#fbbf24', c2: '#f43f5e',
    chords: [[48,51,55],[48,51,55],[46,50,53],[46,50,53]],
    patterns: { kick: 'x...x.......x...', snare: '....x.......x...', hat: '..x...x...x...x.', ohat: '', clap: '' },
    bass: [36,36,36,36,34,34,34,34], lead: [], leadType: 'sawtooth', leadGain: 0, rev: 0.15 },
  { name: 'Night Runner', artist: 'Outrun', icon: '🏎️', bpm: 118, c1: '#ec4899', c2: '#8b5cf6',
    chords: [[50,53,57],[50,53,57],[48,52,55],[46,50,53]],
    patterns: { kick: 'x...x...x...x...', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.', ohat: '......x.......x.', clap: '' },
    bass: [38,38,38,38,36,36,34,34], lead: [74,77,81,77,79,81,86,81,79,77,74,69,79,77,69,74], leadType: 'sawtooth', leadGain: 0.08, rev: 0.3 }
];

/* ============ MUSIC PLAYER ============ */
class MusicPlayer {
  constructor() {
    this.current = 0; this.playing = false; this.step = 0; this.bar = 0;
    this.startTime = 0; this.vizRaf = 0; this.timer = null; this.uiRaf = 0;
  }
  get track() { return TRACKS[this.current]; }
  play() {
    const ae = getAE(); ae.resume();
    this.playing = true;
    this.step = 0; this.bar = 0;
    this.startTime = ae.ctx.currentTime + 0.05;
    this.scheduleLoop();
    this.updateUI();
    this.updateProgressLoop();
  }
  scheduleLoop() {
    if (!this.playing) return;
    const ae = getAE();
    const stepDur = 60 / this.track.bpm / 4;
    const scheduleAhead = 0.15;
    while (this.startTime < ae.ctx.currentTime + scheduleAhead) {
      this.playStep(this.step, this.bar, this.startTime, stepDur);
      this.step++;
      if (this.step >= 16) { this.step = 0; this.bar++; }
      this.startTime += stepDur;
    }
    this.timer = setTimeout(() => this.scheduleLoop(), 60);
  }
  playStep(step, bar, t, stepDur) {
    const ae = getAE(); const tr = this.track;
    if (tr.patterns.kick[step] === 'x') ae.kick(t, 0.85);
    if (tr.patterns.snare[step] === 'x') ae.snare(t, 0.85);
    if (tr.patterns.clap[step] === 'x') ae.clap(t);
    if (tr.patterns.hat[step] === 'x') ae.hat(t, false, 0.7);
    if (tr.patterns.ohat[step] === 'x') ae.hat(t, true, 0.5);
    if (step % 2 === 0 && tr.bass[step / 2]) ae.bass(t, tr.bass[step / 2], stepDur * 1.8);
    if (step === 0) {
      const chord = tr.chords[bar % tr.chords.length];
      chord.forEach(note => ae.synth(t, ae.midi(note + 12), stepDur * 14, 'triangle', 0.035, { attack: 0.08, release: 0.5, reverb: 0.35, cutoff: 2200 }));
    }
    if (tr.lead && tr.lead[step]) {
      ae.synth(t, ae.midi(tr.lead[step]), stepDur * 0.9, tr.leadType, tr.leadGain, { attack: 0.005, release: 0.15, reverb: tr.rev || 0.2, delay: 0.15, cutoff: 4000 });
    }
  }
  pause() { this.playing = false; clearTimeout(this.timer); this.updateUI(); cancelAnimationFrame(this.uiRaf); }
  toggle() { this.playing ? this.pause() : this.play(); }
  next() {
    if (state.shuffle) { let n = this.current; while (n === this.current) n = rand(0, TRACKS.length - 1); this.current = n; }
    else this.current = (this.current + 1) % TRACKS.length;
    if (this.playing) { this.step = 0; this.bar = 0; this.startTime = getAE().ctx.currentTime + 0.05; }
    this.updateUI();
  }
  prev() { this.current = (this.current - 1 + TRACKS.length) % TRACKS.length; if (this.playing) { this.step = 0; this.bar = 0; this.startTime = getAE().ctx.currentTime + 0.05; } this.updateUI(); }
  select(i) { this.current = i; this.step = 0; this.bar = 0; if (this.playing) this.startTime = getAE().ctx.currentTime + 0.05; else this.play(); this.updateUI(); }
  updateProgressLoop() {
    cancelAnimationFrame(this.uiRaf);
    const loop = () => {
      if (!this.playing) return;
      this.updateProgress();
      this.uiRaf = requestAnimationFrame(loop);
    };
    loop();
  }
  updateProgress() {
    const bar = $('#music-progress-fill');
    const cur = $('#music-progress-cur');
    if (!bar) return;
    const stepDur = 60 / this.track.bpm / 4;
    const total = 16 * stepDur;
    const elapsed = (this.step * stepDur) + (getAE().ctx.currentTime - (this.startTime - stepDur));
    const pos = Math.max(0, Math.min(1, elapsed / total));
    bar.style.width = (pos * 100) + '%';
    if (cur) cur.textContent = '0:' + String(Math.floor(pos * 4)).padStart(2, '0');
  }
  updateUI() {
    const tr = this.track;
    const art = $('#music-art'); if (art) { art.style.background = `linear-gradient(135deg,${tr.c1},${tr.c2})`; art.textContent = tr.icon; }
    if ($('#music-name')) $('#music-name').textContent = tr.name;
    if ($('#music-artist')) $('#music-artist').textContent = tr.artist + ' · ' + tr.bpm + ' BPM';
    if ($('#music-play-btn')) $('#music-play-btn').textContent = this.playing ? '⏸' : '▶';
    $$('.track-row').forEach((r, i) => r.classList.toggle('active', i === this.current));
    const sh = $('#shuffle-btn'), rp = $('#repeat-btn');
    if (sh) sh.classList.toggle('on', state.shuffle);
    if (rp) rp.classList.toggle('on', state.repeat);
    updateNowPlayingBar();
    this.drawViz();
  }
  drawViz() {
    cancelAnimationFrame(this.vizRaf);
    const loop = () => {
      const v = $('#music-viz');
      if (!this.playing || !v || !AE) return;
      const data = new Uint8Array(AE.analyser.frequencyBinCount);
      AE.analyser.getByteFrequencyData(data);
      let html = '';
      for (let i = 0; i < 18; i++) { const val = data[i * 2] / 255; html += `<div class="bar" style="height:${Math.max(8, val * 100)}%"></div>`; }
      v.innerHTML = html;
      this.vizRaf = requestAnimationFrame(loop);
    };
    loop();
  }
}
const player = new MusicPlayer();
window.player = player;

function updateNowPlayingBar() {
  const el = $('#now-playing');
  if (!el) return;
  if (player.playing && state.currentApp !== 'music') {
    el.classList.add('show');
    const tr = player.track;
    const ico = el.querySelector('.np-ico'); if (ico) { ico.style.background = `linear-gradient(135deg,${tr.c1},${tr.c2})`; ico.textContent = tr.icon; }
    const nm = el.querySelector('.np-name'); if (nm) nm.textContent = tr.name;
    const ar = el.querySelector('.np-artist'); if (ar) ar.textContent = tr.artist;
    const ctrl = el.querySelector('.np-ctrl'); if (ctrl) ctrl.textContent = '⏸';
  } else el.classList.remove('show');
}

/* ============ DATA ============ */
const VPN_SERVERS = [
  { flag: '🇳🇱', city: 'Амстердам', country: 'Нидерланды', ping: 23 },
  { flag: '🇩🇪', city: 'Франкфурт', country: 'Германия', ping: 17 },
  { flag: '🇫🇮', city: 'Хельсинки', country: 'Финляндия', ping: 29 },
  { flag: '🇺🇸', city: 'Нью-Йорк', country: 'США', ping: 118 },
  { flag: '🇯🇵', city: 'Токио', country: 'Япония', ping: 182 }
];
const WEATHER_CITIES = [
  { name: 'Москва', flag: '🇷🇺', base: 9, hum: 64 }, { name: 'Санкт-Петербург', flag: '🇷🇺', base: 7, hum: 78 },
  { name: 'Сочи', flag: '🇷🇺', base: 21, hum: 70 }, { name: 'Екатеринбург', flag: '🇷🇺', base: 5, hum: 58 },
  { name: 'Новосибирск', flag: '🇷🇺', base: 3, hum: 61 }
];
const COND = [{ icon: '☀️', text: 'Ясно' }, { icon: '🌤️', text: 'Малооблачно' }, { icon: '⛅', text: 'Переменная облачность' }, { icon: '🌥️', text: 'Облачно' }, { icon: '🌦️', text: 'Небольшой дождь' }, { icon: '🌧️', text: 'Дождь' }, { icon: '⛈️', text: 'Гроза' }, { icon: '🌫️', text: 'Туман' }];
const CONTACTS = [
  { id: 'gravel', name: 'Гравий Иванов', avatar: '🪨', color: '#8b5cf6' },
  { id: 'kira', name: 'Кира', avatar: '🦊', color: '#ec4899' },
  { id: 'bot', name: 'Щебень Bot', avatar: '🤖', color: '#22d3ee' },
  { id: 'team', name: 'Команда Щебня', avatar: '🛠️', color: '#a3e635' },
  { id: 'anon', name: 'Аноним', avatar: '👤', color: '#fb923c' }
];
const REPLY_POOL = {
  gravel: ['Ку! Всё чётко 👍', 'Го вечером в игры?', 'Слышал новый тариф — огонь', 'Пинг 23 мс, летает'],
  kira: ['Привет! 😊', 'Пробовал синтезатор?', 'Трек Neon Drift топ', 'Скинь пароль от вайфая 😅'],
  bot: ['Я Щебень Bot. Чем помочь?', 'Могу про тарифы, погоду или VPN.', 'Мои алгоритмы — щебень высшей пробы.'],
  team: ['Спасибо!', 'Обновление v14 доступно.', 'Если найдёшь баг — напиши.'],
  anon: ['...', 'Ты уверен?', 'Анонимность — это свобода.', 'Кто ты?']
};
const JOKES = ['Почему VPN не ходит в спортзал? Потому что качает трафик.', 'Мой интернет уже в будущем и вернулся.', '— Как называется камень, который всё знает? — Щебень-эрудит.', 'Программист ставит VPN. Теперь его не видит никто.', '— Почему пакеты не ссорятся? — Всегда по маршруту.', 'Мой пароль — «12345». Шучу, AES-256.', 'Что сказал файрвол? «Я всё видел»', 'Щебень VPN такой приватный, что даже я не знаю, кто ты.'];
const PHRASES = [{ ru: 'Привет, как дела?', en: 'Hi, how are you?' }, { ru: 'Мне нужен VPN', en: 'I need a VPN' }, { ru: 'Где ближайший сервер?', en: 'Where is the nearest server?' }, { ru: 'Спасибо за помощь', en: 'Thank you for your help' }, { ru: 'Сколько это стоит?', en: 'How much does it cost?' }, { ru: 'До встречи', en: 'See you later' }];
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
    return { d: days[(todayIdx + i) % 7], icon: cc.icon, min: Math.round(c.base - 4 + pseudo(s + 1) * 4), max: Math.round(c.base + 3 + pseudo(s + 2) * 6) };
  });
  return { city: c, now, cond, wind, hum, feels, forecast };
}

/* ============ VPN ============ */
let vpnInterval = null, vpnSince = null;
function renderVPN() {
  const on = state.vpnConnected || false;
  return `<div class="vpn-hero"><div class="vpn-orb ${on ? 'on' : ''}" id="vpn-orb"><button class="vpn-power" id="vpn-power">⏻</button></div><div class="vpn-state" id="vpn-state">${on ? 'Защищено' : 'Не защищено'}</div><div class="vpn-sub" id="vpn-sub">${on ? 'Трафик зашифрован' : 'Ваш IP виден'}</div></div>
  <div class="vpn-stats"><div class="stat"><b id="vpn-dl">${on ? '84' : '0'}</b><small>Мбит/с ↓</small></div><div class="stat"><b id="vpn-ul">${on ? '31' : '0'}</b><small>Мбит/с ↑</small></div><div class="stat"><b id="vpn-ping">${VPN_SERVERS[state.vpnServer].ping}</b><small>пинг</small></div></div>
  <div class="card"><div class="card-title">Сервер</div>${VPN_SERVERS.map((v, i) => `<button class="server-row ${i === state.vpnServer ? 'active' : ''}" onclick="selectServer(${i})"><span class="flag">${v.flag}</span><span class="server-info"><b>${v.city}</b><small>${v.country}</small></span><span class="server-ping">${v.ping} мс</span>${i === state.vpnServer ? '<span class="check">✓</span>' : ''}</button>`).join('')}</div>
  <div class="vpn-timer" id="vpn-timer">—</div>`;
}
function initVPN() { $('#vpn-power').onclick = toggleVPN; startVPNTicker(); refreshVPN(); addCleanup(() => clearInterval(vpnInterval)); }
function toggleVPN() {
  state.vpnConnected = !state.vpnConnected;
  if (state.vpnConnected) { vpnSince = Date.now(); toast('VPN подключён', '🛡️'); haptic(20); }
  else { vpnSince = null; toast('VPN отключён', '⚠️'); }
  startVPNTicker(); refreshVPN();
}
function selectServer(i) { state.vpnServer = i; save(); openApp('vpn'); }
function startVPNTicker() { clearInterval(vpnInterval); updateVPNTicker(); updateVPNStats(); if (state.vpnConnected) vpnInterval = setInterval(() => { updateVPNTicker(); updateVPNStats(); }, 1000); }
function refreshVPN() {
  if (!$('#vpn-state')) return;
  const on = !!state.vpnConnected, s = VPN_SERVERS[state.vpnServer];
  $('#vpn-state').textContent = on ? 'Защищено' : 'Не защищено';
  $('#vpn-sub').textContent = on ? 'Трафик зашифрован · ' + s.city : 'Ваш IP виден провайдеру';
  $('#vpn-orb').classList.toggle('on', on);
  $('#vpn-ping').textContent = s.ping;
  $$('.server-row').forEach((r, i) => r.classList.toggle('active', i === state.vpnServer));
  updateVPNTicker(); updateVPNStats();
}
function updateVPNTicker() {
  const el = $('#vpn-timer'); if (!el) return;
  if (!state.vpnConnected || !vpnSince) { el.textContent = '—'; return; }
  const sec = Math.floor((Date.now() - vpnSince) / 1000);
  el.textContent = [Math.floor(sec / 3600), Math.floor(sec / 60) % 60, sec % 60].map(n => String(n).padStart(2, '0')).join(':');
}
function updateVPNStats() { if (!$('#vpn-dl')) return; if (state.vpnConnected) { $('#vpn-dl').textContent = rand(60, 95); $('#vpn-ul').textContent = rand(20, 45); } else { $('#vpn-dl').textContent = '0'; $('#vpn-ul').textContent = '0'; } }

/* ============ WEATHER ============ */
function renderWeather() {
  const w = getWeather(state.weatherCity);
  return `<div class="p-h1">Погода</div><div class="city-chips">${WEATHER_CITIES.map((c, i) => `<button class="chip ${i === state.weatherCity ? 'active' : ''}" onclick="setWeatherCity(${i})">${c.flag} ${c.name}</button>`).join('')}</div>
  <div class="weather-now"><div class="weather-top"><div><div class="weather-temp">${w.now > 0 ? '+' : ''}${w.now}°</div><div class="weather-cond">${w.cond.text} · ощущается ${w.feels > 0 ? '+' : ''}${w.feels}°</div></div><div class="weather-icon">${w.cond.icon}</div></div>
  <div class="weather-details"><div><b>${w.wind}</b><small>ветер, м/с</small></div><div><b>${w.hum}%</b><small>влажность</small></div><div><b>${w.city.name}</b><small>город</small></div></div></div>
  <div class="card"><div class="card-title">Прогноз на 5 дней</div>${w.forecast.map(f => `<div class="forecast-row"><span>${f.d}</span><span class="f-icon">${f.icon}</span><span class="f-temp">${f.min > 0 ? '+' : ''}${f.min}° / ${f.max > 0 ? '+' : ''}${f.max}°</span></div>`).join('')}</div>`;
}
function setWeatherCity(i) { state.weatherCity = i; save(); openApp('weather'); }

/* ============ CHAT ============ */
function defaultChats() {
  return {
    gravel: [{ from: 'them', text: 'Как VPN?', time: '09:12' }, { from: 'me', text: '23 мс до Амстердама', time: '09:13' }, { from: 'them', text: '🪨', time: '09:14' }],
    kira: [{ from: 'them', text: 'Синтезатор заценил?', time: 'Вчера' }, { from: 'me', text: 'Космос 🚀', time: 'Вчера' }],
    bot: [{ from: 'them', text: 'Я Щебень Bot. Напиши «помощь».', time: '08:00' }],
    team: [{ from: 'them', text: 'Добро пожаловать!', time: 'Пн' }],
    anon: [{ from: 'them', text: 'Твой секрет в безопасности.', time: '??:??' }]
  };
}
function ensureChats() { if (!state.chats || !Object.keys(state.chats).length) state.chats = defaultChats(); CONTACTS.forEach(c => { if (!state.chats[c.id]) state.chats[c.id] = []; }); }
function renderChat() { return state.activeChat ? chatThreadHTML(state.activeChat) : chatListHTML(); }
function chatListHTML() {
  return `<div class="p-h1">Сообщения</div><div class="p-sub">${CONTACTS.length} диалогов</div>${CONTACTS.map(c => { const msgs = state.chats[c.id] || []; const last = msgs[msgs.length - 1]; return `<button class="chat-row" onclick="openChat('${c.id}')"><span class="chat-avatar" style="background:${c.color}22;border-color:${c.color}66">${c.avatar}</span><span class="chat-main"><span class="chat-name">${esc(c.name)}</span><span class="chat-last">${last ? esc(last.text.slice(0, 36)) : 'Нет сообщений'}</span></span><span class="chat-meta">${last ? last.time : ''}</span></button>`; }).join('')}`;
}
function chatThreadHTML(id) {
  const c = CONTACTS.find(x => x.id === id); const msgs = state.chats[id] || [];
  return `<div class="chat-thread-wrap"><div class="chat-head"><button class="back-btn" onclick="backToChats()">←</button><span class="chat-avatar" style="background:${c.color}22;border-color:${c.color}66">${c.avatar}</span><div><div class="chat-name">${esc(c.name)}</div><div class="chat-online">в сети</div></div></div>
  <div class="chat-thread" id="chat-thread">${msgs.map(m => `<div class="msg ${m.from === 'me' ? 'me' : 'them'}"><div class="bubble">${esc(m.text)}</div><div class="msg-time">${m.time}</div></div>`).join('')}</div>
  <div class="chat-input-row"><input id="chat-input" placeholder="Сообщение..." onkeydown="if(event.key==='Enter')sendChat()"><button class="send-btn" onclick="sendChat()">➤</button></div></div>`;
}
function initChat() { const t = $('#chat-thread'); if (t) t.scrollTop = t.scrollHeight; const i = $('#chat-input'); if (i) i.focus(); }
function refreshChat() { if (state.currentApp !== 'chat') return; const c = $('#app-content'); if (!c) return; c.innerHTML = `<div class="app-scroll no-scroll-y">${renderChat()}</div>`; const t = $('#chat-thread'); if (t) t.scrollTop = t.scrollHeight; const i = $('#chat-input'); if (i) i.focus(); }
function openChat(id) { state.activeChat = id; refreshChat(); }
function backToChats() { state.activeChat = null; refreshChat(); }
function sendChat() {
  const i = $('#chat-input'); if (!i) return;
  const text = i.value.trim(); if (!text || !state.activeChat) return;
  const id = state.activeChat;
  state.chats[id].push({ from: 'me', text, time: nowTime() }); i.value = ''; save(); refreshChat();
  setTimeout(() => { if (!state.chats[id]) return; state.chats[id].push({ from: 'them', text: pick(REPLY_POOL[id] || ['👍']), time: nowTime() }); save(); refreshChat(); }, 900 + Math.random() * 1000);
}

/* ============ AI ============ */
let aiTyping = false, aiTimer = null;
function ensureAI() { if (!state.ai || !state.ai.length) state.ai = [{ role: 'ai', text: 'Привет! Я Щебень AI. Спроси про тарифы, VPN, погоду, синтезатор или попроси посчитать.' }]; }
function renderAI() {
  return `<div class="ai-wrap"><div class="ai-head"><div class="ai-avatar">🤖</div><div><div class="chat-name">Щебень AI</div><div class="chat-online">онлайн</div></div></div>
  <div class="ai-thread" id="ai-thread">${state.ai.map(m => `<div class="ai-msg ${m.role === 'me' ? 'user' : 'bot'}">${esc(m.text)}</div>`).join('')}${aiTyping ? `<div class="ai-msg bot typing"><i></i><i></i><i></i></div>` : ''}</div>
  <div class="chat-input-row"><input id="ai-input" placeholder="Спроси..." onkeydown="if(event.key==='Enter')sendAI()"><button class="send-btn" onclick="sendAI()">➤</button></div></div>`;
}
function initAI() { const t = $('#ai-thread'); if (t) t.scrollTop = t.scrollHeight; const i = $('#ai-input'); if (i) i.focus(); }
function refreshAI() { if (state.currentApp !== 'ai') return; const c = $('#app-content'); if (!c) return; c.innerHTML = `<div class="app-scroll no-scroll-y">${renderAI()}</div>`; const t = $('#ai-thread'); if (t) t.scrollTop = t.scrollHeight; const i = $('#ai-input'); if (i) i.focus(); }
function sendAI() {
  const i = $('#ai-input'); if (!i) return;
  const text = i.value.trim(); if (!text) return;
  state.ai.push({ role: 'me', text }); aiTyping = true; i.value = ''; save(); refreshAI();
  clearTimeout(aiTimer);
  aiTimer = setTimeout(() => { const reply = aiReply(text); state.ai.push({ role: 'ai', text: reply }); aiTyping = false; save(); refreshAI(); }, 700 + Math.random() * 700);
}
function aiReply(input) {
  const q = input.toLowerCase().trim();
  if (/^[\d\s+\-*/().,^%]+$/.test(q) && /\d/.test(q) && /[+\-*/^]/.test(q)) {
    try { const r = Function('"use strict";return(' + q.replace(/,/g, '.').replace(/\^/g, '**') + ')')(); if (typeof r === 'number' && isFinite(r)) return 'Получается ' + (+r.toFixed(6)); } catch (e) {}
  }
  if (/^(привет|здравствуй|хай|ку|hello|hi)/.test(q)) return 'Привет! 👋 Могу посчитать, рассказать про тарифы, VPN, погоду, музыку или игры.';
  if (q.includes('тариф') || q.includes('цен')) return 'Тарифы:\n• Free — 0 ₽: 10 серверов.\n• Pro — 299 ₽: 120+ серверов.\n• Ultra — 699 ₽: выделенные серверы.';
  if (q.includes('vpn') || q.includes('впн')) return 'Открой «VPN», выбери сервер и нажми кнопку. AES-256-GCM.';
  if (q.includes('погод')) { const w = getWeather(state.weatherCity); return `В ${w.city.name} ${w.now > 0 ? '+' : ''}${w.now}°, ${w.cond.text.toLowerCase()}.`; }
  if (q.includes('музык') || q.includes('трек')) return '12 треков от Synthwave до Drum & Bass. Реверб на конволюции, дилей, компрессор.';
  if (q.includes('синтез')) return 'Синтезатор: 2 октавы, 4 формы волны, ADSR. Заходи в приложение.';
  if (q.includes('барабан') || q.includes('драм')) return 'Драм-машина: 4 инструмента × 8 шагов. Меняй BPM и играй.';
  if (q.includes('игр')) return 'Змейка, 2048, крестики и реакция.';
  if (q.includes('камер')) return 'Использует веб-камеру. Снимки в «Галерею».';
  if (q.includes('терминал')) return 'Открой «Терминал», напиши `help`.';
  if (q.includes('шутк')) return pick(JOKES);
  if (q.includes('кто ты')) return 'Я Щебень AI — офлайн-ассистент.';
  if (q.includes('помощь') || q.includes('help')) return 'Считаю, рассказываю про VPN, тарифы, погоду, музыку и игры.';
  return pick(['Спроси про VPN, тарифы или погоду.', 'Давай проще: VPN, погода, музыка.', 'Могу посчитать пример.']);
}

/* ============ BOTS ============ */
let botView = null, jokeIndex = 0;
function renderBots() {
  if (!botView) {
    return `<div class="p-h1">Боты</div><div class="p-sub">Пять помощников</div>${[{ id: 'currency', emoji: '💱', name: 'Курс валют', desc: 'Курсы на сегодня' }, { id: 'weather', emoji: '🌦️', name: 'Погода-бот', desc: 'Сводка по Москве' }, { id: 'jokes', emoji: '😂', name: 'Шутник', desc: 'Анекдоты' }, { id: 'translate', emoji: '🌐', name: 'Переводчик', desc: 'Русский → English' }, { id: 'crypto', emoji: '📈', name: 'Крипто-бот', desc: 'Курсы BTC, ETH, SOL' }].map(b => `<button class="bot-card" onclick="openBot('${b.id}')"><span class="bot-emoji">${b.emoji}</span><span class="bot-info"><b>${b.name}</b><small>${b.desc}</small></span><span style="color:var(--dim)">→</span></button>`).join('')}`;
  }
  if (botView === 'currency') {
    const day = Math.floor(Date.now() / 86400000);
    const base = { USD: 92.4, EUR: 99.1, CNY: 12.7, GBP: 117.2, JPY: 0.61 };
    const rows = Object.entries(base).map(([k, v]) => { const p = pseudo(hashStr(k) + day); const val = v * (0.97 + p * 0.06); const ch = (p * 4 - 2).toFixed(2); return `<tr><td>${k}</td><td>${val.toFixed(2)} ₽</td><td class="${ch >= 0 ? 'up' : 'down'}">${ch >= 0 ? '+' : ''}${ch}%</td></tr>`; }).join('');
    return `<div class="game-head"><button class="back-btn" onclick="backBots()">←</button><div class="p-h1">Курс валют</div></div><div class="card"><table class="rates-table">${rows}</table></div><div class="p-sub">Демо</div>`;
  }
  if (botView === 'weather') { const w = getWeather(0); return `<div class="game-head"><button class="back-btn" onclick="backBots()">←</button><div class="p-h1">Погода-бот</div></div><div class="weather-now"><div class="weather-top"><div><div class="weather-temp">${w.now > 0 ? '+' : ''}${w.now}°</div><div class="weather-cond">${w.cond.text}</div></div><div class="weather-icon">${w.cond.icon}</div></div><div class="weather-details"><div><b>${w.wind}</b><small>ветер</small></div><div><b>${w.hum}%</b><small>влажн.</small></div><div><b>${w.city.name}</b><small>город</small></div></div></div><button class="btn-soft" onclick="openBot('weather')">Обновить</button>`; }
  if (botView === 'jokes') return `<div class="game-head"><button class="back-btn" onclick="backBots()">←</button><div class="p-h1">Шутник</div></div><div class="joke-box">${esc(JOKES[jokeIndex])}</div><button class="btn-soft" onclick="nextJoke()">Ещё 😄</button>`;
  if (botView === 'translate') return `<div class="game-head"><button class="back-btn" onclick="backBots()">←</button><div class="p-h1">Переводчик</div></div>${PHRASES.map(p => `<div class="phrase-row"><div class="ru">${esc(p.ru)}</div><div class="en">${esc(p.en)}</div></div>`).join('')}`;
  if (botView === 'crypto') {
    const day = Math.floor(Date.now() / 86400000);
    const base = { BTC: 68000, ETH: 3550, SOL: 168, TON: 6.8 };
    const rows = Object.entries(base).map(([k, v]) => { const p = pseudo(hashStr(k + 'c') + day); const val = v * (0.96 + p * 0.08); const ch = (p * 8 - 3).toFixed(2); return `<tr><td>${k}</td><td>$${val.toFixed(2)}</td><td class="${ch >= 0 ? 'up' : 'down'}">${ch >= 0 ? '+' : ''}${ch}%</td></tr>`; }).join('');
    return `<div class="game-head"><button class="back-btn" onclick="backBots()">←</button><div class="p-h1">Крипто-бот</div></div><div class="card"><table class="rates-table">${rows}</table></div><div class="p-sub">Демо</div>`;
  }
  return '';
}
function openBot(v) { botView = v; openApp('bots'); }
function backBots() { botView = null; openApp('bots'); }
function nextJoke() { jokeIndex = (jokeIndex + 1) % JOKES.length; if (state.currentApp === 'bots') openApp('bots'); }

/* ============ MUSIC UI ============ */
function renderMusic() {
  const tr = player.track;
  return `<div class="music-app">
    <div class="music-art" id="music-art" style="background:linear-gradient(135deg,${tr.c1},${tr.c2})">${tr.icon}</div>
    <div><div class="music-name" id="music-name">${tr.name}</div><div class="music-artist" id="music-artist">${tr.artist} · ${tr.bpm} BPM</div></div>
    <div class="music-viz" id="music-viz"></div>
    <div class="music-progress-row"><div class="music-progress-bar" onclick="seekMusic(event)"><div class="music-progress-fill" id="music-progress-fill"></div></div><div class="music-progress-times"><span id="music-progress-cur">0:00</span><span>Loop</span></div></div>
    <div class="music-controls"><button onclick="player.prev()">⏮</button><button class="play-big" id="music-play-btn" onclick="player.toggle()">${player.playing ? '⏸' : '▶'}</button><button onclick="player.next()">⏭</button></div>
    <div class="music-extra-row"><button id="shuffle-btn" class="${state.shuffle ? 'on' : ''}" onclick="toggleShuffle()">🔀</button><button id="repeat-btn" class="${state.repeat ? 'on' : ''}" onclick="toggleRepeat()">🔁</button></div>
    <div class="music-volume-row"><span>🔊</span><input type="range" min="0" max="1" step="0.01" value="${state.volume}" oninput="setVolume(this.value)"></div>
    <div class="music-list">${TRACKS.map((t, i) => `<button class="track-row ${i === player.current ? 'active' : ''}" onclick="player.select(${i})"><span class="t-ico">${t.icon}</span><span class="t-meta"><span class="t-name">${t.name}</span><span class="t-artist">${t.artist} · ${t.bpm}</span></span></button>`).join('')}</div>
  </div>`;
}
function initMusic() { getAE().resume(); player.updateUI(); player.drawViz(); if (player.playing) player.updateProgressLoop(); addCleanup(() => { cancelAnimationFrame(player.vizRaf); cancelAnimationFrame(player.uiRaf); }); }
function toggleShuffle() { state.shuffle = !state.shuffle; save(); player.updateUI(); }
function toggleRepeat() { state.repeat = !state.repeat; save(); player.updateUI(); }
function setVolume(v) { state.volume = +v; save(); if (AE) AE.setVolume(+v); }
function seekMusic(e) {
  const bar = e.currentTarget; const rect = bar.getBoundingClientRect();
  const pos = (e.clientX - rect.left) / rect.width;
  const stepDur = 60 / player.track.bpm / 4;
  const targetStep = Math.floor(pos * 16);
  player.step = targetStep; player.bar = 0;
  player.startTime = getAE().ctx.currentTime + 0.05 - targetStep * stepDur;
  if (!player.playing) player.play();
}

/* ============ SYNTH ============ */
let synthWave = 'sawtooth', synthAttack = 0.01, synthRelease = 0.2;
const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
function renderSynth() {
  const whiteNotes = [];
  for (let oct = 3; oct <= 4; oct++) for (let i = 0; i < 12; i++) if (![1, 3, 6, 8, 10].includes(i)) whiteNotes.push({ note: NOTE_NAMES[i] + oct, midi: 12 * (oct + 1) + i });
  return `<div class="p-h1">Синтезатор</div><div class="p-sub">2 октавы · 4 волны · ADSR</div>
  <div class="synth-app">
    <div class="synth-wave-row">${[['sawtooth', 'Пила'], ['square', 'Квадрат'], ['triangle', 'Треугольник'], ['sine', 'Синус']].map(([w, n]) => `<button class="${synthWave === w ? 'active' : ''}" onclick="setSynthWave('${w}')">${n}</button>`).join('')}</div>
    <div class="synth-adsr">
      <label class="slider-row"><span>Атака ${synthAttack.toFixed(2)}с</span><input type="range" min="0.005" max="0.5" step="0.005" value="${synthAttack}" oninput="synthAttack=+this.value;this.previousElementSibling.textContent='Атака '+this.value+'с'"></label>
      <label class="slider-row"><span>Релиз ${synthRelease.toFixed(2)}с</span><input type="range" min="0.05" max="1" step="0.05" value="${synthRelease}" oninput="synthRelease=+this.value;this.previousElementSibling.textContent='Релиз '+this.value+'с'"></label>
    </div>
    <div class="synth-keys">${whiteNotes.map(n => `<button class="sk" data-midi="${n.midi}" onmousedown="playSynthNote(${n.midi},this)" ontouchstart="event.preventDefault();playSynthNote(${n.midi},this)">${n.note}</button>`).join('')}</div>
    <div class="synth-hint">Нажимай клавиши</div>
  </div>`;
}
function initSynth() { getAE().resume(); }
function setSynthWave(w) { synthWave = w; openApp('synth'); }
function playSynthNote(midi, el) {
  const ae = getAE(); ae.resume();
  ae.synth(ae.ctx.currentTime, ae.midi(midi), 0.35, synthWave, 0.15, { attack: synthAttack, release: synthRelease, reverb: 0.3, delay: 0.1, cutoff: 3000 });
  if (el) { el.classList.add('on'); setTimeout(() => el.classList.remove('on'), 200); }
}

/* ============ DRUM ============ */
let drumBpm = 120, drumPlaying = false, drumStep = 0, drumTimer = null;
let drumPattern = {
  kick: [true, false, false, false, true, false, false, false],
  snare: [false, false, false, false, true, false, false, false],
  hat: [true, false, true, false, true, false, true, false],
  clap: [false, false, false, false, true, false, false, false]
};
function renderDrum() {
  const rows = [{ id: 'kick', label: '🥁 Kick' }, { id: 'snare', label: '🪘 Snare' }, { id: 'hat', label: '🎩 Hat' }, { id: 'clap', label: '👏 Clap' }];
  return `<div class="p-h1">Драм-машина</div>
  <div class="drum-app">
    <div class="drum-header"><div class="bpm-row">BPM <input type="number" id="drum-bpm" value="${drumBpm}" min="60" max="200" onchange="drumBpm=+this.value"></div></div>
    <div class="drum-grid">${rows.map(r => `<div class="drum-label">${r.label}</div>${Array.from({ length: 8 }, (_, i) => `<div class="drum-cell ${drumPattern[r.id][i] ? 'active' : ''}" data-row="${r.id}" data-col="${i}" onclick="toggleDrum('${r.id}',${i})"></div>`).join('')}`).join('')}</div>
    <div class="drum-controls"><button class="play" id="drum-play" onclick="toggleDrumPlay()">${drumPlaying ? '⏸ Пауза' : '▶ Играть'}</button><button onclick="clearDrum()">🗑 Очистить</button></div>
  </div>`;
}
function initDrum() { getAE().resume(); addCleanup(() => { clearInterval(drumTimer); drumPlaying = false; }); }
function toggleDrum(row, col) { drumPattern[row][col] = !drumPattern[row][col]; openApp('drum'); }
function clearDrum() { Object.keys(drumPattern).forEach(k => drumPattern[k] = Array(8).fill(false)); openApp('drum'); }
function toggleDrumPlay() {
  if (drumPlaying) { clearInterval(drumTimer); drumPlaying = false; }
  else {
    drumPlaying = true; drumStep = 0;
    const stepMs = 60000 / drumBpm / 2;
    drumTimer = setInterval(() => {
      const ae = getAE(); ae.resume();
      const t = ae.ctx.currentTime;
      if (drumPattern.kick[drumStep]) ae.kick(t);
      if (drumPattern.snare[drumStep]) ae.snare(t);
      if (drumPattern.hat[drumStep]) ae.hat(t);
      if (drumPattern.clap[drumStep]) ae.clap(t);
      $$('.drum-cell').forEach(c => c.classList.toggle('playhead', +c.dataset.col === drumStep));
      drumStep = (drumStep + 1) % 8;
    }, stepMs);
  }
  const b = $('#drum-play'); if (b) { b.textContent = drumPlaying ? '⏸ Пауза' : '▶ Играть'; b.classList.toggle('play', !drumPlaying); }
}

/* ============ DRAW ============ */
let drawColor = '#8b5cf6', drawSize = 6, drawMode = 'brush';
function renderDraw() {
  return `<div class="p-h1">Рисовалка</div>
  <div class="draw-app">
    <canvas class="draw-canvas" id="draw-canvas"></canvas>
    <div class="draw-tools">
      <input type="color" id="draw-color" value="${drawColor}" onchange="drawColor=this.value">
      <input type="range" id="draw-size" min="1" max="40" value="${drawSize}" oninput="drawSize=+this.value">
      <button class="dt-btn ${drawMode === 'brush' ? 'active' : ''}" onclick="setDrawMode('brush')">🖌️</button>
      <button class="dt-btn ${drawMode === 'eraser' ? 'active' : ''}" onclick="setDrawMode('eraser')">🧽</button>
      <button class="dt-btn" onclick="clearDraw()">🗑</button>
    </div>
  </div>`;
}
function initDraw() {
  const cv = $('#draw-canvas'); if (!cv) return;
  const rect = cv.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  cv.width = rect.width * dpr; cv.height = rect.height * dpr;
  const ctx = cv.getContext('2d'); ctx.scale(dpr, dpr);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  let drawing = false;
  const getPos = e => { const r = cv.getBoundingClientRect(); const cx = e.touches ? e.touches[0].clientX : e.clientX; const cy = e.touches ? e.touches[0].clientY : e.clientY; return { x: cx - r.left, y: cy - r.top }; };
  const start = e => { e.preventDefault(); drawing = true; const p = getPos(e); ctx.beginPath(); ctx.moveTo(p.x, p.y); };
  const move = e => { if (!drawing) return; e.preventDefault(); const p = getPos(e); ctx.strokeStyle = drawMode === 'eraser' ? '#fff' : drawColor; ctx.lineWidth = drawMode === 'eraser' ? drawSize * 2 : drawSize; ctx.lineTo(p.x, p.y); ctx.stroke(); };
  const end = () => { drawing = false; };
  cv.onmousedown = start; cv.onmousemove = move; cv.onmouseup = end; cv.onmouseleave = end;
  cv.addEventListener('touchstart', start, { passive: false });
  cv.addEventListener('touchmove', move, { passive: false });
  cv.addEventListener('touchend', end);
}
function setDrawMode(m) { drawMode = m; openApp('draw'); }
function clearDraw() { const cv = $('#draw-canvas'); if (!cv) return; const ctx = cv.getContext('2d'); ctx.clearRect(0, 0, cv.width, cv.height); }

/* ============ GAMES ============ */
let gameView = null;
let snakeCtx = null, snakeTimer = null, snakeState = null, keyHandler = null;
let ttt = { board: Array(9).fill(''), over: false, msg: '' };
let reaction = { state: 'idle', t0: 0, timeout: null };
let g2048 = { board: [], score: 0, over: false };
let g2048Keys = null;

function renderGames() {
  if (!gameView) {
    return `<div class="p-h1">Игры</div><div class="p-sub">Четыре игры</div>
    <div class="game-grid">
      <button class="game-card" onclick="openGame('snake')"><span class="emoji">🐍</span><b>Змейка</b><small>Рекорд: ${state.best.snake}</small></button>
      <button class="game-card" onclick="openGame('g2048')"><span class="emoji">🔢</span><b>2048</b><small>Рекорд: ${state.best.g2048}</small></button>
      <button class="game-card" onclick="openGame('ttt')"><span class="emoji">⭕</span><b>Крестики</b><small>${state.best.ttt.w}П · ${state.best.ttt.l}П · ${state.best.ttt.d}Н</small></button>
      <button class="game-card" onclick="openGame('react')"><span class="emoji">⚡</span><b>Реакция</b><small>${state.best.reaction || '—'} мс</small></button>
    </div>`;
  }
  if (gameView === 'snake') return `<div class="game-head"><button class="back-btn" onclick="openGame(null)">←</button><div class="p-h1">Змейка</div></div><canvas id="snake-canvas" width="300" height="300"></canvas><div class="snake-hud"><span>Счёт: <b id="snake-score">0</b></span><span>Рекорд: <b>${state.best.snake}</b></span></div><div id="snake-status" class="p-sub" style="text-align:center">Нажми «Играть»</div><button class="btn-soft" id="snake-start">Играть</button><div class="snake-pad"><span></span><button data-dir="up">▲</button><span></span><button data-dir="left">◀</button><button data-dir="down">▼</button><button data-dir="right">▶</button></div>`;
  if (gameView === 'ttt') return `<div class="game-head"><button class="back-btn" onclick="openGame(null)">←</button><div class="p-h1">Крестики-нолики</div></div><div class="ttt-board">${ttt.board.map((v, i) => `<button class="ttt-cell ${v === 'X' ? 'x' : v === 'O' ? 'o' : ''}" onclick="tttMove(${i})">${v}</button>`).join('')}</div><div class="p-sub" style="text-align:center">${ttt.over ? ttt.msg : 'Твой ход: X'}</div><button class="btn-soft" onclick="resetTTT()">Новая игра</button>`;
  if (gameView === 'react') return `<div class="game-head"><button class="back-btn" onclick="openGame(null)">←</button><div class="p-h1">Реакция</div></div><div class="p-sub">Нажми, когда зелёный</div><div class="react-area" id="react-area">Нажми «Старт»</div><div class="p-sub" id="react-result" style="text-align:center">Рекорд: ${state.best.reaction || '—'} мс</div><button class="btn-soft" id="react-start">Старт</button>`;
  if (gameView === 'g2048') {
    if (!g2048.board.length) resetG2048(true);
    return `<div class="game-head"><button class="back-btn" onclick="openGame(null)">←</button><div class="p-h1">2048</div></div>
    <div class="g2048">
      <div class="g2048-stats"><div>Счёт <b>${g2048.score}</b></div><div>Рекорд <b>${state.best.g2048}</b></div></div>
      <div class="g2048-board" style="position:relative">${g2048.board.map(v => v ? `<div class="g2048-tile" data-v="${v}">${v}</div>` : `<div class="g2048-tile g2048-empty"></div>`).join('')}${g2048.over ? `<div class="g2048-over"><div style="font-size:22px">Игра окончена</div><button class="btn-soft" onclick="resetG2048()">Заново</button></div>` : ''}</div>
      <button class="btn-soft" onclick="resetG2048()">Новая игра</button>
      <div class="g2048-pad"><span></span><button onclick="moveG2048('up')">▲</button><span></span><button onclick="moveG2048('left')">◀</button><button onclick="moveG2048('down')">▼</button><button onclick="moveG2048('right')">▶</button></div>
    </div>`;
  }
  return '';
}
function openGame(v) { gameView = v; openApp('games'); }
function refreshGames() { if (state.currentApp === 'games') openApp('games'); }
function initGames() {
  if (gameView === 'snake') initSnake();
  if (gameView === 'react') initReaction();
  if (gameView === 'g2048') initG2048();
}

/* --- Snake --- */
function initSnake() {
  const cv = $('#snake-canvas'); if (!cv) return;
  snakeCtx = cv.getContext('2d');
  if (!snakeState) snakeState = { body: [], dir: { x: 1, y: 0 }, nextDir: { x: 1, y: 0 }, food: null, score: 0, running: false };
  drawSnake();
  $('#snake-start').onclick = startSnake;
  $$('.snake-pad [data-dir]').forEach(b => b.onclick = () => setSnakeDir(b.dataset.dir));
  keyHandler = e => {
    const map = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right' };
    const d = map[e.key];
    if (d && snakeState && snakeState.running) { e.preventDefault(); setSnakeDir(d); }
  };
  window.addEventListener('keydown', keyHandler);
  addCleanup(() => { stopSnake(); window.removeEventListener('keydown', keyHandler); });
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
  for (let x = 0; x < 15; x++) for (let y = 0; y < 15; y++) if (!snakeState.body.some(s => s.x === x && s.y === y)) free.push({ x, y });
  snakeState.food = free.length ? pick(free) : { x: 0, y: 0 };
}
function startSnake() {
  snakeState.body = [{ x: 7, y: 7 }, { x: 6, y: 7 }, { x: 5, y: 7 }];
  snakeState.dir = { x: 1, y: 0 }; snakeState.nextDir = { x: 1, y: 0 };
  snakeState.score = 0; snakeState.running = true; placeFood();
  if ($('#snake-score')) $('#snake-score').textContent = '0';
  if ($('#snake-status')) $('#snake-status').textContent = 'Играем!';
  clearInterval(snakeTimer); snakeTimer = setInterval(snakeStep, 135); drawSnake();
}
function stopSnake() { clearInterval(snakeTimer); if (snakeState) snakeState.running = false; }
function snakeStep() {
  if (!snakeState || !snakeState.running) return;
  snakeState.dir = snakeState.nextDir;
  const head = { x: snakeState.body[0].x + snakeState.dir.x, y: snakeState.body[0].y + snakeState.dir.y };
  if (head.x < 0 || head.x > 14 || head.y < 0 || head.y > 14 || snakeState.body.some(s => s.x === head.x && s.y === head.y)) {
    stopSnake();
    if ($('#snake-status')) $('#snake-status').textContent = 'Игра окончена · ' + snakeState.score;
    if (snakeState.score > state.best.snake) { state.best.snake = snakeState.score; save(); toast('Рекорд: ' + snakeState.score, '🏆'); }
    drawSnake(true); return;
  }
  snakeState.body.unshift(head);
  if (snakeState.food && head.x === snakeState.food.x && head.y === snakeState.food.y) {
    snakeState.score += 10;
    if ($('#snake-score')) $('#snake-score').textContent = snakeState.score;
    placeFood();
  } else snakeState.body.pop();
  drawSnake();
}
function drawSnake(dead = false) {
  if (!snakeCtx) return;
  const ctx = snakeCtx;
  ctx.clearRect(0, 0, 300, 300);
  ctx.fillStyle = 'rgba(255,255,255,.015)'; ctx.fillRect(0, 0, 300, 300);
  ctx.strokeStyle = 'rgba(255,255,255,.04)';
  for (let i = 0; i <= 15; i++) { ctx.beginPath(); ctx.moveTo(i * 20, 0); ctx.lineTo(i * 20, 300); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, i * 20); ctx.lineTo(300, i * 20); ctx.stroke(); }
  if (!snakeState || !snakeState.body.length) { ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.font = '600 15px "Space Grotesk"'; ctx.textAlign = 'center'; ctx.fillText('Нажми «Играть»', 150, 155); return; }
  if (snakeState.food) { ctx.fillStyle = '#f43f5e'; ctx.beginPath(); ctx.arc(snakeState.food.x * 20 + 10, snakeState.food.y * 20 + 10, 7, 0, Math.PI * 2); ctx.fill(); }
  snakeState.body.forEach((s, i) => { const t = i / Math.max(1, snakeState.body.length); ctx.fillStyle = i === 0 ? '#22d3ee' : `hsl(${265 - t * 70} 85% ${62 - t * 18}%)`; ctx.fillRect(s.x * 20 + 2, s.y * 20 + 2, 16, 16); });
  if (dead) { ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(0, 0, 300, 300); ctx.fillStyle = '#fff'; ctx.font = '700 20px "Space Grotesk"'; ctx.textAlign = 'center'; ctx.fillText('Игра окончена', 150, 145); ctx.font = '500 14px Inter'; ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillText('Счёт: ' + snakeState.score, 150, 170); }
}

/* --- TTT --- */
const TTT_LINES = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
function tttWinner(b) { for (const [a, c, d] of TTT_LINES) if (b[a] && b[a] === b[c] && b[a] === b[d]) return b[a]; return b.every(Boolean) ? 'draw' : null; }
function tttFindWin(b, p) { for (const line of TTT_LINES) { const vals = line.map(i => b[i]); if (vals.filter(v => v === p).length === 2 && vals.includes('')) return line[vals.indexOf('')]; } return null; }
function tttMove(i) { if (ttt.over || ttt.board[i]) return; ttt.board[i] = 'X'; const w = tttWinner(ttt.board); if (w) { finishTTT(w); return; } refreshGames(); setTimeout(() => { if (state.currentApp === 'games' && gameView === 'ttt' && !ttt.over) botTTT(); }, 380); }
function botTTT() {
  const b = ttt.board;
  let move = tttFindWin(b, 'O');
  if (move === null) move = tttFindWin(b, 'X');
  if (move === null && b[4] === '') move = 4;
  if (move === null) { const corners = [0, 2, 6, 8].filter(i => b[i] === ''); move = corners.length ? pick(corners) : b.findIndex(v => v === ''); }
  if (move === null || move < 0) return;
  b[move] = 'O';
  const w = tttWinner(b);
  if (w) { finishTTT(w); return; }
  refreshGames();
}
function finishTTT(w) {
  ttt.over = true;
  if (w === 'X') { ttt.msg = 'Ты победил! 🎉'; state.best.ttt.w++; toast('Победа', '🏆'); }
  else if (w === 'O') { ttt.msg = 'Победил бот 🤖'; state.best.ttt.l++; }
  else { ttt.msg = 'Ничья 🤝'; state.best.ttt.d++; }
  save(); refreshGames();
}
function resetTTT() { ttt = { board: Array(9).fill(''), over: false, msg: '' }; refreshGames(); }

/* --- Reaction --- */
function initReaction() {
  const area = $('#react-area'); if (!area) return;
  area.onclick = reactClick;
  $('#react-start').onclick = startReaction;
  addCleanup(() => clearTimeout(reaction.timeout));
}
function startReaction() {
  clearTimeout(reaction.timeout);
  const area = $('#react-area'); if (!area) return;
  reaction.state = 'wait'; area.className = 'react-area wait'; area.textContent = 'Ждите...';
  const res = $('#react-result'); if (res) res.textContent = '';
  reaction.timeout = setTimeout(() => {
    reaction.state = 'go'; reaction.t0 = performance.now();
    const a = $('#react-area'); if (!a) return;
    a.className = 'react-area go'; a.textContent = 'ЖМИ!';
  }, 1200 + Math.random() * 2500);
}
function reactClick() {
  const area = $('#react-area'); if (!area) return;
  if (reaction.state === 'wait') {
    clearTimeout(reaction.timeout); reaction.state = 'idle';
    area.className = 'react-area'; area.textContent = 'Слишком рано!';
    const res = $('#react-result'); if (res) res.textContent = 'Подожди зелёного';
  } else if (reaction.state === 'go') {
    const ms = Math.round(performance.now() - reaction.t0);
    reaction.state = 'idle'; area.className = 'react-area done'; area.textContent = ms + ' мс';
    const res = $('#react-result'); if (res) res.textContent = (!state.best.reaction || ms < state.best.reaction) ? '🏆 Новый рекорд!' : 'Рекорд: ' + state.best.reaction + ' мс';
    if (!state.best.reaction || ms < state.best.reaction) { state.best.reaction = ms; save(); }
  }
}

/* --- 2048 --- */
function initG2048() {
  if (!g2048.board.length) resetG2048(true);
  g2048Keys = e => {
    if (state.currentApp !== 'games' || gameView !== 'g2048') return;
    const map = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right' };
    const dir = map[e.key];
    if (dir) { e.preventDefault(); moveG2048(dir); }
  };
  window.addEventListener('keydown', g2048Keys);
  addCleanup(() => window.removeEventListener('keydown', g2048Keys));
}
function resetG2048(silent) {
  g2048 = { board: Array(16).fill(0), score: 0, over: false };
  spawnG2048(); spawnG2048();
  if (!silent) refreshGames();
}
function spawnG2048() {
  const empty = g2048.board.map((v, i) => v ? -1 : i).filter(i => i >= 0);
  if (!empty.length) return;
  g2048.board[pick(empty)] = Math.random() < 0.9 ? 2 : 4;
}
function moveG2048(dir) {
  if (g2048.over) return;
  const b = g2048.board;
  const getIdx = (r, c) => {
    if (dir === 'left') return r * 4 + c;
    if (dir === 'right') return r * 4 + (3 - c);
    if (dir === 'up') return c * 4 + r;
    return (3 - c) * 4 + r;
  };
  let moved = false;
  for (let r = 0; r < 4; r++) {
    const line = [];
    for (let c = 0; c < 4; c++) line.push(b[getIdx(r, c)]);
    const compact = line.filter(x => x);
    const result = [];
    for (let i = 0; i < compact.length; i++) {
      if (i + 1 < compact.length && compact[i] === compact[i + 1]) { result.push(compact[i] * 2); g2048.score += compact[i] * 2; i++; }
      else result.push(compact[i]);
    }
    while (result.length < 4) result.push(0);
    for (let c = 0; c < 4; c++) { const idx = getIdx(r, c); if (b[idx] !== result[c]) moved = true; b[idx] = result[c]; }
  }
  if (!moved) return;
  spawnG2048();
  if (g2048.score > state.best.g2048) state.best.g2048 = g2048.score;
  save();
  const hasEmpty = g2048.board.some(v => !v);
  if (!hasEmpty && !canG2048Move()) g2048.over = true;
  refreshGames();
}
function canG2048Move() {
  const b = g2048.board;
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
    const v = b[r * 4 + c];
    if (c < 3 && b[r * 4 + c + 1] === v) return true;
    if (r < 3 && b[(r + 1) * 4 + c] === v) return true;
  }
  return false;
}

/* ============ VAULT ============ */
function renderVault() {
  return `<div class="p-h1">Сейф паролей</div><div class="p-sub">Генератор на crypto</div>
  <div class="card"><input class="pass-out" id="vault-out" readonly value="">
    <div class="range-row"><span>Длина</span><input type="range" id="vault-len" min="8" max="32" value="16"><b id="vault-len-val">16</b></div>
    <div class="opt-row"><label><input type="checkbox" id="opt-upper" checked> A-Z</label><label><input type="checkbox" id="opt-digits" checked> 0-9</label><label><input type="checkbox" id="opt-symbols"> !@#$</label></div>
    <div style="display:flex;gap:8px;margin-top:12px"><button class="btn-soft" style="flex:1" onclick="genPassword()">Сгенерировать</button><button class="btn-soft" onclick="copyPassword()">📋</button></div>
  </div>
  <div class="card"><div class="card-title">История</div><div class="vault-history">${state.vault.length ? state.vault.map(p => `<code>${esc(p)}</code>`).join('') : '<div class="p-sub">Пока пусто</div>'}</div></div>`;
}
function initVault() { const len = $('#vault-len'); if (len) len.oninput = () => { const v = $('#vault-len-val'); if (v) v.textContent = len.value; }; genPassword(true); }
function genPassword(silent) {
  const lenEl = $('#vault-len'); const len = lenEl ? +lenEl.value : 16;
  let chars = 'abcdefghijkmnopqrstuvwxyz';
  if ($('#opt-upper') && $('#opt-upper').checked) chars += 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  if ($('#opt-digits') && $('#opt-digits').checked) chars += '23456789';
  if ($('#opt-symbols') && $('#opt-symbols').checked) chars += '!@#$%^&*()-_=+';
  const arr = new Uint32Array(len); crypto.getRandomValues(arr);
  let out = ''; for (let i = 0; i < len; i++) out += chars[arr[i] % chars.length];
  const el = $('#vault-out'); if (el) el.value = out;
  if (!silent) { state.vault.unshift(out); state.vault = state.vault.slice(0, 5); save(); openApp('vault'); }
}
function copyPassword() { const el = $('#vault-out'); if (!el || !el.value) return; if (navigator.clipboard) navigator.clipboard.writeText(el.value).then(() => toast('Скопировано', '📋')).catch(() => {}); else { el.select(); document.execCommand('copy'); toast('Скопировано', '📋'); } }

/* ============ SPEEDTEST ============ */
let speedTimer = null;
function renderSpeed() {
  return `<div class="p-h1">Спидтест</div><div class="p-sub">Проверка соединения</div>
  <div class="card"><div style="display:flex;justify-content:space-between;font-size:12px;color:var(--dim)"><span>Прогресс</span><b id="speed-pct">0%</b></div><div class="speed-progress"><div id="speed-progress"></div></div><button class="btn-soft" id="speed-btn" style="width:100%;margin-top:10px">Начать тест</button></div>
  <div class="speed-results"><div><b id="speed-ping">—</b><small>пинг</small></div><div><b id="speed-dl">—</b><small>скачивание</small></div><div><b id="speed-ul">—</b><small>загрузка</small></div></div>`;
}
function initSpeed() { const b = $('#speed-btn'); if (b) b.onclick = startSpeedtest; addCleanup(() => clearInterval(speedTimer)); }
function startSpeedtest() {
  clearInterval(speedTimer);
  const btn = $('#speed-btn'); if (btn) btn.disabled = true;
  let p = 0;
  speedTimer = setInterval(() => {
    p += rand(3, 9);
    if (p >= 100) { p = 100; clearInterval(speedTimer); finishSpeed(); }
    const bar = $('#speed-progress'); if (bar) bar.style.width = p + '%';
    const pct = $('#speed-pct'); if (pct) pct.textContent = p + '%';
  }, 120);
}
function finishSpeed() {
  if ($('#speed-ping')) $('#speed-ping').textContent = rand(8, 38);
  if ($('#speed-dl')) $('#speed-dl').textContent = rand(280, 940) + ' Мб';
  if ($('#speed-ul')) $('#speed-ul').textContent = rand(90, 420) + ' Мб';
  const b = $('#speed-btn'); if (b) b.disabled = false;
  toast('Спидтест завершён', '📈');
}

/* ============ NOTES ============ */
function renderNotes() {
  return `<div class="p-h1">Заметки</div><div class="p-sub">Автосохранение</div>
  <textarea class="note-area" id="note-ta" placeholder="Пиши здесь..."></textarea>
  <div class="p-sub" id="note-count">0 символов</div>
  <button class="btn-soft" onclick="clearNote()">Очистить</button>`;
}
function initNotes() {
  const ta = $('#note-ta'); if (!ta) return;
  ta.value = state.notes || '';
  const count = () => { const c = $('#note-count'); if (c) c.textContent = ta.value.length + ' символов'; };
  count();
  ta.addEventListener('input', () => { state.notes = ta.value; save(); count(); });
}
function clearNote() { state.notes = ''; save(); openApp('notes'); }

/* ============ CALC ============ */
let calcExpr = '';
function renderCalc() {
  const btns = ['C', '(', ')', '÷', '7', '8', '9', '×', '4', '5', '6', '-', '1', '2', '3', '+', '0', '.', '⌫', '='];
  return `<div class="p-h1">Калькулятор</div><div class="calc-display" id="calc-display">${calcExpr || '0'}</div><div class="calc-grid">${btns.map(b => `<button class="${b === '=' ? 'eq' : ['÷', '×', '-', '+', '(', ')'].includes(b) ? 'op' : ''}" onclick="calcPress('${b}')">${b}</button>`).join('')}</div>`;
}
function initCalc() { const d = $('#calc-display'); if (d) d.textContent = calcExpr || '0'; }
function calcPress(b) {
  if (b === 'C') calcExpr = '';
  else if (b === '⌫') calcExpr = calcExpr.slice(0, -1);
  else if (b === '=') { const clean = calcExpr.replace(/×/g, '*').replace(/÷/g, '/').replace(/[^0-9+\-*/().%]/g, ''); try { const r = Function('"use strict";return(' + clean + ')')(); calcExpr = (typeof r === 'number' && isFinite(r)) ? String(+r.toFixed(10)) : 'Ошибка'; } catch (e) { calcExpr = 'Ошибка'; } }
  else calcExpr += b;
  const d = $('#calc-display'); if (d) d.textContent = calcExpr || '0';
}

/* ============ SETTINGS ============ */
function renderSettings() {
  const used = (JSON.stringify(state).length / 1024).toFixed(1);
  const planName = state.plan === 'free' ? 'FREE' : state.plan === 'pro' ? 'PRO' : 'ULTRA';
  return `<div class="p-h1">Настройки</div>
  <div class="card"><div class="card-title">Тариф</div><div style="display:flex;align-items:center;justify-content:space-between"><b style="color:#fff;font-family:var(--f-d)">${planName}</b><button class="btn-soft" onclick="document.getElementById('pricing').scrollIntoView({behavior:'smooth'});toggleFullscreen(false)">Сменить</button></div></div>
  <div class="card"><div class="card-title">Тема</div><div class="set-row"><button class="${state.theme === 'violet' ? 'active' : ''}" onclick="setTheme('violet')">Violet</button><button class="${state.theme === 'pink' ? 'active' : ''}" onclick="setTheme('pink')">Pink</button><button class="${state.theme === 'lime' ? 'active' : ''}" onclick="setTheme('lime')">Lime</button><button class="${state.theme === 'ice' ? 'active' : ''}" onclick="setTheme('ice')">Ice</button></div></div>
  <div class="card"><div class="card-title">Обои</div><div class="set-row">${[1,2,3,4,5].map(n => `<button class="sw ${state.wallpaper === n ? 'active' : ''}" onclick="setWall(${n})">${n}</button>`).join('')}</div></div>
  <div class="card"><div class="card-title">Корпус</div><div class="set-row"><button class="${state.case === 'black' ? 'active' : ''}" onclick="setCase('black')">Чёрный</button><button class="${state.case === 'silver' ? 'active' : ''}" onclick="setCase('silver')">Серебро</button><button class="${state.case === 'neon' ? 'active' : ''}" onclick="setCase('neon')">Неон</button></div></div>
  <div class="card"><div class="card-title">Данные</div><div class="p-sub" style="margin-bottom:10px">Использовано: ${used} КБ</div><button class="btn-soft" style="width:100%;color:#ff9a9a" onclick="resetAll()">Сбросить всё</button></div>`;
}
function resetAll() { if (!confirm('Сбросить все настройки?')) return; localStorage.removeItem(STORAGE_KEY); location.reload(); }

/* ============ CAMERA ============ */
let cameraStream = null;
function renderCamera() {
  return `<div class="p-h1">Камера</div><div class="camera-app"><div class="camera-view"><video id="camera-video" autoplay playsinline muted></video><div class="cam-overlay"></div></div><div class="camera-hint" id="camera-hint">Разреши доступ к камере</div><button class="camera-shutter" onclick="takeSnap()"></button></div>`;
}
function initCamera() {
  const v = $('#camera-video'); if (!v) return;
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { const h = $('#camera-hint'); if (h) h.textContent = 'Камера недоступна'; return; }
  navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false })
    .then(stream => { cameraStream = stream; v.srcObject = stream; const h = $('#camera-hint'); if (h) h.textContent = 'Нажми кнопку, чтобы сделать снимок'; })
    .catch(() => { const h = $('#camera-hint'); if (h) h.textContent = 'Нет доступа к камере'; toast('Разреши доступ к камере', '⚠️'); });
  addCleanup(() => { if (cameraStream) { cameraStream.getTracks().forEach(t => t.stop()); cameraStream = null; } });
}
function takeSnap() {
  const v = $('#camera-video');
  if (!v || !cameraStream) { toast('Камера не активна', '⚠️'); return; }
  const c = document.createElement('canvas');
  c.width = v.videoWidth || 320; c.height = v.videoHeight || 240;
  c.getContext('2d').drawImage(v, 0, 0);
  const data = c.toDataURL('image/jpeg', 0.7);
  state.photos.unshift({ data, time: Date.now() });
  state.photos = state.photos.slice(0, 30);
  save(); toast('Снимок сохранён', '📸'); haptic(15); flashScreen();
}

/* ============ GALLERY ============ */
function renderGallery() {
  if (!state.photos || !state.photos.length) return `<div class="p-h1">Галерея</div><div class="gallery-empty"><div class="big-emoji">📷</div><div>Пока пусто</div><div style="font-size:11.5px">Сделай снимок в «Камере»</div></div>`;
  return `<div class="p-h1">Галерея</div><div class="p-sub">${state.photos.length} фото</div><div class="gallery-grid">${state.photos.map((p, i) => `<img class="gallery-photo" src="${p.data}" onclick="viewPhoto(${i})" alt="">`).join('')}</div><button class="btn-soft" style="color:#ff9a9a" onclick="clearPhotos()">Удалить все</button>`;
}
function viewPhoto(i) {
  const p = state.photos[i]; if (!p) return;
  const viewer = document.createElement('div');
  viewer.className = 'photo-viewer';
  viewer.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center"><button class="back-btn" onclick="this.closest('.photo-viewer').remove()">←</button><span style="font-size:11px;color:var(--dim)">${new Date(p.time).toLocaleString('ru-RU')}</span><button class="back-btn" onclick="deletePhoto(${i});this.closest('.photo-viewer').remove()">🗑</button></div><img src="${p.data}">`;
  $('#phone-screen').appendChild(viewer);
}
function deletePhoto(i) { state.photos.splice(i, 1); save(); openApp('gallery'); }
function clearPhotos() { if (!confirm('Удалить все снимки?')) return; state.photos = []; save(); openApp('gallery'); }

/* ============ RECORDER ============ */
let mediaRecorder = null, recChunks = [], recStream = null, recTimer = null, recSeconds = 0, recRaf = 0;
let recordings = [];
function renderRecorder() {
  return `<div class="p-h1">Диктофон</div>
  <div class="recorder-app">
    <div class="recorder-viz" id="rec-viz">${Array(32).fill(0).map(() => `<div class="rbar" style="height:10%"></div>`).join('')}</div>
    <div class="recorder-timer" id="rec-timer">0:00</div>
    <button class="recorder-btn" id="rec-btn" onclick="toggleRecording()">🎙️</button>
    <div class="recorder-list">${recordings.length ? recordings.map((r, i) => `<div class="recorder-item"><span class="rec-time">#${i + 1}</span><audio controls src="${r.url}"></audio></div>`).join('') : '<div class="p-sub" style="text-align:center">Записей нет</div>'}</div>
  </div>`;
}
function initRecorder() {
  addCleanup(() => {
    clearInterval(recTimer);
    cancelAnimationFrame(recRaf);
    if (recStream) { recStream.getTracks().forEach(t => t.stop()); recStream = null; }
    if (mediaRecorder && mediaRecorder.state === 'recording') mediaRecorder.stop();
  });
}
async function toggleRecording() {
  if (mediaRecorder && mediaRecorder.state === 'recording') {
    mediaRecorder.stop();
    clearInterval(recTimer);
    cancelAnimationFrame(recRaf);
    if (recStream) { recStream.getTracks().forEach(t => t.stop()); recStream = null; }
    const btn = $('#rec-btn'); if (btn) btn.classList.remove('recording');
    return;
  }
  try {
    recStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const ae = getAE(); ae.resume();
    const src = ae.ctx.createMediaStreamSource(recStream);
    const an = ae.ctx.createAnalyser(); an.fftSize = 64;
    src.connect(an);
    const loop = () => {
      const bars = $$('#rec-viz .rbar');
      if (!bars.length) return;
      const data = new Uint8Array(an.frequencyBinCount);
      an.getByteFrequencyData(data);
      bars.forEach((b, i) => { b.style.height = Math.max(6, data[i] / 255 * 100) + '%'; });
      recRaf = requestAnimationFrame(loop);
    };
    loop();
    mediaRecorder = new MediaRecorder(recStream);
    recChunks = [];
    mediaRecorder.ondataavailable = e => recChunks.push(e.data);
    mediaRecorder.onstop = () => {
      const blob = new Blob(recChunks, { type: 'audio/webm' });
      const url = URL.createObjectURL(blob);
      recordings.unshift({ url });
      toast('Запись сохранена', '🎙️');
      openApp('recorder');
    };
    mediaRecorder.start();
    recSeconds = 0;
    const btn = $('#rec-btn'); if (btn) btn.classList.add('recording');
    recTimer = setInterval(() => {
      recSeconds++;
      const t = $('#rec-timer'); if (t) t.textContent = Math.floor(recSeconds / 60) + ':' + String(recSeconds % 60).padStart(2, '0');
    }, 1000);
  } catch (e) { toast('Нет доступа к микрофону', '⚠️'); }
}

/* ============ TODO ============ */
function renderTodo() {
  const todos = state.todos || [];
  return `<div class="p-h1">Задачи</div><div class="p-sub">${todos.filter(t => !t.done).length} активных</div>
  <div class="todo-input-row"><input id="todo-input" placeholder="Новая задача..." onkeydown="if(event.key==='Enter')addTodo()"><button class="send-btn" onclick="addTodo()">+</button></div>
  <div class="todo-list">${todos.length ? todos.map((t, i) => `<div class="todo-item ${t.done ? 'done' : ''}"><div class="todo-check" onclick="toggleTodo(${i})">${t.done ? '✓' : ''}</div><div class="todo-text">${esc(t.text)}</div><button class="todo-del" onclick="deleteTodo(${i})">✕</button></div>`).join('') : '<div class="todo-empty">Пока нет задач</div>'}</div>`;
}
function initTodo() { const i = $('#todo-input'); if (i) i.focus(); }
function addTodo() { const i = $('#todo-input'); if (!i) return; const text = i.value.trim(); if (!text) return; state.todos.unshift({ text, done: false }); save(); openApp('todo'); }
function toggleTodo(i) { if (state.todos[i]) { state.todos[i].done = !state.todos[i].done; save(); openApp('todo'); } }
function deleteTodo(i) { state.todos.splice(i, 1); save(); openApp('todo'); }

/* ============ TIMER ============ */
let timerInterval = null, timerState = { running: false, elapsed: 0, mode: 'stopwatch', target: 0, laps: [], startAt: 0 };
function formatTimer(ms) { const total = Math.floor(ms / 1000); const h = Math.floor(total / 3600), m = Math.floor(total / 60) % 60, s = total % 60; const cs = Math.floor((ms % 1000) / 10); return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(cs).padStart(2, '0')}`; }
function renderTimer() {
  const disp = formatTimer(timerState.mode === 'stopwatch' ? timerState.elapsed : Math.max(0, timerState.target - timerState.elapsed));
  return `<div class="p-h1">Таймер</div>
  <div class="timer-modes"><button class="${timerState.mode === 'stopwatch' ? 'active' : ''}" onclick="setTimerMode('stopwatch')">Секундомер</button><button class="${timerState.mode === 'pomo' ? 'active' : ''}" onclick="setTimerMode('pomo')">Помодоро</button><button class="${timerState.mode === 'timer' ? 'active' : ''}" onclick="setTimerMode('timer')">5 мин</button></div>
  <div class="timer-display" id="timer-display">${disp}</div>
  <div class="timer-ctrl"><button onclick="resetTimer()">⟲</button><button class="t-start" onclick="toggleTimer()" id="timer-toggle">${timerState.running ? '⏸' : '▶'}</button><button onclick="addLap()">🏁</button></div>
  <div class="laps" id="timer-laps">${timerState.laps.map((l, i) => `<div class="lap-row"><b>Круг ${timerState.laps.length - i}</b><span>${formatTimer(l)}</span></div>`).join('')}</div>`;
}
function initTimer() { updateTimerDisplay(); addCleanup(() => clearInterval(timerInterval)); if (timerState.running) startTimerLoop(); }
function setTimerMode(mode) { stopTimerLoop(); timerState.mode = mode; timerState.elapsed = 0; timerState.running = false; timerState.target = mode === 'pomo' ? 25 * 60 * 1000 : mode === 'timer' ? 5 * 60 * 1000 : 0; openApp('timer'); }
function toggleTimer() { if (timerState.running) stopTimerLoop(); else { timerState.running = true; timerState.startAt = Date.now() - timerState.elapsed; startTimerLoop(); } const b = $('#timer-toggle'); if (b) b.textContent = timerState.running ? '⏸' : '▶'; haptic(15); }
function startTimerLoop() { clearInterval(timerInterval); timerInterval = setInterval(() => { timerState.elapsed = Date.now() - timerState.startAt; if (timerState.mode !== 'stopwatch' && timerState.elapsed >= timerState.target) { stopTimerLoop(); chime(); } updateTimerDisplay(); }, 50); }
function stopTimerLoop() { clearInterval(timerInterval); timerState.running = false; const b = $('#timer-toggle'); if (b) b.textContent = '▶'; }
function resetTimer() { stopTimerLoop(); timerState.elapsed = 0; timerState.laps = []; openApp('timer'); }
function addLap() { if (timerState.mode === 'stopwatch' && timerState.elapsed > 0) { timerState.laps.unshift(timerState.elapsed); if (state.currentApp === 'timer') openApp('timer'); } }
function updateTimerDisplay() { const d = $('#timer-display'); if (!d) return; d.textContent = formatTimer(timerState.mode === 'stopwatch' ? timerState.elapsed : Math.max(0, timerState.target - timerState.elapsed)); }
function chime() {
  try { ensureFx(); if (fx.state === 'suspended') fx.resume(); [0, 0.15, 0.3].forEach((delay, i) => { const o = fx.createOscillator(), g = fx.createGain(); o.frequency.value = 880 + i * 220; g.gain.setValueAtTime(0, fx.currentTime + delay); g.gain.linearRampToValueAtTime(0.2, fx.currentTime + delay + 0.02); g.gain.exponentialRampToValueAtTime(0.001, fx.currentTime + delay + 0.3); o.connect(g); g.connect(fx.destination); o.start(fx.currentTime + delay); o.stop(fx.currentTime + delay + 0.35); }); haptic([50, 50, 50]); } catch (e) {}
}

/* ============ TERMINAL ============ */
let terminalHistory = [];
function renderTerminal() {
  return `<div class="p-h1">Терминал</div><div class="terminal"><div class="terminal-output" id="term-output"><div class="term-line term-dim">Щебень Terminal v1.0. Напиши 'help'.</div>${terminalHistory.join('')}</div><div class="terminal-input-row"><span class="terminal-prompt">➜</span><input class="terminal-input" id="term-input" autocomplete="off" spellcheck="false" onkeydown="if(event.key==='Enter')termRun()"></div></div>`;
}
function initTerminal() { const i = $('#term-input'); if (i) i.focus(); const o = $('#term-output'); if (o) o.scrollTop = o.scrollHeight; }
function termWrite(text, cls = '') { terminalHistory.push(`<div class="term-line ${cls}">${text}</div>`); if (terminalHistory.length > 100) terminalHistory.shift(); const o = $('#term-output'); if (o) { o.innerHTML += `<div class="term-line ${cls}">${text}</div>`; o.scrollTop = o.scrollHeight; } }
function termRun() {
  const i = $('#term-input'); if (!i) return;
  const cmd = i.value.trim(); i.value = '';
  if (!cmd) return;
  termWrite(`<span class="term-cmd">➜</span> ${esc(cmd)}`);
  const [base, ...args] = cmd.toLowerCase().split(' ');
  switch (base) {
    case 'help': termWrite('help, clear, whoami, date, echo, matrix, vpn, open, theme, weather, joke, apps, sudo'); break;
    case 'clear': { terminalHistory = []; const o = $('#term-output'); if (o) o.innerHTML = ''; break; }
    case 'whoami': termWrite('Щебень-пользователь'); break;
    case 'date': termWrite(new Date().toLocaleString('ru-RU')); break;
    case 'echo': termWrite(args.join(' ') || ''); break;
    case 'matrix': termWrite('Открываю матрицу...', 'term-dim'); setTimeout(() => openApp('matrix'), 300); break;
    case 'vpn': termWrite(state.vpnConnected ? '✅ ' + VPN_SERVERS[state.vpnServer].city : '❌ VPN отключён'); break;
    case 'open': { const app = args[0]; if (app && APPS[app]) { termWrite('Открываю ' + APPS[app].name); setTimeout(() => openApp(app), 300); } else termWrite('Неизвестно. Попробуй "apps"', 'term-err'); break; }
    case 'theme': { const t = args[0]; if (['violet', 'pink', 'lime', 'ice'].includes(t)) { setTheme(t); termWrite('Тема: ' + t); } else termWrite('violet, pink, lime, ice', 'term-err'); break; }
    case 'weather': { const w = getWeather(0); termWrite(`${w.city.name}: ${w.now > 0 ? '+' : ''}${w.now}°, ${w.cond.text}`); break; }
    case 'joke': termWrite(pick(JOKES)); break;
    case 'apps': termWrite(APP_ORDER.map(a => '  · ' + a + ' — ' + APPS[a].name).join('\n')); break;
    case 'sudo': termWrite('Щебень не разрешает sudo 😄', 'term-err'); break;
    default: termWrite(`команда не найдена: ${base}`, 'term-err');
  }
  const i2 = $('#term-input'); if (i2) i2.focus();
}

/* ============ FLASHLIGHT ============ */
let flashlightOn = false;
function renderFlashlight() { return `<div class="flashlight ${flashlightOn ? 'on' : ''}" id="flashlight-view"><div class="fl-title">${flashlightOn ? 'ВКЛ' : 'ВЫКЛ'}</div><button class="fl-big-btn" onclick="toggleFlashlight()">${flashlightOn ? '💡' : '🔦'}</button><input type="range" min="10" max="100" value="100" class="fl-slider" id="fl-slider"></div>`; }
function initFlashlight() { addCleanup(() => { flashlightOn = false; }); }
function toggleFlashlight() { flashlightOn = !flashlightOn; openApp('flashlight'); haptic(20); }

/* ============ MATRIX ============ */
let matrixRaf = 0;
function renderMatrix() { return `<div class="p-h1">Матрица</div><div class="matrix-app"><canvas id="matrix-canvas"></canvas><div class="matrix-hint">Wake up, Neo...</div></div><button class="btn-soft" onclick="openApp('matrix')">Перезапустить</button>`; }
function initMatrix() {
  const c = $('#matrix-canvas'); if (!c) return;
  const rect = c.parentElement.getBoundingClientRect();
  c.width = rect.width * 2; c.height = rect.height * 2;
  c.style.width = rect.width + 'px'; c.style.height = rect.height + 'px';
  const ctx = c.getContext('2d');
  const cols = Math.floor(c.width / 28);
  const ypos = Array(cols).fill(0);
  const chars = 'ЩЕБЕНЬVPN01アカサタナハマヤラワ'.split('');
  const draw = () => {
    ctx.fillStyle = 'rgba(0,0,0,.06)'; ctx.fillRect(0, 0, c.width, c.height);
    ctx.font = '24px "JetBrains Mono", monospace';
    ctx.fillStyle = '#00ff41';
    for (let i = 0; i < ypos.length; i++) { ctx.fillText(pick(chars), i * 28, ypos[i] * 28); if (ypos[i] * 28 > c.height && Math.random() > 0.975) ypos[i] = 0; ypos[i]++; }
    matrixRaf = requestAnimationFrame(draw);
  };
  draw();
  addCleanup(() => cancelAnimationFrame(matrixRaf));
}

/* ============ APPS ============ */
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

/* ============ PHONE ============ */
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
  setTimeout(() => { if (state.currentApp === 'music') player.drawViz(); }, 350);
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
function choosePlan(p) { state.plan = p; save(); updatePlanUI(); toast(p === 'free' ? 'Базовый тариф' : p.toUpperCase() + ' активирован (демо)', p === 'free' ? '🪨' : '👑'); haptic(30); if (state.currentApp === 'settings') openApp('settings'); }

/* ============ PALETTE ============ */
let paletteActive = 0;
function openPalette() { const o = $('#palette-overlay'); if (!o) return; o.classList.add('show'); renderPalette(''); setTimeout(() => { const i = $('#palette-input'); if (i) { i.value = ''; i.focus(); } }, 50); }
function closePalette() { const o = $('#palette-overlay'); if (o) o.classList.remove('show'); }
function renderPalette(query) {
  const list = $('#palette-list'); if (!list) return;
  const q = (query || '').toLowerCase().trim();
  const items = [];
  APP_ORDER.forEach(id => { if (!q || APPS[id].name.toLowerCase().includes(q) || id.includes(q)) items.push({ icon: APPS[id].icon, name: APPS[id].name, cat: 'Приложение', act: () => { openApp(id); closePalette(); } }); });
  [['#features', 'Возможности'], ['#phone', 'Устройство'], ['#pricing', 'Тарифы'], ['#reviews', 'Отзывы'], ['#faq', 'FAQ']].forEach(([href, name]) => { if (!q || name.toLowerCase().includes(q)) items.push({ icon: '📄', name, cat: 'Раздел', act: () => { closePalette(); document.querySelector(href).scrollIntoView({ behavior: 'smooth' }); } }); });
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

/* ============ BOOT ============ */
ensureChats();
ensureAI();
applyVisuals();
renderHome();
