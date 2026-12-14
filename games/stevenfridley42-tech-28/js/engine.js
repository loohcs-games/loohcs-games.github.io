'use strict';
// =====================================================================
//  効果音（WebAudio の簡単なピコピコ音）
// =====================================================================
const SONGS = {
  title: { bpm: 96, mel: `A4 - C5 - F5 - E5 - | D5 - C5 - A4 - - - | Bb4 - D5 - G5 - F5 - | E5 - - - C5 - - - | A4 - C5 - F5 - A5 - | G5 - F5 - E5 - D5 - | C5 - Bb4 - A4 - G4 - | F4 - - - - - . .`,
    bass: `F3 - C4 - F3 - C4 - | D3 - A3 - D3 - A3 - | Bb2 - F3 - Bb2 - F3 - | C3 - G3 - C3 - G3 - | F3 - C4 - F3 - C4 - | Bb2 - F3 - Bb2 - F3 - | C3 - G3 - C3 - E3 - | F3 - C4 - F3 - - -` },
  daily: { bpm: 132, mel: `C5 . E5 . G5 . E5 . | F5 . A5 . G5 - - . | E5 . D5 . C5 . D5 . | E5 - D5 - - - . . | C5 . E5 . G5 . C6 . | B5 . A5 . G5 - - . | F5 . E5 . D5 . G5 . | C5 - - - . . . .`,
    bass: `C3 . G3 . C3 . G3 . | F3 . C4 . G3 . D4 . | A2 . E3 . A2 . E3 . | G2 . D3 . G2 . B2 . | C3 . G3 . C3 . G3 . | E3 . B3 . A2 . E3 . | D3 . A3 . G2 . D3 . | C3 . G3 . C3 . . .`, drum: `K . H . S . H .` },
  date: { bpm: 120, mel: `D5 - B4 - G4 - B4 - | C5 - E5 - D5 - - - | B4 - D5 - G5 - F#5 - | E5 - - - D5 - - - | C5 - E5 - A5 - G5 - | F#5 - E5 - D5 - C5 - | B4 - A4 - G4 - A4 - | G4 - - - - - . .`,
    bass: `G2 - D3 - G2 - D3 - | C3 - G3 - D3 - A3 - | G2 - D3 - E3 - B3 - | C3 - G3 - D3 - - - | A2 - E3 - C3 - G3 - | D3 - A3 - D3 - F#3 - | G2 - D3 - D3 - A3 - | G2 - - - - - . .`, drum: `K . H H S . H .` },
  romance: { bpm: 84, mel: `C5 - - - A4 - F4 - | G4 - A4 - Bb4 - - - | A4 - - - F4 - C5 - | D5 - - - - - . . | Bb4 - - - G4 - E4 - | F4 - G4 - A4 - - - | G4 - - - E4 - C4 - | F4 - - - - - . .`,
    bass: `F2 - C3 - F3 - C3 - | C3 - G3 - E3 - G3 - | F2 - C3 - F3 - C3 - | Bb2 - F3 - D3 - F3 - | G2 - D3 - Bb2 - D3 - | F2 - C3 - A2 - C3 - | C3 - G3 - E3 - G3 - | F2 - C3 - F2 - - -` },
  sad: { bpm: 76, mel: `A4 - - - C5 - B4 - | A4 - - - E4 - - - | F4 - - - A4 - G4 - | E4 - - - - - . . | D4 - - - F4 - E4 - | C4 - - - A4 - - - | B4 - - - G#4 - B4 - | A4 - - - - - . .`,
    bass: `A2 - - - E3 - - - | A2 - - - C3 - - - | F2 - - - C3 - - - | C3 - - - G2 - - - | D3 - - - A2 - - - | A2 - - - E3 - - - | E2 - - - B2 - - - | A2 - - - - - . .` },
};
SONGS.race = { ...SONGS.daily, bpm: 168, drum: `K H S H K K S H` };

