import { G, wait, clamp } from './core.js';
import { sheet, award, addEvidence } from './ui.js';
import { sfx } from './audio.js';

// Hands-on evidence work. Each is short, forgiving and tells you exactly what to do.
function bench(tool, title, task, hint, body) {
  const s = sheet(`<div class="bench"><div class="benchTop"><span>${tool}</span><h2>${title}</h2></div>
    <p class="task"><b>やること</b>${task}</p>${body}
    <div class="benchBot"><div class="feedback" id="fb"></div><button class="btn" id="hb">ヒント (H)</button></div></div>`);
  const fb = s.querySelector('#fb');
  const showHint = () => { fb.textContent = hint; };
  s.querySelector('#hb').onclick = showHint;
  const hk = e => { if (e.code === 'KeyH') showHint(); };
  addEventListener('keydown', hk);
  s.finish = async (msg = '採取完了') => {
    removeEventListener('keydown', hk);
    fb.textContent = msg; sfx.good();
    s.querySelector('.bench').classList.add('done');
    await wait(1050);
    s.close();
  };
  s.fb = fb;
  return s;
}
const pos = (e, c) => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * c.width, (e.clientY - r.top) / r.height * c.height]; };

function printPath(x, cx, cy, s = 1) {
  x.lineWidth = 2.4 * s;
  for (let r = 7; r < 72; r += 7.5) {
    x.beginPath();
    x.ellipse(cx + Math.sin(r * .13) * 3, cy + r * .12, r * s * .72, r * s, 0, Math.PI * (.95 + r * .001), Math.PI * (2.05 - r * .001));
    x.stroke();
  }
  for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(cx - 42 * s, cy + (8 + i * 9) * s); x.quadraticCurveTo(cx, cy + (20 + i * 9) * s, cx + 42 * s, cy + (6 + i * 9) * s); x.stroke(); }
}

// Reveal by rubbing: fingerprint powder or a blacklight sweep
function rubReveal({ tool, title, task, hint, paintBase, paintHidden, radius = 34, need = .55, msg, cursor }) {
  return new Promise(done => {
    const s = bench(tool, title, task, hint, `<canvas class="benchC" width="640" height="340" style="cursor:${cursor || 'crosshair'}"></canvas><div class="prog"><i></i></div>`);
    const c = s.querySelector('canvas'), x = c.getContext('2d'), bar = s.querySelector('.prog i');
    const hid = document.createElement('canvas'); hid.width = 640; hid.height = 340; paintHidden(hid.getContext('2d'));
    const mask = document.createElement('canvas'); mask.width = 640; mask.height = 340; const mx = mask.getContext('2d');
    const cells = new Set(), total = Math.ceil(300 / 24) * Math.ceil(220 / 24);
    let over = false, down = false, m = null, raf;
    const render = () => {
      paintBase(x);
      const tmp = document.createElement('canvas'); tmp.width = 640; tmp.height = 340; const t = tmp.getContext('2d');
      t.drawImage(mask, 0, 0); t.globalCompositeOperation = 'source-in'; t.drawImage(hid, 0, 0);
      x.drawImage(tmp, 0, 0);
      if (m) { x.strokeStyle = '#ffd98a'; x.lineWidth = 2; x.beginPath(); x.arc(m[0], m[1], radius, 0, 7); x.stroke(); }
      raf = requestAnimationFrame(render);
    };
    render();
    const rub = async () => {
      if (!m || over) return;
      mx.fillStyle = 'rgba(255,255,255,.34)'; mx.beginPath(); mx.arc(m[0], m[1], radius, 0, 7); mx.fill();
      if (m[0] > 170 && m[0] < 470 && m[1] > 60 && m[1] < 280) cells.add(Math.floor((m[0] - 170) / 24) + ',' + Math.floor((m[1] - 60) / 24));
      const p = Math.min(1, cells.size / (total * need)); bar.style.width = p * 100 + '%';
      if (Math.random() < .3) sfx.key();
      if (p >= 1) {
        over = true; mx.fillStyle = '#fff'; mx.fillRect(0, 0, 640, 340);
        await s.finish(msg); cancelAnimationFrame(raf); done();
      }
    };
    c.onpointerdown = e => { down = true; m = pos(e, c); rub(); };
    c.onpointermove = e => { m = pos(e, c); rub(); };
    c.onpointerup = () => { down = false; };
  });
}

