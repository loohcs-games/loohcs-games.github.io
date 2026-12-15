// 効果音（音声ファイルを使わず WebAudio で合成）
let ac = null, master = null, enabled = true;
function ctx() {
  if (!ac) {
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.gain.value = 0.35; master.connect(ac.destination); } catch { return null; }
  }
  if (ac.state === 'suspended') ac.resume();
  return ac;
}
// 最初の操作で音を使えるようにする（ブラウザの決まり）
addEventListener('pointerdown', () => ctx(), { once: true });
addEventListener('keydown', () => ctx(), { once: true });

function tone(freq, dur, type = 'sine', vol = 0.5, slide = 0, delay = 0) {
  const a = ctx(); if (!a || !enabled) return;
  const t = a.currentTime + delay;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
}
function noise(dur, vol = 0.4, hp = 800, delay = 0) {
  const a = ctx(); if (!a || !enabled) return;
  const t = a.currentTime + delay;
  const buf = a.createBuffer(1, Math.floor(a.sampleRate * dur), a.sampleRate);
  const d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const s = a.createBufferSource(); s.buffer = buf;
  const f = a.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp;
  const g = a.createGain(); g.gain.value = vol;
  s.connect(f); f.connect(g); g.connect(master); s.start(t);
}

export const sfx = {
  set enabled(v) { enabled = v; }, get enabled() { return enabled; },
  coin() { tone(988, 0.08, 'square', 0.18); tone(1319, 0.18, 'square', 0.18, 0, 0.07); },
  bigCoin() { [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.14, 'square', 0.16, 0, i * 0.06)); },
  jump() { tone(330, 0.15, 'square', 0.12, 260); },
  boing() { tone(180, 0.35, 'sine', 0.45, 520); tone(360, 0.3, 'triangle', 0.15, 600); },
  smash() { noise(0.25, 0.5, 400); tone(140, 0.15, 'square', 0.2, -60); },
  catch() { tone(523, 0.1, 'sawtooth', 0.25); tone(392, 0.1, 'sawtooth', 0.25, 0, 0.1); tone(262, 0.3, 'sawtooth', 0.25, 0, 0.2); },
  caughtOther() { tone(660, 0.12, 'triangle', 0.2); tone(440, 0.25, 'triangle', 0.2, 0, 0.12); },
  shield() { tone(880, 0.3, 'sine', 0.3, 400); tone(1320, 0.3, 'sine', 0.15, 300, 0.05); },
  buy() { tone(1047, 0.08, 'triangle', 0.25); tone(1568, 0.2, 'triangle', 0.25, 0, 0.08); },
  pop() { tone(600, 0.08, 'sine', 0.3, 400); },
  door() { tone(220, 0.12, 'triangle', 0.12, -60); },
  hide() { noise(0.12, 0.25, 1500); tone(200, 0.1, 'square', 0.12, -50, 0.05); },
  step(run) { noise(0.05, run ? 0.07 : 0.04, run ? 900 : 1400); },
  climb() { tone(500 + Math.random() * 80, 0.04, 'square', 0.05); },
  slide() { tone(700, 0.5, 'sine', 0.15, -400); },
  start() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.2, 'square', 0.18, 0, i * 0.12)); },
  beep() { tone(880, 0.12, 'square', 0.15); },
  win() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.25, 'triangle', 0.25, 0, i * 0.12)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.3, 'triangle', 0.22, 0, i * 0.18)); },
  // パトカーのサイレン（近い時だけ鳴らす）。vol=0で止める
  siren(vol) {
    const a = ctx(); if (!a) return;
    if (!this._s) {
      const o = a.createOscillator(), g = a.createGain(), lfo = a.createOscillator(), lg = a.createGain();
      o.type = 'square'; o.frequency.value = 750; lfo.frequency.value = 1.6; lg.gain.value = 180;
      lfo.connect(lg); lg.connect(o.frequency); g.gain.value = 0; o.connect(g); g.connect(master); o.start(); lfo.start();
      this._s = g;
    }
    this._s.gain.setTargetAtTime(enabled ? vol * 0.07 : 0, a.currentTime, 0.1);
  },
};
