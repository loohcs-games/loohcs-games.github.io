'use strict';
// =====================================================================
//  ミニゲーム：体育祭リレー（連打）／期末テスト（クイズ）
//  ＋ デートの行動選択データ
// =====================================================================

// ---------- 体育祭リレー ----------
// 連打（クリック / Z / スペース / Enter）で走る。能力が高いほど一回の連打で速くなる。
function raceGame(power, rivalBase, nm) {
  if (window.SKIP_MINIGAMES) return Promise.resolve(1 + Math.floor(Math.random() * 4));
  return new Promise(resolve => {
    const c = UI.ctx, GOAL = 370, START = 24;
    const lanes = [150, 172, 194, 216];
    const cols = ['#e8303a', '#3a6ae0', '#f0b020', '#30a060'];
    const names = nm || ['あなた', '2組', '3組', '4組'];
    const rs = lanes.map((y, i) => ({ y, x: START, v: 0, col: cols[i], name: names[i], you: i === 0, sp: i ? rivalBase * (0.9 + Math.random() * 0.22) : 0, fin: 0 }));
    let phase = 'ready', t0 = performance.now(), frame = 0, order = [], taps = 0;
    UI.tap(() => { if (phase === 'run') { rs[0].v = Math.min(rs[0].v + power, 4.2); taps++; Sound.blip(); } });

    function drawRunner(r) {
      const x = r.x | 0, y = r.y, step = r.v > 0.2 ? (Math.floor(r.x / 6) % 2) : 0;
      c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(x - 5, y + 1, 12, 3);
      c.fillStyle = '#3a2a20'; c.fillRect(x - 3 + (step ? 3 : -2), y - 6, 3, 7); c.fillRect(x + 1 + (step ? -3 : 2), y - 6, 3, 7);
      c.fillStyle = r.col; c.fillRect(x - 4, y - 15, 9, 10);
      c.fillStyle = '#fde4d2'; c.fillRect(x - 3, y - 22, 7, 7);
      c.fillStyle = '#2a1a14'; c.fillRect(x - 3, y - 23, 7, 3);
      c.fillStyle = '#fff'; c.fillRect(x - 3, y - 19, 7, 1);
      if (r.you) { c.fillStyle = '#fff7a0'; c.beginPath(); c.moveTo(x, y - 30); c.lineTo(x - 4, y - 36); c.lineTo(x + 5, y - 36); c.fill(); }
    }
    function draw() {
      // 空とスタンド
      c.fillStyle = '#7cbce8'; c.fillRect(0, 0, 400, 60);
      c.fillStyle = '#a8a8b0'; c.fillRect(0, 60, 400, 56);
      for (let i = 0; i < 120; i++) { const x = (i * 37) % 400, y = 64 + ((i * 13) % 48); c.fillStyle = ['#e84a4a', '#3a6ae8', '#f0f0f0', '#f0c030'][i % 4]; c.fillRect(x, y + (frame / 8 + i) % 3, 3, 4); }
      c.fillStyle = '#5aa83c'; c.fillRect(0, 116, 400, 18);
      c.fillStyle = '#c86a3c'; c.fillRect(0, 134, 400, 102);
      c.fillStyle = 'rgba(255,255,255,.85)'; lanes.forEach(y => c.fillRect(0, y + 4, 400, 1));
      c.fillRect(START, 134, 2, 102);
      for (let y = 134; y < 236; y += 6) { c.fillStyle = (y / 6) % 2 ? '#fff' : '#222'; c.fillRect(GOAL + 4, y, 4, 6); }
      rs.forEach(drawRunner);
      // 文字
      c.font = '14px DotGothic16, sans-serif'; c.textAlign = 'center';
      const txt = (s, x, y, col = '#fff') => { c.fillStyle = '#20102a'; c.fillText(s, x + 1, y + 1); c.fillText(s, x - 1, y); c.fillStyle = col; c.fillText(s, x, y); };
      if (phase === 'ready') { const n = 3 - Math.floor((performance.now() - t0) / 700); txt(n > 0 ? String(n) : 'スタート！', 200, 34, '#fff7a0'); txt('クリック / Z キー連打で走れ！', 200, 52); }
      if (phase === 'run') { txt('連打！ 連打！', 200, 34, '#fff7a0'); const pw = Math.min(1, rs[0].v / 4.2); c.fillStyle = '#20102a'; c.fillRect(140, 42, 120, 8); c.fillStyle = pw > .7 ? '#ff5050' : '#f8d040'; c.fillRect(141, 43, 118 * pw, 6); }
      if (phase === 'end') { const p = order.indexOf(rs[0]) + 1; txt(`ゴール！ ${p}位`, 200, 38, p === 1 ? '#ffe060' : '#fff'); }
    }
    function loop() {
      frame++;
      const now = performance.now();
      if (phase === 'ready' && now - t0 > 2800) { phase = 'run'; t0 = now; }
      if (phase === 'run') {
        rs.forEach(r => {
          if (r.fin) return;
          if (r.you) { r.v *= 0.955; r.x += r.v; }
          else { r.v = r.sp * (0.92 + Math.sin(frame / 20 + r.y) * 0.08); r.x += r.v; }
          if (r.x >= GOAL) { r.x = GOAL; r.fin = frame; order.push(r); }
        });
        if (rs[0].fin || now - t0 > 15000) { rs.filter(r => !r.fin).sort((a, b) => b.x - a.x).forEach(r => order.push(r)); phase = 'end'; t0 = now; }
      }
      draw();
      if (phase === 'end' && now - t0 > 1600) { UI.tap(null); UI.render(); resolve(order.indexOf(rs[0]) + 1); return; }
      requestAnimationFrame(loop);
    }
    UI.hideMsg(); UI.hide();
    requestAnimationFrame(loop);
  });
}

