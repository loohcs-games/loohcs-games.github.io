'use strict';
// ===== はじまりのムービー（紙芝居風） =====
// 基準の画面 1600×900 で描き、実際の画面に合わせて拡大する
const MOVIE = (function () {
  const BW = 1600, BH = 900;
  let cv, g, ui, sub, who, txt, chs, skipB, scale = 1, offX = 0, offY = 0;
  let beats = [], bi = 0, st = 0, bt = 0, shown = 0, running = false, done = null, fade = 0, choice = null, replay = false, last = 0;
  const SK = '#8c5a36', SK2 = '#7a4a2a';

  // ---------- 描く道具 ----------
  function sky(top, mid, bot, hy = 560) {
    const gr = g.createLinearGradient(0, 0, 0, hy);
    gr.addColorStop(0, top); gr.addColorStop(0.6, mid); gr.addColorStop(1, bot);
    g.fillStyle = gr; g.fillRect(-50, -50, BW + 100, hy + 60);
  }
  function stars(a, seed = 1) {
    if (a <= 0) return;
    for (let i = 0; i < 160; i++) {
      const x = hash2(i, seed, 1) * BW, y = hash2(i, seed, 2) * 480, r = 0.6 + hash2(i, seed, 3) * 1.6;
      g.fillStyle = `rgba(255,250,230,${a * (0.4 + 0.6 * Math.abs(Math.sin(st * 1.3 + i)))})`; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    }
  }
  function sun(x, y, r, col, glow) {
    const gr = g.createRadialGradient(x, y, 0, x, y, r * 6); gr.addColorStop(0, glow); gr.addColorStop(1, 'rgba(255,200,120,0)');
    g.fillStyle = gr; g.fillRect(x - r * 6, y - r * 6, r * 12, r * 12);
    g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
  function palmS(x, y, s, col, seed) {
    const lean = (hash2(seed, 1, 5) - 0.5) * 40 * s, h = (150 + hash2(seed, 2, 5) * 80) * s;
    g.strokeStyle = col; g.lineWidth = 9 * s; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + lean * 0.2, y - h * 0.6, x + lean, y - h); g.stroke();
    const tx = x + lean, ty = y - h, sw = Math.sin(st * 0.8 + seed) * 4 * s;
    g.fillStyle = col;
    for (let i = 0; i < 11; i++) {
      const a = -Math.PI / 2 + (i - 5) * 0.32, len = (70 + hash2(seed, i, 6) * 30) * s;
      const ex = tx + Math.cos(a) * len * 1.2 + sw, ey = ty + Math.sin(a) * len * 0.35 + len * 0.5;
      g.beginPath(); g.moveTo(tx, ty); g.quadraticCurveTo(tx + Math.cos(a) * len * 0.6, ty - 30 * s + Math.sin(a) * 10 * s, ex, ey);
      g.quadraticCurveTo(tx + Math.cos(a) * len * 0.5, ty - 10 * s, tx, ty + 4 * s); g.fill();
    }
  }
  function houseS(x, y, w, h, col, lit) {
    g.fillStyle = col; g.fillRect(x, y - h, w, h);
    g.fillStyle = sh(col, 0.75); g.fillRect(x, y - h - 6, w, 6);
    g.fillStyle = lit ? 'rgba(255,190,90,0.9)' : 'rgba(30,18,8,0.85)';
    g.fillRect(x + w * 0.2, y - h * 0.55, w * 0.14, h * 0.55);
    g.fillRect(x + w * 0.62, y - h * 0.8, w * 0.1, h * 0.12);
    g.fillStyle = 'rgba(60,35,15,0.5)'; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(x + w * (0.1 + i * 0.2), y - h + 4, 3, 0, 7); g.fill(); }
  }
  function boatS(x, y, s, flag, sail) {
    g.save(); g.translate(x, y); g.scale(s, s);
    // 船体（パピルス形の反り）
    const hg = g.createLinearGradient(0, -40, 0, 20); hg.addColorStop(0, '#b0784a'); hg.addColorStop(1, '#5a3418');
    g.fillStyle = hg; g.beginPath(); g.moveTo(-260, -70); g.quadraticCurveTo(-220, 10, -100, 12); g.lineTo(120, 12); g.quadraticCurveTo(230, 10, 270, -80);
    g.quadraticCurveTo(240, -20, 150, -18); g.lineTo(-120, -18); g.quadraticCurveTo(-220, -20, -260, -70); g.fill();
    g.strokeStyle = '#e8c060'; g.lineWidth = 4; g.beginPath(); g.moveTo(-200, -26); g.lineTo(190, -26); g.stroke();
    for (let i = -180; i < 180; i += 26) { g.fillStyle = i % 52 === 0 ? '#2c5d8f' : '#b4442e'; g.fillRect(i, -16, 13, 8); }
    // 船室
    g.fillStyle = '#d8b878'; g.fillRect(-150, -80, 90, 60); g.fillStyle = '#2c5d8f'; g.fillRect(-150, -80, 90, 10);
    for (let i = -146; i < -60; i += 14) { g.fillStyle = '#b4442e'; g.fillRect(i, -70, 6, 50); }
    // 帆とマスト
    g.strokeStyle = '#4a2e14'; g.lineWidth = 7; g.beginPath(); g.moveTo(10, -18); g.lineTo(10, -330); g.stroke();
    if (sail) {
      const sg = g.createLinearGradient(-90, 0, 110, 0); sg.addColorStop(0, '#f6f0e0'); sg.addColorStop(1, '#cfc4ae');
      g.fillStyle = sg; g.beginPath(); g.moveTo(-90, -320); g.quadraticCurveTo(10 + Math.sin(st) * 6, -300, 110, -320); g.lineTo(100, -110); g.quadraticCurveTo(10, -95, -80, -110); g.fill();
      g.strokeStyle = 'rgba(120,90,50,0.6)'; g.lineWidth = 2; for (let yy = -300; yy > -120; yy -= 40) { }
    }
    if (flag) {
      g.strokeStyle = '#4a2e14'; g.lineWidth = 4; g.beginPath(); g.moveTo(230, -60); g.lineTo(240, -200); g.stroke();
      g.fillStyle = '#b4442e'; g.beginPath(); g.moveTo(240, -200); g.quadraticCurveTo(290, -185 + Math.sin(st * 3) * 8, 330, -195); g.lineTo(238, -160); g.fill();
    }
    // 漕ぎ手
    for (let i = 0; i < 6; i++) {
      const ox = -40 + i * 36, sw = Math.sin(st * 2.4 + i * 0.3) * 14;
      g.strokeStyle = '#4a2e14'; g.lineWidth = 4; g.beginPath(); g.moveTo(ox, -40); g.lineTo(ox + sw - 30, 40); g.stroke();
      g.fillStyle = SK2; g.beginPath(); g.arc(ox, -52, 9, 0, 7); g.fill(); g.fillStyle = '#1a120c'; g.beginPath(); g.arc(ox - 2, -55, 9, Math.PI, 0); g.fill();
    }
    g.restore();
  }
  function water(y0, y1, c0, c1, refl) {
    const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, c0); gr.addColorStop(1, c1);
    g.fillStyle = gr; g.fillRect(-50, y0, BW + 100, y1 - y0);
    for (let i = 0; i < 70; i++) {
      const y = y0 + 6 + hash2(i, 9, 1) * (y1 - y0 - 10), x = (hash2(i, 9, 2) * BW + st * 20 * (0.5 + hash2(i, 9, 3))) % (BW + 200) - 100;
      g.strokeStyle = refl ? `rgba(255,${200 + hash2(i, 1, 1) * 50},150,0.35)` : 'rgba(230,240,240,0.25)'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + 30 + hash2(i, 9, 4) * 60, y); g.stroke();
    }
  }
  // エジプトの壁画風の横顔の人物
  function fig(x, y, s, o = {}) {
    const d = o.dir || 1, skin = o.skin || SK;
    g.save(); g.translate(x, y); g.scale(s * d, s);
    const br = Math.sin(st * 1.6 + (o.ph || 0)) * 1.2;
    g.fillStyle = 'rgba(0,0,0,0.22)'; g.beginPath(); g.ellipse(0, 0, 50, 8, 0, 0, 7); g.fill();
    let hipY = -95, shY = -160 + br;
    if (o.pose === 'kneel') { hipY = -55; shY = -120 + br; }
    if (o.pose === 'sit') { hipY = -80; shY = -146 + br; }
    // 脚
    g.strokeStyle = sh(skin, 0.9); g.lineCap = 'round'; g.lineWidth = 13;
    if (o.pose === 'kneel') {
      g.beginPath(); g.moveTo(0, hipY); g.lineTo(26, -12); g.lineTo(-30, -8); g.stroke();
    } else if (o.pose === 'sit') {
      g.beginPath(); g.moveTo(-6, hipY); g.lineTo(40, hipY + 4); g.lineTo(44, 0); g.stroke();
      g.beginPath(); g.moveTo(-14, hipY); g.lineTo(32, hipY + 6); g.lineTo(36, 0); g.stroke();
    } else {
      const sw = o.walk ? Math.sin(st * 5) * 22 : 14;
      g.beginPath(); g.moveTo(-4, hipY); g.lineTo(-sw, 0); g.moveTo(4, hipY); g.lineTo(sw + 6, 0); g.stroke();
      g.fillStyle = sh(skin, 0.8); g.fillRect(-sw - 6, -6, 18, 6); g.fillRect(sw, -6, 20, 6);
    }
    // 奥の腕
    g.strokeStyle = sh(skin, 0.82); g.lineWidth = 11;
    g.beginPath(); g.moveTo(-6, shY + 10); g.lineTo(-14, shY + 50); g.lineTo(-10, shY + 80); g.stroke();
    // 胴
    g.fillStyle = skin; g.beginPath(); g.moveTo(-20, shY + 2); g.lineTo(22, shY); g.lineTo(13, hipY - 8); g.lineTo(-13, hipY - 8); g.closePath(); g.fill();
    // 腰布
    const kc = o.kilt || '#f3eddc';
    g.fillStyle = kc; g.beginPath(); g.moveTo(-17, hipY - 12); g.lineTo(17, hipY - 12);
    if (o.pose === 'sit') { g.lineTo(46, hipY + 14); g.lineTo(-18, hipY + 16); } else if (o.pose === 'kneel') { g.lineTo(30, -14); g.lineTo(-20, -10); } else { g.lineTo(26, hipY + 44); g.lineTo(-20, hipY + 40); }
    g.closePath(); g.fill();
    if (o.dress) {
      g.fillStyle = o.dress; g.beginPath(); g.moveTo(-15, shY + 16); g.lineTo(17, shY + 14); g.lineTo(14, hipY); g.lineTo(20, -6); g.lineTo(-18, -6); g.lineTo(-13, hipY); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(0,0,0,0.08)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, hipY); g.lineTo(2, -8); g.stroke();
      g.strokeStyle = o.dress; g.lineWidth = 4; g.beginPath(); g.moveTo(-10, shY + 16); g.lineTo(-6, shY - 2); g.moveTo(10, shY + 16); g.lineTo(8, shY - 2); g.stroke();
    }
    if (o.apron) { g.fillStyle = '#e8c060'; g.beginPath(); g.moveTo(-2, hipY - 10); g.lineTo(10, hipY - 10); g.lineTo(18, hipY + 38); g.lineTo(-6, hipY + 38); g.closePath(); g.fill(); }
    g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(-17, hipY - 12, 34, 4);
    // 胸飾り（ウセク）
    const cols = o.collar || ['#2c5d8f', '#e8c060', '#b4442e', '#3f8a5a'];
    for (let i = cols.length - 1; i >= 0; i--) { g.fillStyle = cols[i]; g.beginPath(); g.ellipse(2, shY + 2, 22 + i * 0, 6 + i * 5, 0, 0, Math.PI); g.fill(); }
    // 頭
    const hx = 4, hy = shY - 22;
    g.fillStyle = skin; g.fillRect(-4, shY - 12, 13, 14);
    g.beginPath(); g.ellipse(hx, hy, 15, 18, 0, 0, 7); g.fill();
    g.beginPath(); g.moveTo(hx + 13, hy - 4); g.lineTo(hx + 21, hy + 5); g.lineTo(hx + 14, hy + 7); g.fill();     // 鼻
    g.fillStyle = sh(skin, 0.7); g.fillRect(hx + 9, hy + 12, 8, 2.5);                                                // 口
    // 目（アイライン）
    g.fillStyle = '#fff'; g.beginPath(); g.ellipse(hx + 8, hy - 3, 5, 2.6, 0, 0, 7); g.fill();
    g.fillStyle = '#1a120c'; g.beginPath(); g.arc(hx + 9, hy - 3, 2.2, 0, 7); g.fill();
    g.strokeStyle = '#1a120c'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(hx + 2, hy - 5); g.quadraticCurveTo(hx + 8, hy - 8, hx + 14, hy - 4); g.lineTo(hx + 4, hy - 1); g.stroke();
    g.beginPath(); g.moveTo(hx + 3, hy - 3); g.lineTo(hx - 6, hy - 1); g.stroke();
    // 髪・頭巾
    if (o.nemes) {
      g.fillStyle = '#e8c060'; g.beginPath(); g.moveTo(hx + 12, hy - 12); g.quadraticCurveTo(hx, hy - 32, hx - 16, hy - 16); g.lineTo(hx - 24, shY + 26); g.lineTo(hx - 6, shY + 26); g.lineTo(hx - 2, hy + 6); g.lineTo(hx + 4, hy - 8); g.closePath(); g.fill();
      g.strokeStyle = '#2c5d8f'; g.lineWidth = 3.2;
      for (let i = 0; i < 7; i++) { g.beginPath(); g.moveTo(hx + 10 - i * 4, hy - 16 + i * 0.5); g.lineTo(hx - 12 - i * 1.6, shY + 24); g.stroke(); }
      g.fillStyle = '#e8c060'; g.beginPath(); g.moveTo(hx + 4, hy + 2); g.lineTo(hx + 6, shY + 30); g.lineTo(hx - 4, shY + 30); g.lineTo(hx - 4, hy + 4); g.fill();
      g.fillStyle = '#d8a030'; g.beginPath(); g.arc(hx + 12, hy - 15, 4, 0, 7); g.fill();     // ウラエウス（聖なるコブラ）
      g.fillStyle = '#5a3a1e'; g.beginPath(); g.moveTo(hx + 10, hy + 14); g.lineTo(hx + 14, hy + 14); g.lineTo(hx + 16, hy + 34); g.lineTo(hx + 11, hy + 34); g.fill();   // つけひげ
    } else if (o.bald) {
      g.fillStyle = sh(skin, 1.08); g.beginPath(); g.ellipse(hx - 1, hy - 6, 15, 13, 0, Math.PI, 0); g.fill();
    } else {
      g.fillStyle = o.hair || '#15100b';
      g.beginPath(); g.moveTo(hx + 12, hy - 10); g.quadraticCurveTo(hx, hy - 30, hx - 16, hy - 14); g.lineTo(hx - (o.longWig ? 18 : 15), hy + (o.longWig ? 30 : 14)); g.lineTo(hx - 2, hy + (o.longWig ? 30 : 12)); g.lineTo(hx - 2, hy + 2); g.lineTo(hx + 4, hy - 8); g.closePath(); g.fill();
      if (o.band) { g.strokeStyle = o.band; g.lineWidth = 3; g.beginPath(); g.moveTo(hx + 10, hy - 12); g.quadraticCurveTo(hx - 2, hy - 18, hx - 15, hy - 10); g.stroke(); }
    }
    // 手前の腕
    g.strokeStyle = skin; g.lineWidth = 11;
    g.beginPath(); g.moveTo(10, shY + 10);
    if (o.arm === 'staff') { g.lineTo(28, shY + 40); g.lineTo(44, shY + 30); }
    else if (o.arm === 'point') { const a = Math.sin(st * 0.8) * 4; g.lineTo(42, shY + 6 + a); g.lineTo(74, shY - 8 + a); }
    else if (o.arm === 'scroll') { g.lineTo(30, shY + 40); g.lineTo(52, shY + 24); }
    else if (o.arm === 'crook') { g.lineTo(30, shY + 34); g.lineTo(20, shY + 20); }
    else if (o.arm === 'up') { g.lineTo(34, shY - 10); g.lineTo(46, shY - 40); }
    else { g.lineTo(16, shY + 50); g.lineTo(18, shY + 80); }
    g.stroke();
    if (o.arm === 'staff') { g.strokeStyle = '#4a2e14'; g.lineWidth = 5; g.beginPath(); g.moveTo(46, shY - 40); g.lineTo(46, 0); g.stroke(); }
    if (o.arm === 'scroll') { g.fillStyle = '#ece0bc'; g.fillRect(48, shY + 10, 12, 30); g.fillStyle = '#b4442e'; g.fillRect(48, shY + 22, 12, 4); }
    if (o.arm === 'crook') { g.strokeStyle = '#e8c060'; g.lineWidth = 5; g.beginPath(); g.moveTo(20, shY + 50); g.lineTo(20, shY - 10); g.arc(28, shY - 10, 8, Math.PI, 0); g.stroke();
      g.strokeStyle = '#2c5d8f'; g.lineWidth = 2; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(20, shY + 44 - i * 9); g.lineTo(20, shY + 40 - i * 9); g.stroke(); } }
    g.restore();
  }
  function column(x, y, h, w, lit) {
    const gr = g.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
    gr.addColorStop(0, sh('#d8c49a', 0.7)); gr.addColorStop(0.35, sh('#e8d8b0', lit)); gr.addColorStop(1, sh('#b8a07a', 0.6));
    g.fillStyle = gr; g.fillRect(x - w / 2, y - h, w, h);
    // パピルスを束ねた柱頭
    g.fillStyle = sh('#d8c49a', lit * 0.95); g.beginPath(); g.moveTo(x - w / 2, y - h); g.quadraticCurveTo(x - w * 0.9, y - h - w * 0.6, x - w * 0.45, y - h - w * 1.1); g.lineTo(x + w * 0.45, y - h - w * 1.1); g.quadraticCurveTo(x + w * 0.9, y - h - w * 0.6, x + w / 2, y - h); g.fill();
    for (let i = 0; i < 5; i++) { g.fillStyle = ['#2c5d8f', '#e8c060', '#b4442e', '#e8c060', '#3f8a5a'][i]; g.fillRect(x - w / 2, y - h + 10 + i * 8, w, 5); }
    g.strokeStyle = 'rgba(60,40,20,0.25)'; g.lineWidth = 2; for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(x + i * w / 6, y - h + 60); g.lineTo(x + i * w / 6, y); g.stroke(); }
  }
  function fire(x, y, s) {
    g.fillStyle = '#5a3a1e'; g.fillRect(x - 18 * s, y - 70 * s, 36 * s, 70 * s); g.fillStyle = '#8a6a3a'; g.fillRect(x - 26 * s, y - 80 * s, 52 * s, 12 * s);
    for (let i = 0; i < 6; i++) {
      const f = Math.sin(st * 9 + i * 2) * 6 * s, hgt = (40 + Math.sin(st * 7 + i) * 14) * s;
      const gr = g.createRadialGradient(x, y - 84 * s, 2, x, y - 84 * s - hgt * 0.5, hgt);
      gr.addColorStop(0, 'rgba(255,240,180,0.9)'); gr.addColorStop(0.4, 'rgba(255,150,40,0.7)'); gr.addColorStop(1, 'rgba(200,40,10,0)');
      g.fillStyle = gr; g.beginPath(); g.ellipse(x + f, y - 84 * s - hgt * 0.4, 16 * s, hgt * 0.6, 0, 0, 7); g.fill();
    }
    const gl = g.createRadialGradient(x, y - 90 * s, 0, x, y - 90 * s, 260 * s); gl.addColorStop(0, 'rgba(255,170,70,0.25)'); gl.addColorStop(1, 'rgba(255,170,70,0)');
    g.fillStyle = gl; g.fillRect(x - 260 * s, y - 350 * s, 520 * s, 520 * s);
  }

  // ---------- 場面 ----------
  const SCENES = {
    dawn() {
      const k = clamp(st / 20, 0, 1);
      sky(lerpCol('#1c2a4a', '#3a6aa0', k), lerpCol('#c06a4a', '#e8a868', k), lerpCol('#f0b070', '#f8dca0', k), 520);
      stars(1 - k * 3, 1);
      sun(1100, 520 - k * 140, 34, '#fff2c8', 'rgba(255,190,110,0.6)');
      // 向こう岸とサッカラの階段ピラミッド（遠景）
      g.fillStyle = 'rgba(120,90,80,0.55)'; g.beginPath(); g.moveTo(240, 500); for (let i = 0; i < 6; i++) { g.lineTo(240 + i * 14, 500 - i * 16); g.lineTo(240 + (i + 1) * 14, 500 - i * 16); } g.lineTo(480 - 0, 404); for (let i = 5; i >= 0; i--) { g.lineTo(480 - i * 14, 500 - i * 16); g.lineTo(480 - (i + 1) * 14, 500 - i * 16 + 16); } g.fill();
      g.fillStyle = '#3a3a2a'; g.fillRect(-50, 500, BW + 100, 26);
      for (let i = 0; i < 26; i++) palmS(40 + i * 64 + hash2(i, 1, 1) * 30, 512, 0.32 + hash2(i, 2, 1) * 0.12, '#2a2a1c', i);
      water(522, 700, lerpCol('#5a6a80', '#6a98a8', k), lerpCol('#2a3a50', '#3a6a7a', k), true);
      // 太陽の照り返し
      g.fillStyle = 'rgba(255,210,140,0.25)'; for (let i = 0; i < 14; i++) { const w = 60 - i * 3; g.fillRect(1100 - w / 2 + Math.sin(st * 2 + i) * 8, 530 + i * 12, w, 4); }
      // 王の船が近づく
      const bx = lerp(2000, 1150, smooth(clamp((st - 2) / 10, 0, 1)));
      boatS(bx, 640, 0.55, true, true);
      // 手前の岸と村
      const gb = g.createLinearGradient(0, 690, 0, 900); gb.addColorStop(0, '#8a6a44'); gb.addColorStop(1, '#4a3420');
      g.fillStyle = gb; g.beginPath(); g.moveTo(-50, 720); g.quadraticCurveTo(500, 690, 900, 712); g.quadraticCurveTo(1300, 735, BW + 50, 700); g.lineTo(BW + 50, 950); g.lineTo(-50, 950); g.fill();
      const hc = ['#6a4a30', '#7a5636', '#5e422a'];
      for (let i = 0; i < 7; i++) houseS(60 + i * 120, 760 + (i % 2) * 10, 100, 70 + (i % 3) * 14, hc[i % 3], k < 0.6 && i % 2 === 0);
      palmS(980, 790, 1.0, '#2e2414', 50); palmS(1480, 820, 1.2, '#2a2010', 51); palmS(40, 860, 1.1, '#241a0c', 52);
      fig(860, 800, 0.9, { dir: 1, arm: 'point', skin: '#5a3a24', kilt: '#c8bca4', collar: ['#8a7a60'] });
    },
    messenger() {
      sky('#6aa0c8', '#b8d4e0', '#f0e4c8', 470);
      g.fillStyle = '#9aa070'; g.fillRect(-50, 450, BW + 100, 30);
      for (let i = 0; i < 22; i++) palmS(30 + i * 80, 470, 0.4 + hash2(i, 3, 1) * 0.15, '#56683a', i + 20);
      water(478, 600, '#7ab0c0', '#3f7a88', false);
      boatS(1180, 600, 0.9, true, true);
      const gb = g.createLinearGradient(0, 590, 0, 900); gb.addColorStop(0, '#d8b880'); gb.addColorStop(1, '#a88050');
      g.fillStyle = gb; g.fillRect(-50, 590, BW + 100, 360);
      for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(120,90,50,0.25)'; g.beginPath(); g.ellipse(hash2(i, 4, 1) * BW, 620 + hash2(i, 4, 2) * 260, 20, 4, 0, 0, 7); g.fill(); }
      palmS(120, 860, 1.4, '#4a5a2a', 60);
      // 村の長（あなた）と使者
      const b = beats[bi] || {};
      fig(560, 820, 1.9, { dir: 1, arm: b.who === 'あなた' ? 'up' : null, skin: '#7a4a2a', kilt: '#e8e0cc', collar: ['#b08850', '#d8c090'], ph: 1 });
      fig(940, 820, 2.0, { dir: -1, arm: b.who === '王の使者' ? 'scroll' : 'staff', kilt: '#f6f2e6', apron: true, band: '#b4442e', longWig: true });
      fig(1110, 820, 1.7, { dir: -1, arm: 'staff', kilt: '#f0eadb', skin: '#8a5a38', ph: 2 });
    },
    palace() {
      // 奥の壁
      const wg = g.createLinearGradient(0, 0, 0, 760); wg.addColorStop(0, '#1a2a4a'); wg.addColorStop(0.18, '#1a2a4a'); wg.addColorStop(0.19, '#c8a46a'); wg.addColorStop(1, '#8a6a40');
      g.fillStyle = wg; g.fillRect(-50, -50, BW + 100, 820);
      for (let i = 0; i < 60; i++) { const x = hash2(i, 5, 1) * BW, y = 10 + hash2(i, 5, 2) * 140; g.fillStyle = '#e8c060'; star5(x, y, 5); }
      // 壁画の帯
      for (let r = 0; r < 2; r++) {
        const y = 300 + r * 160; g.fillStyle = 'rgba(40,30,20,0.2)'; g.fillRect(0, y - 2, BW, 3);
        for (let i = 0; i < 26; i++) { g.save(); g.globalAlpha = 0.45; fig(40 + i * 64, y + 140, 0.55, { dir: (r % 2) ? -1 : 1, skin: '#9a5a32', kilt: '#efe6d0', arm: i % 3 === 0 ? 'up' : null, ph: i }); g.restore(); }
      }
      // 光の筋
      for (let i = 0; i < 3; i++) { const x = 300 + i * 500; const lg = g.createLinearGradient(x, 0, x + 200, 760); lg.addColorStop(0, 'rgba(255,240,200,0.28)'); lg.addColorStop(1, 'rgba(255,240,200,0)'); g.fillStyle = lg; g.beginPath(); g.moveTo(x, 150); g.lineTo(x + 80, 150); g.lineTo(x + 380, 780); g.lineTo(x + 180, 780); g.fill(); }
      // 床
      const fg = g.createLinearGradient(0, 760, 0, 900); fg.addColorStop(0, '#b89a6a'); fg.addColorStop(1, '#6a5030'); g.fillStyle = fg; g.fillRect(-50, 760, BW + 100, 200);
      // 玉座の壇
      g.fillStyle = '#e8dcc0'; g.fillRect(940, 700, 460, 70); g.fillStyle = '#c8b898'; g.fillRect(940, 760, 460, 14);
      g.fillStyle = '#d8c8a8'; g.fillRect(900, 735, 40, 35); g.fillRect(880, 752, 40, 20);
      // 玉座
      g.fillStyle = '#c89a3a'; g.fillRect(1150, 560, 26, 140); g.fillRect(1150, 640, 120, 20);
      for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#2c5d8f' : '#e8c060'; g.fillRect(1152, 570 + i * 12, 22, 6); }
      fig(1190, 700, 2.0, { dir: -1, pose: 'sit', nemes: true, arm: 'crook', kilt: '#f6f2e6', apron: true, collar: ['#2c5d8f', '#e8c060', '#b4442e', '#e8c060', '#3f8a5a'] });
      // 宰相ヘミウヌ（太った体つきで知られる）
      fig(1020, 700, 2.0, { dir: -1, arm: beats[bi] && beats[bi].who === '宰相ヘミウヌ' ? 'point' : 'scroll', bald: false, longWig: true, kilt: '#f0eadb', collar: ['#e8c060', '#2c5d8f', '#e8c060'], ph: 3 });
      // あなた（ひざまずく）
      fig(560, 800, 2.0, { dir: 1, pose: 'kneel', arm: 'up', skin: '#7a4a2a', kilt: '#e8e0cc', collar: ['#b08850', '#d8c090'] });
      // 柱（手前）
      column(110, 900, 760, 150, 1.0); column(1500, 900, 760, 150, 0.9);
      fire(330, 860, 1.1); fire(1330, 860, 1.0);
      g.fillStyle = 'rgba(20,10,0,0.25)'; g.fillRect(-50, -50, BW + 100, 1000);
      const vg = g.createRadialGradient(800, 500, 200, 800, 500, 900); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.55)'); g.fillStyle = vg; g.fillRect(-50, -50, BW + 100, 1000);
    },
    plateau() {
      const k = clamp(st / 22, 0, 1);
      sky(lerpCol('#5a5a8a', '#0a0e24', k), lerpCol('#e08a5a', '#1a1e3a', k), lerpCol('#f8c080', '#3a3050', k), 640);
      stars(clamp(k * 1.6 - 0.3, 0, 1), 3);
      // 北の星（沈まない星）と、測る線
      if (k > 0.45) {
        const a = clamp((k - 0.45) * 3, 0, 1);
        g.fillStyle = `rgba(255,255,230,${a})`; star5(800, 120, 9);
        g.strokeStyle = `rgba(255,240,180,${a * 0.5})`; g.lineWidth = 2; g.setLineDash([8, 8]); g.beginPath(); g.moveTo(800, 128); g.lineTo(760, 700); g.stroke(); g.setLineDash([]);
      }
      sun(1350, 600 + k * 220, 40, '#ffd890', 'rgba(255,150,80,0.6)');
      // 遠くの谷の緑
      g.fillStyle = lerpCol('#5a6a3a', '#141a14', k); g.fillRect(-50, 610, BW + 100, 30);
      water(625, 640, lerpCol('#c88a6a', '#202838', k), lerpCol('#a06a5a', '#181e2a', k), true);
      // 台地
      const pg = g.createLinearGradient(0, 640, 0, 900); pg.addColorStop(0, lerpCol('#e0b880', '#3a3440', k)); pg.addColorStop(1, lerpCol('#a07848', '#1a1820', k));
      g.fillStyle = pg; g.beginPath(); g.moveTo(-50, 690); g.lineTo(700, 660); g.lineTo(1100, 670); g.lineTo(BW + 50, 700); g.lineTo(BW + 50, 950); g.lineTo(-50, 950); g.fill();
      // 杭と縄（ピラミッドの四隅）
      const st2 = clamp((st - 4) / 6, 0, 1);
      g.strokeStyle = lerpCol('#7a3a1a', '#5a4a3a', k); g.lineWidth = 2;
      const pts = [[420, 760], [900, 720], [1240, 770], [760, 840]];
      g.beginPath(); for (let i = 0; i <= 4 * st2; i++) { const p = pts[i % 4]; i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); } g.stroke();
      for (const p of pts) { g.fillStyle = lerpCol('#5a3a1e', '#2a2020', k); g.fillRect(p[0] - 3, p[1] - 22, 6, 22); }
      fig(440, 860, 1.6, { dir: 1, arm: (beats[bi] || {}).title ? null : 'up', skin: lerpCol('#7a4a2a', '#2a2020', k), kilt: lerpCol('#e8e0cc', '#4a4650', k), collar: [lerpCol('#b08850', '#3a3230', k)] });
      fig(820, 850, 1.7, { dir: -1, arm: 'point', longWig: true, skin: lerpCol('#8c5a36', '#2a2020', k), kilt: lerpCol('#f0eadb', '#4a4650', k), collar: [lerpCol('#e8c060', '#4a4030', k)] });
      if ((beats[bi] || {}).title) {
        const a = clamp(bt / 2, 0, 1);
        g.save(); g.globalAlpha = a; g.textAlign = 'center';
        g.font = 'bold 96px "Hiragino Mincho ProN","Yu Mincho",serif';
        const tg = g.createLinearGradient(0, 300, 0, 400); tg.addColorStop(0, '#fff0b0'); tg.addColorStop(1, '#c99a32');
        g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillText('ナイルの村とピラミッド', 804, 384);
        g.fillStyle = tg; g.fillText('ナイルの村とピラミッド', 800, 380);
        g.font = '34px "Hiragino Mincho ProN","Yu Mincho",serif'; g.fillStyle = '#f3e6c4'; g.fillText('― 村の長よ、王の永遠の家を築け ―', 800, 450);
        g.restore();
      }
    },
  };
  function star5(x, y, r) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); g.fill(); }
  function lerpCol(a, b, t) { const A = hexRGB(a), Bc = hexRGB(b); return `rgb(${Math.round(lerp(A[0], Bc[0], t))},${Math.round(lerp(A[1], Bc[1], t))},${Math.round(lerp(A[2], Bc[2], t))})`; }

  // ---------- 台本 ----------
  const SCRIPT = [
    { sc: 'dawn', text: '紀元前2560年ごろ。ナイル川の西の岸、都メンフィスに近い、小さな農村。' },
    { sc: 'dawn', text: '毎年の増水が黒い土を運び、人々は麦を育て、魚をとって暮らしていた。' },
    { sc: 'dawn', text: 'ある夜明け、王の赤い旗をかかげた船が、村の岸に近づいてきた。' },
    { sc: 'messenger', who: '王の使者', text: 'この村の長はおまえか。上下エジプトの王、クフ陛下のお召しである。' },
    { sc: 'messenger', who: 'あなた', text: '王が……わたしのような、農民の長を？' },
    { sc: 'messenger', who: '王の使者', text: '支度をせよ。これよりメンフィスの宮殿へ向かう。' },
    { sc: 'palace', text: '白い城壁の都、メンフィス。王宮の大広間。' },
    { sc: 'palace', who: '宰相ヘミウヌ', text: '陛下の御前である。ひざまずくがよい。' },
    { sc: 'palace', who: '王クフ', text: 'そなたの村は、水の多い年も少ない年も、一度も穀物の納めを欠かさなかったと聞く。' },
    { sc: 'palace', who: '王クフ', text: 'わたしはギザの台地に、永遠の家を築く。父スネフェル王の赤いピラミッドよりも高く、大きく。' },
    { sc: 'palace', who: '王クフ', text: 'その工事のすべてを、そなたに任せたい。石を切る者も、運ぶ者も、パンを焼く者も、みなそなたが率いるのだ。' },
    { sc: 'palace', who: '王クフ', text: '……どうだ。引き受けるか。', choice: true },
    { sc: 'palace', who: '王クフ', text: '', reply: true },
    { sc: 'palace', who: '宰相ヘミウヌ', text: 'わたしヘミウヌが、図面と、星での測り方を教えよう。ギザの台地で会おう。' },
    { sc: 'plateau', text: 'ギザの台地。まだ何もない、白い石灰岩の大地。' },
    { sc: 'plateau', who: '宰相ヘミウヌ', text: '北の空の、沈まない星を見よ。あの星で、ピラミッドの四つの辺を真北に合わせるのだ。' },
    { sc: 'plateau', who: '宰相ヘミウヌ', text: '230万の石。20年の歳月。陛下の命が尽きる前に、成しとげねばならぬ。' },
    { sc: 'plateau', who: 'あなた', text: 'まずは村を大きくし、人を集めねば。……やってみせます。' },
    { sc: 'plateau', text: '', title: true },
  ];
  const CHOICES = [
    { label: '「命にかえて、陛下の永遠の家を築きます」', vow: 'loyal', reply: 'よい覚悟だ。王の倉から、穀物と銅を余分に授けよう。', note: '穀物+3000・銅+40' },
    { label: '「村の者を飢えさせず、休ませながら務めます」', vow: 'kind', reply: '……民を思う長か。それもまた、マアト（正しい秩序）にかなう。', note: '最初の士気と健康が高い' },
    { label: '「これほどの大事業、石と人をたっぷりお与えください」', vow: 'bold', reply: '大胆な長だ。……よかろう、たがねとソリを持っていけ。ただし、遅れは許さぬ。', note: 'たがね+80・ソリ+6（王は少し不機嫌）' },
  ];

  // ---------- 進行 ----------
  function layout() {
    const W = window.innerWidth, H = window.innerHeight, d = Math.min(2, window.devicePixelRatio || 1);
    cv.width = W * d; cv.height = H * d; cv.style.width = W + 'px'; cv.style.height = H + 'px';
    scale = Math.max(W / BW, H / BH); offX = (W - BW * scale) / 2; offY = (H - BH * scale) / 2;
    cv._d = d;
  }
  function frame(now) {
    if (!running) return;
    const dt = Math.min(0.1, (now - last) / 1000); last = now; st += dt; bt += dt;
    const b = beats[bi];
    g.setTransform(cv._d, 0, 0, cv._d, 0, 0); g.fillStyle = '#000'; g.fillRect(0, 0, cv.width, cv.height);
    // ゆっくり寄るカメラ
    const z = 1 + Math.min(st, 30) * 0.004;
    g.setTransform(cv._d * scale * z, 0, 0, cv._d * scale * z, cv._d * (offX - (z - 1) * BW * scale / 2), cv._d * (offY - (z - 1) * BH * scale / 2));
    SCENES[b.sc]();
    // 場面転換の暗転
    g.setTransform(1, 0, 0, 1, 0, 0);
    const fa = Math.max(fade, st < 1.2 ? 1 - st / 1.2 : 0);
    if (fa > 0) { g.fillStyle = `rgba(0,0,0,${fa})`; g.fillRect(0, 0, cv.width, cv.height); }
    if (fade > 0 && fade < 1 && toNext) { fade = Math.min(1, fade + dt * 2.5); if (fade >= 1) { fade = 0.999; toNext(); } }
    // 字幕の文字送り
    if (b.text) { shown = Math.min(b.text.length, shown + dt * 28); txt.textContent = b.text.slice(0, Math.floor(shown)); }
    requestAnimationFrame(frame);
  }
  let toNext = null;
  function showBeat() {
    const b = beats[bi]; bt = 0; shown = 0;
    if (b.reply) b.text = choice ? choice.reply : 'うむ。';
    sub.style.display = b.text ? 'block' : 'none';
    who.textContent = b.who || ''; who.style.display = b.who ? 'inline-block' : 'none';
    txt.textContent = '';
    chs.innerHTML = '';
    if (b.title) { setTimeout(() => { if (beats[bi] === b) chs.innerHTML = '<button data-go="1" class="start">はじめる</button>'; }, 2200); }
  }
  function advance() {
    const b = beats[bi];
    if (b.text && shown < b.text.length) { shown = b.text.length; return; }
    if (b.choice) {
      if (chs.children.length) return;
      chs.innerHTML = CHOICES.map((c, i) => `<button data-c="${i}">${c.label}<small>${c.note}</small></button>`).join('');
      return;
    }
    if (b.title) return;
    next();
  }
  function next() {
    const cur = beats[bi], nb = beats[bi + 1];
    if (!nb) return finish();
    if (nb.sc !== cur.sc) { toNext = () => { bi++; st = 0; fade = 0; toNext = null; showBeat(); }; fade = 0.01; return; }
    bi++; showBeat();
  }
  function finish() {
    running = false; ui.style.display = 'none'; cv.style.display = 'none';
    const c = choice; if (done) done(replay ? null : c);
  }
  function play(cb, isReplay) {
    cv = document.getElementById('movie'); g = cv.getContext('2d'); ui = document.getElementById('movieUI');
    sub = document.getElementById('msub'); who = document.getElementById('mwho'); txt = document.getElementById('mtxt'); chs = document.getElementById('mch'); skipB = document.getElementById('mskip');
    beats = SCRIPT.map(b => Object.assign({}, b)); bi = 0; st = 0; choice = null; done = cb; replay = !!isReplay; fade = 0; toNext = null;
    cv.style.display = 'block'; ui.style.display = 'block'; layout(); running = true; showBeat();
    window.addEventListener('resize', layout);
    ui.onclick = (e) => {
      const c = e.target.closest('[data-c]'), go = e.target.closest('[data-go]');
      if (c) { choice = CHOICES[+c.dataset.c]; chs.innerHTML = ''; next(); return; }
      if (go) { finish(); return; }
      if (e.target === skipB) { if (!replay && !choice) { // 選ぶ場面まで飛ばす
          const ci = beats.findIndex(b => b.choice); if (bi < ci) { bi = ci; st = 0; showBeat(); shown = 999; advance(); return; } }
        finish(); return; }
      if (e.target.closest('#mch')) return;
      advance();
    };
    last = performance.now(); requestAnimationFrame(frame);
  }
  // ---------- できごとの一枚絵（ムービーと同じ 1600×900 の画面） ----------
  let PO = {};
  function ground(y, c0, c1) { const gr = g.createLinearGradient(0, y, 0, 900); gr.addColorStop(0, c0); gr.addColorStop(1, c1); g.fillStyle = gr; g.fillRect(-50, y, BW + 100, 960 - y); }
  function pyrFrac() { try { const p = G.pyr; return p.phase === 'build' ? (p.layer + layerFrac()) / PYR.layers : p.phase === 'survey' ? 0 : 1; } catch (e) { return 0.3; } }
  function pyrBG(cx, by, w, col) {
    const f = Math.max(0.22, pyrFrac()), h = w * 0.64, tw = w * (1 - f);
    g.fillStyle = col; g.beginPath(); g.moveTo(cx - w / 2, by); g.lineTo(cx + w / 2, by); g.lineTo(cx + tw / 2, by - h * f); g.lineTo(cx - tw / 2, by - h * f); g.closePath(); g.fill();
    g.fillStyle = 'rgba(60,30,10,0.18)'; g.beginPath(); g.moveTo(cx, by); g.lineTo(cx + w / 2, by); g.lineTo(cx + tw / 2, by - h * f); g.lineTo(cx, by - h * f); g.fill();
    g.strokeStyle = 'rgba(60,30,10,0.15)'; g.lineWidth = 1.5;
    for (let i = 1; i < f * 24; i++) { const y = by - h * i / 24, ww = w * (1 - i / 24); g.beginPath(); g.moveTo(cx - ww / 2, y); g.lineTo(cx + ww / 2, y); g.stroke(); }
    // 傾斜路
    g.fillStyle = sh('#b08860', 0.95); g.beginPath(); g.moveTo(cx - w / 2 - 260, by); g.lineTo(cx - tw / 2, by - h * f); g.lineTo(cx - tw / 2 + 30, by - h * f); g.lineTo(cx - w / 2 - 170, by); g.fill();
  }
  function dust(x, y, r, a) { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(225,200,160,${a})`); gr.addColorStop(1, 'rgba(225,200,160,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
  function blockS(x, y, w, h, rot, col) { g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = col; g.fillRect(-w / 2, -h / 2, w, h); g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(-w / 2, h * 0.2, w, h * 0.3); g.strokeStyle = 'rgba(0,0,0,0.25)'; g.strokeRect(-w / 2, -h / 2, w, h); g.restore(); }
  function lying(x, y, s, o) { g.save(); g.translate(x, y); g.rotate(-Math.PI / 2); fig(0, 0, s, o); g.restore(); }
  function smokeCol(x, y, s, seed) { for (let i = 0; i < 9; i++) { const k = ((st * 0.25 + i / 9 + hash2(seed, i, 1)) % 1); dust(x + Math.sin(k * 6 + seed) * 30 * s + k * 60 * s, y - k * 380 * s, (30 + k * 90) * s, 0.35 * (1 - k)); } }
  function wheat(y0, y1, col, sway) { g.strokeStyle = col; g.lineWidth = 2; for (let r = 0; r < 26; r++) { const y = y0 + (y1 - y0) * r / 26, s = 0.4 + r / 26; for (let i = 0; i < 70; i++) { const x = (i * 24 + r * 11) % (BW + 40) - 20, sw = Math.sin(st * 2 + i * 0.4 + r) * sway * s; g.beginPath(); g.moveTo(x, y); g.lineTo(x + sw, y - 26 * s); g.stroke(); } } }
  const EVS = {
    sick() {
      const wg = g.createLinearGradient(0, 0, 0, 900); wg.addColorStop(0, '#2e1e10'); wg.addColorStop(1, '#6a4a2c'); g.fillStyle = wg; g.fillRect(-50, -50, BW + 100, 1000);
      g.strokeStyle = 'rgba(0,0,0,0.18)'; g.lineWidth = 2;
      for (let y = 20; y < 640; y += 36) { g.beginPath(); g.moveTo(0, y); g.lineTo(BW, y); g.stroke(); for (let x = (y / 36 % 2) * 45; x < BW; x += 90) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 36); g.stroke(); } }
      g.fillStyle = '#f4dca4'; g.fillRect(1120, 110, 90, 56);
      const lg = g.createLinearGradient(1160, 120, 900, 760); lg.addColorStop(0, 'rgba(255,230,170,0.42)'); lg.addColorStop(1, 'rgba(255,230,170,0)'); g.fillStyle = lg; g.beginPath(); g.moveTo(1120, 120); g.lineTo(1210, 120); g.lineTo(1040, 780); g.lineTo(760, 780); g.fill();
      for (let i = 0; i < 30; i++) { g.fillStyle = 'rgba(255,240,200,0.5)'; g.beginPath(); g.arc(950 + hash2(i, 7, 1) * 200 + Math.sin(st * 0.5 + i) * 20, 300 + hash2(i, 7, 2) * 400 - (st * 8 + i * 13) % 300, 1.6, 0, 7); g.fill(); }
      ground(640, '#7a5a38', '#3a2614');
      g.fillStyle = '#c8a868'; g.fillRect(360, 700, 620, 50); g.fillStyle = 'rgba(120,80,30,0.4)'; for (let x = 370; x < 970; x += 14) g.fillRect(x, 700, 5, 50);
      lying(920, 712, 1.6, { kilt: '#e8e0cc', skin: '#8a5a38', collar: ['#b08850'], ph: 0 });
      g.fillStyle = '#efe6d0'; g.fillRect(700, 688, 200, 30);   // 掛け布
      fig(300, 790, 1.7, { dir: 1, pose: 'kneel', arm: 'point', longWig: true, kilt: '#f2ecdc', skin: '#9a6a44', collar: ['#3f8a5a', '#e8c060'] });
      fig(1130, 800, 1.9, { dir: -1, arm: 'scroll', bald: true, kilt: '#f6f2e6', apron: true, collar: ['#e8c060', '#2c5d8f'] });
      g.fillStyle = '#8a5a30'; for (const [x, s] of [[1300, 1], [1360, 0.8], [1250, 0.7]]) { g.beginPath(); g.ellipse(x, 780 - 40 * s, 30 * s, 44 * s, 0, 0, 7); g.fill(); }
      fire(1460, 820, 0.6);
    },
    plague() {
      sky('#2a1e3a', '#6a3a4a', '#a06a5a', 600); stars(0.3, 4);
      for (let i = 0; i < 12; i++) houseS(30 + i * 135, 640 + (i % 2) * 12, 120, 80 + (i % 3) * 20, '#3a2a24', i % 4 === 1);
      for (let i = 0; i < 5; i++) smokeCol(150 + i * 320, 600, 1, i);
      ground(640, '#5a4434', '#2a1e16');
      fire(1380, 860, 0.8);
      for (let i = 0; i < 5; i++) fig(260 + i * 170, 840 + (i % 2) * 20, 1.4, { dir: i < 3 ? 1 : -1, pose: 'kneel', arm: Math.sin(st * 1.5 + i) > -0.3 ? 'up' : 'point', longWig: i % 2 === 0, kilt: '#d8d0c0', skin: '#6a4a32', collar: ['#5a5048'], ph: i });
      fig(1150, 850, 1.7, { dir: -1, arm: 'staff', bald: true, kilt: '#f0eadb', collar: ['#e8c060'] });
      g.fillStyle = 'rgba(40,20,40,0.25)'; g.fillRect(-50, -50, BW + 100, 1000);
    },
    accident() {
      sky('#7ab0d8', '#c8dce4', '#f0e2c0', 600);
      g.fillStyle = '#c8b890'; g.fillRect(-50, 590, BW + 100, 20);
      pyrBG(1180, 640, 820, '#dccaa0');
      ground(630, '#d8b880', '#a88050');
      // 崩れた坂
      g.fillStyle = '#a07a52'; g.beginPath(); g.moveTo(80, 900); g.lineTo(560, 560); g.lineTo(600, 560); g.lineTo(560, 900); g.fill();
      g.fillStyle = '#8a6440'; g.beginPath(); g.moveTo(560, 560); g.lineTo(640, 600); g.lineTo(700, 700); g.lineTo(680, 900); g.lineTo(560, 900); g.fill();
      for (let i = 0; i < 18; i++) blockS(620 + hash2(i, 3, 1) * 260, 760 + hash2(i, 3, 2) * 110, 30 + hash2(i, 3, 3) * 40, 20 + hash2(i, 3, 4) * 26, hash2(i, 3, 5) * 3, '#b89a70');
      const k = (st * 0.35) % 1;
      blockS(640 + k * 260, 560 + k * k * 260, 110, 70, k * 4, '#e6d6b0');
      for (let i = 0; i < 6; i++) dust(700 + i * 60 + Math.sin(st + i) * 20, 800 - i * 20, 120 + Math.sin(st * 1.3 + i) * 20, 0.35);
      fig(1060, 860, 1.6, { dir: 1, walk: true, arm: 'up', kilt: '#efe6d0', skin: '#7a4a2a', ph: 1 });
      fig(1250, 870, 1.6, { dir: 1, walk: true, kilt: '#efe6d0', skin: '#8a5a38', ph: 2 });
      fig(940, 880, 1.6, { dir: -1, pose: 'kneel', arm: 'up', kilt: '#efe6d0', skin: '#6a4a32' });
      fig(1450, 870, 1.8, { dir: -1, arm: 'point', kilt: '#f6f2e6', apron: true, longWig: true, collar: ['#e8c060', '#2c5d8f'] });
    },
    strike() {
      sky('#78aed6', '#c4dae4', '#f0e2c0', 600);
      pyrBG(1100, 620, 900, '#dccaa0');
      ground(610, '#dcbc84', '#a88050');
      // 止まったソリ
      g.fillStyle = '#6a4424'; g.fillRect(180, 700, 260, 16); g.beginPath(); g.moveTo(440, 700); g.quadraticCurveTo(480, 700, 470, 680); g.lineTo(440, 700); g.fill();
      blockS(310, 655, 200, 90, 0, '#e2d2a8');
      g.strokeStyle = '#8a6a3a'; g.lineWidth = 3; g.beginPath(); g.moveTo(450, 700); g.quadraticCurveTo(600, 760, 700, 720); g.stroke();
      for (let i = 0; i < 9; i++) { const x = 380 + (i % 5) * 170 + (i > 4 ? 80 : 0), y = i > 4 ? 870 : 780; fig(x, y, 1.35, { dir: i % 2 ? -1 : 1, pose: 'sit', kilt: '#e8e0cc', skin: i % 3 ? '#7a4a2a' : '#8c5a36', ph: i, arm: i === 2 ? 'up' : null }); }
      g.fillStyle = '#a07838'; for (const x of [260, 1320]) { g.beginPath(); g.ellipse(x, 850, 50, 18, 0, 0, Math.PI); g.fill(); g.fillStyle = '#7a5a28'; g.beginPath(); g.ellipse(x, 850, 50, 12, 0, 0, 7); g.fill(); g.fillStyle = '#a07838'; }
      fig(1420, 860, 1.8, { dir: -1, arm: 'scroll', longWig: true, kilt: '#f6f2e6', apron: true, collar: ['#e8c060', '#2c5d8f'] });
    },
    locusts() {
      sky('#8a9cb0', '#c8c4b0', '#e0d0a0', 560);
      g.fillStyle = '#6a7a4a'; g.fillRect(-50, 540, BW + 100, 30);
      for (let i = 0; i < 18; i++) palmS(40 + i * 92, 560, 0.35, '#4a5a30', i + 40);
      ground(560, '#7a9a48', '#4a6a28'); wheat(580, 900, '#9ab858', 6);
      for (let i = 0; i < 900; i++) {
        const bx = (hash2(i, 1, 9) * 1900 - st * (40 + hash2(i, 2, 9) * 60)) % 1900, x = bx < -150 ? bx + 1900 : bx;
        const y = 80 + hash2(i, 3, 9) * 560 + Math.sin(st * 3 + i) * 12 + (hash2(i, 4, 9) > 0.7 ? 260 : 0);
        g.fillStyle = `rgba(40,30,10,${0.45 + hash2(i, 5, 9) * 0.4})`; g.beginPath(); g.ellipse(x, y, 4, 1.8, 0.3, 0, 7); g.fill();
      }
      for (let i = 0; i < 4; i++) fig(320 + i * 330, 860 - (i % 2) * 30, 1.5, { dir: i % 2 ? -1 : 1, arm: Math.sin(st * 6 + i * 2) > 0 ? 'up' : 'point', walk: i === 1, kilt: '#efe6d0', skin: '#7a4a2a', ph: i });
    },
    rats() {
      const wg = g.createLinearGradient(0, 0, 0, 640); wg.addColorStop(0, '#1e2a40'); wg.addColorStop(1, '#4a4a5a'); g.fillStyle = wg; g.fillRect(-50, -50, BW + 100, 700); stars(0.6, 6);
      g.fillStyle = '#e8dcc0'; g.beginPath(); g.arc(1350, 140, 40, 0, 7); g.fill();
      g.fillStyle = '#7a6448'; g.fillRect(-50, 420, BW + 100, 240);
      for (let i = 0; i < 4; i++) { const x = 300 + i * 300; const gr = g.createLinearGradient(x - 110, 0, x + 110, 0); gr.addColorStop(0, '#8a7050'); gr.addColorStop(0.4, '#c8aa7a'); gr.addColorStop(1, '#6a5438'); g.fillStyle = gr; g.beginPath(); g.moveTo(x - 110, 660); g.lineTo(x - 110, 420); g.quadraticCurveTo(x, 240, x + 110, 420); g.lineTo(x + 110, 660); g.fill(); g.fillStyle = '#2a1a0c'; g.fillRect(x - 22, 540, 44, 60); }
      ground(640, '#6a5434', '#2e2010');
      for (let i = 0; i < 10; i++) { g.fillStyle = '#c8b080'; g.beginPath(); g.ellipse(200 + i * 130, 700 + (i % 3) * 30, 42, 26, 0, 0, 7); g.fill(); g.fillStyle = '#8a6a3a'; g.fillRect(200 + i * 130 - 4, 676 + (i % 3) * 30, 8, 10); }
      for (let i = 0; i < 9; i++) {
        const sp = 140 + hash2(i, 1, 2) * 120, x = (hash2(i, 2, 2) * 1800 + st * sp) % 1800 - 100, y = 760 + hash2(i, 3, 2) * 110 + Math.abs(Math.sin(st * 14 + i)) * -4;
        g.fillStyle = '#2a2018'; g.beginPath(); g.ellipse(x, y, 20, 10, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(x + 20, y - 3, 9, 7, 0, 0, 7); g.fill();
        g.strokeStyle = '#2a2018'; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 20, y); g.quadraticCurveTo(x - 40, y - 12 + Math.sin(st * 9 + i) * 6, x - 56, y - 2); g.stroke();
      }
      if (G.ev && G.ev.flags.cats) { g.fillStyle = '#c89a52'; g.beginPath(); g.ellipse(1300, 830, 34, 20, 0, 0, 7); g.fill(); g.beginPath(); g.arc(1334, 806, 15, 0, 7); g.fill(); }
      fig(1420, 870, 1.7, { dir: -1, arm: Math.sin(st * 3) > 0 ? 'up' : 'point', kilt: '#e8e0cc', skin: '#7a4a2a' });
      fire(120, 880, 0.6);
    },
    festival() {
      sky('#141a3a', '#3a2a50', '#8a4a40', 600); stars(1, 7);
      g.fillStyle = '#e8dcc0'; g.beginPath(); g.arc(300, 150, 50, 0, 7); g.fill();
      for (let i = 0; i < 10; i++) houseS(20 + i * 165, 640, 140, 90 + (i % 3) * 20, '#4a3424', true);
      ground(630, '#8a6a44', '#3a2818');
      for (const x of [140, 560, 1040, 1460]) fire(x, 880, 0.75);
      // 神の舟（担がれた聖舟）
      const bx = 800 + Math.sin(st * 0.4) * 60;
      for (let i = 0; i < 4; i++) fig(bx - 150 + i * 100, 830, 1.35, { dir: 1, walk: true, bald: true, kilt: '#f6f2e6', ph: i * 0.8 });
      g.strokeStyle = '#6a4424'; g.lineWidth = 8; g.beginPath(); g.moveTo(bx - 220, 640); g.lineTo(bx + 220, 640); g.stroke();
      g.fillStyle = '#d8a030'; g.beginPath(); g.moveTo(bx - 200, 560); g.quadraticCurveTo(bx - 120, 630, bx, 630); g.quadraticCurveTo(bx + 120, 630, bx + 200, 560); g.quadraticCurveTo(bx + 120, 610, bx, 612); g.quadraticCurveTo(bx - 120, 610, bx - 200, 560); g.fill();
      g.fillStyle = '#e8c060'; g.fillRect(bx - 45, 540, 90, 72); g.fillStyle = '#2c5d8f'; g.fillRect(bx - 45, 540, 90, 10); g.fillStyle = '#b4442e'; g.fillRect(bx - 12, 560, 24, 40);
      for (let i = 0; i < 4; i++) fig(220 + i * 120 + (i > 1 ? 900 : 0), 880, 1.4, { dir: i < 2 ? 1 : -1, arm: Math.sin(st * 4 + i * 1.7) > 0 ? 'up' : 'point', longWig: true, kilt: '#f6f2e6', skin: '#a06a44', collar: ['#e8c060', '#3f8a5a', '#b4442e'], ph: i * 2 });
      fig(1430, 890, 1.3, { dir: -1, pose: 'sit', arm: 'up', kilt: '#efe6d0', skin: '#7a4a2a' });
    },
    king() {
      sky('#6aa6d8', '#bcd8e6', '#f2e4c4', 600);
      pyrBG(1250, 600, 760, '#e0d0a8');
      ground(590, '#e0c08a', '#aa8452');
      const k = smooth(clamp(st / 8, 0, 1)), px = lerp(-200, 560, k);
      for (let i = 0; i < 3; i++) fig(px - 140 + i * 140, 850, 1.45, { dir: 1, walk: true, kilt: '#f6f2e6', skin: '#7a4a2a', ph: i });
      g.fillStyle = '#c89a3a'; g.fillRect(px - 200, 640, 380, 22); g.fillStyle = '#6a4424'; g.fillRect(px - 260, 650, 500, 8);
      g.fillStyle = '#e8c060'; g.fillRect(px - 40, 520, 20, 120); g.fillRect(px - 40, 600, 130, 14);
      fig(px + 10, 640, 1.5, { dir: 1, pose: 'sit', nemes: true, arm: 'crook', kilt: '#f6f2e6', apron: true });
      for (const dx of [-230, 200]) { g.strokeStyle = '#6a4424'; g.lineWidth = 5; g.beginPath(); g.moveTo(px + dx, 860); g.lineTo(px + dx + 30, 430); g.stroke(); g.fillStyle = '#f6f2e6'; g.beginPath(); g.arc(px + dx + 30, 430, 46, Math.PI * 1.05 + Math.sin(st * 2) * 0.1, Math.PI * 1.95 + Math.sin(st * 2) * 0.1); g.lineTo(px + dx + 30, 430); g.fill(); fig(px + dx - 10, 860, 1.35, { dir: 1, walk: true, arm: 'up', kilt: '#f6f2e6', skin: '#8c5a36', ph: dx }); }
      fig(1180, 880, 1.7, { dir: -1, pose: 'kneel', arm: 'up', skin: '#7a4a2a', kilt: '#e8e0cc', collar: ['#b08850', '#d8c090'] });
      for (let i = 0; i < 4; i++) fig(1330 + i * 70, 860, 1.2, { dir: -1, pose: 'kneel', kilt: '#efe6d0', skin: '#7a4a2a', ph: i });
    },
    order() { SCENES.messenger(); },
    dismiss() { SCENES.palace(); g.fillStyle = 'rgba(30,0,0,0.25)'; g.fillRect(-50, -50, BW + 100, 1000); },
    trade() {
      sky('#6aa6d0', '#bcd6e2', '#efe2c4', 470);
      g.fillStyle = '#9aa070'; g.fillRect(-50, 450, BW + 100, 30);
      for (let i = 0; i < 20; i++) palmS(30 + i * 85, 470, 0.4, '#56683a', i + 70);
      water(478, 640, '#7ab0c0', '#3f7a88', false);
      boatS(950, 640, 0.95, false, true);
      ground(630, '#d8b880', '#a88050');
      const kind = PO.kind || 'byblos';
      if (kind === 'byblos') { for (let i = 0; i < 7; i++) { g.fillStyle = i % 2 ? '#7a4a22' : '#9a6a3a'; g.fillRect(1000 - i * 8, 830 - i * 20, 380, 20); g.fillStyle = '#d8aa7a'; g.beginPath(); g.ellipse(1380 - i * 8, 840 - i * 20, 7, 10, 0, 0, 7); g.fill(); } }
      else if (kind === 'punt') { for (let i = 0; i < 4; i++) { g.fillStyle = '#3a6a3a'; g.beginPath(); g.ellipse(1040 + i * 80, 760, 30, 56, 0, 0, 7); g.fill(); g.fillStyle = '#b4442e'; g.fillRect(1026 + i * 80, 800, 28, 36); } g.fillStyle = '#1a1208'; for (let i = 0; i < 3; i++) g.fillRect(1060, 850 - i * 16, 220, 14); }
      else { for (let i = 0; i < 12; i++) { g.fillStyle = i % 3 ? '#b8703a' : '#5a8a6a'; g.beginPath(); g.ellipse(1040 + (i % 6) * 50, 840 - Math.floor(i / 6) * 30, 28, 16, 0, 0, 7); g.fill(); } }
      fig(380, 870, 1.9, { dir: 1, arm: 'up', skin: '#7a4a2a', kilt: '#e8e0cc', collar: ['#b08850', '#d8c090'] });
      fig(640, 870, 1.9, { dir: -1, arm: 'point', skin: kind === 'punt' ? '#4a2c1a' : '#b07a52', hair: kind === 'byblos' ? '#2a1a10' : '#15100b', longWig: kind !== 'sinai', band: kind === 'byblos' ? '#2c5d8f' : '#e8c060', kilt: kind === 'byblos' ? '#c8584a' : kind === 'punt' ? '#e8c060' : '#d8d0b8', collar: ['#b4442e', '#2c5d8f'] });
      if (kind === 'punt') { g.fillStyle = '#7a6a5a'; g.beginPath(); g.ellipse(800, 850, 30, 22, 0, 0, 7); g.fill(); g.beginPath(); g.arc(826, 822, 16, 0, 7); g.fill(); g.fillStyle = '#c87a6a'; g.beginPath(); g.arc(834, 826, 7, 0, 7); g.fill(); }
      palmS(130, 880, 1.4, '#4a5a2a', 61);
    },
    omen() {
      sky('#0a0e24', '#1a1e3a', '#3a3050', 640); stars(1, 9);
      if (PO.good) {
        for (let i = 0; i < 14; i++) { const x = (300 + i * 80 + st * 40 + Math.sin(i) * 60) % 1800 - 100, y = 200 + Math.sin(i * 1.7) * 90 + Math.sin(st * 2 + i) * 10, w = Math.sin(st * 6 + i) * 18;
          g.fillStyle = 'rgba(245,245,235,0.9)'; g.beginPath(); g.ellipse(x, y, 22, 8, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(x - 6, y); g.lineTo(x - 20, y - 20 - w); g.lineTo(x + 8, y); g.fill();
          g.strokeStyle = '#1a1208'; g.lineWidth = 2; g.beginPath(); g.moveTo(x + 20, y - 2); g.quadraticCurveTo(x + 40, y + 6, x + 44, y + 20); g.stroke(); }
      } else {
        const k = (st * 0.3) % 1; g.strokeStyle = `rgba(255,240,200,${1 - k})`; g.lineWidth = 3; g.beginPath(); g.moveTo(1200 - k * 500, 80 + k * 260); g.lineTo(1200 - k * 500 + 140, 80 + k * 260 - 70); g.stroke();
        g.strokeStyle = '#4a2e14'; g.lineWidth = 6; g.beginPath(); g.moveTo(1100, 860); g.lineTo(1110, 420); g.stroke(); g.fillStyle = '#7a2a1a'; g.beginPath(); g.moveTo(1110, 420); g.lineTo(1190, 440 + Math.sin(st * 2) * 6); g.lineTo(1108, 470); g.fill();
        g.fillStyle = '#3a2a1a'; g.beginPath(); g.ellipse(1150, 850, 36, 12, 0.2, 0, 7); g.fill(); g.beginPath(); g.moveTo(1130, 850); g.lineTo(1080, 830); g.lineTo(1120, 846); g.fill();
      }
      g.fillStyle = '#1a1620'; g.beginPath(); g.moveTo(-50, 640); g.lineTo(250, 640); g.lineTo(280, 380); g.lineTo(480, 380); g.lineTo(510, 640); g.lineTo(BW + 50, 640); g.lineTo(BW + 50, 950); g.lineTo(-50, 950); g.fill();
      ground(640, '#2a2430', '#141018');
      fire(700, 880, 0.7);
      fig(820, 870, 1.8, { dir: 1, arm: 'up', bald: true, kilt: '#d8d4e0', skin: '#4a3a3a', collar: ['#8a7a50'] });
      for (let i = 0; i < 4; i++) fig(300 + i * 120, 880, 1.4, { dir: 1, pose: i % 2 ? 'kneel' : null, kilt: '#a8a4b0', skin: '#3a2a2a', collar: ['#4a4040'], ph: i });
    },
  };
  // ---------- 村人と話す絵 ----------
  function placeBG(p) {
    if (p === 'quarry') {
      sky('#78aed6', '#c4dae4', '#f0e2c0', 420);
      const wg = g.createLinearGradient(0, 300, 0, 700); wg.addColorStop(0, '#efe4c8'); wg.addColorStop(1, '#c8b48a'); g.fillStyle = wg;
      g.beginPath(); g.moveTo(-50, 700); g.lineTo(-50, 330); for (let x = 0; x <= 1650; x += 100) g.lineTo(x, 330 + Math.sin(x * 0.01) * 30 + (x % 300 ? 0 : 40)); g.lineTo(1650, 700); g.fill();
      g.strokeStyle = 'rgba(120,100,70,0.35)'; g.lineWidth = 3; for (let y = 400; y < 700; y += 70) { g.beginPath(); g.moveTo(0, y); g.lineTo(BW, y); g.stroke(); for (let x = (y / 70 % 2) * 90; x < BW; x += 180) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 70); g.stroke(); } }
      ground(690, '#e0d0a8', '#a89070'); for (let i = 0; i < 8; i++) blockS(140 + i * 190, 760 + (i % 2) * 30, 110, 60, 0, '#e8dcbc');
    } else if (p === 'site') {
      sky('#6aa6d8', '#bcd8e6', '#f2e4c4', 600); pyrBG(1050, 620, 1000, '#e0d0a8'); ground(610, '#e0c08a', '#aa8452');
    } else if (p === 'field') {
      sky('#7ab0d8', '#c8dce4', '#f0e4c4', 540); g.fillStyle = '#6a7a4a'; g.fillRect(-50, 520, BW + 100, 30);
      for (let i = 0; i < 16; i++) palmS(50 + i * 104, 545, 0.4, '#4a5a30', i + 90);
      ground(545, '#c8a848', '#8a7028'); wheat(560, 900, '#e0c060', 4);
    } else if (p === 'shrine') {
      const wg = g.createLinearGradient(0, 0, 0, 900); wg.addColorStop(0, '#1a120a'); wg.addColorStop(1, '#5a4028'); g.fillStyle = wg; g.fillRect(-50, -50, BW + 100, 1000);
      column(250, 760, 640, 120, 0.8); column(1350, 760, 640, 120, 0.75);
      g.fillStyle = '#c8a46a'; g.fillRect(650, 300, 300, 400); g.fillStyle = '#2a1a0c'; g.fillRect(700, 360, 200, 340);
      g.fillStyle = '#e8c060'; g.beginPath(); g.arc(800, 470, 40, 0, 7); g.fill();
      ground(740, '#6a5030', '#2a1a0a'); fire(560, 860, 0.8); fire(1040, 860, 0.8);
    } else if (p === 'bricks') {
      sky('#7ab0d8', '#c8dce4', '#f0e2c0', 560); g.fillStyle = '#9aa070'; g.fillRect(-50, 540, BW + 100, 30);
      ground(560, '#8a6a44', '#5a4026');
      for (let r = 0; r < 4; r++) for (let i = 0; i < 18; i++) { g.fillStyle = (i + r) % 3 ? '#7a5434' : '#8a6040'; g.fillRect(40 + i * 86 + (r % 2) * 30, 620 + r * 50, 70, 30); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(40 + i * 86 + (r % 2) * 30, 644 + r * 50, 70, 6); }
      g.fillStyle = '#a08050'; g.beginPath(); g.ellipse(1300, 850, 160, 40, 0, 0, 7); g.fill();
    } else if (p === 'house') {
      const wg = g.createLinearGradient(0, 0, 0, 900); wg.addColorStop(0, '#3a2616'); wg.addColorStop(1, '#7a5a38'); g.fillStyle = wg; g.fillRect(-50, -50, BW + 100, 1000);
      g.fillStyle = '#f4dca4'; g.fillRect(1180, 120, 90, 56);
      const lg = g.createLinearGradient(1220, 130, 1000, 760); lg.addColorStop(0, 'rgba(255,230,170,0.4)'); lg.addColorStop(1, 'rgba(255,230,170,0)'); g.fillStyle = lg; g.beginPath(); g.moveTo(1180, 130); g.lineTo(1270, 130); g.lineTo(1100, 780); g.lineTo(820, 780); g.fill();
      for (let i = 0; i < 6; i++) { g.fillStyle = ['#8a5a30', '#a06a38', '#6a4a2a'][i % 3]; g.beginPath(); g.ellipse(120 + i * 60, 680 - (i % 2) * 20, 26, 40, 0, 0, 7); g.fill(); }
      g.strokeStyle = '#5a3a1e'; g.lineWidth = 4; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(80 + i * 90, 300); g.lineTo(80 + i * 90 + 20, 340); g.stroke(); }
      ground(700, '#7a5a38', '#3a2614');
    } else {
      sky('#6aa6d8', '#bcd8e6', '#f2e4c4', 480); g.fillStyle = '#9aa070'; g.fillRect(-50, 460, BW + 100, 30);
      for (let i = 0; i < 22; i++) palmS(30 + i * 80, 480, 0.4, '#56683a', i + 20);
      water(488, 560, '#7ab0c0', '#3f7a88', false);
      for (let i = 0; i < 7; i++) houseS(-20 + i * 240, 660, 200, 110 + (i % 3) * 20, ['#b08a60', '#a07850', '#c09a6a'][i % 3], false);
      ground(650, '#d8b880', '#a88050'); palmS(1500, 880, 1.3, '#4a5a2a', 63);
    }
  }
  function look(o, extra) { return Object.assign({ dir: 1, kilt: '#e8e0cc', collar: ['#b08850'] }, o, extra || {}); }
  EVS.talk = function () {
    const v = PO.v; placeBG(v.place);
    const sp = PO.speaker, L = v.look, s = 2.6 * (L.s || 1);
    // 村の長（あなた）
    fig(1240, 890, 2.4, { dir: -1, skin: '#7a4a2a', kilt: '#e8e0cc', collar: ['#b08850', '#d8c090'], arm: sp === 'あなた' ? 'point' : null, ph: 2 });
    if (v.friend) { const F = v.friend.look; fig(760, 890, 2.4 * (F.s || 1), look(F, { arm: sp === v.friend.name ? (F.arm === 'staff' ? 'staff' : 'point') : F.arm, ph: 1 })); }
    fig(420, 890, s, look(L, { arm: sp === v.name ? (L.arm || 'point') : (L.arm === 'staff' || L.arm === 'scroll' ? L.arm : null) }));
    if (!sp) { g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(-50, -50, BW + 100, 1000); }
  };
  EVS.face = function () {
    const v = PO.v, L = v.look;
    const gr = g.createRadialGradient(450, 400, 50, 450, 450, 600); gr.addColorStop(0, '#f3e6c4'); gr.addColorStop(1, '#c8a86a'); g.fillStyle = gr; g.fillRect(-50, -50, 1100, 1000);
    fig(440, 2080, 9.5, look(L, { arm: null }));
  };
  function paint(ctx, name, t, sc, opt) {
    const og = g, ost = st; g = ctx; st = t; PO = opt || {};
    ctx.setTransform(sc, 0, 0, sc, 0, 0); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, BW, BH);
    try { (EVS[name] || EVS.order)(); } catch (e) { console.error(e); }
    const a = Math.max(0, 1 - t / 0.6); if (a > 0) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = `rgba(0,0,0,${a})`; ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height); }
    g = og; st = ost;
  }
  return { play, paint, CHOICES };
})();
