import { G, save } from './core.js';
import { $, richKeys, sheet } from './ui.js';
import { sfx } from './audio.js';
let tipT = null;

// Partner's radio coaching: never freezes the game, one clear action at a time.
let skipFlag = false, current = 0;
addEventListener('keydown', e => { if (e.code === 'Backspace' && e.target.tagName !== 'INPUT' && !$('tutor').hidden) skipFlag = true; });

export const Tutor = {
  show(text, step = '', who = 'ハーパー先輩 (無線)') {
    const t = $('tutor');
    t.hidden = false; t.classList.remove('ok');
    $('tutorWho').textContent = who; $('tutorStep').textContent = step;
    $('tutorText').innerHTML = richKeys(text);
  },
  hide() { $('tutor').hidden = true; },
  /**
   * Run coaching steps in order. Each: { text, check() }.
   * `until` (a promise) ends the drill early, e.g. the player arrived anyway.
   */
  async drill(steps, until) {
    const me = ++current;
    let over = false;
    const dead = () => over || me !== current;
    if (until) until.then(() => { over = true; });
    for (let i = 0; i < steps.length && !dead(); i++) {
      const s = steps[i];
      skipFlag = false;
      Tutor.show(s.text, `${i + 1} / ${steps.length}`, s.who || undefined);
      s.begin?.();
      await new Promise(res => {
        const iv = setInterval(() => {
          if (dead() || skipFlag || (!G.ui && s.check())) { clearInterval(iv); res(); }
        }, 60);
      });
      if (dead()) break;
      if (!skipFlag) { $('tutor').classList.add('ok'); sfx.good(); await new Promise(r => setTimeout(r, 620)); }
    }
    // A newer drill may already own the card: never hide its instruction
    if (me === current) Tutor.hide();
  },
  cancel() { current++; Tutor.hide(); },
  // A one-off hint that clears itself
  tip(text) {
    if (!$('tutor').hidden && !tipT) return;
    clearTimeout(tipT);
    Tutor.show(text, 'ヒント');
    $('tutor').querySelector('small').hidden = true;
    sfx.radio();
    tipT = setTimeout(() => { tipT = null; Tutor.hide(); $('tutor').querySelector('small').hidden = false; }, 9000);
  },
};

// A clear "how to play" card the first time a mini-game appears
export function howto(id, { title, goal, steps, tip, art = '' }) {
  G.seen = G.seen || {};
  if (G.seen[id]) return Promise.resolve();
  return new Promise(done => {
    const list = steps.map((x, i) => `<li><b>${i + 1}</b><span>${richKeys(x)}</span></li>`).join('');
    const s = sheet(`<div class="howto"><small>はじめての任務説明</small><h2>${title}</h2>
      <p class="goal"><b>目的</b>${goal}</p>
      <div class="howrow">${art ? `<div class="howart">${art}</div>` : ''}<ol>${list}</ol></div>
      ${tip ? `<p class="tip"><b>コツ</b>${richKeys(tip)}</p>` : ''}
      <button class="btn pri">やってみる</button></div>`);
    s.querySelector('button').onclick = () => { sfx.good(); G.seen[id] = 1; save(); s.close(); done(); };
  });
}

export const HOW = {
  dialogue: {
    title: '聞き込みと選択肢', goal: '相手に合った話し方を選び、証言を引き出す。',
    art: `<div class="artChoice"><span>1. 優しく聞く<em>信頼</em></span><span>2. 強く迫る<em>圧力</em></span></div>`,
    steps: ['セリフは [Space] かクリックで進む', '選択肢は<b>クリック</b>か数字キーで選ぶ', '右端の<b>タグ</b>が話し方の種類。相手によって結果が変わる'],
    tip: '良い選択をすると「尋問」の能力とXPが上がります。',
  },
  cctv: {
    title: '監視カメラの照合', goal: '目撃証言と同じ車を映像から見つけ、手配する。',
    art: `<div class="artVan"><i class="lamp off"></i><div>HLW-0000</div><u></u><u></u></div><p>左端のランプが<b>消えている</b>白いバンを探す</p>`,
    steps: ['映像は自動で流れる。止めたいときは下の<b>時刻バー</b>をドラッグ', '気になる車を<b>クリック</b>すると、右に拡大される', '拡大画面で<b>色・車種・ランプ</b>を確認', '合っていたら「<b>この車両を手配する</b>」を押す'],
    tip: '白いバンは3台います。違う車を選ぶと、どこが違うか教えてくれます。',
  },
  phone: {
    title: '通話記録の照合', goal: '盗聴内容の条件にすべて当てはまる通話を、1本だけ特定する。',
    art: `<div class="artChips"><span>発信: 自宅</span><span>着信: ゲームセンター</span><span>1分未満</span></div>`,
    steps: ['左のメモで、<b>下線の3つの条件</b>を読む', '右の表の行に<b>マウスを乗せる</b>と、条件に合うかが ○ × で出る', '3つとも ○ の行を<b>クリック</b>して確定'],
    tip: '電話帳の番号も見てください。555-0147 がゲームセンターです。',
  },
  terminal: {
    title: '端末のハッキング', goal: 'パスワードを推理して侵入し、犯人の依頼主を逆探知する。',
    art: `<div class="artTerm">&gt; DIR<br>README.TXT<br>NOTE.TXT<br>&gt; <b>_</b></div>`,
    steps: ['左のファイルを<b>クリック</b>すると中身が読める', 'NOTE.TXT と SCORES.DAT から<b>パスワードを推理</b>', '🔒のファイルを押して<b>パスワードを入力</b>', '開いたログを読んだら <b>📡 逆探知</b> を押す'],
    tip: '画面下の「次にやること」に、毎回何をすればいいか出ます。',
  },
  tail: {
    title: '車の尾行', goal: '黒い車に気づかれず、行き先まで追いかける。',
    art: `<div class="artBand"><span class="bad">近すぎ<br>0–15m</span><span class="good">ちょうど良い<br>15–62m</span><span class="bad">遠すぎ<br>62m〜</span></div>`,
    steps: ['[W] アクセル、[S] ブレーキ、[A][D] ハンドル', '画面上の<b>黄色い印</b>が黒い車の位置', '<b>15m〜62m</b> の距離を保つ', '画面上部のゲージが満タンになると失敗'],
    tip: '少し離れて走るのが安全です。ゲージは適正距離に戻ると減ります。',
  },
  board: {
    title: '事件ボード', goal: '集めた証拠をつなぎ、事件の全体像を推理する。',
    art: `<div class="artBoard"><span>車両</span><i></i><span>黒幕</span><i></i><span>場所</span></div>`,
    steps: ['質問を読む', '証拠に合う<b>カードをクリック</b>', '正解すると赤い糸がつながり、次の質問へ進む'],
    tip: '迷ったら、質問の下にある「関連する証拠」を見てください。',
  },
  raid: {
    title: '人質救出作戦', goal: '倉庫に突入し、マーシュ博士を救出して南の出口まで連れ出す。',
    art: `<div class="artRoe"><span class="good">投降者は逮捕</span><span class="bad">人質を撃つと失敗</span></div>`,
    steps: ['最初に入口で<b>操作を1つずつ確認</b>する。敵はまだ動かない。[R] 構えると照準が自動で合い、[Space] で撃つ', '黄色い印の博士まで進み、[E] で救出', '博士を連れて、南の出口まで戻る'],
    tip: '[G] 閃光弾で動きを止め、[Q] で投降させ、[E] で手錠をかけると高評価です。',
  },
};