// ---------- 期末テスト（クイズ） ----------
// [問題, 正解, 不正解×3]
const QUIZ = {
  bun: [
    ['「吾輩は猫である」の作者は？', '夏目漱石', '森鴎外', '芥川龍之介', '太宰治'],
    ['「枕草子」の作者は？', '清少納言', '紫式部', '和泉式部', '小野小町'],
    ['江戸幕府を開いたのは？', '徳川家康', '豊臣秀吉', '織田信長', '足利尊氏'],
    ['「源氏物語」の作者は？', '紫式部', '清少納言', '紀貫之', '松尾芭蕉'],
    ['「古池や 蛙飛びこむ 水の音」を詠んだのは？', '松尾芭蕉', '小林一茶', '与謝蕪村', '正岡子規'],
    ['日本国憲法が施行された年は？', '1947年', '1945年', '1946年', '1951年'],
    ['「五月雨」の読み方は？', 'さみだれ', 'さつきあめ', 'ごがつあめ', 'さみあめ'],
    ['「一石二鳥」の意味に近いのは？', '一度で二つの得', '二度続けて失敗する', '小さな物を大切にする', '好機を逃す'],
    ['「矛盾」という言葉の由来となった国は？', '中国', 'インド', '日本', 'ギリシャ'],
    ['「春眠暁を覚えず」の「暁」の意味は？', '夜明け', '夕暮れ', '真夜中', '昼下がり'],
  ],
  ri: [
    ['水の化学式は？', 'H2O', 'CO2', 'O2', 'NaCl'],
    ['光の三原色に「含まれない」のは？', '黄', '赤', '緑', '青'],
    ['半径2の円の面積は？', '4π', '2π', '8π', '16π'],
    ['1気圧で水が沸騰する温度は？', '100℃', '90℃', '80℃', '120℃'],
    ['2の10乗は？', '1024', '512', '2048', '1000'],
    ['太陽系で一番大きい惑星は？', '木星', '土星', '地球', '海王星'],
    ['植物が光合成で取り入れる気体は？', '二酸化炭素', '酸素', '窒素', '水素'],
    ['直角をはさむ2辺が3と4の直角三角形。斜辺は？', '5', '6', '7', '4.5'],
    ['音が伝わらないのはどこ？', '真空中', '水中', '空気中', '鉄の中'],
    ['17×3は？', '51', '47', '53', '61'],
  ],
  trivia: [
    ['タコの心臓の数は？', '3つ', '1つ', '2つ', '8つ'],
    ['パンダの主食として知られるのは？', '笹', '魚', 'はちみつ', 'どんぐり'],
    ['日本で一番高い山は？', '富士山', '北岳', '槍ヶ岳', '浅間山'],
    ['トランプのカードは、ジョーカーを除いて何枚？', '52枚', '48枚', '54枚', '50枚'],
    ['日本で、虹は一般に何色と言われる？', '7色', '5色', '6色', '8色'],
    ['オリンピックの五輪の色に「含まれない」のは？', '紫', '青', '黄', '緑'],
    ['1年が366日ある年を何という？', 'うるう年', 'ほし年', 'まる年', 'あまり年'],
    ['世界で一番面積の大きい国は？', 'ロシア', 'カナダ', '中国', 'アメリカ'],
    ['クジラは何類？', '哺乳類', '魚類', '両生類', '爬虫類'],
    ['一円玉の重さは？', '1g', '2g', '0.5g', '3g'],
  ],
};
const SUBJECT = { bun: '文系', ri: '理系', trivia: '雑学' };

