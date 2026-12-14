'use strict';
// =====================================================================
//  ミニゲーム（追加分）
//   ・金魚すくい（マウスでポイを動かしてクリック）
//   ・射的（ゆれる照準をあわせてクリック）
//   ・クレーンゲーム（クリック / Z で動かして止める）
//   ・神経衰弱（相手と交互にカードをめくる）
// =====================================================================

const MG = {
  txt(c, s, x, y, col = '#fff', size = 14, align = 'center') {
    c.font = `${size}px DotGothic16, sans-serif`; c.textAlign = align;
    c.fillStyle = '#20102a'; c.fillText(s, x + 1, y + 1); c.fillText(s, x - 1, y);
    c.fillStyle = col; c.fillText(s, x, y);
  },
  // マウス位置（キャンバス座標）とクリック
  pointer(onMove, onDown) {
    const cv = UI.ctx.canvas, game = document.getElementById('game');
    const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * 400 / r.width, (e.clientY - r.top) * 236 / r.height]; };
    const mv = e => onMove(...pos(e));
    const dn = e => { if (e.target.closest && e.target.closest('button, a')) return; onDown(...pos(e)); };
    game.addEventListener('pointermove', mv); game.addEventListener('pointerdown', dn);
    return () => { game.removeEventListener('pointermove', mv); game.removeEventListener('pointerdown', dn); };
  },
  start() { UI.hideMsg(); UI.hide(); UI.hideHud(); UI.tap(() => { }); },
  end() { UI.tap(null); UI.render(); },
};

// ---------- 金魚すくい ----------
// 戻り値：すくった数
function goldfishGame(skill = 0) {
  if (window.SKIP_MINIGAMES) return Promise.resolve(Math.floor(Math.random() * 6));
  return new Promise(resolve => {
    const c = UI.ctx, T = 30000;
    const fish = [];
    for (let i = 0; i < 14; i++) {
      const big = Math.random() < 0.25, black = !big && Math.random() < 0.2;
      fish.push({ x: 60 + Math.random() * 280, y: 70 + Math.random() * 130, a: Math.random() * 6.28, sp: 0.5 + Math.random() * 0.6, big, col: black ? '#2a2430' : big ? '#f05030' : pick(['#f06a30', '#e83828', '#f8a050']), turn: 0 });
    }
    let mx = 200, my = 140, poi = 100, got = 0, phase = 'ready', t0 = performance.now(), splash = [], msg = '', msgT = 0;
    const off = MG.pointer((x, y) => { mx = x; my = y; }, (x, y) => {
      mx = x; my = y;
      if (phase !== 'run') return;
      const hit = fish.filter(f => !f.caught && Math.hypot(f.x - x, f.y - y) < (f.big ? 13 : 10)).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
      splash.push({ x, y, t: 0 });
      if (hit) {
        const cost = (hit.big ? 30 : 14) - skill * 4;
        poi -= cost;
        if (poi > 0 || Math.random() < 0.3) { hit.caught = true; got++; msg = hit.big ? '大物！' : hit.col === '#2a2430' ? '黒出目金！' : 'すくった！'; Sound.select(); }
        else { msg = '…逃げられた'; Sound.down(); }
      } else { poi -= 9 - skill * 2; msg = 'からぶり'; Sound.blip(); }
      msgT = performance.now();
    });
    function drawFish(f) {
      const s = f.big ? 1.6 : 1, x = f.x, y = f.y, dx = Math.cos(f.a), dy = Math.sin(f.a);
      c.save(); c.translate(x, y); c.rotate(f.a);
      c.fillStyle = f.col; c.fillRect(-5 * s, -3 * s, 10 * s, 6 * s); c.fillRect(-3 * s, -4 * s, 6 * s, 8 * s);
      const wag = Math.sin(performance.now() / 90 + x) * 2;
      c.fillRect(-9 * s, -3 * s + wag, 4 * s, 6 * s);
      c.fillStyle = '#fff'; c.fillRect(3 * s, -2 * s, 2, 2);
      c.restore();
    }
    function draw(now) {
      c.fillStyle = '#7a1e1e'; c.fillRect(0, 0, 400, 236);
      for (let i = 0; i < 20; i++) { c.fillStyle = i % 2 ? '#f4efe4' : '#c83030'; c.fillRect(i * 20, 0, 20, 22); }
      c.fillStyle = '#2a64b8'; c.fillRect(24, 40, 352, 186);
      c.fillStyle = '#3a7ad0'; c.fillRect(30, 46, 340, 174);
      for (let i = 0; i < 12; i++) { c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(40 + ((i * 53 + now / 30) % 320), 60 + (i * 37) % 150, 14, 1); }
      fish.filter(f => !f.caught).forEach(drawFish);
      splash = splash.filter(s => (s.t += 1) < 18);
      splash.forEach(s => { c.strokeStyle = `rgba(255,255,255,${1 - s.t / 18})`; c.beginPath(); c.arc(s.x, s.y, 6 + s.t, 0, 6.28); c.stroke(); });
      // ポイ
      if (phase === 'run' && poi > 0) {
        c.strokeStyle = '#f0f0f0'; c.lineWidth = 2; c.beginPath(); c.arc(mx, my, 12, 0, 6.28); c.stroke(); c.lineWidth = 1;
        c.fillStyle = `rgba(255,255,255,${0.15 + poi / 300})`; c.beginPath(); c.arc(mx, my, 11, 0, 6.28); c.fill();
        c.fillStyle = '#e04a8a'; c.fillRect(mx + 8, my + 8, 4, 22);
      }
      // 表示
      c.fillStyle = '#20102a'; c.fillRect(8, 26, 112, 10); c.fillStyle = poi > 40 ? '#7ee07e' : '#f06050'; c.fillRect(9, 27, Math.max(0, poi) * 1.1, 8);
      MG.txt(c, 'ポイ', 64, 48, '#fff', 11);
      MG.txt(c, `すくった数 ${got}匹`, 330, 48, '#fff7a0', 14);
      const left = Math.max(0, Math.ceil((T - (now - t0)) / 1000));
      if (phase === 'run') MG.txt(c, `のこり ${left}秒`, 200, 48, '#fff', 12);
      if (phase === 'ready') { MG.txt(c, '金魚すくい', 200, 110, '#fff7a0', 22); MG.txt(c, 'マウスでポイを動かして、金魚の上でクリック！', 200, 136); MG.txt(c, '大きい金魚ほどポイが破れやすい', 200, 156, '#ffd0d0', 12); }
      if (phase === 'run' && msg && now - msgT < 700) MG.txt(c, msg, mx, my - 18, '#fff7a0', 13);
      if (phase === 'end') MG.txt(c, poi <= 0 ? `ポイが破れた！ ${got}匹すくった` : `おしまい！ ${got}匹すくった`, 200, 130, '#fff7a0', 20);
    }
    let last = performance.now();
    function loop() {
      const now = performance.now(), k = Math.min(3, (now - last) / 16.7); last = now;
      if (phase === 'ready' && now - t0 > 2200) { phase = 'run'; t0 = now; }
      fish.forEach(f => {
        if (f.caught) return;
        const near = phase === 'run' && Math.hypot(f.x - mx, f.y - my) < 34;
        if (near) f.a = Math.atan2(f.y - my, f.x - mx) + (Math.random() - 0.5) * 0.6;
        else if (Math.random() < 0.02) f.a += (Math.random() - 0.5) * 2;
        const sp = f.sp * (near ? 2.2 : 1);
        f.x += Math.cos(f.a) * sp * k; f.y += Math.sin(f.a) * sp * k;
        if (f.x < 40 || f.x > 360) { f.a = Math.PI - f.a; f.x = clamp(f.x, 40, 360); }
        if (f.y < 56 || f.y > 210) { f.a = -f.a; f.y = clamp(f.y, 56, 210); }
      });
      if (phase === 'run' && (poi <= 0 || now - t0 > T || fish.every(f => f.caught))) { phase = 'end'; t0 = now; }
      draw(now);
      if (phase === 'end' && now - t0 > 1800) { off(); MG.end(); resolve(got); return; }
      requestAnimationFrame(loop);
    }
    MG.start(); requestAnimationFrame(loop);
  });
}

