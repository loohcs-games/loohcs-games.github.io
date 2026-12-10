// ===== 技術のアンロック：データ（data/unlocks.js）を読んで、建物・方針に足す。効果の合計を出す =====
// どの技術で何が使えるようになるかは data/techs.js の unlocks。行動・偉業の動きは src/unlock-actions.js。
var RK = window.RK = window.RK || {};

// アンロックの中身（id も入れて返す）
RK.unlockDef = function (uid) {
  var u = RK.DATA.unlocks && RK.DATA.unlocks[uid];
  if (u && !u.id) u.id = uid;
  return u || null;
};
// そのアンロックを持ってくる技術の id（どの技術にも書かれていなければ null）
var ulTech = null;
RK.unlockTechOf = function (uid) {
  if (!ulTech) {
    ulTech = {};
    RK.DATA.techs.forEach(function (t) { (t.unlocks || []).forEach(function (u) { ulTech[u] = t.id; }); });
  }
  return ulTech[uid] || null;
};
// その技術でアンロックされるもの（中身のリスト）
RK.techUnlocks = function (tid) {
  var t = RK.techDef(tid);
  return ((t && t.unlocks) || []).map(RK.unlockDef).filter(function (u) { return u; });
};
// その国が、そのアンロックを使えるか
RK.hasUnlock = function (s, nid, uid) {
  var t = RK.unlockTechOf(uid);
  return !!(s.nations[nid] && (!t || RK.hasTech(s, nid, t)));
};
// 「必要な技術」の文
RK.unlockNeed = function (uid) { var t = RK.unlockTechOf(uid); return t ? '技術「' + RK.techDef(t).name + '」が必要' : null; };
RK.KIND_NAME = { building: '建物', action: '行動', policy: '国家方針', wonder: '偉業', effect: '効果' };

// ---- 効果（kind:'effect'）の合計。持っている技術が変わるまで覚えておく（セーブには入らない） ----
function ufxOf(s, nid) {
  var st = s.nations[nid];
  if (!st) return {};
  var key = st.techs.length + ':' + st.techs[st.techs.length - 1];
  if (st._ufx && st._ufx.key === key) return st._ufx.fx;
  var fx = { plague: 1 };
  st.techs.forEach(function (tid) {
    RK.techUnlocks(tid).forEach(function (u) {
      if (u.kind !== 'effect' || !u.fx) return;
      Object.keys(u.fx).forEach(function (k) {
        if (k === 'plague') fx.plague *= u.fx[k];
        else if (k === 'deter') fx.deter = Math.max(fx.deter || 0, u.fx[k]);
        else fx[k] = (fx[k] || 0) + u.fx[k];
      });
    });
  });
  Object.defineProperty(st, '_ufx', { value: { key: key, fx: fx }, writable: true, configurable: true, enumerable: false });
  return fx;
}
// 足し算の効果（spread / research / income / intelAll）。deter は いちばん大きい値、plague は かけ算（なければ1）
RK.unlockFx = function (s, nid, key) {
  if (!nid || !s.nations[nid]) return key === 'plague' ? 1 : 0;
  var v = ufxOf(s, nid)[key];
  return v != null ? v : (key === 'plague' ? 1 : 0);
};

// ---- 建物の効果 ----
// その地域の建物の効果の合計（key = cap / income）。レベル × 1レベルあたりの値
RK.bldFx = function (r, key) {
  if (!r.bld) return 0;
  var v = 0;
  RK.DATA.buildings.forEach(function (b) { if (b.fx && b.fx[key] && r.bld[b.id]) v += r.bld[b.id] * b.fx[key]; });
  return v;
};
// 国全体の研究ポイントの増え方（大学など fx.research の建物。建物ごとに researchMax まで）
RK.bldResearch = function (s, nid) {
  var tot = 0;
  RK.DATA.buildings.forEach(function (b) {
    if (!b.fx || !b.fx.research) return;
    var lv = 0;
    RK.ownedRegions(s, nid).forEach(function (id) { lv += RK.bldLevel(s.regions[id], b.id); });
    tot += Math.min(b.researchMax != null ? b.researchMax : 1, lv * b.fx.research);
  });
  return tot;
};
// 軍の薄まりを減らす建物（fx.spread）：建物のある地域の割合 × 値
RK.bldSpread = function (s, regs) {
  var v = 0;
  if (!regs.length) return 0;
  RK.DATA.buildings.forEach(function (b) {
    if (!b.fx || !b.fx.spread) return;
    var k = 0;
    regs.forEach(function (id) { if (RK.bldLevel(s.regions[id], b.id) > 0) k++; });
    v += b.fx.spread * k / regs.length;
  });
  return v;
};

// ---- データの建物・方針を、ゲームの建物（RK.DATA.buildings）と方針（RK.DATA.policies）に足す ----
// （src/actions.js が建物の行動を作る前に読む）
Object.keys(RK.DATA.unlocks || {}).forEach(function (uid) {
  var u = RK.unlockDef(uid), tech = RK.unlockTechOf(uid);
  if (u.kind === 'building' && !RK.DATA.buildings.some(function (b) { return b.id === uid; }))
    RK.DATA.buildings.push({ id: uid, name: u.name, icon: u.icon, max: u.max || 1, price: u.price || 10, desc: u.desc, fx: u.fx || {}, researchMax: u.researchMax, tech: tech });
  if (u.kind === 'policy' && !RK.DATA.policies.some(function (p) { return p.id === uid; }))
    RK.DATA.policies.push({ id: uid, name: u.name, icon: u.icon, desc: u.desc, fx: u.fx || {}, tech: tech });
});
// 建物・方針が使えるか（必要な技術を持っているか）。だめなら理由
RK.techGate = function (s, nid, def) {
  if (!def || !def.tech || RK.hasTech(s, nid, def.tech)) return null;
  return '技術「' + RK.techDef(def.tech).name + '」が必要';
};

// アンロックを手に入れたときの「どこから使うか」の説明
RK.unlockHint = function (u) {
  if (u.kind === 'building') return u.name + 'は、自国の地域をクリックした地域カードから建てられます。';
  if (u.kind === 'policy') return u.name + 'は、右の「国家方針」で選べます。';
  if (u.kind === 'wonder') return u.name + 'は、右の「国庫と軍隊」から。';
  if (u.kind === 'effect') return '';
  return { colonize: '植民は、海の向こうの無主の地域をクリックした地域カードから。', airstrike: '空爆は、攻めたい地域をクリックした地域カードから。',
           spy: '諜報は、右の「外交」の相手の国のところから。', loan: '借金は、右の「国庫と軍隊」から。' }[u.id] || '';
};