// ---------- デートでの行動 ----------
// tag: romantic / thrill / scary / quiet / active / food / cute / shopping / culture / quirky
const ACTIVITIES = {
  park: [['ボートに乗る', 'romantic', '池にボートを浮かべて、ゆっくりオールをこいだ。'], ['バドミントンをする', 'active', '芝生の上で、汗だくになって羽根を打ち合った。'], ['ベンチで買い食い', 'food', '売店のホットドッグを、並んでほおばった。']],
  amusement: [['観覧車に乗る', 'romantic', 'ゴンドラが、ゆっくりと夕焼け空に昇っていく。…二人きりだ。'], ['ジェットコースター', 'thrill', '急降下！ 悲鳴と笑い声が、空に吸いこまれていった。'], ['お化け屋敷', 'scary', '真っ暗な通路。どこからか、うめき声が聞こえる…。']],
  cinema: [['恋愛映画を観る', 'romantic', 'スクリーンの中で、二人が静かに手を取り合った。'], ['アクション映画を観る', 'thrill', '爆発！ カーチェイス！ 手に汗にぎる二時間だった。'], ['ホラー映画を観る', 'scary', '暗い館。軋む扉。…背後に、何かいる。']],
  aquarium: [['イルカショー', 'active', 'イルカが大ジャンプ！ 水しぶきが客席まで飛んできた。'], ['ペンギンを眺める', 'cute', 'よちよち歩くペンギンたちを、二人でずっと眺めていた。'], ['クラゲの水槽', 'quiet', '青い光の中を、クラゲがふわふわと漂っている。']],
  museum: [['名画をじっくり見る', 'culture', '一枚の絵の前で、時間を忘れて立ち止まった。'], ['不思議な現代アート', 'quirky', '…これは、何だろう？ 二人で首をかしげた。'], ['併設のカフェで休む', 'food', 'ケーキと紅茶で、ひと休みした。']],
  town: [['ウィンドウショッピング', 'shopping', 'おしゃれな店を、端から順にのぞいて回った。'], ['ゲームセンター', 'active', 'エアホッケーで真剣勝負！'], ['クレープを食べる', 'food', '甘いクレープを、交換して食べ比べた。']],
  shrine: [['おみくじを引く', 'quirky', '二人そろって、おみくじを開いた。'], ['静かにお参り', 'quiet', '並んで手を合わせた。…何をお願いしたんだろう。'], ['屋台をめぐる', 'food', 'たこ焼きに、りんご飴。屋台をはしごした。']],
  beach: [['思いきり泳ぐ', 'active', '波に飛びこんで、思いきり泳いだ！'], ['波打ち際を散歩', 'romantic', '夕暮れの浜辺を、並んで歩いた。'], ['かき氷を食べる', 'food', '頭がキーンとなって、二人で笑った。']],
};
const TASTE = {
  yuzuki: { like: ['romantic', 'quiet'], dislike: ['scary'] },
  chinatsu: { like: ['thrill', 'active', 'food'], dislike: ['quiet'] },
  mio: { like: ['quiet', 'culture'], dislike: ['active', 'thrill'] },
  reika: { like: ['culture', 'shopping', 'romantic'], dislike: ['active'] },
  hiyori: { like: ['quirky', 'cute', 'scary'], dislike: ['shopping'] },
  rin: { like: ['cute', 'quiet'], dislike: ['scary'] },
  koharu: { like: ['food', 'cute'], dislike: ['thrill'] },
  airi: { like: ['thrill', 'shopping', 'active'], dislike: ['quiet'] },
};
// 怖いのが苦手な子は、しがみついてくる（ちょっとだけ嬉しいハプニング）
const CLING = '…暗闇の中で、{name}がぎゅっと腕にしがみついてきた。';