// ---------- 射的 ----------
// 戻り値：落とした景品の名前の配列
const SHOOT_PRIZES = [
  { name: 'キャラメル', w: 12, h: 14, col: '#f0d060', hp: 1 }, { name: 'ラムネ', w: 8, h: 22, col: '#80d8f0', hp: 1 },
  { name: 'くまのぬいぐるみ', w: 22, h: 26, col: '#b07840', hp: 2 }, { name: '招き猫', w: 18, h: 22, col: '#f8f8f0', hp: 2 },
  { name: 'ゲーム機の箱', w: 30, h: 22, col: '#3060c0', hp: 3 }, { name: 'うさぎのキーホルダー', w: 10, h: 12, col: '#f8b0d0', hp: 1 },
  { name: 'お面', w: 18, h: 20, col: '#f06060', hp: 1 }, { name: 'ヨーヨー', w: 12, h: 12, col: '#60c060', hp: 1 },
];
// 景品の絵
function drawPrize(c, p, x, y) {
  const w = p.w, h = p.h, R = (col, a, b, cw, ch) => { c.fillStyle = col; c.fillRect(x + a, y + b, cw, ch); };
  switch (p.name) {
    case 'キャラメル': R('#f0d060', 0, 0, w, h); R('#8a5020', 0, 5, w, 4); R('#fff', 2, 1, 2, 3); break;
    case 'ラムネ': R('#80d8f0', 1, 6, w - 2, h - 6); R('#80d8f0', 2, 2, w - 4, 4); R('#e0f8ff', 2, 0, w - 4, 2); R('#3a8ac0', 2, 7, 3, 3); R('#fff', 2, 12, 1, 8); break;
    case 'くまのぬいぐるみ': R('#b07840', 3, 8, w - 6, h - 8); R('#b07840', 4, 0, w - 8, 12); R('#b07840', 2, 0, 5, 5); R('#b07840', w - 7, 0, 5, 5); R('#e8c090', 8, 6, 6, 4); R('#222', 7, 4, 2, 2); R('#222', 13, 4, 2, 2); R('#d04040', 6, 12, w - 12, 2); break;
    case '招き猫': R('#f8f8f0', 2, 6, w - 4, h - 6); R('#f8f8f0', 3, 0, w - 6, 9); R('#f8f8f0', 2, -2, 4, 4); R('#f8f8f0', w - 6, -2, 4, 4); R('#222', 6, 3, 2, 1); R('#222', 11, 3, 2, 1); R('#d03030', 3, 9, w - 6, 2); R('#f0c020', 8, 11, 3, 3); R('#f8f8f0', w - 4, 4, 3, 6); break;
    case 'ゲーム機の箱': R('#3060c0', 0, 0, w, h); R('#1a1a2a', 4, 4, 12, 10); R('#7ad0ff', 5, 5, 10, 8); R('#f0f0f0', 19, 6, 6, 2); R('#f04040', 20, 11, 3, 3); R('#fff7a0', 0, h - 5, w, 2); break;
    case 'うさぎのキーホルダー': R('#f8b0d0', 1, 4, w - 2, h - 4); R('#f8b0d0', 2, -4, 2, 8); R('#f8b0d0', w - 4, -4, 2, 8); R('#222', 3, 7, 1, 1); R('#222', 6, 7, 1, 1); R('#c0c0c8', 4, -8, 2, 4); break;
    case 'お面': R('#f8e8d8', 1, 1, w - 2, h - 2); R('#f06060', 0, 0, w, 3); R('#222', 4, 7, 3, 2); R('#222', w - 7, 7, 3, 2); R('#f07080', 3, 11, 3, 2); R('#f07080', w - 6, 11, 3, 2); R('#d04040', 7, 14, w - 14, 2); break;
    case 'ヨーヨー': R('#60c060', 1, 1, w - 2, w - 2); R('#60c060', 0, 3, w, w - 6); R('#fff', 3, 3, 2, 6); R('#f0f040', 6, 2, 2, 8); R('#e0e0e0', w / 2, -6, 1, 7); break;
    default: R(p.col, 0, 0, w, h);
  }
}
function shootingGame(skill = 0) {
  if (window.SKIP_MINIGAMES) return Promise.resolve(shuffle(SHOOT_PRIZES).slice(0, Math.floor(Math.random() * 3)).map(p => p.name));
  return new Promise(resolve => {
    const c = UI.ctx, shelves = [96, 156];
    const items = [];
    shelves.forEach(sy => { let x = 40; shuffle(SHOOT_PRIZES).slice(0, 5).forEach(p => { items.push({ ...p, x, y: sy, hp: p.hp, wob: 0, fall: 0, down: false }); x += p.w + 30 + Math.random() * 14; }); });
    let mx = 200, my = 120, shots = 6, got = [], phase = 'ready', t0 = performance.now(), flash = null, msg = '', msgT = 0;
    const wobble = 7 - skill * 2;
    const aim = now => [mx + Math.sin(now / 260) * wobble + Math.sin(now / 97) * 2, my + Math.cos(now / 330) * wobble * 0.8];
    const off = MG.pointer((x, y) => { mx = x; my = y; }, (x, y) => {
      if (phase !== 'run' || shots <= 0) return;
      if (Math.hypot(x - mx, y - my) > 30) { mx = x; my = y; }
      const now = performance.now(), [ax, ay] = aim(now);
      shots--; flash = { x: ax, y: ay, t: now }; Sound.blip();
      const it = items.find(i => !i.down && ax >= i.x && ax <= i.x + i.w && ay >= i.y - i.h && ay <= i.y);
      if (it) {
        const top = (it.y - ay) / it.h > 0.55;
        it.hp -= top ? 2 : 1; it.wob = 14;
        if (it.hp <= 0) { it.down = true; got.push(it.name); msg = `${it.name}をゲット！`; Sound.select(); }
        else msg = top ? 'ぐらっ…！' : 'カツン！ 上のほうを狙え';
      } else msg = 'はずれ…';
      msgT = now;
    });
    function draw(now) {
      c.fillStyle = '#3a1a12'; c.fillRect(0, 0, 400, 236);
      for (let i = 0; i < 20; i++) { c.fillStyle = i % 2 ? '#f4efe4' : '#c83030'; c.fillRect(i * 20, 0, 20, 26 + (i % 2) * 4); }
      c.fillStyle = '#5a2e1a'; c.fillRect(20, 34, 360, 150);
      shelves.forEach(sy => { c.fillStyle = '#c8904a'; c.fillRect(24, sy, 352, 6); c.fillStyle = '#8a5a2a'; c.fillRect(24, sy + 6, 352, 3); });
      items.forEach(i => {
        if (i.down) { i.fall = Math.min(i.fall + 4, 120); if (i.fall >= 120) return; }
        const wx = i.wob > 0 ? Math.sin(i.wob) * 2 : 0; if (i.wob > 0) i.wob -= 1;
        const y = i.y - i.h + (i.down ? i.fall : 0);
        drawPrize(c, i, i.x + wx, y);
      });
      c.fillStyle = '#c8904a'; c.fillRect(0, 196, 400, 40);
      // 照準
      if (phase === 'run') {
        const [ax, ay] = aim(now);
        c.strokeStyle = '#ff4040'; c.beginPath(); c.arc(ax, ay, 7, 0, 6.28); c.moveTo(ax - 11, ay); c.lineTo(ax + 11, ay); c.moveTo(ax, ay - 11); c.lineTo(ax, ay + 11); c.stroke();
      }
      if (flash && now - flash.t < 150) { c.fillStyle = '#fff7a0'; c.fillRect(flash.x - 2, flash.y - 2, 5, 5); }
      for (let i = 0; i < shots; i++) { c.fillStyle = '#e8d0a0'; c.fillRect(14 + i * 12, 208, 7, 10); c.fillStyle = '#a07040'; c.fillRect(14 + i * 12, 208, 7, 3); }
      MG.txt(c, `のこり ${shots}発`, 120, 218, '#fff', 12);
      MG.txt(c, `ゲット ${got.length}個`, 330, 218, '#fff7a0', 13);
      if (phase === 'ready') { MG.txt(c, '射的', 200, 110, '#fff7a0', 24); MG.txt(c, '照準はゆれる。タイミングを見てクリック！', 200, 136); MG.txt(c, '景品の上のほうに当てると、倒れやすい', 200, 156, '#ffd0d0', 12); }
      if (phase === 'run' && msg && now - msgT < 900) MG.txt(c, msg, 200, 52, '#fff7a0', 14);
      if (phase === 'end') MG.txt(c, got.length ? `${got.length}個ゲット！` : '…ひとつも取れなかった', 200, 120, '#fff7a0', 20);
    }
    function loop() {
      const now = performance.now();
      if (phase === 'ready' && now - t0 > 2200) { phase = 'run'; t0 = now; }
      if (phase === 'run' && shots <= 0 && now - flash.t > 900) { phase = 'end'; t0 = now; }
      draw(now);
      if (phase === 'end' && now - t0 > 1800) { off(); MG.end(); resolve(got); return; }
      requestAnimationFrame(loop);
    }
    MG.start(); requestAnimationFrame(loop);
  });
}

