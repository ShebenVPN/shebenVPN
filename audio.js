class AudioEngine {
  constructor() {
    const AC = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = state.volume;
    this.comp = this.ctx.createDynamicsCompressor();
    this.comp.threshold.value = -18;
    this.comp.ratio.value = 4;
    this.master.connect(this.comp);
    this.comp.connect(this.ctx.destination);
    this.reverb = this.ctx.createConvolver();
    this.reverb.buffer = this._makeIR(2.5, 2.0);
    this.revGain = this.ctx.createGain();
    this.revGain.gain.value = 0.3;
    this.revGain.connect(this.reverb);
    this.reverb.connect(this.master);
    this.delay = this.ctx.createDelay(1.0);
    this.delay.delayTime.value = 0.375;
    this.delayFb = this.ctx.createGain();
    this.delayFb.gain.value = 0.35;
    this.delayWet = this.ctx.createGain();
    this.delayWet.gain.value = 0.25;
    this.delay.connect(this.delayFb);
    this.delayFb.connect(this.delay);
    this.delay.connect(this.delayWet);
    this.delayWet.connect(this.master);
    this.analyser = this.ctx.createAnalyser();
    this.analyser.fftSize = 128;
    this.master.connect(this.analyser);
  }
  async resume() {
    if (this.ctx.state === 'suspended') {
      try { await this.ctx.resume(); } catch (e) {}
    }
    return this.ctx.state;
  }
  setVolume(v) {
    v = Math.max(0, Math.min(1, v));
    state.volume = v;
    this.master.gain.setTargetAtTime(v, this.ctx.currentTime, 0.02);
  }
  _makeIR(duration, decay) {
    const rate = this.ctx.sampleRate;
    const length = rate * duration;
    const impulse = this.ctx.createBuffer(2, length, rate);
    for (let i = 0; i < 2; i++) {
      const ch = impulse.getChannelData(i);
      for (let j = 0; j < length; j++) ch[j] = (Math.random() * 2 - 1) * Math.pow(1 - j / length, decay);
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
    const buf = this.ctx.createBuffer(1, this.ctx.sampleRate * 0.2, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass'; bp.frequency.value = 1800;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol * 0.6, t);
    g.gain.exponentialRampToValueAtTime(0.01, t + 0.15);
    src.connect(bp); bp.connect(g); g.connect(this.master);
    src.start(t);
  }
  playHat(t, vol = 1) {
    const buf = this.ctx.createBuffer(1, this.ctx.sampleRate * 0.05, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass'; hp.frequency.value = 8000;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol * 0.15, t);
    g.gain.exponentialRampToValueAtTime(0.01, t + 0.05);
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
  }
  playPad(t, notes, dur, vol = 0.1) {
    notes.forEach(note => {
      const o = this.ctx.createOscillator(), g = this.ctx.createGain(), f = this.ctx.createBiquadFilter();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(this.midiToFreq(note), t);
      f.type = 'lowpass';
      f.frequency.setValueAtTime(1200, t);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.5);
      g.gain.setValueAtTime(vol, t + dur * 0.7);
      g.gain.exponentialRampToValueAtTime(0.01, t + dur);
      o.connect(f); f.connect(g); g.connect(this.master); g.connect(this.revGain);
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
    o.connect(f); f.connect(g); g.connect(this.master); g.connect(this.delayWet);
    o.start(t); o.stop(t + 0.4);
  }
}

let AE = null;
function getAE() { if (!AE) AE = new AudioEngine(); return AE; }

const TRACKS = [
  { name: 'Neon Drift', artist: 'Synthwave', bpm: 110, icon: '🌆', c1: '#8b5cf6', c2: '#22d3ee', swing: 0.1, chords: [[57,60,64],[53,57,60],[48,52,55],[55,59,62]], bass: [45, 41, 36, 43], arp: [0, 1, 2, 1, 0, 2, 1, 2, 0, 1, 2, 1, 0, 2, 1, 2], drums: { kick: 'x.......x.......', snare: '....x.......x...', hat: '..x...x...x...x.' } },
  { name: 'Gravel Flow', artist: 'Lo-fi', bpm: 82, icon: '🌙', c1: '#6366f1', c2: '#ec4899', swing: 0.25, chords: [[50,53,57],[46,50,53],[48,52,55],[43,46,50]], bass: [38, 34, 36, 31], arp: [0, 0, 0, 0, 1, 0, 0, 0, 2, 0, 0, 0, 1, 0, 0, 0], drums: { kick: 'x.....x.x.......', snare: '....x.......x...', hat: '..x...x...x...x.' } },
  { name: 'Cyber Rain', artist: 'Ambient', bpm: 65, icon: '💧', c1: '#0ea5e9', c2: '#22d3ee', swing: 0, chords: [[48,51,55,58],[46,50,53,57],[43,46,50,53],[41,45,48,52]], bass: [36, 34, 31, 29], arp: [], drums: { kick: 'x...............', snare: '................', hat: '..x.......x.....' } },
  { name: 'Pixel Riot', artist: 'Chiptune', bpm: 140, icon: '👾', c1: '#a3e635', c2: '#22d3ee', swing: 0, chords: [[52,55,59],[55,59,62],[48,52,55],[50,53,57]], bass: [40, 43, 36, 38], arp: [0, 1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3], drums: { kick: 'x...x...x...x.x.', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.' } },
  { name: 'Dark Phonk', artist: 'Phonk', bpm: 132, icon: '💀', c1: '#f43f5e', c2: '#8b5cf6', swing: 0.15, chords: [[53,56,60],[53,56,60],[51,55,58],[51,55,58]], bass: [41, 41, 39, 39], arp: [], drums: { kick: 'x..x..x...x..x..', snare: '....x.......x...', hat: '..x...x...x...x.' } },
  { name: 'Deep Space', artist: 'Drum & Bass', bpm: 174, icon: '🛸', c1: '#22d3ee', c2: '#a3e635', swing: 0.05, chords: [[50,53,57],[50,53,57],[48,52,55],[46,50,53]], bass: [38, 38, 36, 34], arp: [0, 1, 2, 1, 0, 1, 2, 1, 0, 1, 2, 1, 0, 1, 2, 1], drums: { kick: 'x.....x.x.......', snare: '....x.....x.x...', hat: 'x.xxx.xxx.xxx.xx' } }
];

class Sequencer {
  constructor() {
    this.currentTrack = 0;
    this.isPlaying = false;
    this.current16thNote = 0;
    this.nextNoteTime = 0;
    this.timerID = null;
    this.lookahead = 25.0;
    this.scheduleAheadTime = 0.1;
    this.vizRaf = 0;
  }
  get track() { return TRACKS[this.currentTrack]; }
  nextNote() {
    const secondsPerBeat = 60.0 / this.track.bpm;
    this.nextNoteTime += 0.25 * secondsPerBeat;
    this.current16thNote = (this.current16thNote + 1) % 16;
  }
  scheduleNote(beatNumber, time) {
    const tr = this.track;
    const ae = getAE();
    let swingOffset = 0;
    if (beatNumber % 2 !== 0) swingOffset = (60.0 / tr.bpm) * 0.25 * (tr.swing || 0);
    const t = time + swingOffset;
    if (tr.drums.kick[beatNumber] === 'x') ae.playKick(t, 0.8);
    if (tr.drums.snare[beatNumber] === 'x') ae.playSnare(t, 0.7);
    if (tr.drums.hat[beatNumber] === 'x') ae.playHat(t, 0.6);
    if (beatNumber % 4 === 0) {
      const chordIndex = Math.floor(beatNumber / 4);
      const rootNote = tr.bass[chordIndex % tr.bass.length];
      if (rootNote) ae.playBass(t, rootNote, 0.4);
    }
    if (beatNumber === 0) {
      const chord = tr.chords[Math.floor(Math.random() * tr.chords.length)];
      ae.playPad(t, chord.map(n => n + 12), 3.0, 0.08);
    }
    if (tr.arp.length > 0) {
      const arpNote = tr.arp[beatNumber];
      const chordIndex = Math.floor(beatNumber / 4);
      const chord = tr.chords[chordIndex % tr.chords.length];
      ae.playPluck(t, chord[arpNote] + 24, 0.15);
    }
  }
  draw() {
    if (!this.isPlaying) return;
    const ae = AE;
    if (!ae || ae.ctx.state !== 'running') {
      if (ae) ae.resume();
      this.timerID = setTimeout(() => this.draw(), this.lookahead);
      return;
    }
    const time = ae.ctx.currentTime;
    while (this.nextNoteTime < time + this.scheduleAheadTime) {
      this.scheduleNote(this.current16thNote, this.nextNoteTime);
      this.nextNote();
    }
    this.timerID = setTimeout(() => this.draw(), this.lookahead);
  }
  async start() {
    try {
      const ae = getAE();
      const ctxState = await ae.resume();
      if (ctxState !== 'running') { toast('Аудио не запустилось', '⚠️'); return; }
      this.isPlaying = true;
      this.current16thNote = 0;
      this.nextNoteTime = ae.ctx.currentTime + 0.1;
      this.draw();
      this.updateUI();
      this.vizLoop();
    } catch (e) {
      this.isPlaying = false;
      this.updateUI();
    }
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
    if (this.isPlaying) { this.current16thNote = 0; this.nextNoteTime = getAE().ctx.currentTime + 0.1; }
    this.updateUI();
  }
  prev() {
    this.currentTrack = (this.currentTrack - 1 + TRACKS.length) % TRACKS.length;
    if (this.isPlaying) { this.current16thNote = 0; this.nextNoteTime = getAE().ctx.currentTime + 0.1; }
    this.updateUI();
  }
  select(i) {
    this.currentTrack = i;
    if (this.isPlaying) { this.current16thNote = 0; this.nextNoteTime = getAE().ctx.currentTime + 0.1; }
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
    const ico = el.querySelector('.np-ico');
    if (ico) { ico.style.background = `linear-gradient(135deg,${tr.c1},${tr.c2})`; ico.textContent = tr.icon; }
    const nm = el.querySelector('.np-name');
    if (nm) nm.textContent = tr.name;
    const ar = el.querySelector('.np-artist');
    if (ar) ar.textContent = tr.artist;
  } else {
    el.classList.remove('show');
  }
}