export const Clue = {
  // ブラシで粉をはたいて指紋を浮かび上がらせる
  dust: (surface = '金属の扉', msg = '指紋を採取した') => rubReveal({
    tool: '鑑識キット: 指紋の粉', title: `${surface}の指紋を採る`,
    task: '<b>カーソルを動かして</b>、中央をブラシでなでる。下のゲージが満タンになれば完了。', hint: '画面の真ん中あたりで、カーソルを左右に大きく動かしてください。', msg, cursor: 'grab',
    paintBase: x => { const g = x.createLinearGradient(0, 0, 640, 340); g.addColorStop(0, '#6d7277'); g.addColorStop(1, '#4e5358'); x.fillStyle = g; x.fillRect(0, 0, 640, 340); x.strokeStyle = '#ffffff14'; for (let i = 0; i < 40; i++) { x.beginPath(); x.moveTo(0, i * 9); x.lineTo(640, i * 9 + 8); x.stroke(); } },
    paintHidden: x => { x.fillStyle = '#20232a'; x.fillRect(0, 0, 640, 340); x.strokeStyle = '#eceff0'; printPath(x, 320, 130, 1.25); },
  }),
  // ブラックライトで見えない文字を照らす
  uv: (lines, msg = '隠された文字を読んだ') => rubReveal({
    tool: 'ブラックライト', title: '見えない文字を照らす', radius: 56,
    task: '<b>カーソルを動かして</b>、紙の上をライトで照らす。文字が全部見えたら完了。', hint: '紙の中央で、カーソルを左から右へゆっくり動かしてください。', msg,
    paintBase: x => { x.fillStyle = '#0d0a18'; x.fillRect(0, 0, 640, 340); x.fillStyle = '#1b1830'; x.fillRect(120, 22, 400, 296); },
    paintHidden: x => {
      x.fillStyle = '#3a2a86'; x.fillRect(120, 22, 400, 296); x.fillStyle = '#b9ff6a'; x.textAlign = 'center';
      x.shadowColor = '#b9ff6a'; x.shadowBlur = 12; x.font = '700 30px "Courier New","Hiragino Sans",sans-serif';
      lines.forEach((l, i) => x.fillText(l, 320, 170 - (lines.length - 1) * 22 + i * 44));
    },
  }),
  // ルーペで床や机を探し、落とし物を見つける
  search(place, name, draw) {
    return new Promise(done => {
      const s = bench('鑑識キット: ルーペ', `${place}を調べる`, `<b>マウスでルーペを動かし</b>、「${name}」を見つけて<b>クリック</b>する。`, 'ルーペの縁が緑色に光ったら、そこでクリックします。画面の右下寄りです。', '<canvas class="benchC" width="640" height="340" style="cursor:none"></canvas>');
      const c = s.querySelector('canvas'), x = c.getContext('2d'), T = [478, 232];
      const scene = document.createElement('canvas'); scene.width = 640; scene.height = 340; const q = scene.getContext('2d');
      q.fillStyle = '#6a6256'; q.fillRect(0, 0, 640, 340); q.strokeStyle = '#4e473d'; q.lineWidth = 2;
      for (let i = 0; i < 9; i++) { q.beginPath(); q.moveTo(i * 80, 0); q.lineTo(i * 80, 340); q.stroke(); q.beginPath(); q.moveTo(0, i * 48); q.lineTo(640, i * 48); q.stroke(); }
      const rn = [[80, 80], [210, 200], [330, 70], [560, 110], [120, 280], [390, 290]]; rn.forEach(([a, b], i) => { q.fillStyle = ['#8a8171', '#3f392f', '#a59a86'][i % 3]; q.fillRect(a, b, 18 + i * 3, 7); q.fillRect(a + 9, b + 12, 7, 4); });
      draw(q, T[0], T[1]);
      let m = [320, 170], over = false, raf;
      const render = () => {
        x.fillStyle = '#1b1712'; x.fillRect(0, 0, 640, 340); x.globalAlpha = .34; x.drawImage(scene, 0, 0); x.globalAlpha = 1;
        const near = Math.hypot(m[0] - T[0], m[1] - T[1]) < 44;
        x.save(); x.beginPath(); x.arc(m[0], m[1], 72, 0, 7); x.clip();
        x.drawImage(scene, m[0] - m[0] * 1.45, m[1] - m[1] * 1.45, 640 * 1.45, 340 * 1.45); x.restore();
        x.strokeStyle = near ? '#65ff8c' : '#d8cfb8'; x.lineWidth = 6; x.beginPath(); x.arc(m[0], m[1], 72, 0, 7); x.stroke();
        x.lineWidth = 11; x.strokeStyle = '#5a3a24'; x.beginPath(); x.moveTo(m[0] + 52, m[1] + 52); x.lineTo(m[0] + 96, m[1] + 96); x.stroke();
        raf = requestAnimationFrame(render);
      };
      render();
      c.onpointermove = e => { m = pos(e, c); };
      c.onpointerdown = async e => {
        m = pos(e, c);
        if (over) return;
        if (Math.hypot(m[0] - T[0], m[1] - T[1]) < 54) { over = true; await s.finish(`${name}を発見した`); cancelAnimationFrame(raf); done(); }
        else { sfx.bad(); s.fb.textContent = 'ここには何もない。'; }
      };
    });
  },
  // ピックの角度を探り、シリンダーを回して開ける (力をかけすぎるとピックが折れる)
  pick(what = '扉の鍵') {
    return new Promise(done => {
      const s = bench('ピッキング工具', `${what}を開ける`, '<b>カーソル</b>(か ←→)でピックの角度を変え、<b>Space を押し続けて</b>鍵穴を回す。正しい角度ほど深く回る。途中でガタガタ震えたら、すぐ離して角度を変える。', '震えた位置を覚えて、そこから少しずつ角度をずらしてみましょう。ピックは3本あります。', '<canvas class="benchC" width="640" height="340"></canvas><div class="pickInfo"><span id="pk">ピック残り: 3</span><button class="btn" id="tw">押し続けて回す (Space)</button></div>');
      const c = s.querySelector('canvas'), x = c.getContext('2d'), sweet = -1.1 + Math.random() * 2.2, W2 = .14;
      c.dataset.sweet = sweet;
      let ang = 0, turn = 0, hold = false, picks = 3, strain = 0, over = false, raf, last = performance.now(), shake = 0;
      const tw = s.querySelector('#tw');
      const key = e => { if (e.code === 'Space') { e.preventDefault(); hold = e.type === 'keydown'; } if (e.type === 'keydown') { if (e.code === 'ArrowLeft') ang -= .07; if (e.code === 'ArrowRight') ang += .07; } };
      addEventListener('keydown', key); addEventListener('keyup', key);
      c.onpointermove = e => { const [mx] = pos(e, c); ang = clamp((mx - 320) / 220, -1.4, 1.4); };
      tw.onpointerdown = () => { hold = true; }; addEventListener('pointerup', () => { hold = false; });
      const draw = now => {
        const dt = Math.min(.05, (now - last) / 1000); last = now;
        const off = Math.abs(ang - sweet), max = off < W2 ? 1 : clamp(1 - (off - W2) * 1.6, 0, .85);
        if (hold && !over) {
          turn = Math.min(max, turn + dt * 1.2);
          if (turn >= max - .01 && max < 1) { strain += dt; shake = .6; if (Math.random() < .3) sfx.key(); }
          if (strain > 1) { picks--; strain = 0; turn = 0; sfx.bad(); s.fb.textContent = 'ピックが折れた！'; s.querySelector('#pk').textContent = `ピック残り: ${picks}`; if (picks <= 0) { picks = 3; s.fb.textContent = '予備のピックに替えた。角度を変えてもう一度。'; s.querySelector('#pk').textContent = 'ピック残り: 3'; } }
          if (turn >= .99) { over = true; finish(); }
        } else { turn = Math.max(0, turn - dt * 2); strain = Math.max(0, strain - dt); }
        shake = Math.max(0, shake - dt * 3);
        x.fillStyle = '#2a241c'; x.fillRect(0, 0, 640, 340);
        x.save(); x.translate(320 + (Math.random() - .5) * shake * 6, 190);
        const g = x.createRadialGradient(0, 0, 20, 0, 0, 120); g.addColorStop(0, '#c9a84d'); g.addColorStop(1, '#7a6224'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 120, 0, 7); x.fill();
        x.strokeStyle = '#5a4818'; x.lineWidth = 6; x.stroke();
        x.rotate(turn * Math.PI / 2); x.fillStyle = '#1a140c'; x.beginPath(); x.arc(0, -18, 16, 0, 7); x.fill(); x.fillRect(-7, -18, 14, 52); x.restore();
        x.save(); x.translate(320, 190); x.rotate(ang); x.strokeStyle = '#d8d0ba'; x.lineWidth = 5; x.beginPath(); x.moveTo(0, -10); x.lineTo(0, -175); x.stroke(); x.fillStyle = '#d8d0ba'; x.fillRect(-14, -180, 28, 10); x.restore();
        x.fillStyle = '#efe6d2'; x.font = '700 16px "Hiragino Sans",sans-serif'; x.fillText(`回転 ${Math.round(turn * 100)}%`, 20, 30);
        x.fillStyle = strain > .5 ? '#ff6a4a' : '#8a7a5c'; x.fillRect(20, 44, 160 * Math.min(1, strain), 8);
        raf = requestAnimationFrame(draw);
      };
      raf = requestAnimationFrame(draw);
      const finish = async () => { removeEventListener('keydown', key); removeEventListener('keyup', key); sfx.good(); await s.finish('カチャッ。鍵が開いた'); cancelAnimationFrame(raf); done(); };
    });
  },
  // 本物の金庫のように、右・左・右とダイヤルを回して番号を合わせる
  safe(code, clueText, hint) {
    return new Promise(done => {
      const s = bench('金庫', '金庫のダイヤルを合わせる', `手がかり: <b>${clueText}</b><br><b>←→キー</b>か左右のボタンでダイヤルを回す。<b>右回し→左回し→右回し</b>の順に、数字を矢印に合わせて <kbd>Space</kbd> で決定。合うと「カチッ」と鳴る。`, hint,
        '<canvas class="benchC" width="640" height="340"></canvas><div class="pickInfo"><button class="btn" id="dl">◀ 左に回す</button><span id="sq">1つ目: 右に回す</span><button class="btn" id="dr">右に回す ▶</button><button class="btn pri" id="ok">決定</button></div>');
      const c = s.querySelector('canvas'), x = c.getContext('2d'), N = 50;
      c.dataset.code = code.join(',');
      let v = 0, step = 0, dir = 1, moved = false, raf, over = false, flash = 0;
      const dirs = [1, -1, 1], names = ['右', '左', '右'];
      const turnBy = d => { if (over) return; if (Math.sign(d) !== dirs[step]) { s.fb.textContent = `今は${names[step]}に回す番です。`; sfx.bad(); return; } v = (v + d + N) % N; moved = true; sfx.key(); if (v === code[step]) { flash = 1; sfx.tick(); } };
      const commit = async () => {
        if (over) return;
        if (v === code[step] && moved) { step++; moved = false; sfx.good(); flash = 1; s.fb.textContent = `${step}つ目が合った！`; if (step >= 3) { over = true; removeEventListener('keydown', key); await s.finish('ガチャン。金庫が開いた'); cancelAnimationFrame(raf); done(); return; } s.querySelector('#sq').textContent = `${step + 1}つ目: ${names[step]}に回す`; }
        else { sfx.bad(); s.fb.textContent = '合っていない。最初からやり直し。'; step = 0; v = 0; moved = false; s.querySelector('#sq').textContent = '1つ目: 右に回す'; }
      };
      const key = e => { if (e.code === 'ArrowRight') turnBy(1); if (e.code === 'ArrowLeft') turnBy(-1); if (e.code === 'Space') { e.preventDefault(); commit(); } };
      addEventListener('keydown', key);
      s.querySelector('#dl').onclick = () => turnBy(-1); s.querySelector('#dr').onclick = () => turnBy(1); s.querySelector('#ok').onclick = commit;
      const draw = () => {
        flash = Math.max(0, flash - .04);
        x.fillStyle = '#1f2326'; x.fillRect(0, 0, 640, 340);
        x.fillStyle = '#3a3f44'; x.fillRect(150, 20, 340, 300); x.strokeStyle = '#555c62'; x.lineWidth = 4; x.strokeRect(150, 20, 340, 300);
        x.save(); x.translate(320, 170);
        x.fillStyle = '#2a2d30'; x.beginPath(); x.arc(0, 0, 118, 0, 7); x.fill();
        x.rotate(-v / N * Math.PI * 2);
        const g = x.createRadialGradient(-20, -20, 10, 0, 0, 105); g.addColorStop(0, '#d9dde0'); g.addColorStop(1, '#7d858c'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 105, 0, 7); x.fill();
        x.fillStyle = '#1d2024'; x.font = '700 13px Courier New'; x.textAlign = 'center';
        for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2; x.save(); x.rotate(a); x.fillRect(-1, -102, 2, i % 5 ? 7 : 14); if (i % 5 === 0) x.fillText(i, 0, -80); x.restore(); }
        x.restore();
        x.fillStyle = flash > 0 ? '#65ff8c' : '#ffd24a'; x.beginPath(); x.moveTo(320, 44); x.lineTo(310, 26); x.lineTo(330, 26); x.fill();
        x.fillStyle = '#efe6d2'; x.font = '700 22px Courier New'; x.textAlign = 'left'; x.fillText(String(v).padStart(2, '0'), 520, 60);
        for (let i = 0; i < 3; i++) { x.fillStyle = i < step ? '#65ff8c' : '#555'; x.beginPath(); x.arc(530 + i * 26, 100, 8, 0, 7); x.fill(); }
        raf = requestAnimationFrame(draw);
      };
      draw();
    });
  },
  // 採った指紋を前科者カードと見比べる
  match() {
    return new Promise(done => {
      const cards = [{ n: 'ヴィンス・カルーソ', t: 'whorl', scar: .6, ok: 1 }, { n: 'デューイ・マックス', t: 'loop', scar: .6 }, { n: 'リロイ・ハント', t: 'whorl', scar: -1 }, { n: 'カール・ベッカー', t: 'whorl', scar: -.5 }].sort(() => Math.random() - .5);
      const s = bench('指紋照合 (FBI指紋ファイル)', '採取した指紋を前科者と照合する', '左の<b>採取した指紋</b>と、右の4枚の<b>前科者カード</b>を見比べる。<b>中心の形</b>と<b>傷の位置</b>が両方同じカードをクリック。', '中心が渦巻き型で、右上に斜めの傷があるものです。',
        `<div class="fpRow"><div><canvas id="fp0" width="180" height="220"></canvas><small>採取した指紋</small></div><div class="fpCards">${cards.map((q, i) => `<button data-i="${i}"><canvas width="120" height="146"></canvas><small>${q.n}</small></button>`).join('')}</div></div>`);
      const drawFp = (cv, t, scar) => {
        const x = cv.getContext('2d'), W2 = cv.width, H2 = cv.height; x.fillStyle = '#efe6d2'; x.fillRect(0, 0, W2, H2); x.strokeStyle = '#2b2520'; x.lineWidth = W2 / 70;
        x.save(); x.translate(W2 / 2, H2 * .55); const k = W2 / 180;
        for (let r = 8; r < 80; r += 7) {
          x.beginPath();
          if (t === 'whorl') x.ellipse(0, 0, r * k * .8, r * k, 0, 0, 7);
          else { x.moveTo(-r * k * .8, r * k * .9); x.quadraticCurveTo(-r * k * .8, -r * k * 1.1, 0, -r * k * 1.1); x.quadraticCurveTo(r * k * .8, -r * k * 1.1, r * k * .8, r * k * .9); }
          x.stroke();
        }
        if (scar > -1) { x.strokeStyle = '#efe6d2'; x.lineWidth = W2 / 26; x.beginPath(); x.moveTo(scar * 50 * k, -60 * k); x.lineTo((scar * 50 + 30) * k, -25 * k); x.stroke(); }
        x.restore();
      };
      drawFp(s.querySelector('#fp0'), 'whorl', .6);
      s.querySelectorAll('.fpCards button').forEach(b => { const q = cards[+b.dataset.i]; drawFp(b.querySelector('canvas'), q.t, q.scar); b.onclick = async () => {
        if (q.ok) { b.classList.add('ok'); await s.finish(`一致: ${q.n}`); done(); }
        else { sfx.bad(); b.classList.add('ng'); s.fb.textContent = q.t !== 'whorl' ? '中心の形が違う。' : '傷の位置が違う。'; }
      }; });
    });
  },
  // 破られた紙片を入れ替えて元に戻す
  shred(title, lines, hint = '上から文章がつながるように、2枚をクリックして入れ替えます。') {
    return new Promise(done => {
      const order = lines.map((_, i) => i); do { order.sort(() => Math.random() - .5); } while (order.every((q, i) => q === i));
      const s = bench('証拠の復元', title, '破れた紙片を<b>2枚クリックすると入れ替わる</b>。文章が正しくつながる順番に直す。', hint, '<div class="strips"></div>');
      const box = s.querySelector('.strips'); let pick = null, over = false;
      const paint = () => {
        box.innerHTML = order.map((q, i) => `<button data-i="${i}" class="${pick === i ? 'on' : ''} ${q === i ? 'right' : ''}" style="transform:rotate(${(q * 37 % 5 - 2) * .35}deg)">${lines[q]}</button>`).join('');
        box.querySelectorAll('button').forEach(b => b.onclick = async () => {
          if (over) return;
          const i = +b.dataset.i;
          if (pick === null) { pick = i; sfx.tick(); paint(); return; }
          [order[pick], order[i]] = [order[i], order[pick]]; pick = null; sfx.key(); paint();
          if (order.every((q, k) => q === k)) { over = true; await s.finish('文書を復元した'); done(); }
        });
      };
      paint();
    });
  },
  // ファインダーで証拠を撮影する
  photo(what, draw) {
    return new Promise(done => {
      const s = bench('鑑識キット: カメラ', `${what}を撮影する`, `<b>マウスで枠を動かし</b>、${what}が枠の中央に来たら<b>クリック</b>で撮影する。`, '枠が緑色になった位置でクリックします。', '<canvas class="benchC" width="640" height="340" style="cursor:none"></canvas>');
      const c = s.querySelector('canvas'), x = c.getContext('2d'), T = [210 + Math.random() * 220, 130 + Math.random() * 90];
      let m = [120, 90], raf, over = false, flash = 0;
      const render = () => {
        x.fillStyle = '#6f6554'; x.fillRect(0, 0, 640, 340);
        x.fillStyle = '#5a5245'; for (let i = 0; i < 12; i++) x.fillRect((i * 83) % 620, (i * 47) % 320, 46, 3);
        draw(x, T[0], T[1]);
        const ok = Math.hypot(m[0] - T[0], m[1] - T[1]) < 34;
        x.fillStyle = 'rgba(0,0,0,.48)'; x.fillRect(0, 0, 640, m[1] - 72); x.fillRect(0, m[1] + 72, 640, 340); x.fillRect(0, m[1] - 72, m[0] - 104, 144); x.fillRect(m[0] + 104, m[1] - 72, 640, 144);
        x.strokeStyle = ok ? '#65ff8c' : '#fff'; x.lineWidth = 3; x.strokeRect(m[0] - 104, m[1] - 72, 208, 144);
        x.beginPath(); x.moveTo(m[0] - 12, m[1]); x.lineTo(m[0] + 12, m[1]); x.moveTo(m[0], m[1] - 12); x.lineTo(m[0], m[1] + 12); x.stroke();
        if (flash > 0) { x.fillStyle = `rgba(255,255,255,${flash})`; x.fillRect(0, 0, 640, 340); flash -= .05; }
        raf = requestAnimationFrame(render);
      };
      render();
      c.onpointermove = e => { m = pos(e, c); };
      c.onpointerdown = async e => {
        m = pos(e, c); if (over) return; flash = 1; sfx.tick();
        if (Math.hypot(m[0] - T[0], m[1] - T[1]) < 40) { over = true; await s.finish('撮影した'); cancelAnimationFrame(raf); done(); }
        else s.fb.textContent = '枠の中央に入っていない。もう一度。';
      };
    });
  },
  // 長押しで石膏を流し込む
  cast(what = 'タイヤ痕') {
    return new Promise(done => {
      const s = bench('鑑識キット: 石膏', `${what}の型を取る`, 'ボタンか [Space] を<b>押し続けて</b>石膏を流す。ゲージが<b>緑の線の間</b>に来たら<b>離す</b>。', '黄色いゲージが緑の範囲に入ったら、すぐ指を離します。', '<div class="pour"><i></i><u></u></div><button class="btn pri" id="ho" style="width:100%">押し続けて流し込む</button>');
      const bar = s.querySelector('.pour i'), btn = s.querySelector('#ho'); let v = 0, on = false, over = false, last = performance.now(), raf;
      const loop = n => { const d = (n - last) / 1000; last = n; if (on) v = Math.min(100, v + d * 42); bar.style.width = v + '%'; raf = requestAnimationFrame(loop); };
      raf = requestAnimationFrame(loop);
      btn.onpointerdown = () => { on = true; };
      const rel = async () => {
        if (!on || over) return; on = false;
        if (v >= 62 && v <= 86) { over = true; cancelAnimationFrame(raf); removeEventListener('pointerup', rel); await s.finish('きれいに型が取れた'); done(); }
        else { sfx.bad(); s.fb.textContent = v < 62 ? '足りない。もう一度、長く押す。' : '入れすぎた。もう一度。'; v = 0; }
      };
      addEventListener('pointerup', rel);
    });
  },
  // 周波数を合わせて盗聴を聞く
  tune(lines) {
    return new Promise(done => {
      const s = bench('盗聴器', '無線の周波数を合わせる', '<b>つまみを左右に動かす</b>(矢印キーでも可)。ノイズが消える位置を探し、波がきれいになったらそのまま2秒待つ。', 'つまみを右へ動かしていくと、75あたりで波が静かになります。', '<canvas class="benchC" width="640" height="150"></canvas><input type="range" min="0" max="100" value="12" step=".5"><div class="tuneText"></div>');
      const c = s.querySelector('canvas'), x = c.getContext('2d'), sl = s.querySelector('input'), out = s.querySelector('.tuneText'), T = 74;
      setTimeout(() => sl.focus(), 50);
      let hold = 0, last = performance.now(), raf, over = false;
      const loop = async now => {
        const d = (now - last) / 1000; last = now;
        const off = Math.abs(+sl.value - T), q = clamp(off / 26, 0, 1);
        x.fillStyle = '#07110a'; x.fillRect(0, 0, 640, 150); x.strokeStyle = off < 5 ? '#65ff8c' : '#d2b44f'; x.lineWidth = 2; x.beginPath();
        for (let i = 0; i <= 640; i += 4) { const y = 75 + Math.sin(i * .05 + now * .006) * 28 * (1 - q) + (Math.random() - .5) * 120 * q; i ? x.lineTo(i, y) : x.moveTo(i, y); }
        x.stroke();
        if (off < 5 && !over) { hold += d; s.fb.textContent = `受信中… ${Math.min(100, Math.round(hold / 2 * 100))}%`; } else if (!over) hold = Math.max(0, hold - d);
        if (hold >= 2 && !over) { over = true; out.innerHTML = lines.map(l => `<p>${l}</p>`).join(''); s.fb.textContent = '会話を受信した'; sfx.good(); s.querySelector('.bench').classList.add('done'); const b = document.createElement('button'); b.className = 'btn pri'; b.style.width = '100%'; b.textContent = '聞き終えた'; out.after(b); b.onclick = () => { cancelAnimationFrame(raf); s.close(); done(); }; }
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
    });
  },
  // 書類の中から重要な一文をクリック
  read(title, paragraphs, keyPhrase, ask, msg = '重要な記述を見つけた') {
    return new Promise(done => {
      const html = paragraphs.map(p => `<p>${p.split(/(\s+)/).join('')}</p>`).join('').replace(keyPhrase, `<mark data-k="1">${keyPhrase}</mark>`);
      const s = bench('書類の精査', title, `${ask} その部分を<b>クリック</b>する。`, `「${keyPhrase.slice(0, 7)}…」の部分です。`, `<div class="doc">${html}</div>`);
      let over = false;
      s.querySelector('.doc').onclick = async e => {
        if (over) return;
        if (e.target.dataset?.k) { over = true; e.target.classList.add('found'); await s.finish(msg); done(); }
        else { sfx.bad(); s.fb.textContent = 'ここではない。もう一度読んでみよう。'; }
      };
    });
  },
  // 証拠品を袋に入れて封をする
  bag(name, icon = '▣') {
    return new Promise(done => {
      const s = bench('証拠の保全', `${name}を証拠袋に入れる`, `<b>${name}をクリック</b>してから、右の証拠袋を<b>クリック</b>する。`, '左の品物をクリックすると選ばれます。次に右の袋をクリック。', `<div class="bagArea"><div class="bagItem">${icon}<small>${name}</small></div><div class="bagTo">EVIDENCE<small>ここに入れる</small></div></div>`);
      const it = s.querySelector('.bagItem'), to = s.querySelector('.bagTo'); let sx, sy, on = false, over = false;
      let picked = false;
      it.onclick = () => { picked = true; it.classList.add('picked'); sfx.tick(); };
      to.onclick = async () => { if (!picked || over) return; over = true; it.style.opacity = 0; to.classList.add('sealed'); await s.finish('証拠を封印した'); done(); };
      it.onpointerdown = e => { on = true; sx = e.clientX; sy = e.clientY; };
      it.onpointermove = e => { if (on) it.style.transform = `translate(${e.clientX - sx}px,${e.clientY - sy}px) rotate(-4deg)`; };
      it.onpointerup = async e => {
        if (!on || over) return; on = false;
        const r = to.getBoundingClientRect();
        if (e.clientX > r.left - 16 && e.clientX < r.right + 16 && e.clientY > r.top - 16 && e.clientY < r.bottom + 16) { over = true; it.style.opacity = 0; to.classList.add('sealed'); await s.finish('証拠を封印した'); done(); }
        else { it.style.transform = ''; s.fb.textContent = '袋の上まで運んで離してください。'; }
      };
    });
  },
};