// ---------- クレーンゲーム ----------
// 戻り値：取れた景品の名前（取れなければ null）
const PLUSH = [{ name: 'ねこのぬいぐるみ', col: '#f0c070' }, { name: 'うさぎのぬいぐるみ', col: '#f8d0e0' }, { name: 'ペンギンのぬいぐるみ', col: '#4a5a80' }, { name: 'くまのぬいぐるみ', col: '#b07840' }];
function craneGame(tries = 3) {
  if (window.SKIP_MINIGAMES) return Promise.resolve(Math.random() < 0.4 ? pick(PLUSH).name : null);
  return new Promise(resolve => {
    const c = UI.ctx, FLOOR = 196, CHUTE = 50;
    const toys = shuffle(PLUSH).slice(0, 3).map((p, i) => ({ ...p, x: 130 + i * 80 + Math.random() * 30, y: FLOOR }));
    let cx = CHUTE, cy = 50, phase = 'ready', t0 = performance.now(), left = tries, hold = null, prize = null, msg = '', drop = 0, slip = false;
    UI.tap(() => {
      if (phase === 'idle') { phase = 'move'; Sound.blip(); }
      else if (phase === 'move') { phase = 'down'; Sound.blip(); }
    });
    function draw(now) {
      c.fillStyle = '#20183a'; c.fillRect(0, 0, 400, 236);
      c.fillStyle = '#f04a8a'; c.fillRect(20, 10, 360, 14); MG.txt(c, '★ CATCHER ★', 200, 22, '#fff7a0', 12);
      c.fillStyle = '#3a3060'; c.fillRect(24, 26, 352, 186);
      c.fillStyle = 'rgba(160,200,255,.08)'; c.fillRect(24, 26, 352, 186);
      c.fillStyle = '#d8d8e8'; c.fillRect(24, 40, 352, 3);
      c.fillStyle = '#7a6aa0'; c.fillRect(24, FLOOR + 4, 352, 12);
      c.fillStyle = '#1a1030'; c.fillRect(CHUTE - 22, FLOOR - 26, 44, 46); MG.txt(c, '出口', CHUTE, FLOOR + 14, '#fff', 10);
      toys.forEach(t => {
        if (t === hold) return;
        c.fillStyle = t.col; c.fillRect(t.x - 10, t.y - 18, 20, 18); c.fillRect(t.x - 8, t.y - 26, 16, 10);
        c.fillStyle = '#222'; c.fillRect(t.x - 4, t.y - 22, 2, 2); c.fillRect(t.x + 3, t.y - 22, 2, 2);
        c.fillStyle = t.col; c.fillRect(t.x - 9, t.y - 30, 4, 5); c.fillRect(t.x + 6, t.y - 30, 4, 5);
      });
      // クレーン
      c.fillStyle = '#c0c0d0'; c.fillRect(cx - 1, 40, 2, cy - 40);
      c.fillStyle = '#e0e0f0'; c.fillRect(cx - 8, cy, 16, 6);
      const open = phase === 'down' || phase === 'ready' || phase === 'idle' || phase === 'move' ? 6 : 2;
      c.fillRect(cx - 8 - open, cy + 6, 3, 10); c.fillRect(cx + 5 + open, cy + 6, 3, 10);
      if (hold) { c.fillStyle = hold.col; c.fillRect(cx - 10, cy + 12, 20, 18); c.fillRect(cx - 8, cy + 4, 16, 10); }
      MG.txt(c, `のこり ${left}回`, 340, 228, '#fff', 12);
      if (phase === 'ready') { MG.txt(c, 'クレーンゲーム', 200, 100, '#fff7a0', 20); MG.txt(c, 'クリック / Z で右へ動く → もう一度で止める', 200, 124); MG.txt(c, 'ぬいぐるみの真上で止めよう', 200, 142, '#ffd0d0', 12); }
      if (phase === 'idle') MG.txt(c, 'クリック / Z でスタート', 200, 66, '#fff7a0', 13);
      if (phase === 'move') MG.txt(c, 'クリック / Z でストップ！', 200, 66, '#fff7a0', 13);
      if (msg) MG.txt(c, msg, 200, 120, '#fff7a0', 18);
    }
    let last = performance.now();
    function loop() {
      const now = performance.now(), k = Math.min(3, (now - last) / 16.7); last = now;
      if (phase === 'ready' && now - t0 > 2200) phase = 'idle';
      if (phase === 'move') { cx += 1.6 * k; if (cx >= 364) phase = 'down'; }
      if (phase === 'down') {
        cy += 1.8 * k;
        const t = toys.filter(t => Math.abs(t.x - cx) < 16).sort((a, b) => Math.abs(a.x - cx) - Math.abs(b.x - cx))[0];
        if (cy >= FLOOR - 44) {
          if (t) {
            const d = Math.abs(t.x - cx), p = d < 4 ? 0.92 : d < 9 ? 0.6 : 0.25;
            if (Math.random() < p) { hold = t; slip = d >= 4 && Math.random() < 0.45; } else { t.x += cx > t.x ? -6 : 6; }
          }
          phase = 'up';
        }
      }
      if (phase === 'up') { cy -= 1.6 * k; if (cy <= 50) { cy = 50; phase = 'back'; } }
      if (phase === 'back') {
        cx -= 1.6 * k;
        if (hold && slip && cx < (hold.x + CHUTE) / 2) { hold.x = cx; hold.y = FLOOR; hold = null; slip = false; msg = 'あっ…落ちた！'; Sound.down(); t0 = now; }
        if (cx <= CHUTE) {
          cx = CHUTE; left--;
          if (hold) { prize = hold; toys.splice(toys.indexOf(hold), 1); hold = null; msg = `${prize.name}をゲット！`; Sound.heart(); phase = 'end'; t0 = now; }
          else if (left <= 0) { phase = 'end'; if (!msg) msg = '…取れなかった'; t0 = now; }
          else { phase = 'idle'; msg = ''; }
        }
      }
      if (msg && phase !== 'end' && now - t0 > 1000 && msg.startsWith('あっ')) msg = '';
      draw(now);
      if (phase === 'end' && now - t0 > 1800) { MG.end(); resolve(prize ? prize.name : null); return; }
      requestAnimationFrame(loop);
    }
    UI.hideMsg(); UI.hide(); UI.hideHud(); requestAnimationFrame(loop);
  });
}

