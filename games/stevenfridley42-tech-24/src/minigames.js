import { G, wait } from './core.js';
import { sheet, addEvidence, award } from './ui.js';
import { sfx } from './audio.js';
import { howto, HOW } from './tutorial.js';

// ---------- CCTV footage review ----------
const VEH = [
  { id: 1, t: 7, kind: 'sedan', color: '#7f8a6b', plate: 'HRL-2210' },
  { id: 2, t: 15, kind: 'van', color: '#d9d7cc', plate: 'KTZ-8802', lamp: true },
  { id: 3, t: 23, kind: 'sedan', color: '#7a3c31', plate: 'MPD-1147' },
  { id: 4, t: 31, kind: 'van', color: '#4c6478', plate: 'BNE-3096', lamp: true },
  { id: 5, t: 39, kind: 'van', color: '#d9d7cc', plate: 'HLW-4471', lamp: false, target: true },
  { id: 6, t: 48, kind: 'sedan', color: '#c9a860', plate: 'DRC-7719' },
  { id: 7, t: 55, kind: 'van', color: '#d9d7cc', plate: 'RQA-5531', lamp: true },
];
function vx(v, t) { return (t - v.t) * 92 + 320; }
function drawVehicle(x, y, v, c, s = 1) {
  const w = (v.kind === 'van' ? 118 : 104) * s, h = (v.kind === 'van' ? 52 : 34) * s;
  c.fillStyle = v.color; c.fillRect(x - w / 2, y - h, w, h);
  if (v.kind === 'sedan') { c.fillRect(x - w * .28, y - h - 16 * s, w * .5, 17 * s); c.fillStyle = '#26343a'; c.fillRect(x - w * .22, y - h - 13 * s, w * .39, 12 * s); }
  else { c.fillStyle = '#26343a'; c.fillRect(x + w * .24, y - h + 7 * s, w * .2, 18 * s); }
  c.fillStyle = '#111'; for (const q of [-.3, .3]) { c.beginPath(); c.arc(x + w * q, y, 10 * s, 0, 7); c.fill(); }
  c.fillStyle = v.lamp === false ? '#25100e' : '#ef3b2c';
  c.fillRect(x - w / 2, y - h * .62, 6 * s, 10 * s);
  c.fillStyle = '#fff3b0'; c.fillRect(x + w / 2 - 4 * s, y - h * .55, 4 * s, 8 * s);
}
export async function cctv() {
  await howto('cctv', HOW.cctv);
  return new Promise(done => {
    const s = sheet(`<h2>監視カメラ照合: メリディアン前 交差点</h2>
      <p class="sub">探す車: <b>白いバン</b>で、<b>左端の赤いテールランプが消えている</b>。<br>① 下の時刻バーを動かす　② 車をクリックして拡大　③ 合っていたら「この車両を手配する」</p>
      <div class="row"><div style="flex:2 1 420px"><canvas id="cctv" width="640" height="360"></canvas>
      <input id="tl" type="range" min="0" max="62" step=".05" value="0"></div>
      <div><canvas id="zoom" width="360" height="202"></canvas><div class="feedback" id="fb">車両を選択してください。</div>
      <button class="btn pri" id="mark" disabled style="width:100%">この車両を手配する</button></div></div>
      <div class="hintline" id="cg"><b>次にやること:</b> 映像を見て、白いバンが通ったら車をクリック</div>`);
    const cv = s.querySelector('#cctv'), c = cv.getContext('2d'), tl = s.querySelector('#tl'), z = s.querySelector('#zoom').getContext('2d'), fb = s.querySelector('#fb'), mark = s.querySelector('#mark');
    let sel = null, playing = true, last = performance.now(), raf;
    const draw = () => {
      const now = performance.now(), dt = (now - last) / 1000; last = now;
      if (playing) { tl.value = (+tl.value + dt * 2.4) % 62; }
      const t = +tl.value;
      c.fillStyle = '#6f7770'; c.fillRect(0, 0, 640, 360);
      c.fillStyle = '#4c5650'; for (let i = 0; i < 6; i++) c.fillRect(i * 112 - 15, 28 + (i % 2) * 22, 92, 150);
      c.fillStyle = '#232a2a'; for (let i = 0; i < 6; i++) for (let a = 0; a < 3; a++) c.fillRect(i * 112 + a * 25, 50 + (i % 2) * 20, 15, 22);
      c.fillStyle = '#9a9a8e'; c.fillRect(0, 190, 640, 26); c.fillStyle = '#3f4241'; c.fillRect(0, 216, 640, 144);
      c.fillStyle = '#b5b49f'; for (let x = -30; x < 660; x += 70) c.fillRect(x, 288, 36, 4);
      for (const v of VEH) { const x = vx(v, t); if (x > -90 && x < 730) drawVehicle(x, 276, v, c); }
      if (sel) { const x = vx(sel, t); if (x > -90 && x < 730) { c.strokeStyle = '#ffdd33'; c.lineWidth = 2; c.strokeRect(x - 66, 208, 132, 78); } }
      c.fillStyle = 'rgba(0,0,0,.14)'; for (let y = 0; y < 360; y += 3) c.fillRect(0, y, 640, 1);
      const sec = Math.floor(t), m = 38 + Math.floor(sec / 60), ss = String(sec % 60).padStart(2, '0');
      c.fillStyle = '#e8ffe8'; c.font = '700 18px Courier New'; c.fillText(`CAM-04  84/10/12  21:${m}:${ss}`, 14, 25);
      if (playing) { c.fillStyle = '#ff3b30'; c.beginPath(); c.arc(620, 19, 6, 0, 7); c.fill(); }
      raf = requestAnimationFrame(draw);
    };
    draw();
    tl.oninput = () => { playing = false; };
    cv.onclick = e => {
      const r = cv.getBoundingClientRect(), mx = (e.clientX - r.left) / r.width * 640, my = (e.clientY - r.top) / r.height * 360, t = +tl.value;
      const v = VEH.find(q => Math.abs(vx(q, t) - mx) < 68 && my > 200 && my < 300);
      if (!v) return;
      sfx.tick(); playing = false; sel = v; mark.disabled = false;
      s.querySelector('#cg').innerHTML = '<b>次にやること:</b> 右の拡大画面で、車種・色・<b>左端のランプ</b>を確認。合っていれば「手配する」、違えば時刻バーを動かして別の車へ';
      z.fillStyle = '#383b39'; z.fillRect(0, 0, 360, 202); drawVehicle(190, 146, v, z, 2.05);
      z.fillStyle = '#e8ddb7'; z.fillRect(80, 160, 140, 34); z.fillStyle = '#17140f'; z.font = '700 22px Courier New'; z.fillText(v.plate, 91, 185);
      fb.textContent = `ナンバー ${v.plate}`;
    };
    let miss = 0;
    mark.onclick = async () => {
      if (sel.target) {
        cancelAnimationFrame(raf); sfx.good(); fb.textContent = '一致。登録者を照会しています...';
        await wait(900); s.close(); addEvidence('白いバン HLW-4471'); award(miss ? 45 : 90, '監視映像を照合'); G.stats.analysis += miss ? 0 : 1; done();
      } else {
        miss++; sfx.bad(); fb.textContent = sel.kind !== 'van' ? 'バンではありません。' : sel.color !== '#d9d7cc' ? '色が違います。' : 'テールランプが両方点灯しています。';
      }
    };
  });
}