// Small art for the magnifier and camera scenes
export const Art = {
  matchbook: (x, a, b) => { x.save(); x.translate(a, b); x.rotate(-.35); x.fillStyle = '#c43b2f'; x.fillRect(-26, -16, 52, 32); x.fillStyle = '#fff0cf'; x.font = '700 11px Georgia'; x.textAlign = 'center'; x.fillText("RUBY'S", 0, -2); x.fillText('DINER', 0, 10); x.restore(); },
  key: (x, a, b) => { x.strokeStyle = '#e0bb54'; x.lineWidth = 5; x.beginPath(); x.arc(a - 14, b, 10, 0, 7); x.moveTo(a - 4, b); x.lineTo(a + 26, b); x.moveTo(a + 20, b); x.lineTo(a + 20, b + 10); x.stroke(); },
  ticket: (x, a, b) => { x.save(); x.translate(a, b); x.rotate(.25); x.fillStyle = '#efe6d2'; x.fillRect(-32, -15, 64, 30); x.fillStyle = '#7d2820'; x.font = '700 11px Courier New'; x.textAlign = 'center'; x.fillText('PIER 9', 0, -1); x.fillText('NO.0014', 0, 10); x.restore(); },
  pin: (x, a, b) => { x.fillStyle = '#c8342c'; x.beginPath(); x.arc(a, b, 18, 0, 7); x.fill(); x.fillStyle = '#efe6d2'; x.beginPath(); x.arc(a, b, 10, 0, 7); x.fill(); x.fillStyle = '#2c4f86'; x.beginPath(); x.arc(a, b, 5, 0, 7); x.fill(); },
  ledger: (x, a, b) => { x.fillStyle = '#2f4a37'; x.fillRect(a - 60, b - 42, 120, 84); x.fillStyle = '#efe6d2'; x.fillRect(a - 54, b - 36, 108, 72); x.fillStyle = '#6a5c48'; for (let i = 0; i < 6; i++) x.fillRect(a - 46, b - 28 + i * 11, 70 + (i * 13) % 22, 3); x.fillStyle = '#c8342c'; x.font = '700 11px Courier New'; x.textAlign = 'center'; x.fillText('$25,000', a + 8, b + 34); },
  tire: (x, a, b) => { x.fillStyle = '#26221d'; for (let i = -5; i <= 5; i++) { x.fillRect(a - 46 + i * 0, b + i * 11 - 3, 34, 6); x.fillRect(a + 12, b + i * 11 + 2, 34, 6); } },
  photo: (x, a, b) => { x.fillStyle = '#efe6d2'; x.fillRect(a - 52, b - 40, 104, 80); x.fillStyle = '#7fa6b5'; x.fillRect(a - 44, b - 32, 88, 52); x.fillStyle = '#3d2c22'; x.beginPath(); x.arc(a - 12, b - 8, 11, 0, 7); x.arc(a + 14, b - 4, 8, 0, 7); x.fill(); },
};
