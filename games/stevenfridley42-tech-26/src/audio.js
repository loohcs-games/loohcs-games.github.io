// 音：水中の環境音と効果音（すべてその場で合成）
import { S, rand } from './core.js';

export const Sfx = {
  ctx: null, out: null,
  init() {
    if (this.ctx) { this.ctx.resume(); return; }
    const c = this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    this.out = c.createGain(); this.out.gain.value = S.settings.vol;
    // 水の中のこもった感じ
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2400;
    this.out.connect(lp).connect(c.destination);
    const len = c.sampleRate * 4;
    const buf = c.createBuffer(1, len, c.sampleRate);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.5; }
    this.noise = buf;
    const white = c.createBuffer(1, len, c.sampleRate);
    const w = white.getChannelData(0);
    for (let i = 0; i < len; i++) w[i] = Math.random() * 2 - 1;
    this.white = white;
    const src = c.createBufferSource(); src.buffer = buf; src.loop = true;
    const alp = c.createBiquadFilter(); alp.type = 'lowpass'; alp.frequency.value = 380;
    this.amb = c.createGain(); this.amb.gain.value = 0.55;
    src.connect(alp).connect(this.amb).connect(this.out); src.start();
  },
  setVolume(v) { if (this.out) this.out.gain.value = v; },
  tone(f0, f1, dur, vol = 0.15, type = 'sine', delay = 0) {
    const c = this.ctx; if (!c) return;
    const t = c.currentTime + delay;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(f1, 1), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.out); o.start(t); o.stop(t + dur + 0.05);
  },
  noiseBurst(dur = 0.6, vol = 0.5, f = 600, f2 = 0.3, white = false, q = 1) {
    const c = this.ctx; if (!c) return;
    const t = c.currentTime;
    const s = c.createBufferSource(); s.buffer = white ? this.white : this.noise;
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = q; bp.frequency.setValueAtTime(f, t); bp.frequency.exponentialRampToValueAtTime(f * f2, t + dur);
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(bp).connect(g).connect(this.out); s.start(t, rand(0, 3)); s.stop(t + dur + 0.05);
  },
  bubble() { this.tone(rand(300, 600), rand(900, 1600), 0.07, 0.05); },
  jet() { this.noiseBurst(0.55, 0.7, 700, 0.25, true, 0.8); for (let i = 0; i < 3; i++) this.tone(rand(250, 500), rand(900, 1400), 0.06, 0.04, 'sine', i * 0.05 + 0.1); },
  step() { this.noiseBurst(0.08, 0.06, 1800, 0.7, true, 2); },
  eat() { this.noiseBurst(0.12, 0.25, 900, 0.5, true, 3); this.tone(420, 150, 0.12, 0.14, 'triangle', 0.14); this.noiseBurst(0.1, 0.2, 700, 0.5, true, 3); },
  grab() { this.tone(200, 520, 0.1, 0.07); },
  crack() { this.noiseBurst(0.09, 0.4, 2500, 0.6, true, 4); },
  hurt() { this.tone(140, 40, 0.4, 0.35, 'sawtooth'); this.noiseBurst(0.3, 0.6, 300); },
  heart() { this.tone(65, 40, 0.13, 0.5); this.tone(60, 38, 0.13, 0.4, 'sine', 0.2); },
  hiss() { this.noiseBurst(0.35, 0.35, 1800, 0.5, true); },
  ink() { this.noiseBurst(0.9, 0.6, 400, 0.4); },
  grow() { [523, 659, 784, 1046].forEach((f, i) => this.tone(f, f, 0.25, 0.1, 'triangle', i * 0.12)); },
  ding() { this.tone(880, 880, 0.18, 0.08, 'triangle'); this.tone(1320, 1320, 0.25, 0.06, 'triangle', 0.1); },
  whale() {
    const c = this.ctx; if (!c) return;
    const t = c.currentTime, o = c.createOscillator(), g = c.createGain();
    const f = rand(160, 260);
    o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f * rand(1.4, 2), t + 1.4); o.frequency.linearRampToValueAtTime(f * 0.7, t + 3);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.06, t + 0.6); g.gain.linearRampToValueAtTime(0.0001, t + 3.2);
    o.connect(g).connect(this.out); o.start(t); o.stop(t + 3.3);
  },
};
