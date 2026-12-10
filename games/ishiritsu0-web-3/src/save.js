// ===== セーブ（ブラウザの localStorage） =====
var RK = window.RK = window.RK || {};
// セーブの名前。ゲームサイトではほかの人のゲームと localStorage を共有するので、頭に「moshimo-sekaishi-」をつける
RK.SAVE_KEY = 'moshimo-sekaishi-save-v7';

RK.save = function (s) {
  try { localStorage.setItem(RK.SAVE_KEY, JSON.stringify(s)); return true; }
  catch (e) { return false; }
};
RK.hasSave = function () {
  try { return !!localStorage.getItem(RK.SAVE_KEY); } catch (e) { return false; }
};
RK.load = function () {
  try { var t = localStorage.getItem(RK.SAVE_KEY); return t ? RK.migrate(JSON.parse(t)) : null; }
  catch (e) { return null; }
};
// 古い形のセーブを、いまの形に直す（足りないデータを補う）
RK.migrate = function (s) {
  RK.registerCustom(s.custom || null);                 // 自分で作った国を国の一覧に戻す（なければ消す）
  if (!s.capitals) {                                    // 本拠地のデータがない：いちばん人口の多い地域を本拠地にする
    s.capitals = {};
    RK.DATA.nations.forEach(function (n) {
      if (!RK.alive(s, n.id)) { var c = RK.dataCapital(n.id); if (c) s.capitals[n.id] = c; }
      else RK.relocateCapital(s, n.id);
    });
  }
  s.settings = s.settings || { summary: true };
  if (!s.settings.speed) s.settings.speed = 'normal';
  if (!s.settings.dynasty) s.settings.dynasty = 'auto';
  RK.DATA.regions.forEach(function (r) {               // いつから治めているか（ない古いセーブは、開始年からにする）
    if (s.regions[r.id] && s.regions[r.id].since == null) s.regions[r.id].since = RK.DATA.config.startYear - 200;
  });
  RK.DATA.nations.forEach(function (n) {
    var st = s.nations[n.id];
    if (!st) { s.nations[n.id] = RK.freshNation(n); return; }
    if (!st.policies) st.policies = [];
    if (!st.progress) st.progress = {};
    if (st.rep == null) st.rep = RK.DATA.config.repStart;
  });
  s.pending = s.pending || []; s.events = s.events || {}; s.diplo = s.diplo || {};
  if (!s.chron) {                                       // 年代記のない古いセーブ：ここから記録する
    s.chron = [];
    RK.chron(s, 'start', RK.fmtYear(s.year) + 'から記録を始めた（それより前の年代記はない）', s.year);
  }
  if (!s.change) { s.change = RK.changeScore(s); s.changeHist = [[s.year, s.change.total]]; }
  if (!s.dyn) RK.dynCatchUp(s);
  RK.initDev(s);                                        // 開発度がない古いセーブ：持ち主の技術から決める                         // 国名の変化がない古いセーブ：いまの年までの国名に合わせる
  return s;
};
RK.clearSave = function () {
  try { localStorage.removeItem(RK.SAVE_KEY); } catch (e) {}
};