// ---------- 神経衰弱 ----------
// 戻り値：{ me, her }（そろえた組の数）
function memoryGame(partner = '相手', memory = 0.5) {
  if (window.SKIP_MINIGAMES) { const me = Math.floor(Math.random() * 9); return Promise.resolve({ me, her: 8 - me }); }
  return new Promise(resolve => {
    const c = UI.ctx, SYM = [['♥', '#f04a6a'], ['★', '#f0c020'], ['♪', '#40a0f0'], ['●', '#50c060'], ['▲', '#f08030'], ['■', '#a060e0'], ['◆', '#30c0c0'], ['☂', '#e060c0']];
    const deck = shuffle([...SYM.keys(), ...SYM.keys()]).map(k => ({ k, open: false, done: false, seen: false }));
    const W = 40, H = 44, GX = 200 - (W * 4 + 6 * 3) / 2 + 60, GY = 22;
    let turn = 'me', pickA = null, pickB = null, me = 0, her = 0, busy = false, msg = 'あなたの番', phase = 'run', t0 = 0;
    const known = new Map(); // index -> k（相手が覚えているカード）
    const cardAt = (x, y) => { for (let i = 0; i < 16; i++) { const cx = GX + (i % 4) * (W + 6), cy = GY + Math.floor(i / 4) * (H + 6); if (x >= cx && x <= cx + W && y >= cy && y <= cy + H) return i; } return -1; };
    const remember = i => { if (Math.random() < memory) known.set(i, deck[i].k); };
    function flip(i) { deck[i].open = true; Sound.blip(); }
    function judge() {
      busy = true;
      setTimeout(() => {
        const a = deck[pickA], b = deck[pickB];
        if (a.k === b.k) {
          a.done = b.done = true; known.delete(pickA); known.delete(pickB);
          if (turn === 'me') me++; else her++;
          Sound.select(); msg = turn === 'me' ? 'そろった！ もう一回' : `${partner}がそろえた！`;
        } else {
          a.open = b.open = false; remember(pickA); remember(pickB);
          turn = turn === 'me' ? 'her' : 'me'; msg = turn === 'me' ? 'あなたの番' : `${partner}の番`;
        }
        pickA = pickB = null; busy = false;
        if (deck.every(d => d.done)) { phase = 'end'; t0 = performance.now(); msg = me > her ? 'あなたの勝ち！' : me < her ? `${partner}の勝ち！` : '引き分け！'; }
        else if (turn === 'her') aiTurn();
      }, 900);
    }
    function aiTurn() {
      busy = true;
      setTimeout(() => {
        const avail = deck.map((d, i) => i).filter(i => !deck[i].done);
        // 覚えているペアがあれば取る
        let a = -1, b = -1;
        const m = [...known.entries()].filter(([i]) => !deck[i].done);
        for (const [i, k] of m) { const j = m.find(([i2, k2]) => i2 !== i && k2 === k); if (j) { a = i; b = j[0]; break; } }
        if (a < 0) { a = pick(avail.filter(i => !known.has(i)).length ? avail.filter(i => !known.has(i)) : avail); }
        flip(a); pickA = a;
        setTimeout(() => {
          if (b < 0) { const j = m.find(([i2, k2]) => i2 !== a && k2 === deck[a].k && Math.random() < 0.85); b = j ? j[0] : pick(avail.filter(i => i !== a)); }
          flip(b); pickB = b; judge();
        }, 650);
      }, 700);
    }
    const off = MG.pointer(() => { }, (x, y) => {
      if (phase !== 'run' || busy || turn !== 'me') return;
      const i = cardAt(x, y);
      if (i < 0 || deck[i].open || deck[i].done) return;
      flip(i);
      if (pickA === null) pickA = i; else { pickB = i; judge(); }
    });
    function draw() {
      c.fillStyle = '#1d5a3a'; c.fillRect(0, 0, 400, 236);
      c.fillStyle = '#226a44'; for (let i = 0; i < 400; i += 16) for (let j = 0; j < 236; j += 16) if ((i + j) % 32 === 0) c.fillRect(i, j, 16, 16);
      deck.forEach((d, i) => {
        const x = GX + (i % 4) * (W + 6), y = GY + Math.floor(i / 4) * (H + 6);
        if (d.done) { c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(x, y, W, H); return; }
        c.fillStyle = '#20102a'; c.fillRect(x + 2, y + 2, W, H);
        if (d.open) { c.fillStyle = '#fbf6ea'; c.fillRect(x, y, W, H); MG.txt(c, SYM[d.k][0], x + W / 2, y + H / 2 + 9, SYM[d.k][1], 26); }
        else { c.fillStyle = '#c83a4a'; c.fillRect(x, y, W, H); c.fillStyle = '#e8d0a0'; c.fillRect(x + 4, y + 4, W - 8, H - 8); c.fillStyle = '#c83a4a'; c.fillRect(x + 8, y + 8, W - 16, H - 16); }
      });
      MG.txt(c, '神経衰弱', 70, 40, '#fff7a0', 16);
      MG.txt(c, `あなた ${me}組`, 70, 80, turn === 'me' ? '#fff7a0' : '#fff', 14);
      MG.txt(c, `${partner} ${her}組`, 70, 104, turn === 'her' ? '#fff7a0' : '#fff', 14);
      MG.txt(c, msg, 70, 150, '#ffd0e0', 13);
      if (turn === 'me' && phase === 'run') MG.txt(c, 'カードをクリック', 70, 176, '#fff', 11);
    }
    function loop() {
      draw();
      if (phase === 'end' && performance.now() - t0 > 2000) { off(); MG.end(); resolve({ me, her }); return; }
      requestAnimationFrame(loop);
    }
    MG.start(); requestAnimationFrame(loop);
  });
}

