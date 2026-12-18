// RAPSTAR — 韻（母音）を調べる道具
//   vowels('ねいろ')        → ['e','e','o']   （「えい」は「えー」、「おう」は「おー」と同じにする）
//   endVowels(歌詞の1行)    → 行の終わりのかなの母音
//   toKana(聞き取った文)    → 漢字をだいたいの読みにしてかなにする（よく使う言葉だけ）
//   lastWordVowels(文)      → 文の最後の言葉の母音（最大3つ）
(function (root) {
  'use strict';
  const V = {};
  const ROWS = {
    a: 'あかさたなはまやらわがざだばぱぁゃゎ',
    i: 'いきしちにひみりぎじぢびぴぃ',
    u: 'うくすつぬふむゆるぐずづぶぷぅゅゔ',
    e: 'えけせてねへめれげぜでべぺぇ',
    o: 'おこそとのほもよろをごぞどぼぽぉょ',
  };
  for (const v in ROWS) for (const ch of ROWS[v]) V[ch] = v;
  const SMALL = 'ゃゅょぁぃぅぇぉゎ';

  const kataToHira = (s) => s.replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
  const isKana = (c) => /[ぁ-ゖァ-ヶー]/.test(c);

  function vowels(text) {
    const s = kataToHira(text);
    const out = [];
    for (let i = 0; i < s.length; i++) {
      const c = s[i];
      if (c === 'ん') { out.push('n'); continue; }
      if (c === 'っ') continue;
      if (c === 'ー') { if (out.length) out.push(out[out.length - 1]); continue; }
      if (SMALL.includes(c)) {
        if (out.length && V[s[i - 1]]) out[out.length - 1] = V[c];
        else out.push(V[c]);
        continue;
      }
      const v = V[c];
      if (!v) {
        if (/[aiueo]/i.test(c)) out.push(c.toLowerCase());   // YO / yeah など
        continue;
      }
      const prev = out[out.length - 1];
      if (c === 'う' && prev === 'o') { out.push('o'); continue; }   // こう → こー
      if (c === 'い' && prev === 'e') { out.push('e'); continue; }   // せい → せー
      out.push(v);
    }
    return out;
  }

  // 行の終わりにつながっている「かな」だけを見る（歌詞は行の終わりをかなで書く約束）
  function endVowels(line) {
    const s = line.replace(/[\s、。！？!?…・]/g, '');
    let i = s.length;
    while (i > 0 && isKana(s[i - 1])) i--;
    return vowels(s.slice(i));
  }

  // うしろから何個の母音がそろっているか
  function rhymeLen(a, b) {
    let n = 0;
    while (n < a.length && n < b.length && a[a.length - 1 - n] === b[b.length - 1 - n]) n++;
    return n;
  }

  // かなの数（拍の数）。読み上げの速さを決めるのに使う
  function morae(text) {
    let n = 0;
    for (const c of text) {
      if (SMALL.includes(kataToHira(c))) continue;
      if (isKana(c)) n += 1;
      else if (/[一-鿿]/.test(c)) n += 2;
      else if (/[0-9０-９]/.test(c)) n += 2;
      else if (/[a-zA-Z]/.test(c)) n += 0.6;
    }
    return n;
  }

  // ---- 聞き取った文をかなにする（だいたいでよい） ----
  const WORDS = ('言葉ことば 今日きょう 明日あした 昨日きのう 一人ひとり 二人ふたり 大人おとな 本気ほんき 最高さいこう 最強さいきょう ' +
    '最後さいご 時間じかん 世界せかい 未来みらい 自分じぶん 勝負しょうぶ 人生じんせい 仲間なかま 友達ともだち 気持きもち 意味いみ ' +
    '本当ほんとう 一番いちばん 全部ぜんぶ 毎日まいにち 絶対ぜったい 運命うんめい 夢中むちゅう 正解せいかい 音楽おんがく 上手じょうず ' +
    '下手へた 大丈夫だいじょうぶ 今夜こんや 日本にほん 東京とうきょう 相手あいて 実力じつりょく 心臓しんぞう 情熱じょうねつ 頂点ちょうてん ' +
    '挑戦ちょうせん 限界げんかい 革命かくめい 覚醒かくせい 完全かんぜん 勝利しょうり 魂たましい 景色けしき 地元じもと 舞台ぶたい ' +
    '最初さいしょ 普通ふつう 簡単かんたん 本番ほんばん 小節しょうせつ 韻いん 俺おれ 僕ぼく 君きみ 私わたし 何なに 誰だれ').split(' ');
  const KANJI = ('一いち 二に 三さん 四よん 五ご 六ろく 七なな 八はち 九きゅう 十じゅう 百ひゃく 千せん 万まん 年ねん 月つき 日ひ ' +
    '時じ 分ぶん 今いま 前まえ 後あと 上うえ 下した 中なか 外そと 人ひと 子こ 心こころ 気き 手て 目め 耳みみ 口くち 声こえ ' +
    '音おと 歌うた 言い 話はなし 文ぶん 字じ 書か 読よ 聞き 見み 行い 来く 帰かえ 出で 入はい 立た 走はし 飛と 止と ' +
    '動うご 生い 勝か 負ま 強つよ 弱よわ 高たか 長なが 新あたら 早はや 速はや 遅おそ 多おお 少すこ 良よ 悪わる 好す ' +
    '楽たの 苦くる 笑わら 泣な 愛あい 夢ゆめ 空そら 海うみ 山やま 川かわ 風かぜ 雨あめ 火ひ 水みず 光ひかり 闇やみ ' +
    '夜よる 朝あさ 星ほし 花はな 木き 道みち 街まち 町まち 国くに 家いえ 友とも 敵てき 王おう 神かみ 力ちから 技わざ ' +
    '番ばん 全ぜん 回かい 度ど 次つぎ 毎まい 意い 味み 方ほう 答こた 違ちが 同おな 変か 返かえ 決き 戦たたか 場ば ' +
    '熱あつ 燃も 炎ほのお 頭あたま 命いのち 運うん 波なみ 流なが 響ひび 叫さけ 打う 届とど 伝つた 信しん 感かん ' +
    '思おも 知し 覚おぼ 忘わす 待ま 始はじ 終お 続つづ 切き 開ひら 名な 天てん 地ち 金きん 銀ぎん 赤あか 青あお ' +
    '白しろ 黒くろ 色いろ 形かたち 本ほん 真しん 実じつ 最さい 高こう 点てん 線せん 自じ 由ゆう 世せ 界かい 未み ' +
    '来らい 気げ 元げん 本もと 体からだ 物もの 事こと 者もの 的てき 様さま 君きみ 俺おれ 僕ぼく').split(' ');
  const dict = new Map();
  for (const w of WORDS.concat(KANJI)) {
    const m = w.match(/^([^ぁ-ゖ]+)([ぁ-ゖ]+)$/);
    if (m && !dict.has(m[1])) dict.set(m[1], m[2]);
  }
  const keys = [...dict.keys()].sort((a, b) => b.length - a.length);

  function toKana(text) {
    let out = '';
    let i = 0;
    while (i < text.length) {
      let hit = null;
      for (const k of keys) if (text.startsWith(k, i)) { hit = k; break; }
      if (hit) { out += dict.get(hit); i += hit.length; continue; }
      const c = text[i];
      out += isKana(c) ? kataToHira(c) : (/[a-zA-Z\s]/.test(c) ? c : (/[一-鿿]/.test(c) ? '' : ' '));
      i++;
    }
    return out;
  }

  // 文の最後の言葉の母音（語尾の「よ」「ね」「だぜ」などは外す）
  const TAILS = ['だよね', 'だよ', 'だぜ', 'です', 'じゃん', 'よね', 'よ', 'ね', 'ぜ', 'ぞ'];
  function lastWordVowels(text) {
    const kana = toKana(String(text || '')).trim();
    if (!kana) return [];
    const parts = kana.split(/\s+/).filter(Boolean);
    let word = parts.pop() || '';
    for (const t of TAILS) {
      if (word.length > t.length + 1 && word.endsWith(t)) { word = word.slice(0, -t.length); break; }
    }
    while (vowels(word).length < 2 && parts.length) word = parts.pop() + word;
    return vowels(word).slice(-3);
  }

  // 聞き取った言葉の終わり と 歌詞の出だし の母音の近さ
  function openerScore(heard, start) {
    if (!heard.length || !start.length) return 0;
    const k = Math.min(3, heard.length, start.length);
    const tail = heard.slice(-k);
    let score = 0;
    for (let i = 0; i < k; i++) if (tail[i] === start[i]) score += 1;
    if (heard[heard.length - 1] === start[0]) score += 0.5;     // 最後の母音から入れると気持ちいい
    return score;
  }

  const api = { vowels, endVowels, rhymeLen, morae, toKana, lastWordVowels, openerScore, kataToHira };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Rhyme = api;
})(typeof window !== 'undefined' ? window : globalThis);