// ---------- Phone records ----------
const CALLS = [
  ['21:12', '555-0102 (クレイン事務所)', '555-0188 (支援者)', '06:21'],
  ['21:31', '555-0119 (クレイン私邸)', '555-0174 (印刷会社)', '02:40'],
  ['21:44', '555-0102 (クレイン事務所)', '555-0147', '08:12'],
  ['21:49', '555-0119 (クレイン私邸)', '555-0163', '01:02'],
  ['21:52', '555-0119 (クレイン私邸)', '555-0147', '00:48'],
  ['21:58', '555-0147', '555-0190 (国際交換)', '03:15'],
  ['22:06', '555-0119 (クレイン私邸)', '555-0147', '05:30'],
  ['22:20', '555-0102 (クレイン事務所)', '555-0163', '00:51'],
];
export async function phone() {
  await howto('phone', HOW.phone);
  return new Promise(done => {
    const rows = CALLS.map((r, i) => `<tr data-i="${i}"><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td><td>${r[3]}</td></tr>`).join('');
    const s = sheet(`<h2>通話記録と盗聴の照合</h2><p class="sub">盗聴記録の条件にすべて当てはまる通話を1本クリックしてください。</p>
      <div class="row"><div class="memo"><b>盗聴記録 #17 (10月13日)</b><br>クレイン「昨夜、事務所の電話は使っていない。<u>自宅から</u>かけた」<br>男「例の<u>ゲームセンターの公衆電話</u>にか？」<br>クレイン「ああ。<u>1分もかからなかった</u>。積み荷は回収済みと伝えた」<br><br><b>市内電話帳</b><br>555-0147 ネオン・アーケード 店内公衆電話<br>555-0163 ハーロウ生花店</div>
      <div><div class="chips" id="chips"><span>発信: 自宅</span><span>着信: 0147</span><span>1分未満</span></div><table><thead><tr><th>時刻</th><th>発信</th><th>着信</th><th>通話</th></tr></thead><tbody>${rows}</tbody></table><div class="feedback" id="fb">行にマウスを乗せると条件をチェックできます。</div></div></div>`);
    const fb = s.querySelector('#fb'), chips = [...s.querySelectorAll('#chips span')];
    let miss = 0;
    s.querySelectorAll('tbody tr').forEach(tr => tr.onmouseenter = () => {
      const r = CALLS[+tr.dataset.i], ok = [r[1].includes('私邸'), r[2].includes('0147'), r[3] < '01:00'];
      chips.forEach((c, k) => { c.className = ok[k] ? 'yes' : 'no'; c.dataset.m = ok[k] ? '○' : '×'; });
    });
    s.querySelectorAll('tbody tr').forEach(tr => tr.onclick = async () => {
      const i = +tr.dataset.i, r = CALLS[i];
      if (i === 4) {
        sfx.good(); fb.textContent = '一致。発信はクレインの自宅、相手はアーケードの公衆電話です。'; await wait(1100);
        s.close(); addEvidence('クレインからアーケードへの通話'); award(miss ? 40 : 80, '通話記録を特定'); if (!miss) G.stats.analysis++; done();
      } else {
        miss++; sfx.bad();
        fb.textContent = !r[1].includes('私邸') ? '発信元が自宅ではありません。' : !r[2].includes('0147') ? '着信先がアーケードではありません。' : '通話時間が1分を超えています。';
      }
    });
  });
}