// ---------- デートの行動（ミニゲームつき） ----------
// 戻り値：好感度の増減
async function doActivity(id, act, outfit) {
  const H = HEROES[id], [, tag, text, mg] = act;
  await nar(text);
  if (mg === 'crane') {
    const prize = await craneGame(3);
    UI.show(id, prize ? 'happy' : 'smile', outfit);
    if (prize) {
      await nar(`取れた${prize}を、${H.short}にプレゼントした。`);
      const cute = TASTE[id].like.includes('cute');
      await talk(id, 'blush', cute ? '…え、くれるの？ …ずっと大事にする！' : pick(REACT2[id].good), outfit);
      return cute ? 6 : 4;
    }
    await talk(id, 'smile', pick(['あはは、惜しかったね！', 'もうちょっとだったのに～', '…ふふ。がんばってる顔、ちょっと面白かった']), outfit);
    return 1;
  }
  if (mg === 'shoot') {
    const got = await shootingGame(S.st.sport > 300 ? 1 : 0);
    UI.show(id, got.length ? 'happy' : 'smile', outfit);
    if (got.length) {
      await nar(`${got[0]}を、${H.short}にあげた。`);
      await talk(id, 'happy', pick(REACT2[id].good), outfit);
      return Math.min(5, 2 + got.length);
    }
    await talk(id, 'smile', pick(['…一個も当たらなかったね', 'ドンマイ！', '射的って、むずかしいよね']), outfit);
    return 0;
  }
  const r = rateActivity(id, tag);
  if (tag === 'scary' && TASTE[id].dislike.includes('scary')) {
    UI.show(id, 'surprise', outfit);
    await nar(UI.fmt(CLING, { name: H.short }));
    await talk(id, 'blush', '…み、見ないで。今の、忘れて…', outfit);
    UI.hearts(5); return 2;
  }
  if (r.tier === 'good') { await talk(id, 'happy', pick(REACT2[id].good), outfit); return 3; }
  if (r.tier === 'bad') { await talk(id, 'sad', pick(REACT2[id].bad), outfit); await nar(pick(['…今日は、そういう気分じゃなかったみたいだ。', '…あまり、乗り気じゃなかったようだ。'])); return -2; }
  await talk(id, 'smile', pick(REACT2[id].mid), outfit); return 1;
}

