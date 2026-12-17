// ============================================================
// 段階4：二代目（家を継いで続ける）、隠しエンディング、エンディング図鑑
// ============================================================
NA.s4 = (function () {
  const E = NA.engine, fx = NA.fx, C = NA.CONFIG;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ok = msg => ({ ok: true, msg });
  const ng = msg => ({ ok: false, msg });

  // 隠しエンディング（条件を満たすと、ふつうのエンディングより優先される）
  const HIDDEN = {
    mayor: { title: '灯浦市長', hint: '町に請われて、町を背負う', text: '屋台から始めた商売人が、市長になった。就任式の朝、あなたは最初の屋台があった角に立ち寄り、のれんをくぐる若い店主に頭を下げた。' },
    dynasty: { title: '三代の礎', hint: '三代目まで家を継ぐ', text: '祖父の屋台、父の会社、そして自分のグループ。灯浦の人々は、あなたの家の名を「ひとつの物語」として語り継ぐ。' },
    saint: { title: '無一文の聖人', hint: 'すべてを人に与えて終える', text: '最期の日、通帳の残高はほとんどなかった。けれど葬儀の列は、駅前から市役所まで途切れなかった。' },
    stall: { title: '屋台に還る', hint: '大きくなっても、始まりの店に通い続ける', text: '何百億の会社になっても、最初の屋台だけは閉めなかった。最後の夜も、あなたはそこで湯気の向こうに立っていた。' },
    island: { title: '島の王', hint: '南の海で、満ち足りて', text: '桟橋の先で、夕日が海に沈む。この島には、あなたの名前と、あなたが愛した人たちの笑い声が残った。' },
    phoenix: { title: '不死鳥', hint: '二度倒れて、なお', text: '二度すべてを失い、二度とも灰の中から立ち上がった。「あの人に不可能はない」——その言葉は、いまや灯浦のことわざだ。' },
    chain: { title: '恩送りの連鎖', hint: '育てた子らが、また誰かを育てる', text: 'あなたが奨学金を出した子どもたちが、いまは誰かの奨学金を出している。あなたの名前を知らない子にまで、恩は送られていく。' },
  };
  for (const [k, v] of Object.entries(HIDDEN)) NA.ENDINGS[k] = { ...v, hidden: true };

  function base(s) { return s.genBase || { donations: 0, local: 0, V0: 0, turn: 0, bankrupt: 0, scholars: 0 }; }

  function hiddenEnding(s, e) {
    const b = base(s);
    const pa = E.personalAssets(s);
    if (s.flags.mayor) return 'mayor';
    if ((s.generation || 1) >= 3 && e.total >= 900) return 'dynasty';
    if (s.donations.total - b.donations >= 3e9 && pa.total < 3e7) return 'saint';
    const first = s.businesses.find(x => x.sites.some(st => st.small));
    if (first && first.sites.length <= 3 && e.companyValue >= 3e10 && (s.flags.stallVisits || 0) >= 60 && s.turn - (s.flags.stallLast || -99) <= 3) return 'stall';
    if (s.personal.villas.includes('island') && e.avgHappy >= 62) return 'island';
    if (s.bankruptcies.length - b.bankrupt >= 2 && e.companyValue >= 1e10) return 'phoenix';
    const arrived = s.scholars.filter(x => x.arrived && x.turn >= b.turn).length;
    if (arrived >= 3 && s.foundation && s.foundation.theme === 'edu' && s.turn - s.foundation.turn >= 120) return 'chain';
    return null;
  }

  // ---------------- 二代目 ----------------
  function heirOf(s) {
    const f = s.family; if (!f || !f.heirId || !NA.s3) return null;
    const c = NA.s3.childById(s, f.heirId);
    return c && !c.gone && c.age >= 18 ? c : null;
  }

  function succeed(s) {
    const heir = heirOf(s); if (!heir) return ng('後継者がいません');
    const e = s.ending || E.computeLegacy(s);
    const prev = s.player;
    const gen = s.generation || 1;
    s.dynasty = s.dynasty || [];
    s.dynasty.push({ gen, name: `${prev.sei} ${prev.mei}`, ending: e.id, total: e.total, age: e.age, reason: e.reason, from: s.genStart ? s.genStart.year : C.START_YEAR, to: s.year, value: e.companyValue });
    for (const h of s.honors) if (h.gen == null) h.gen = gen;

    // 相続：個人資産＋会社の価値の半分（事業承継の特例）に相続税
    const P = s.personal;
    const V = Math.max(0, E.companyValue(s));
    const pa = E.personalAssets(s);
    const estate = pa.total + V * 0.5;
    const tax = Math.max(0, estate - C.INHERITANCE_FREE) * C.INHERITANCE_RATE;
    for (const m of s.clubs || []) { const c = NA.s3.clubDef(m.id); if (c) P.cash += c.fee * c.asset; }
    s.clubs = [];
    P.cash -= tax;
    let fromCompany = 0;
    if (P.cash < 0) { fromCompany = -P.cash; s.company.cash -= fromCompany; P.cash = 0; }
    P.cash += heir.wealth || 0;
    const sibs = s.family.children.filter(c => !c.gone && c.id !== heir.id && c.age >= 18);
    let claimed = 0;
    for (const sb of sibs) {
      if (sb.bond < 60) { const share = Math.max(0, P.cash) * 0.15; P.cash -= share; claimed += share; }
    }

    // 部下：先代についてきた人の忠誠は少し下がる。後継者本人は部下の列から抜ける
    s.staff = s.staff.filter(p => p.child !== heir.id);
    for (const p of s.staff) p.loyalty = clamp(p.loyalty - 12, 0, 100);
    for (const c of s.contacts || []) c.favor = clamp(c.favor * 0.6 + 10, 0, 100);

    // 新しい主人公
    const st = heir.stats;
    const stats = { business: st.business, charm: st.charm, negotiation: st.negotiation, eye: st.eye, vitality: Math.max(35, st.vitality) };
    for (const k in stats) stats[k] = Math.round(clamp(stats[k] + 8, 10, 90));
    s.player = { sei: prev.sei, mei: heir.mei, age: heir.age, stats, health: 100, happy: 55, stress: 22, talent: 'business', female: heir.female, face: heir.face };
    s.generation = gen + 1;
    const siblings = s.family.children.filter(c => !c.gone && c.id !== heir.id).map(c => ({ mei: c.mei, bond: c.bond, trait: c.trait }));
    s.family = { partner: null, spouse: null, children: [], heirId: null, wantKids: true, nextChildId: 1, divorces: 0, lowBond: 0, siblings, parent: { name: `${prev.sei} ${prev.mei}`, alive: e.reason === 'retire' } };
    s.legacy = { people: 0, happySum: 0, happyN: 0 };
    s.genBase = { donations: s.donations.total, local: s.donations.local, V0: V, turn: s.turn, bankrupt: s.bankruptcies.length, gifted: s.giftedArt || 0 };
    s.genStart = { year: s.year, turn: s.turn };
    s.giftsTotal = 0;
    s.flags.mayor = false;
    s.ended = false; s.ending = null; s.endReason = null; s.pending = []; s.crisis = false; s.warning = null; s.needRestart = false;
    s.monthly = { inspectUsed: 0, inspected: [], learned: false, party: false, vacation: false, opened: 0, actedBiz: {} };
    fx.chron(s, `${s.generation}代目・${prev.sei} ${heir.mei}、${Math.floor(heir.age)}歳で社長に就任した`, true);
    E.queueEvent(s, 'succession', { prev: `${prev.sei} ${prev.mei}`, tax, fromCompany, claimed, prevEnding: e.id, retired: e.reason === 'retire' });
    return ok(`${s.generation}代目として、${prev.sei} ${heir.mei}の物語が始まる`);
  }

  // 引退した先代が、ときどき口を出してくる
  function month(s) {
    const pr = s.family && s.family.parent;
    if (pr && pr.alive && Math.random() < 0.006) { pr.alive = false; E.queueEvent(s, 'parent_passed', { name: pr.name }); }
  }

  // ---------------- エンディング図鑑（端末に保存） ----------------
  const KEY = 'nariagari_v1_endings';
  function seen() { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { return []; } }
  function markSeen(id) { try { const a = seen(); if (!a.includes(id)) { a.push(id); localStorage.setItem(KEY, JSON.stringify(a)); } } catch (e) { /* 保存できない環境 */ } }

  E.actions.succeed = succeed;
  return { HIDDEN, hiddenEnding, heirOf, succeed, month, seen, markSeen, base };
})();