const Sound = (() => {
  let ac = null, muted = LS.getItem('kanenaru_mute') === '1';
  let bgmGain = null, cur = null, timer = null, step = 0, nextT = 0, noise = null;
  const NOTE = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };
  const freq = t => { const m = t.match(/^([A-G][#b]?)(\d)$/); return m ? 440 * Math.pow(2, (NOTE[m[1]] + (+m[2] + 1) * 12 - 69) / 12) : 0; };
  const parse = str => str.split(/\s+/).filter(t => t && t !== '|');
  const parsed = {};
  function song(name) { if (!parsed[name]) { const s = SONGS[name]; parsed[name] = { bpm: s.bpm, mel: parse(s.mel), bass: parse(s.bass), drum: s.drum ? parse(s.drum) : null }; } return parsed[name]; }
  function note(f, t, dur, type, vol) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.01); g.gain.setValueAtTime(vol * 0.7, t + Math.max(0.02, dur * 0.6)); g.gain.linearRampToValueAtTime(0, t + dur * 0.95);
    o.connect(g).connect(bgmGain); o.start(t); o.stop(t + dur);
  }
  function drum(k, t) {
    if (!noise) { noise = ac.createBuffer(1, ac.sampleRate * 0.3, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    if (k === 'K') { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.12); g.gain.setValueAtTime(0.18, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.15); o.connect(g).connect(bgmGain); o.start(t); o.stop(t + 0.16); return; }
    const src = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter();
    src.buffer = noise; f.type = k === 'H' ? 'highpass' : 'bandpass'; f.frequency.value = k === 'H' ? 7000 : 1800;
    const len = k === 'H' ? 0.04 : 0.12; g.gain.setValueAtTime(k === 'H' ? 0.04 : 0.1, t); g.gain.exponentialRampToValueAtTime(0.001, t + len);
    src.connect(f).connect(g).connect(bgmGain); src.start(t); src.stop(t + len + 0.01);
  }
  function sched() {
    if (!cur || !ac) return;
    const s = song(cur), dt = 60 / s.bpm / 2;
    while (nextT < ac.currentTime + 0.3) {
      const n = s.mel.length;
      for (const [trk, type, vol] of [[s.mel, 'square', 0.035], [s.bass, 'triangle', 0.09]]) {
        const tok = trk[step % trk.length];
        const f = freq(tok);
        if (f) { let len = 1; while (trk[(step + len) % trk.length] === '-' && len < 16) len++; note(f, nextT, dt * len, type, vol); }
      }
      if (s.drum) { const k = s.drum[step % s.drum.length]; if (k !== '.') drum(k, nextT); }
      step = (step + 1) % n; nextT += dt;
    }
  }
  function ctx() { if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); bgmGain = ac.createGain(); bgmGain.gain.value = muted ? 0 : 0.55; bgmGain.connect(ac.destination); } catch (e) { } } return ac; }
  addEventListener('pointerdown', () => { if (ac && ac.state === 'suspended') ac.resume(); });
  addEventListener('keydown', () => { if (ac && ac.state === 'suspended') ac.resume(); });
  function tone(freq, dur, type = 'square', vol = 0.04, when = 0) {
    if (muted) return; const a = ctx(); if (!a) return;
    const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + when;
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + 0.02);
  }
  return {
    blip() { tone(1250, 0.02, 'square', 0.012); },
    select() { tone(880, 0.05, 'square', 0.035); tone(1320, 0.07, 'square', 0.035, 0.05); },
    up() { [660, 880, 1100].forEach((f, i) => tone(f, 0.08, 'triangle', 0.06, i * 0.07)); },
    down() { [440, 330].forEach((f, i) => tone(f, 0.14, 'triangle', 0.06, i * 0.1)); },
    heart() { [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.14, 'sine', 0.07, i * 0.09)); },
    phone() { for (let i = 0; i < 3; i++) { tone(1400, 0.08, 'square', 0.025, i * 0.25); tone(1100, 0.08, 'square', 0.025, i * 0.25 + 0.09); } },
    bell() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 2.2, 'sine', 0.07, i * 0.7)); },
    toggle() { muted = !muted; LS.setItem('kanenaru_mute', muted ? '1' : '0'); if (bgmGain) bgmGain.gain.value = muted ? 0 : 0.55; return muted; },
    get muted() { return muted; },
    bgm(name) {
      if (cur === name) return;
      cur = name; if (!name || !ctx()) return;
      step = 0; nextT = ac.currentTime + 0.08;
      if (!timer) timer = setInterval(sched, 60);
    },
  };
})();