// ---------- 1984 terminal hacking ----------
export async function terminal() {
  await howto('terminal', HOW.terminal);
  return new Promise(done => {
    const FILES = {
      'README.TXT': 'NEON-BBS 300 BAUD\nSYSOP: PHANTOM-9\nDO NOT TOUCH MY HIGH SCORE, LAMERS.',
      'NOTE.TXT': '自分用メモ:\nパスワードを忘れるな。\n「ハイスコア1位の名前」+「今年の下2桁(84)」',
      'SCORES.DAT': 'GALAXY RAIDERS  HIGH SCORES\n 1. PHNTM   998400\n 2. DOOM    441200\n 3. KAT     220900',
      'MERIDIAN.LOG': '10/09 02:14 メリディアン社に侵入成功\n10/09 02:31 警備の勤務表をコピー\n10/10 依頼主に渡した\n\n依頼主: A.REZNIK (通商代表部)\n連絡先: 回線 555-0190',
    };
    const s = sheet(`<h2>押収した端末: NEON-BBS</h2><p class="sub">少年の掲示板に残った記録から、彼を雇った人物を突き止める。</p>
      <div class="term2"><div class="tfiles">${Object.keys(FILES).map(f => `<button class="tfile" data-f="${f}">${f === 'MERIDIAN.LOG' ? '🔒 ' : '📄 '}${f}</button>`).join('')}
      <button class="tfile trace" id="ttrace" disabled>📡 逆探知する</button></div>
      <div class="tright"><div class="term" id="o"></div>
      <div class="tpw" id="tpwRow" hidden><span>パスワード:</span><input id="tpw" autocomplete="off" spellcheck="false" placeholder="例: ABCDE84"><button class="btn pri" id="tgo">送信</button></div></div></div>
      <div class="hintline" id="th"></div>`);
    const o = s.querySelector('#o'), th = s.querySelector('#th'), row = s.querySelector('#tpwRow'), pw = s.querySelector('#tpw');
    const seen = new Set(); let root = false, over = false;
    const type = t => { o.textContent = ''; let i = 0; const iv = setInterval(() => { i += 3; o.textContent = t.slice(0, i); sfx.key(); if (i >= t.length) clearInterval(iv); }, 16); };
    const hint = () => {
      th.innerHTML = '<b>次にやること:</b> ' + (!seen.has('NOTE.TXT') ? '左の <b>NOTE.TXT</b> を押して、少年のメモを読む'
        : !seen.has('SCORES.DAT') ? 'メモによるとパスワードは「1位の名前 + 84」。<b>SCORES.DAT</b> を押して1位の名前を見る'
        : !root ? '<b>🔒 MERIDIAN.LOG</b> を押し、パスワード <b>PHNTM84</b> を入力する'
        : !seen.has('MERIDIAN.LOG') ? '開いた <b>MERIDIAN.LOG</b> を読む'
        : '<b>📡 逆探知する</b> を押して、依頼主の回線をたどる');
    };
    type('NEON-BBS v1.3 (C)1983\nCONNECTED AT 300 BAUD\n\n左のファイルを選んでください。'); hint();
    s.querySelectorAll('.tfile[data-f]').forEach(b => b.onclick = () => {
      const f = b.dataset.f; sfx.tick();
      s.querySelectorAll('.tfile').forEach(x => x.classList.toggle('on', x === b));
      if (f === 'MERIDIAN.LOG' && !root) { type('このファイルにはパスワードがかかっています。'); row.hidden = false; pw.focus(); hint(); return; }
      row.hidden = true; seen.add(f); type(FILES[f]);
      if (f === 'MERIDIAN.LOG') s.querySelector('#ttrace').disabled = false;
      hint();
    });
    const tryPw = () => {
      const v = pw.value.replace(/\s/g, '').toUpperCase();
      if (v === 'PHNTM84') { root = true; sfx.good(); row.hidden = true; const b = s.querySelector('[data-f="MERIDIAN.LOG"]'); b.textContent = '📄 MERIDIAN.LOG'; type('ACCESS GRANTED.\nようこそ PHANTOM-9。\nMERIDIAN.LOG が開けるようになりました。'); hint(); }
      else { sfx.bad(); type(`ACCESS DENIED  (${v || '空欄'})\nヒント: SCORES.DAT の1位の名前の後ろに 84`); }
    };
    s.querySelector('#tgo').onclick = tryPw;
    pw.onkeydown = e => { if (e.key === 'Enter') tryPw(); };
    s.querySelector('#ttrace').onclick = () => {
      if (over) return; over = true; sfx.good();
      type('回線 555-0190 を逆探知中 ...\n... 交換局 HARLOW-3 経由\n... 発信元を特定\n\n>>> スターライト・モーテル 6号室 <<<');
      setTimeout(() => { s.close(); addEvidence('ハッカーの依頼主 A.レズニク'); award(100, '端末を解析'); G.stats.tech++; done(); }, 2600);
    };
  });
}

