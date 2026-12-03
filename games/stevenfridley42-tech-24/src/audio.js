let ctx = null, noiseBuf = null;
function ac() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
    ctx = new AC();
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
addEventListener('pointerdown', ac); addEventListener('keydown', ac);

function tone(f, t = .1, type = 'square', v = .05, delay = 0, to = 0) {
  const c = ac(); if (!c) return;
  const o = c.createOscillator(), g = c.createGain(), s = c.currentTime + delay;
  o.type = type; o.frequency.setValueAtTime(f, s); if (to) o.frequency.exponentialRampToValueAtTime(to, s + t);
  g.gain.setValueAtTime(v, s); g.gain.exponentialRampToValueAtTime(.0001, s + t);
  o.connect(g).connect(c.destination); o.start(s); o.stop(s + t + .02);
}
function noise(t = .15, v = .25, freq = 1800) {
  const c = ac(); if (!c) return;
  const n = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), s = c.currentTime;
  n.buffer = noiseBuf; n.loop = true; f.type = 'lowpass'; f.frequency.setValueAtTime(freq, s); f.frequency.exponentialRampToValueAtTime(120, s + t);
  g.gain.setValueAtTime(v, s); g.gain.exponentialRampToValueAtTime(.0001, s + t);
  n.connect(f).connect(g).connect(c.destination); n.start(s, Math.random() * .7); n.stop(s + t + .02);
}
let eng = null, skidN = null, amb = null, ambMode = '', hornT = 0;
export const sfx = {
  // Soft heel-and-sole footstep; pavement is brighter, indoor floors duller
  step(surface = 'walk', v = .6) {
    const c = ac(); if (!c) return;
    const f = surface === 'floor' ? 700 : surface === 'road' ? 1300 : 1700;
    const n = c.createBufferSource(), bp = c.createBiquadFilter(), g = c.createGain(), s = c.currentTime;
    n.buffer = noiseBuf; bp.type = 'bandpass'; bp.frequency.value = f * (.85 + Math.random() * .3); bp.Q.value = 1.4;
    g.gain.setValueAtTime(.0001, s); g.gain.linearRampToValueAtTime(.05 * v, s + .008); g.gain.exponentialRampToValueAtTime(.0001, s + .09);
    n.connect(bp).connect(g).connect(c.destination); n.start(s, Math.random() * .8); n.stop(s + .11);
    tone(90 + Math.random() * 20, .05, 'sine', .03 * v);
  },
  hit() { tone(1900, .045, 'square', .02); tone(2600, .05, 'square', .012, .03); },
  kill() { tone(1500, .06, 'square', .03); tone(900, .12, 'triangle', .05, .04); noise(.12, .18, 900); },
  whiz() { const c = ac(); if (!c) return; noise(.16, .07, 5200); tone(2400, .14, 'sine', .015, 0, 900); },
  shell() { tone(3200 + Math.random() * 600, .04, 'triangle', .012, .18); tone(2700, .03, 'triangle', .008, .26); },
  roll() { noise(.22, .1, 600); },
  carDoor() { tone(1400, .03, 'square', .012); noise(.2, .2, 650); tone(70, .14, 'sine', .12, .02); },
  // Background bed: distant traffic hum outdoors, a quiet room tone indoors
  ambience(mode) {
    const c = ctx; if (!c) return;
    if (!amb) {
      const n = c.createBufferSource(), lp = c.createBiquadFilter(), g = c.createGain();
      n.buffer = noiseBuf; n.loop = true; lp.type = 'lowpass'; lp.frequency.value = 420; g.gain.value = 0;
      n.connect(lp).connect(g).connect(c.destination); n.start(); amb = { lp, g };
    }
    if (mode !== ambMode) {
      ambMode = mode;
      amb.g.gain.setTargetAtTime(mode === 'city' ? .05 : mode === 'room' ? .016 : 0, c.currentTime, .6);
      amb.lp.frequency.setTargetAtTime(mode === 'city' ? 420 : 180, c.currentTime, .4);
    }
    // Now and then a horn or a bird far away
    if (mode === 'city' && (hornT -= 1 / 60) < 0) {
      hornT = 6 + Math.random() * 14;
      if (Math.random() < .55) { const f = 300 + Math.random() * 120; tone(f, .35, 'sawtooth', .006, 0); tone(f * 1.26, .35, 'sawtooth', .005, 0); }
      else for (let i = 0; i < 3; i++) tone(2600 + Math.random() * 900, .07, 'sine', .006, i * .11, 3400);
    }
  },
  door() { tone(1050, .05, 'square', .018); tone(190, .42, 'sawtooth', .012, .05, 310); noise(.09, .05, 900); },
  doorClose() { noise(.16, .16, 520); tone(82, .16, 'sine', .11); tone(1200, .03, 'square', .012, .09); },
  skid(level) {
    const c = ctx; if (!c) return;
    if (level > 0 && !skidN) {
      const n = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
      n.buffer = noiseBuf; n.loop = true; f.type = 'bandpass'; f.frequency.value = 1500; f.Q.value = 5; g.gain.value = 0;
      n.connect(f).connect(g).connect(c.destination); n.start(); skidN = { g };
    }
    if (skidN) skidN.g.gain.setTargetAtTime(level * .09, c.currentTime, .05);
  },
  tick: () => tone(720, .035, 'square', .018),
  good: () => { tone(523, .1, 'triangle', .07); tone(784, .18, 'triangle', .07, .09); },
  bad: () => tone(170, .24, 'sawtooth', .05),
  radio: () => { noise(.09, .07, 3500); tone(1250, .07, 'square', .025, .06); tone(950, .08, 'square', .025, .14); },
  shot: () => { noise(.13, .34, 3200); tone(150, .09, 'square', .07, 0, 45); },
  far: () => noise(.1, .08, 1100),
  empty: () => tone(1500, .025, 'square', .025),
  reload: () => { tone(320, .05, 'square', .03); tone(520, .05, 'square', .03, .55); },
  bang: () => { noise(.8, .55, 6000); tone(3300, 1.1, 'sine', .035); },
  key: () => tone(1050 + Math.random() * 150, .018, 'square', .012),
  hurt: () => tone(95, .18, 'sawtooth', .08),
  engine(on, speed = 0, throttle = 0) {
    const c = ctx; if (!c) return;
    if (on && !eng) {
      const o = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter();
      o.type = 'sawtooth'; f.type = 'lowpass'; f.frequency.value = 340; g.gain.value = 0;
      o.connect(f).connect(g).connect(c.destination); o.start(); eng = { o, g };
    }
    if (!eng) return;
    // Three-speed automatic: revs climb, then drop at each shift
    const v = Math.abs(speed), gear = v < 10 ? 0 : v < 20 ? 1 : 2, low = [0, 10, 20][gear], span = [10, 10, 14][gear];
    const rev = Math.min(1.1, (v - low) / span);
    eng.o.frequency.setTargetAtTime(44 + rev * 62 + gear * 9, c.currentTime, .06);
    eng.g.gain.setTargetAtTime(on ? .017 + (throttle > 0 ? .014 : 0) + rev * .006 : 0, c.currentTime, .09);
  },
};