// ---------- ミニゲームで遊ぶ（タイトル画面から） ----------
async function miniGameMenu() {
  const k = await UI.choose([
    { label: '100m走（連打）', value: 'race' }, { label: '金魚すくい', value: 'fish' }, { label: '射的', value: 'shoot' },
    { label: 'クレーンゲーム', value: 'crane' }, { label: '神経衰弱', value: 'memory' }, { label: 'タイマン（vs 鬼塚）', value: 'fight' },
  ], { title: 'どのミニゲームで遊ぶ？', cancel: 'もどる' });
  if (k === -1) return;
  UI.setBg('room', {});
  if (k === 'race') await raceGame(0.9, 1.3);
  if (k === 'fish') await goldfishGame(0);
  if (k === 'shoot') await shootingGame(0);
  if (k === 'crane') await craneGame(3);
  if (k === 'memory') await memoryGame('健太', 0.45);
  if (k === 'fight') await fightGame('onizuka');
  return miniGameMenu();
}

// ---------- 夏祭りの屋台 ----------
async function matsuriStall(id, outfit) {
  const H = id && HEROES[id];
  UI.hideMsg();
  const k = await UI.choose([
    { label: '金魚すくい', value: 'fish' }, { label: '射的', value: 'shoot' },
    { label: 'りんご飴を買う（¥300）', value: 'ame', disabled: S.money < 300 }, { label: 'まっすぐ花火の場所へ', value: 'none' },
  ], { title: '屋台で遊ぶ？' });
  let v = 0;
  if (k === 'fish') {
    const n = await goldfishGame(S.st.guts > 300 ? 1 : 0);
    await UI.goto('festival', {});
    if (!H) { await nar(n ? `金魚を${n}匹すくった。健太は0匹だった。` : '…ポイがすぐ破れた。健太も0匹だった。'); UI.toast(n ? `金魚 ${n}匹` : '金魚 0匹'); return 0; }
    UI.show(id, n >= 3 ? 'happy' : 'smile', outfit);
    if (n >= 3) { await talk(id, 'happy', `わあ、${n}匹も！ {call}、すごい！`, outfit); await nar(`いちばんきれいな一匹を、${H.short}にあげた。`); v = 4; }
    else if (n >= 1) { await talk(id, 'smile', pick(['かわいい…！ 名前、つけてあげようよ', 'ちっちゃい子だね。大事に育てよう']), outfit); v = 2; }
    else { await talk(id, 'smile', pick(['あはは、破れちゃったね', '金魚さんの勝ちだね']), outfit); v = 1; }
  } else if (k === 'shoot') {
    const got = await shootingGame(S.st.sport > 300 ? 1 : 0);
    await UI.goto('festival', {});
    if (!H) { await nar(got.length ? `${got.join('と')}を手に入れた。` : '…一発も当たらなかった。'); return 0; }
    UI.show(id, got.length ? 'happy' : 'smile', outfit);
    if (got.length) { await nar(`${got[0]}を、${H.short}にあげた。`); await talk(id, 'happy', pick(REACT2[id].good), outfit); v = Math.min(5, 2 + got.length); }
    else { await talk(id, 'smile', pick(['惜しい！ あと少しだったよ', 'ドンマイ！']), outfit); v = 0; }
  } else if (k === 'ame') {
    S.money -= 300;
    if (!H) { await nar('りんご飴をかじった。甘くて、ちょっとすっぱい。'); return 0; }
    UI.show(id, 'happy', outfit);
    await nar(`りんご飴を二つ買って、${H.short}と並んで食べた。`);
    await talk(id, 'happy', pick(REACT2[id].good), outfit); v = 2;
  }
  return v;
}