// =====================================================================
//  UI：画面描画・メッセージ・選択肢・HUD
// =====================================================================
const UI = (() => {
  const $ = id => document.getElementById(id);
  let cv, c, bg = 'black', bgOpt = {}, por = null, clickHandler = null, vars = {}, tapMode = false;
  function tap(fn) { clickHandler = fn; tapMode = !!fn; }

  function init() {
    cv = $('scene'); c = cv.getContext('2d'); c.imageSmoothingEnabled = false;
    fit(); addEventListener('resize', fit);
    $('game').addEventListener('click', () => { if (clickHandler) clickHandler(); });
    addEventListener('keydown', e => {
      const tag = e.target.tagName;
      if (['Enter', ' ', 'z', 'Z'].includes(e.key)) {
        if (tag === 'BUTTON' || tag === 'INPUT') return;
        if (clickHandler) { e.preventDefault(); if (e.repeat && tapMode) return; clickHandler(); }
      }
      if (['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
        if (tag === 'INPUT') return;
        const box = ['overlay', 'choices', 'cmd'].map($).find(el => !el.classList.contains('hidden') && el.querySelector('button'));
        if (!box) return;
        const bs = [...box.querySelectorAll('button:not([disabled])')];
        if (!bs.length) return;
        e.preventDefault();
        let i = bs.indexOf(document.activeElement);
        const step = (e.key === 'ArrowDown' || e.key === 'ArrowRight') ? 1 : -1;
        let jump = step;
        if (box.id === 'cmd' && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) jump = step * 5;
        i = i < 0 ? 0 : (i + jump + bs.length) % bs.length;
        bs[i].focus();
      }
    });
  }
  function fit() { const s = Math.min(innerWidth / 800, innerHeight / 600); $('game').style.transform = `scale(${s})`; }

  // ---------- 画面 ----------
  function render() {
    c.clearRect(0, 0, 400, 236);
    Art.drawBg(c, bg, bgOpt);
    if (por) c.drawImage(Art.portrait(CHARS[por.id].look, por.expr, por.outfit, blinking && BLINKABLE.has(por.expr)), 90, -30);
  }
  // まばたき
  const BLINKABLE = new Set(['normal', 'smile', 'blush', 'sad', 'angry']);
  let blinking = false;
  (function blinkLoop() {
    setTimeout(() => {
      if (por && BLINKABLE.has(por.expr) && !$('fade').classList.contains('on')) {
        blinking = true; render(); setTimeout(() => { blinking = false; render(); }, 130);
      }
      blinkLoop();
    }, 2200 + Math.random() * 3000);
  })();
  // 演出
  function shake() { const sc = $('scene'); sc.classList.remove('shake'); void sc.offsetWidth; sc.classList.add('shake'); }
  function hearts(n = 7) {
    for (let i = 0; i < n; i++) {
      const h = document.createElement('div'); h.className = 'fx-heart'; h.textContent = '♥';
      h.style.left = (260 + Math.random() * 280) + 'px'; h.style.top = (180 + Math.random() * 160) + 'px';
      h.style.animationDelay = (i * 0.08) + 's'; h.style.fontSize = (22 + Math.random() * 22) + 'px';
      $('game').appendChild(h); setTimeout(() => h.remove(), 2200);
    }
  }
  function pop(lines) {
    lines.forEach((t, i) => {
      const d = document.createElement('div'); d.className = 'fx-pop' + (t.includes('-') ? ' minus' : ''); d.textContent = t;
      d.style.top = (150 + i * 38) + 'px'; d.style.animationDelay = (i * 0.12) + 's';
      $('game').appendChild(d); setTimeout(() => d.remove(), 2000);
    });
  }
  function setBg(name, opt = {}) { bg = name; bgOpt = opt; render(); }
  function show(id, expr = 'normal', outfit) { hideHud(); if (expr === 'surprise' && !(por && por.id === id && por.expr === 'surprise')) shake(); por = { id, expr, outfit: outfit || (por && por.id === id ? por.outfit : 'uniform') }; render(); }
  function hide() { por = null; render(); }
  const fadeWait = ms => new Promise(r => setTimeout(r, ms));
  async function fade(on, white = false) { const f = $('fade'); f.classList.toggle('white', white); f.classList.toggle('on', on); await fadeWait(420); }
  async function goto(name, opt = {}) { await fade(true); hide(); hideHud(); hideMsg(); setBg(name, opt); await fade(false); }
  const wait = ms => new Promise(r => setTimeout(r, ms));

  // ---------- テキスト ----------
  function setVars(v) { vars = v; }
  function fmt(t, extra = {}) { const v = { ...vars, ...extra }; return String(t).replace(/\{(\w+)\}/g, (m, k) => v[k] !== undefined ? fmt(v[k], extra) : m); }

  function say(name, text, extra = {}) {
    return new Promise(resolve => {
      const msg = $('msg'), nameEl = $('msg-name'), textEl = $('msg-text'), nextEl = $('msg-next');
      const body = fmt(text, extra);
      const display = name ? `「${body}」` : body;
      msg.classList.remove('hidden'); msg.classList.toggle('talking', !!name);
      nameEl.textContent = name ? fmt(name, extra) : '';
      textEl.textContent = ''; nextEl.style.visibility = 'hidden';
      let i = 0, typing = true;
      const timer = setInterval(() => {
        i++; textEl.textContent = display.slice(0, i);
        if (i % 2 === 0) Sound.blip();
        if (i >= display.length) finish();
      }, 30);
      function finish() { clearInterval(timer); typing = false; textEl.textContent = display; nextEl.style.visibility = 'visible'; }
      clickHandler = () => { if (typing) finish(); else { clickHandler = null; resolve(); } };
    });
  }
  function hideMsg() { $('msg').classList.add('hidden'); }

  // items: 文字列 または {label, sub, disabled}
  function choose(items, opt = {}) {
    return new Promise(resolve => {
      const box = $('choices'); box.innerHTML = '';
      if (opt.title) { const t = document.createElement('div'); t.className = 'title'; t.textContent = fmt(opt.title); box.appendChild(t); }
      const all = opt.cancel ? [...items, { label: opt.cancel, value: -1 }] : items;
      box.classList.toggle('many', all.length > 7);
      all.forEach((it, idx) => {
        const o = typeof it === 'string' ? { label: it } : it;
        const b = document.createElement('button');
        b.innerHTML = escapeHtml(fmt(o.label)) + (o.sub ? `<span class="sub">${escapeHtml(o.sub)}</span>` : '');
        if (o.disabled) b.disabled = true;
        b.onclick = e => { e.stopPropagation(); if (o.disabled) return; Sound.select(); box.classList.add('hidden'); resolve(o.value !== undefined ? o.value : idx); };
        box.appendChild(b);
      });
      box.classList.remove('hidden');
      const first = box.querySelector('button:not([disabled])'); if (first) first.focus();
    });
  }
  const escapeHtml = s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

  function toast(text) {
    const d = document.createElement('div'); d.textContent = text; $('toast').appendChild(d);
    setTimeout(() => d.remove(), 2500);
  }

  // ---------- HUD ----------
  function hud(S, dateInfo) {
    $('hud').classList.remove('hidden');
    const club = CLUBS.find(x => x.id === S.club);
    $('hud-date').innerHTML = `<div>${dateInfo.y}年生</div><div class="dt">${dateInfo.m}月 第${dateInfo.wk}週</div>` +
      `<div class="money">所持金 ${S.money.toLocaleString()}円</div><div class="club">${club ? club.name : ''}</div>`;
    let h = STATS.map(s => `<div class="row"><span>${s.name}</span><span class="bar"><i style="width:${Math.min(100, S.st[s.key] / 5)}%"></i></span><span class="v">${S.st[s.key]}</span></div>`).join('');
    h += `<div class="sep"></div><div class="row stress"><span>ストレス</span><span class="bar"><i style="width:${S.stress}%"></i></span><span class="v">${S.stress}</span></div>`;
    $('hud-stats').innerHTML = h;
  }
  function hideHud() { $('hud').classList.add('hidden'); $('sys').classList.add('hidden'); }

  function cmdMenu(cmds, S, sysItems) {
    return new Promise(res => {
      hideMsg();
      const box = $('cmd'); box.innerHTML = '<div class="grid"></div><div class="info">今週は何をする？</div>';
      const grid = box.querySelector('.grid'), info = box.querySelector('.info');
      const done = v => { box.classList.add('hidden'); $('sys').classList.add('hidden'); res(v); };
      cmds.forEach(cm => {
        const b = document.createElement('button'); b.textContent = cm.name;
        if (cm.cost && S.money < cm.cost) b.disabled = true;
        const tip = () => info.textContent = cm.desc;
        b.onmouseenter = tip; b.onfocus = tip;
        b.onclick = e => { e.stopPropagation(); if (b.disabled) return; Sound.select(); done(cm.id); };
        grid.appendChild(b);
      });
      const sys = $('sys'); sys.innerHTML = ''; sys.className = 'panel';
      sysItems.forEach(([id, label]) => {
        const b = document.createElement('button'); b.textContent = label;
        b.onclick = e => { e.stopPropagation(); Sound.select(); done('sys:' + id); };
        sys.appendChild(b);
      });
      box.classList.remove('hidden');
      grid.querySelector('button:not([disabled])').focus();
    });
  }

  // ---------- オーバーレイ ----------
  function overlay(html, opt = {}) {
    const ov = $('overlay'); ov.innerHTML = html; ov.className = opt.dim === false ? '' : 'dim';
    return ov;
  }
  function closeOverlay() { const ov = $('overlay'); ov.className = 'hidden'; ov.innerHTML = ''; }

  return { tap, shake, hearts, pop, get ctx() { return c; }, init, render, setBg, show, hide, fade, goto, wait, setVars, fmt, say, hideMsg, choose, toast, hud, hideHud, cmdMenu, overlay, closeOverlay, escapeHtml, get por() { return por; } };
})();
