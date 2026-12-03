// 効果音・歓声・行司の声 (すべて Web Audio で合成。外部音源なし)
let ctx = null, master = null, noiseBuf = null;
let crowdGain = null, crowdFilter = null, shuffleGain = null;
let crowdLevel = 0.18, crowdTarget = 0.18;
let muted = false;
try { muted = localStorage.getItem('sumo_mute') === '1'; } catch { }

function ensure() {
  if (ctx) return ctx.state === 'running';
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return false;
  ctx = new AC();
  master = ctx.createGain(); master.gain.value = muted ? 0 : 0.9;
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -14; comp.ratio.value = 4;
  master.connect(comp); comp.connect(ctx.destination);
  // 2 秒のホワイトノイズ (各種音の素材)
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

  // 観客のざわめき: ノイズを帯域制限し、ゆっくり揺らす
  const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
  crowdFilter = ctx.createBiquadFilter(); crowdFilter.type = 'bandpass'; crowdFilter.frequency.value = 650; crowdFilter.Q.value = 0.6;
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2200;
  crowdGain = ctx.createGain(); crowdGain.gain.value = 0;
  src.connect(crowdFilter); crowdFilter.connect(lp); lp.connect(crowdGain); crowdGain.connect(master);
  src.start();
  // すり足 (砂を擦る音)
  const s2 = ctx.createBufferSource(); s2.buffer = noiseBuf; s2.loop = true; s2.playbackRate.value = 0.7;
  const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2600; bp.Q.value = 0.9;
  shuffleGain = ctx.createGain(); shuffleGain.gain.value = 0;
  s2.connect(bp); bp.connect(shuffleGain); shuffleGain.connect(master);
  s2.start();
  return ctx.state === 'running';
}

// ブラウザの自動再生制限: 最初の操作で音を開始
const unlock = () => { ensure(); if (ctx && ctx.state !== 'running') ctx.resume(); };
addEventListener('keydown', unlock);
addEventListener('pointerdown', unlock);

function ready() { return ctx && ctx.state === 'running' && !muted; }

function noiseHit({ t = 0, dur = 0.12, freq = 1500, q = 1, type = 'bandpass', vol = 0.5, attack = 0.002, rate = 1 }) {
  const now = ctx.currentTime + t;
  const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.playbackRate.value = rate;
  const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, now);
  g.gain.exponentialRampToValueAtTime(vol, now + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  s.connect(f); f.connect(g); g.connect(master);
  s.start(now, Math.random() * 1.5); s.stop(now + dur + 0.05);
}
function tone({ t = 0, f0 = 90, f1 = 40, dur = 0.3, vol = 0.6, type = 'sine' }) {
  const now = ctx.currentTime + t;
  const o = ctx.createOscillator(); o.type = type;
  o.frequency.setValueAtTime(f0, now); o.frequency.exponentialRampToValueAtTime(f1, now + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, now);
  g.gain.exponentialRampToValueAtTime(vol, now + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  o.connect(g); g.connect(master); o.start(now); o.stop(now + dur + 0.05);
}

export const sfx = {
  get muted() { return muted; },
  toggleMute() {
    muted = !muted;
    try { localStorage.setItem('sumo_mute', muted ? '1' : '0'); } catch { }
    if (master) master.gain.value = muted ? 0 : 0.9;
    if (muted && window.speechSynthesis) speechSynthesis.cancel();
    return muted;
  },
  // 張り手・突っ張り: 肉を打つ乾いた音
  slap(k = 1) {
    if (!ready()) return;
    noiseHit({ dur: 0.07, freq: 2400 + Math.random() * 600, q: 0.8, vol: 0.55 * k });
    noiseHit({ dur: 0.12, freq: 600, q: 1.2, vol: 0.35 * k, rate: 0.6 });
    tone({ f0: 180, f1: 90, dur: 0.09, vol: 0.25 * k });
  },
  // 立ち合いのぶちかまし・体のぶつかり
  clash(k = 1) {
    if (!ready()) return;
    tone({ f0: 110, f1: 38, dur: 0.42, vol: 0.9 * k });
    noiseHit({ dur: 0.18, freq: 900, q: 0.7, vol: 0.6 * k, rate: 0.5 });
    noiseHit({ dur: 0.06, freq: 3200, q: 0.6, vol: 0.4 * k });
  },
  // 土俵に落ちる・倒れる
  thud(k = 1) {
    if (!ready()) return;
    tone({ f0: 75, f1: 30, dur: 0.6, vol: 1.0 * k });
    noiseHit({ dur: 0.5, freq: 400, q: 0.5, type: 'lowpass', vol: 0.7 * k, rate: 0.4 });
    noiseHit({ t: 0.05, dur: 0.7, freq: 3000, q: 0.5, vol: 0.18 * k, rate: 0.8 }); // 砂が散る
  },
  // まわしを掴む
  grab() {
    if (!ready()) return;
    noiseHit({ dur: 0.1, freq: 1200, q: 2, vol: 0.4 });
    noiseHit({ t: 0.05, dur: 0.08, freq: 1800, q: 2, vol: 0.25 });
  },
  // 立ち合いのカウント音 (拍子木風)
  tick(k = 1) {
    if (!ready()) return;
    tone({ f0: 1400, f1: 1300, dur: 0.06, vol: 0.18 * k, type: 'triangle' });
  },
  // 観客: 0〜1 の熱気。毎フレーム呼ぶ
  crowd(level) { crowdTarget = Math.max(0.12, Math.min(1, level)); },
  cheer(k = 1) { crowdLevel = Math.min(1.4, crowdLevel + 0.5 * k); },
  shuffle(v) { if (shuffleGain && ready()) shuffleGain.gain.setTargetAtTime(Math.min(0.22, v * 0.12), ctx.currentTime, 0.05); },
  update(dt) {
    if (!ctx || !crowdGain) return;
    crowdLevel += (crowdTarget - crowdLevel) * Math.min(1, dt * 1.5);
    const t = ctx.currentTime;
    crowdGain.gain.setTargetAtTime(muted ? 0 : 0.05 + crowdLevel * 0.32, t, 0.1);
    crowdFilter.frequency.setTargetAtTime(500 + crowdLevel * 700, t, 0.2);
  },
  silenceShuffle() { if (shuffleGain && ctx) shuffleGain.gain.setTargetAtTime(0, ctx.currentTime, 0.05); },
};

// 行司の掛け声 (OS の日本語音声合成。無ければ何もしない)
let jaVoice = null;
function pickVoice() {
  if (!window.speechSynthesis) return;
  const vs = speechSynthesis.getVoices().filter(v => v.lang && v.lang.startsWith('ja'));
  jaVoice = vs.find(v => /Otoya|Hattori|male/i.test(v.name)) || vs[0] || null;
}
if (window.speechSynthesis) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }

export function gyoji(text, { interrupt = true, rate = 1.0 } = {}) {
  if (muted || !window.speechSynthesis || !jaVoice) return;
  if (interrupt) speechSynthesis.cancel();
  else if (speechSynthesis.speaking) return;
  const u = new SpeechSynthesisUtterance(text);
  u.voice = jaVoice; u.lang = 'ja-JP'; u.rate = rate; u.pitch = 0.75; u.volume = 0.8;
  speechSynthesis.speak(u);
}