// ---------- Evidence board deduction ----------
const QS = [
  { q: '銀行強盗と誘拐に使われた車両は？', a: '白いバン HLW-4471', h: '監視カメラの映像と、メイベルの証言', o: ['白いバン HLW-4471', '赤いセダン', '通商代表部の公用車'] },
  { q: '市内で犯行を手引きした人物は？', a: 'ゴードン・クレイン市議', h: 'バンの持ち主で、裏金を受け取っていた人物', o: ['ジョーイ (PHANTOM-9)', 'ゴードン・クレイン市議', 'ルビーズの店主'] },
  { q: '暗号技術者を狙う外国工作員は？', a: 'アントン・レズニク', h: 'ジョーイを雇った依頼主', o: ['アントン・レズニク', 'ゴードン・クレイン市議', 'エレン・マーシュ博士'] },
  { q: '博士が監禁されている場所は？', a: '第9埠頭の倉庫', h: 'あなたが尾行した黒い車の行き先', o: ['市庁舎の地下', '第9埠頭の倉庫', 'メリディアン社の研究棟'] },
];
export async function board() {
  await howto('board', HOW.board);
  return new Promise(done => {
    let idx = 0, miss = 0;
    const s = sheet(`<h2>事件ボード</h2><p class="sub">集めた証拠: ${G.evidence.join(' / ')}</p><div class="board"><div id="area"></div></div><div class="feedback" id="fb"></div>`);
    const area = s.querySelector('#area'), fb = s.querySelector('#fb');
    const show = () => {
      const q = QS[idx];
      area.innerHTML = `<div class="boardq">推理 ${idx + 1} / ${QS.length}: ${q.q}</div><div class="boardh">関連する証拠: ${q.h}</div><div class="evi">${q.o.map(x => `<button>${x}</button>`).join('')}</div>`;
      area.querySelectorAll('button').forEach(b => b.onclick = async () => {
        if (b.textContent === q.a) {
          sfx.good(); b.classList.add('ok'); fb.textContent = '赤い糸がつながった。'; await wait(650); idx++;
          if (idx >= QS.length) { s.close(); award(miss ? 60 : 130, '事件の全体像を解明'); if (!miss) G.stats.analysis++; done(); } else { fb.textContent = ''; show(); }
        } else { miss++; sfx.bad(); fb.textContent = 'その線は証拠と矛盾する。'; }
      });
    };
    show();
  });
}
