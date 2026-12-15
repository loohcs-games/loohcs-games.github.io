// ===== 第16段階：難易度を上げる（名声・研究・お金・危険と健康）。勝利までがおよそ2倍 =====
// ---------- 研究：ゲージの目盛りを重く（後半のテーマほど） ----------
const _needB = need;
need = function (f, i) { const n = _needB(f, i), k = 1.7 + Math.min(i, TOPN - 1) * .04; return { a: Math.round(n.a * k / 10) * 10, b: Math.round(n.b * k / 10) * 10 }; };
// 研究の行動は体にこたえる（1回ごとに健康-1）
const _resPrepB = resPrep;
resPrep = function (kind) { const x = _resPrepB(kind); if (x) G.p.health -= 1; return x; };

// ---------- 名声：講義は同じ町で続けるほど名声にならない ----------
function teachFame() {
  const p = G.p, now = G.slot || 0; p.teachLog = (p.teachLog || []).filter(t => now - t.at < 6);
  const n = p.teachLog.filter(t => t.city === p.city).length; p.teachLog.push({ city: p.city, at: now });
  return n === 0 ? 1 : n === 1 && chance(.4) ? 1 : 0;
}
// 論文を出さずにいると、名声は少しずつ忘れられていく（半年以上あくと、毎月1%）
const _finishReviewB = finishReview;
finishReview = function (f, i, ok) { _finishReviewB(f, i, ok); if (ok && G && G.p) G.p.lastPub = G.slot || 0; };

// ---------- お金・危険：入ったお金は3割減、嫌疑の増え方は3割増し ----------
const _traitDeltasB = traitDeltas;
traitDeltas = function () {
  const p = G.p, pv = p._prev;
  if (pv) {
    const dm = p.money - pv.money; if (dm > 0) p.money -= dm * .3;
    const ds = p.susp - pv.susp; if (ds > 0) p.susp += ds * .3;
  }
  _traitDeltasB();
};
ITEMS.forEach(it => { if (!it.relic && !it.priceB) { it.priceB = 1; it.price = Math.round(it.price * 1.4); } });

// ---------- 毎月：暮らしの費用・名声の風化・病 ----------
const _monthTickB = monthTick;
monthTick = function () {
  _monthTickB.apply(this, arguments);
  if (!G || G.over) return; const p = G.p, now = G.slot || 0;
  // 暮らしの費用（食べ物・ろうそく・紙とインク）
  const live = 4 + Math.floor(p.fame / 100);
  if (p.money >= live) p.money -= live;
  else { p.money = 0; p.health -= 6; if (!p._poorMsg || now - p._poorMsg > 8) { p._poorMsg = now; Q.push({ title: '貧しい月', text: `暮らしの費用（月${live}フローリン）が払えない。\n食事を切りつめ、ろうそくも買えなかった。\n\n健康 -6\n依頼の手紙の謝礼や、講義・職の給金でお金をつくろう。` }); } }
  // 名声の風化
  if (p.lastPub === undefined) p.lastPub = now;
  if (p.fame > 40 && now - p.lastPub > 26) { const d = Math.max(1, Math.round(p.fame * .01)); p.fame -= d; if (!p._fadeMsg || now - p._fadeMsg > 26) { p._fadeMsg = now; log(`しばらく論文を出していないので、名声が少しずつ忘れられている（毎月 -${d}）。`); toast(`しばらく論文を出していない……\n名声が少しずつ忘れられていく（-${d}）`); } }
  // 疲れがたまると病に倒れる
  if (p.health < 35 && chance(.35)) {
    const dmg = 8 + Math.floor(Math.random() * 8), fee = Math.min(p.money, 6);
    p.health -= dmg; p.money -= fee;
    Q.push({ title: '熱を出して寝込んだ', text: `無理がたたって、高い熱を出した。\n医者を呼び、何日も寝込んだ。\n\n健康 -${dmg}・薬代 ${fee}フローリン\n研究の合間に、住まいの寝台でしっかり休もう（夜に休むとよく回復する）。` });
  }
};
