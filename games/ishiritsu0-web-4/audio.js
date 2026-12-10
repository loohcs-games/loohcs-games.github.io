/* 音（Web Audio で合成）と振動。調整する数字は config.js にあります */
const Haptics = {
  last: 0,
  pulse: function (ms) {
    if (!TUNING.haptics.enabled || !navigator.vibrate) return;
    var n = performance.now();
    if (n - this.last < 30) return;
    this.last = n;
    try { navigator.vibrate(Math.max(1, Math.round(ms * TUNING.haptics.strength))); } catch (e) {}
  }
};

const AudioEngine = (function () {
  var A = TUNING.audio;
  var ctx = null, master = null, bus = null, noiseBuf = null;
  var volume = A.volume;
  var files = {};            // 名前 -> [AudioBuffer]（sounds/ に置いた自分の音）
  var loop = null;           // のばしている間の鳴りっぱなしの音

  function rnd(a, b) { return a + Math.random() * (b - a); }
  function jit(v, a) { return v * (1 + rnd(-a, a)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function c01(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function curve(v) { return v * v; }   // スライダーは2乗にして、小さい音量を細かく調整できるように

  function init() {
    if (ctx) return;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try { ctx = new AC({ latencyHint: 'interactive' }); } catch (e) { ctx = new AC(); }
    master = ctx.createGain();
    master.gain.value = curve(volume);
    var comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -20; comp.ratio.value = 4; comp.attack.value = 0.003; comp.release.value = 0.15;
    bus = ctx.createBiquadFilter();           // 高音を削って柔らかくする
    bus.type = 'lowpass'; bus.frequency.value = A.toneCutoff; bus.Q.value = 0.5;
    bus.connect(comp); comp.connect(master); master.connect(ctx.destination);

    // ノイズ素材（ブラウンノイズ＋少しだけ白いノイズ）
    var len = ctx.sampleRate * 2;
    noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    var d = noiseBuf.getChannelData(0), b = 0;
    for (var i = 0; i < len; i++) {
      var w = Math.random() * 2 - 1;
      b = (b + 0.04 * w) / 1.04;
      d[i] = b * 3.2 + w * 0.12;
    }
    loadFiles();
  }

  /* sounds/manifest.json に書いたファイルがあれば、そちらを優先して鳴らす */
  function loadFiles() {
    if (!window.fetch) return;
    fetch('./sounds/manifest.json').then(function (r) { return r.json(); }).then(function (m) {
      Object.keys(m).forEach(function (name) {
        (m[name] || []).forEach(function (fn) {
          fetch('./sounds/' + fn).then(function (r) { return r.arrayBuffer(); }).then(function (ab) {
            return new Promise(function (ok, ng) { ctx.decodeAudioData(ab, ok, ng); });
          }).then(function (buf) {
            (files[name] = files[name] || []).push(buf);
          }).catch(function () {});
        });
      });
    }).catch(function () {});
  }

  var unlocked = false;
  function unlock() {
    init();
    if (!ctx) return;
    if (ctx.state !== 'running') ctx.resume();
    if (!unlocked) {   // iPhone は、タップの中で一度音を鳴らすと、その後ずっと鳴らせるようになる
      unlocked = true;
      var b = ctx.createBuffer(1, 1, ctx.sampleRate), s = ctx.createBufferSource();
      s.buffer = b; s.connect(ctx.destination); s.start(0);
    }
  }

  function setVolume(v) {
    volume = c01(v);
    if (master) master.gain.setTargetAtTime(curve(volume), ctx.currentTime, 0.02);
  }

  function noiseSrc(t, dur) {
    var s = ctx.createBufferSource();
    s.buffer = noiseBuf;
    s.start(t, rnd(0, 1.5), dur + 0.05);
    return s;
  }

  /* 「ぷちゅ」: 水のあわのような、ピッチが上がる(下がる)短い音 */
  function bubble(i, up, o) {
    var t = ctx.currentTime + 0.001;
    var dur = jit(lerp(o.lenShort, o.lenLong, i), A.lenJitter);
    var f0 = jit(lerp(o.pitchHigh, o.pitchLow, i), A.pitchJitter);
    var vol = jit(lerp(o.gainLow, o.gainHigh, i), A.gainJitter) * 0.8;

    var osc = ctx.createOscillator(); osc.type = 'sine';
    osc.frequency.setValueAtTime(f0 * (up ? 0.62 : 1.35), t);
    osc.frequency.exponentialRampToValueAtTime(f0 * (up ? 1.35 : 0.65), t + dur * 0.85);
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    osc.connect(g); g.connect(bus);
    osc.start(t); osc.stop(t + dur + 0.02);

    // 少しだけ倍音
    var o2 = ctx.createOscillator(); o2.type = 'triangle';
    o2.frequency.setValueAtTime(f0 * 1.9, t);
    o2.frequency.exponentialRampToValueAtTime(f0 * (up ? 2.6 : 1.3), t + dur * 0.7);
    var g2 = ctx.createGain();
    g2.gain.setValueAtTime(0.0001, t);
    g2.gain.linearRampToValueAtTime(vol * 0.18, t + 0.004);
    g2.gain.exponentialRampToValueAtTime(0.0008, t + dur * 0.7);
    o2.connect(g2); g2.connect(bus);
    o2.start(t); o2.stop(t + dur);

    // ぬちゃっとした息の成分
    var n = noiseSrc(t, dur);
    var bp = ctx.createBiquadFilter(); bp.type = 'bandpass';
    bp.frequency.value = jit(lerp(1700, 650, i), 0.2); bp.Q.value = 1.3;
    var ng = ctx.createGain();
    ng.gain.setValueAtTime(0.0001, t);
    ng.gain.linearRampToValueAtTime(vol * o.noise, t + 0.005);
    ng.gain.exponentialRampToValueAtTime(0.0008, t + dur * 0.7);
    n.connect(bp); bp.connect(ng); ng.connect(bus);
  }

  /* 「ぬちゃ」: ねばねばした、細かくふるえるノイズ */
  function squelch(i, o) {
    var t = ctx.currentTime + 0.001;
    var pulses = 3 + Math.floor(rnd(0, 4));
    var gap = rnd(0.018, 0.034);
    var base = jit(lerp(900, 380, i), 0.25);
    var vol = jit(lerp(o.gainLow, o.gainHigh, i), A.gainJitter) * 0.5;
    var n = noiseSrc(t, pulses * gap + 0.12);
    var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = rnd(3, 7);
    bp.frequency.setValueAtTime(base * 0.7, t);
    bp.frequency.exponentialRampToValueAtTime(base * rnd(1.2, 1.9), t + pulses * gap);
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    for (var k = 0; k < pulses; k++) {
      var tk = t + k * gap, a = vol * (1 - k / (pulses + 1)) * rnd(0.7, 1);
      g.gain.linearRampToValueAtTime(a, tk + gap * 0.3);
      g.gain.linearRampToValueAtTime(a * 0.25, tk + gap * 0.9);
    }
    g.gain.exponentialRampToValueAtTime(0.0008, t + pulses * gap + 0.08);
    n.connect(bp); bp.connect(g); g.connect(bus);
  }

  /* 「ずん」: 叩いたときの低いひびき */
  function thud(i, o) {
    var t = ctx.currentTime + 0.001;
    var dur = jit(0.16 + 0.1 * i, A.lenJitter);
    var f = jit(lerp(130, 70, i), A.pitchJitter);
    var osc = ctx.createOscillator(); osc.type = 'sine';
    osc.frequency.setValueAtTime(f * 1.8, t);
    osc.frequency.exponentialRampToValueAtTime(f, t + 0.05);
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(jit(0.5 + 0.4 * i, A.gainJitter), t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    osc.connect(g); g.connect(bus);
    osc.start(t); osc.stop(t + dur + 0.02);
  }

  /* 「ぷち」: プチプチが割れる音（小さなクリック＋ぽんという胴の音） */
  function pop(i, o) {
    var t = ctx.currentTime + 0.001;
    var vol = jit(lerp(o.gainLow, o.gainHigh, i), A.gainJitter);
    var f = jit(lerp(o.pitchHigh, o.pitchLow, i), A.pitchJitter);
    var dur = jit(lerp(0.06, 0.16, i), A.lenJitter);
    var osc = ctx.createOscillator(); osc.type = 'sine';
    osc.frequency.setValueAtTime(f * 1.7, t);
    osc.frequency.exponentialRampToValueAtTime(f * 0.6, t + dur);
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol * 0.9, t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    osc.connect(g); g.connect(bus); osc.start(t); osc.stop(t + dur + 0.02);
    var cd = rnd(0.008, 0.02);
    var n = noiseSrc(t, cd);
    var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = jit(lerp(2200, 1100, i), 0.2); bp.Q.value = 0.8;
    var ng = ctx.createGain();
    ng.gain.setValueAtTime(vol * 0.9, t);
    ng.gain.exponentialRampToValueAtTime(0.0008, t + cd);
    n.connect(bp); bp.connect(ng); ng.connect(bus);
  }

  /* 「シャカシャカ」: 新しいシートに替えるときの音 */
  function crinkle(i, o) {
    var t = ctx.currentTime + 0.001;
    for (var k = 0; k < 9; k++) {
      var tk = t + k * rnd(0.03, 0.06), d = rnd(0.01, 0.03);
      var n = noiseSrc(tk, d);
      var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = rnd(900, 2200); bp.Q.value = 1;
      var g = ctx.createGain();
      g.gain.setValueAtTime(rnd(0.15, 0.45) * (0.4 + i), tk);
      g.gain.exponentialRampToValueAtTime(0.0008, tk + d);
      n.connect(bp); bp.connect(g); g.connect(bus);
    }
  }

  /* 「ポコッ」: シリコンがへこんで裏返る音。down=true で下がる(へこむ)、false で上がる(もどる) */
  function poko(i, o, down) {
    var t = ctx.currentTime + 0.001;
    var f = jit(lerp(o.pitchHigh, o.pitchLow, i), A.pitchJitter);
    var dur = jit(lerp(o.lenShort, o.lenLong, i), A.lenJitter);
    var vol = jit(lerp(o.gainLow, o.gainHigh, i), A.gainJitter) * 0.9;
    var osc = ctx.createOscillator(); osc.type = 'sine';
    osc.frequency.setValueAtTime(f * (down ? 1.7 : 0.7), t);
    osc.frequency.exponentialRampToValueAtTime(f * (down ? 0.85 : 1.3), t + dur * 0.35);
    osc.frequency.exponentialRampToValueAtTime(f * (down ? 0.75 : 1.25), t + dur);
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    osc.connect(g); g.connect(bus); osc.start(t); osc.stop(t + dur + 0.02);
    var o2 = ctx.createOscillator(); o2.type = 'triangle';
    o2.frequency.setValueAtTime(f * 2.4, t); o2.frequency.exponentialRampToValueAtTime(f * 1.5, t + dur * 0.3);
    var g2 = ctx.createGain();
    g2.gain.setValueAtTime(vol * 0.2, t); g2.gain.exponentialRampToValueAtTime(0.0008, t + dur * 0.3);
    o2.connect(g2); g2.connect(bus); o2.start(t); o2.stop(t + dur);
    var cd = 0.012, n = noiseSrc(t, cd);
    var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1400; bp.Q.value = 0.9;
    var ng = ctx.createGain();
    ng.gain.setValueAtTime(vol * o.noise, t); ng.gain.exponentialRampToValueAtTime(0.0008, t + cd);
    n.connect(bp); bp.connect(ng); ng.connect(bus);
  }

  /* 「ふわっ」: 盤が裏返る音 */
  function whoosh(i, o) {
    var t = ctx.currentTime + 0.001, dur = 0.8;
    var n = noiseSrc(t, dur);
    var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.2;
    bp.frequency.setValueAtTime(250, t);
    bp.frequency.exponentialRampToValueAtTime(1300, t + dur * 0.5);
    bp.frequency.exponentialRampToValueAtTime(350, t + dur);
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.5, t + dur * 0.45);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    n.connect(bp); bp.connect(g); g.connect(bus);
  }

  /* 「ふしゅっ」: 低反発をぎゅっと握ったとき、空気がぬける音 */
  function squeeze(i, o) {
    var t = ctx.currentTime + 0.001;
    var dur = jit(lerp(0.22, 0.55, i), A.lenJitter);
    var vol = jit(lerp(o.gainLow, o.gainHigh, i), A.gainJitter);
    var n = noiseSrc(t, dur);
    var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 0.8;
    var f0 = jit(lerp(o.pitchHigh, o.pitchLow, i), A.pitchJitter);
    lp.frequency.setValueAtTime(f0 * 3, t);
    lp.frequency.exponentialRampToValueAtTime(f0 * 0.6, t + dur);
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol * 0.9, t + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    n.connect(lp); lp.connect(g); g.connect(bus);
    var osc = ctx.createOscillator(); osc.type = 'sine';
    osc.frequency.setValueAtTime(f0 * 0.7, t);
    osc.frequency.exponentialRampToValueAtTime(f0 * 0.35, t + dur * 0.5);
    var g2 = ctx.createGain();
    g2.gain.setValueAtTime(0.0001, t);
    g2.gain.linearRampToValueAtTime(vol * 0.5, t + 0.015);
    g2.gain.exponentialRampToValueAtTime(0.0008, t + dur * 0.6);
    osc.connect(g2); g2.connect(bus); osc.start(t); osc.stop(t + dur);
  }

  /* ゆっくり膨らむあいだ鳴りつづける、空気が入る音 */
  var air = null;
  function airUpdate(level, vol) {
    if (!ctx || ctx.state !== 'running') return;
    if (!air) {
      var src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
      var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 0.7; lp.frequency.value = 400;
      var g = ctx.createGain(); g.gain.value = 0;
      src.connect(lp); lp.connect(g); g.connect(bus); src.start(0, rnd(0, 1.5));
      air = { g: g, lp: lp };
    }
    var t = ctx.currentTime;
    level = c01(level);
    air.g.gain.setTargetAtTime(level * vol, t, 0.08);
    air.lp.frequency.setTargetAtTime(260 + 520 * level, t, 0.1);
  }

  function playFile(name, i) {
    var arr = files[name];
    var s = ctx.createBufferSource();
    s.buffer = arr[Math.floor(Math.random() * arr.length)];
    s.playbackRate.value = jit(lerp(1.1, 0.9, i), 0.06);
    var g = ctx.createGain();
    g.gain.value = jit(lerp(0.45, 1, i), A.gainJitter) * A.fileVolume;
    s.connect(g); g.connect(bus);
    s.start();
  }

  /* name: press / slap / release / grab / snap / smear   i: 強さ 0〜1 */
  function play(name, i, o) {
    if (!ctx || ctx.state !== 'running') return;
    i = c01(i);
    var key = (o.prefix || 'slime_') + name;
    if (files[key] && files[key].length) { playFile(key, i); return; }
    if (name === 'press') bubble(i, true, o);
    else if (name === 'release') bubble(i * 0.8, false, o);
    else if (name === 'slap') { thud(i, o); bubble(Math.max(0.6, i), true, o); }
    else if (name === 'grab') squelch(0.35 + i * 0.3, o);
    else if (name === 'snap') { bubble(i, false, o); squelch(i, o); }
    else if (name === 'smear') squelch(i, o);
    else if (name === 'pop') pop(i, o);
    else if (name === 'soft') bubble(i * 0.4, true, { pitchHigh: o.pitchHigh, pitchLow: o.pitchLow, lenShort: 0.05, lenLong: 0.1, gainLow: 0.12, gainHigh: 0.22, noise: 0.1 });
    else if (name === 'sheet') crinkle(i, o);
    else if (name === 'squeeze') squeeze(i, o);
    else if (name === 'poko') poko(i, o, true);
    else if (name === 'unpoko') poko(i, o, false);
    else if (name === 'whoosh') whoosh(i, o);
  }

  /* のばしている間ずっと鳴る音（のびる速さ・長さで変わる） */
  function stretchStart(o) {
    if (!ctx || ctx.state !== 'running') return;
    stretchEnd();
    var useFile = files.slime_stretch && files.slime_stretch.length;
    var src = ctx.createBufferSource();
    src.loop = true;
    var g = ctx.createGain(); g.gain.value = 0;
    var node, extra = null;
    if (useFile) {
      src.buffer = files.slime_stretch[0];
      src.connect(g); g.connect(bus);
      src.start();
      loop = { src: src, g: g, file: true, o: o };
    } else {
      src.buffer = noiseBuf;
      var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 4; bp.frequency.value = 500;
      var am = ctx.createGain(); am.gain.value = 0.6;
      var lfo = ctx.createOscillator(); lfo.frequency.value = rnd(15, 24);
      var lg = ctx.createGain(); lg.gain.value = 0.4;
      lfo.connect(lg); lg.connect(am.gain);
      src.connect(bp); bp.connect(am); am.connect(g); g.connect(bus);
      src.start(0, rnd(0, 1.5)); lfo.start();
      loop = { src: src, g: g, bp: bp, lfo: lfo, file: false, o: o };
    }
  }
  function stretchUpdate(speed, stretch) {   // どちらも 0〜1
    if (!loop) return;
    var t = ctx.currentTime;
    speed = c01(speed); stretch = c01(stretch);
    var lvl = speed * (0.3 + 0.7 * stretch) * (loop.file ? A.fileVolume : 0.55);
    loop.g.gain.setTargetAtTime(lvl, t, 0.04);
    if (loop.file) loop.src.playbackRate.setTargetAtTime(0.8 + 0.6 * stretch, t, 0.05);
    else {
      loop.bp.frequency.setTargetAtTime(320 + 700 * stretch + 200 * speed, t, 0.05);
      loop.lfo.frequency.setTargetAtTime(11 + 26 * speed, t, 0.05);
    }
  }
  function stretchEnd() {
    if (!loop) return;
    var l = loop; loop = null;
    var t = ctx.currentTime;
    l.g.gain.cancelScheduledValues(t);
    l.g.gain.setTargetAtTime(0, t, 0.03);
    try { l.src.stop(t + 0.2); if (l.lfo) l.lfo.stop(t + 0.2); } catch (e) {}
  }

  return { unlock: unlock, play: play, setVolume: setVolume, getVolume: function () { return volume; },
           airUpdate: airUpdate, stretchStart: stretchStart, stretchUpdate: stretchUpdate, stretchEnd: stretchEnd };
})();