// ---------- 文化祭の出し物 ----------
const MEMORY_SKILL = { mio: 0.65, hiyori: 0.6, rin: 0.55, reika: 0.5 };
async function festGame(id) {
  const H = HEROES[id];
  UI.hideMsg();
  const k = await UI.choose([
    { label: '2年C組の射的', value: 'shoot' }, { label: 'ゲーム研究会の神経衰弱大会', value: 'memory' }, { label: '模擬店で食べ歩き', value: 'food' },
  ], { title: `${H.short}と、どこに行く？` });
  if (k === 'shoot') {
    const got = await shootingGame(S.st.sport > 300 ? 1 : 0);
    await UI.goto('hallway', {});
    UI.show(id, got.length ? 'happy' : 'smile');
    if (got.length) { await nar(`${got[0]}を、${H.short}にプレゼントした。`); await talk(id, 'happy', pick(REACT2[id].good)); return Math.min(5, 2 + got.length); }
    await talk(id, 'smile', pick(['あはは、全部はずれ！', 'つぎは、わたしがやってみようかな']));
    return 1;
  }
  if (k === 'memory') {
    await nar(`ゲーム研究会の教室。${H.short}と、神経衰弱で対決することになった。`);
    const r = await memoryGame(H.short, MEMORY_SKILL[id] || 0.45);
    await UI.goto('hallway', {});
    if (r.me > r.her) { UI.show(id, 'surprise'); await talk(id, 'smile', pick(['うそ、負けちゃった…！ {call}、記憶力すごいね', 'むぅ…次は負けないから！'])); return 3; }
    if (r.me < r.her) { UI.show(id, 'happy'); await talk(id, 'happy', pick(['やった、わたしの勝ち！ ふふっ', 'えへへ、勝っちゃった。…手加減してないよね？'])); return 3; }
    await talk(id, 'smile', '引き分けだね。…もう一回、やる？'); return 2;
  }
  UI.show(id, 'happy');
  await nar('焼きそば、フランクフルト、チョコバナナ。模擬店をはしごした。');
  const r = rateActivity(id, 'food');
  await talk(id, r.tier === 'bad' ? 'normal' : 'happy', pick(REACT2[id][r.tier]));
  return r.tier === 'good' ? 3 : r.tier === 'mid' ? 1 : 0;
}

// ---------- 日曜のゲームセンター ----------
async function gameCenter(d) {
  S.money -= 500;
  await UI.goto('town', { season: season(d.m) });
  await nar('駅前のゲームセンター。電子音がにぎやかだ。');
  const prize = await craneGame(3);
  await UI.goto('town', { season: season(d.m) });
  S.stress = clamp(S.stress - 8, 0, 100);
  if (!prize) { await nar('…ぬいぐるみは取れなかった。でも、いい気晴らしになった。（ストレス-8）'); return; }
  await nar(`${prize}を手に入れた！（ストレス-8）`);
  // 知り合いに会うことも
  const cand = metIds().filter(x => !takenBy(x) && ['chinatsu', 'airi', 'hiyori', 'koharu'].includes(x));
  if (cand.length && Math.random() < 0.45) {
    const id = pick(cand), H = HEROES[id];
    UI.show(id, 'surprise', 'casual');
    await talk(id, 'surprise', pick(['あれ、{call}？ こんなところで会うなんて', 'あっ、{call}だ！']), 'casual');
    UI.hideMsg();
    const k = await UI.choose([{ label: `${prize}をあげる`, value: 1 }, { label: '自分の部屋に飾る', value: 0 }], { title: `${H.short}に…` });
    if (k === 1) {
      const cute = TASTE[id].like.includes('cute');
      await talk(id, 'blush', cute ? 'えっ、いいの！？ …すっごく、うれしい。大事にするね' : pick(REACT2[id].good), 'casual');
      addAff(id, cute ? 6 : 4);
    } else await talk(id, 'smile', pick(REACT2[id].mid), 'casual');
    UI.hide();
  }
}

