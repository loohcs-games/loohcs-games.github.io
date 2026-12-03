import { G, input } from './core.js';
import { raw } from './ui.js';
import { sfx } from './audio.js';

// "STAR PATROL '84": a 60-second cabinet shooter in the Neon arcade.
// ← → move, Space fires. Formations swoop down; saucers are worth more.
export function arcadeGame(best = 0) {
  return new Promise(done => {
    const d = raw(`<div class="arcadeBox"><div class="arcTop"><b>STAR PATROL '84</b><span id="arcS">SCORE 0</span><span id="arcH">HI ${Math.max(best, 30000).toLocaleString()}</span><span id="arcT">60</span></div>
      <canvas id="arcC" width="480" height="360"></canvas>
      <p class="arcHelp"><kbd>←</kbd><kbd>→</kbd> 移動　<kbd>Space</kbd> 撃つ　<kbd>Esc</kbd> やめる　　1位 PHANTOM-9 30,000点</p></div>`, 'arcadeWrap');
    const c = d.querySelector('canvas'), x = c.getContext('2d');
    const S = { px: 240, shots: [], foes: [], bombs: [], booms: [], stars: [], score: 0, t: 60, lives: 3, cd: 0, wave: 0, inv: 0, over: false, end: 0 };
    for (let i = 0; i < 60; i++) S.stars.push([Math.random() * 480, Math.random() * 360, .5 + Math.random() * 1.5]);
    const keys = {};
    const kd = e => { keys[e.code] = true; if (['ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault(); if (e.code === 'Escape') S.t = 0; };
    const ku = e => { keys[e.code] = false; };
    addEventListener('keydown', kd, true); addEventListener('keyup', ku, true);
    function wave() {
      S.wave++;
      const n = Math.min(14, 6 + S.wave * 2);
      for (let i = 0; i < n; i++) S.foes.push({ x: 60 + (i % 7) * 60, y: -30 - Math.floor(i / 7) * 40, hx: 60 + (i % 7) * 60, hy: 50 + Math.floor(i / 7) * 34, ph: Math.random() * 6, dive: 0, kind: 'bug', hp: 1 });
      if (S.wave % 2 === 0) S.foes.push({ x: -30, y: 26, kind: 'ufo', hp: 3, vx: 70 + S.wave * 8 });
    }
    wave();
    let last = performance.now();
    function step(now) {
      const dt = Math.min(.05, (now - last) / 1000); last = now;
      if (!S.over) {
        S.t -= dt; S.cd -= dt; S.inv -= dt;
        const mv = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0);
        S.px = Math.max(16, Math.min(464, S.px + mv * 260 * dt));
        if (keys.Space && S.cd <= 0) { S.shots.push({ x: S.px, y: 320 }); S.cd = .22; sfx.tick(); }
        for (const s of S.shots) s.y -= 420 * dt;
        S.shots = S.shots.filter(s => s.y > -10);
        for (const f of S.foes) {
          if (f.kind === 'ufo') { f.x += f.vx * dt; if (f.x > 520) f.hp = 0; continue; }
          f.ph += dt;
          if (!f.dive && Math.random() < dt * (.08 + S.wave * .03)) f.dive = 1;
          if (f.dive) { f.y += (120 + S.wave * 12) * dt; f.x += Math.sin(f.ph * 3) * 110 * dt; if (Math.random() < dt * .9) S.bombs.push({ x: f.x, y: f.y + 8 }); if (f.y > 380) { f.y = -20; f.dive = 0; } }
          else { f.x += (f.hx + Math.sin(f.ph) * 16 - f.x) * dt * 3; f.y += (f.hy - f.y) * dt * 2.5; }
        }
        for (const b of S.bombs) b.y += 190 * dt;
        S.bombs = S.bombs.filter(b => b.y < 370);
        for (const s of S.shots) for (const f of S.foes) if (f.hp > 0 && Math.abs(s.x - f.x) < (f.kind === 'ufo' ? 18 : 13) && Math.abs(s.y - f.y) < 11) {
          f.hp--; s.y = -99;
          if (f.hp <= 0) { const pts = f.kind === 'ufo' ? 1500 : f.dive ? 400 : 200; S.score += pts; S.booms.push({ x: f.x, y: f.y, t: .4, pts }); sfx.hit(); }
        }
        S.foes = S.foes.filter(f => f.hp > 0);
        if (S.inv <= 0) {
          const hit = S.bombs.some(b => Math.abs(b.x - S.px) < 12 && Math.abs(b.y - 326) < 10) || S.foes.some(f => Math.abs(f.x - S.px) < 16 && Math.abs(f.y - 326) < 14);
          if (hit) { S.lives--; S.inv = 1.6; S.bombs = []; S.booms.push({ x: S.px, y: 326, t: .6 }); sfx.hurt(); }
        }
        if (!S.foes.some(f => f.kind === 'bug')) { S.score += 1000; wave(); }
        if (S.t <= 0 || S.lives <= 0) { S.over = true; S.end = now; sfx.good(); }
      }
      for (const b of S.booms) b.t -= dt;
      S.booms = S.booms.filter(b => b.t > 0);
      draw();
      d.querySelector('#arcS').textContent = 'SCORE ' + S.score.toLocaleString();
      d.querySelector('#arcT').textContent = S.over ? 'GAME OVER' : `${Math.ceil(S.t)}秒  ${'▲'.repeat(Math.max(0, S.lives))}`;
      if (S.over && now - S.end > 2200) { removeEventListener('keydown', kd, true); removeEventListener('keyup', ku, true); d.close(); done(S.score); return; }
      requestAnimationFrame(step);
    }
    function draw() {
      x.fillStyle = '#05040c'; x.fillRect(0, 0, 480, 360);
      for (const s of S.stars) { s[1] = (s[1] + s[2] * .6) % 360; x.fillStyle = `rgba(200,220,255,${.3 + s[2] * .3})`; x.fillRect(s[0], s[1], 1.5, 1.5); }
      if (S.inv <= 0 || Math.floor(S.inv * 10) % 2) { x.fillStyle = '#68ff9a'; x.beginPath(); x.moveTo(S.px, 312); x.lineTo(S.px - 14, 334); x.lineTo(S.px + 14, 334); x.fill(); x.fillStyle = '#ffe24f'; x.fillRect(S.px - 2, 306, 4, 8); }
      x.fillStyle = '#fff'; for (const s of S.shots) x.fillRect(s.x - 1, s.y - 6, 2, 9);
      x.fillStyle = '#ff4f9a'; for (const b of S.bombs) x.fillRect(b.x - 2, b.y - 3, 4, 7);
      for (const f of S.foes) {
        if (f.kind === 'ufo') { x.fillStyle = '#ffe24f'; x.beginPath(); x.ellipse(f.x, f.y, 18, 7, 0, 0, 7); x.fill(); x.fillStyle = '#35e0ff'; x.fillRect(f.x - 6, f.y - 11, 12, 6); continue; }
        x.fillStyle = f.dive ? '#ff8c3a' : '#35e0ff'; const w = Math.sin(f.ph * 8) * 3;
        x.fillRect(f.x - 9, f.y - 5, 18, 10); x.fillRect(f.x - 13, f.y - 2 + w, 4, 8); x.fillRect(f.x + 9, f.y - 2 - w, 4, 8); x.fillStyle = '#05040c'; x.fillRect(f.x - 5, f.y - 2, 3, 3); x.fillRect(f.x + 2, f.y - 2, 3, 3);
      }
      for (const b of S.booms) { x.strokeStyle = `rgba(255,${180 + b.t * 150},80,${b.t * 2})`; x.lineWidth = 2; x.beginPath(); x.arc(b.x, b.y, (0.5 - b.t) * 50 + 4, 0, 7); x.stroke(); if (b.pts) { x.fillStyle = '#fff'; x.font = '10px monospace'; x.fillText(b.pts, b.x - 10, b.y - 12 - (.4 - b.t) * 30); } }
      if (S.over) { x.fillStyle = 'rgba(0,0,0,.6)'; x.fillRect(0, 140, 480, 80); x.fillStyle = '#ffe24f'; x.font = 'bold 26px monospace'; x.textAlign = 'center'; x.fillText('GAME OVER', 240, 175); x.font = '16px monospace'; x.fillText(`SCORE ${S.score.toLocaleString()}${S.score > Math.max(best, 30000) ? '  NEW HIGH SCORE!' : S.score > best ? '  自己ベスト！' : ''}`, 240, 202); x.textAlign = 'left'; }
    }
    requestAnimationFrame(step);
  });
}