// ---------- テスト問題の追加（毎回ちがう問題が出やすいように） ----------
QUIZ.bun.push(
  ['「走れメロス」の作者は？', '太宰治', '夏目漱石', '宮沢賢治', '川端康成'],
  ['「銀河鉄道の夜」の作者は？', '宮沢賢治', '芥川龍之介', '中原中也', '森鴎外'],
  ['鎌倉幕府を開いたのは？', '源頼朝', '平清盛', '足利義満', '北条時宗'],
  ['「百聞は一見に〇〇ず」。〇〇に入るのは？', 'しか', 'あら', 'すぎ', 'まさ'],
  ['「温故知新」の意味に近いのは？', '昔を学んで新しい知を得る', '古いものを捨てる', '寒さに強くなる', '新しいものだけを好む'],
  ['明治維新で都が移ったのは？', '東京', '大阪', '京都', '名古屋'],
  ['「雪国」の作者は？', '川端康成', '三島由紀夫', '谷崎潤一郎', '志賀直哉'],
  ['「おくのほそ道」を書いたのは？', '松尾芭蕉', '井原西鶴', '近松門左衛門', '小林一茶'],
  ['「五里霧中」の意味に近いのは？', '手がかりがなく迷う', 'とても遠い', '霧が晴れる', '五人で協力する'],
  ['関ヶ原の戦いがあったのは何年？', '1600年', '1582年', '1615年', '1543年'],
  ['「推敲」の意味は？', '文章を何度も練り直す', '推理して考える', '押して開ける', '急いで書く'],
  ['日本で最初の和歌集とされるのは？', '万葉集', '古今和歌集', '新古今和歌集', '百人一首'],
  ['「羅生門」の作者は？', '芥川龍之介', '太宰治', '夏目漱石', '島崎藤村'],
  ['「漁夫の利」の意味は？', '争う二者のすきに第三者が得をする', '釣りがうまい', '海の恵み', '努力が実る'],
  ['大化の改新が始まったのは何年？', '645年', '710年', '794年', '603年'],
);
QUIZ.ri.push(
  ['1光年は何の長さ？', '光が1年で進む距離', '1年の長さ', '太陽までの距離', '光の速さ'],
  ['二酸化炭素の化学式は？', 'CO2', 'CO', 'C2O', 'O2C'],
  ['三角形の内角の和は？', '180度', '360度', '90度', '270度'],
  ['電流の単位は？', 'アンペア', 'ボルト', 'ワット', 'オーム'],
  ['地球から一番近い恒星は？', '太陽', 'シリウス', '北極星', 'ベガ'],
  ['√144は？', '12', '14', '11', '16'],
  ['人の血液を全身に送り出す臓器は？', '心臓', '肺', '肝臓', '腎臓'],
  ['塩酸に入れると泡（水素）が出る金属は？', '亜鉛', '金', '銀', '白金'],
  ['円周率を小数第二位まで言うと？', '3.14', '3.41', '3.12', '3.16'],
  ['12の約数はいくつある？', '6個', '4個', '5個', '8個'],
  ['氷が水になる温度は？', '0℃', '4℃', '-4℃', '10℃'],
  ['DNAの形として知られるのは？', '二重らせん', '正四面体', '三重らせん', 'ドーナツ型'],
  ['速さ＝？', '距離÷時間', '時間÷距離', '距離×時間', '距離－時間'],
  ['月の満ち欠けは約何日で一巡する？', '約29.5日', '約7日', '約365日', '約15日'],
  ['0.25を分数にすると？', '1/4', '1/5', '2/5', '1/3'],
);
QUIZ.trivia.push(
  ['サッカーは1チーム何人で試合をする？', '11人', '9人', '10人', '12人'],
  ['「ありがとう」をフランス語で？', 'メルシー', 'グラッチェ', 'ダンケ', 'シェイシェイ'],
  ['日本で一番長い川は？', '信濃川', '利根川', '石狩川', '最上川'],
  ['キリンの首の骨の数は？', '7個', '12個', '20個', '3個'],
  ['寿司の「ガリ」の正体は？', 'しょうが', 'だいこん', 'わさび', 'みょうが'],
  ['世界で一番人口の多い国（2020年代）は？', 'インド', '中国', 'アメリカ', 'インドネシア'],
  ['将棋の駒で、最初に一枚しかないのは？', '飛車', '歩兵', '金将', '桂馬'],
  ['カタツムリの歯の数はおよそ？', '1万本以上', '0本', '32本', '100本'],
  ['ハチミツを作る昆虫は？', 'ミツバチ', 'スズメバチ', 'アリ', 'チョウ'],
  ['「虹」を英語で？', 'レインボー', 'サンダー', 'クラウド', 'スノー'],
  ['日本の国鳥は？', 'キジ', 'ツル', 'スズメ', 'トキ'],
  ['ピアノの鍵盤は標準で何個？', '88個', '66個', '100個', '76個'],
  ['コアラが主に食べる葉っぱは？', 'ユーカリ', 'クローバー', 'ササ', 'イチョウ'],
  ['一週間で、日曜の次は？', '月曜', '土曜', '火曜', '水曜'],
  ['リンゴが落ちるのを見て、万有引力を考えたといわれる人は？', 'ニュートン', 'ガリレオ', 'エジソン', 'アインシュタイン'],
);
