// ============================================================
// 段階3の計算：家族・後継者、コレクションとオークション、財団、社交クラブ、名誉
// ============================================================
NA.s3 = (function () {
  const E = NA.engine, fx = NA.fx, F = NA.FAMILY, CO = NA.COLLECT, FD = NA.FOUNDATION, ST = NA.STAFF;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rnd = () => Math.random();
  const chance = p => rnd() < p;
  const pick = a => a[Math.floor(rnd() * a.length)];
  const round = (n, u) => Math.round(n / u) * u;
  const R = { rnd, pick };
  const fmt = E.fmt;
  const ok = msg => ({ ok: true, msg });
  const ng = msg => ({ ok: false, msg });
  const STATS = ['business', 'charm', 'negotiation', 'eye', 'vitality'];

  function ensure(s) {
    s.family = s.family || { partner: null, spouse: null, children: [], heirId: null, wantKids: true, nextChildId: 1, divorces: 0, lowBond: 0 };
    s.collection = s.collection || [];
    s.auction = s.auction || { turn: -99, lots: [] };
    s.collectIdx = s.collectIdx || Object.fromEntries(Object.keys(CO.CATS).map(k => [k, 1]));
    s.nextItemId = s.nextItemId || 1;
    if (s.foundation === undefined) s.foundation = null;
    s.clubs = s.clubs || [];
    s.giftsTotal = s.giftsTotal || 0;
    if (s.turn - s.auction.turn >= CO.REFRESH || !s.auction.lots.length) refreshAuction(s);
    return s;
  }

  // ---------------- 家族 ----------------
  const fam = s => s.family;
  function newPerson(female, age) {
    return { name: `${pick(ST.SEI)} ${pick(female ? ST.MEI_F : ST.MEI_M)}`, female, age, face: Math.floor(rnd() * 1e6), trait: pick(Object.keys(F.SPOUSE_TRAITS)) };
  }
  function meetPartner(s, who) {
    const f = fam(s); if (f.spouse || f.partner) return null;
    const p = newPerson(chance(0.5), clamp(s.player.age + Math.round((rnd() - 0.5) * 8), 22, 70));
    if (who) p.name = who;
    p.affection = 30 + Math.round(rnd() * 10);
    f.partner = p;
    s._news.push(`${p.name}と付き合いはじめた（家族の画面）。`);
    return p;
  }
  function familyTimeBonus(s) { return (s.monthly.familyTime ? 14 : 0) + (s.monthly.vacation ? 12 : 0) + (s.personal.villas.length ? 4 : 0); }
  function overwork(s) { const cap = NA.CONFIG.STRESS_CAPACITY_BASE + s.player.stats.vitality / 20; return Math.max(0, E.workload(s) - cap); }

  function monthFamily(s) {
    const f = fam(s); const pl = s.player; const home = E.homeById(s.personal.homeId);
    const time = familyTimeBonus(s); const ow = overwork(s);
    // 交際中
    if (f.partner) {
      const p = f.partner; p.age += 1 / 12;
      p.affection = clamp(p.affection - 1.2 - ow * 1.5 + (s.monthly.familyTime ? 4 : 0), 0, 100);
      if (p.affection <= 5) { s._news.push(`${p.name}から「もう会えない」と連絡があった。`); fx.happy(s, -6); f.partner = null; }
    }
    // 配偶者
    if (f.spouse) {
      const sp = f.spouse; sp.age += 1 / 12;
      let target = 46 + home.happy / 2 + (home.family || 0) / 2 + time - ow * 7 - (pl.stress > 70 ? 8 : 0);
      if (F.SPOUSE_TRAITS[sp.trait].dreamer) target += (E.homeGrade(s) - 3) * 5;
      sp.bond = clamp(sp.bond + (target - sp.bond) * 0.07, 0, 100);
      if (F.SPOUSE_TRAITS[sp.trait].elite) fx.rep(s, 'elite', F.SPOUSE_TRAITS[sp.trait].elite);
      f.lowBond = sp.bond < 18 ? (f.lowBond || 0) + 1 : 0;
      if (f.lowBond >= 6) { f.lowBond = 0; E.queueEvent(s, 'divorce_crisis', {}); }
      // 子ども
      if (f.wantKids && sp.age < 45 && pl.age < 60 && f.children.length < F.MAX_CHILDREN && chance(F.BIRTH_CHANCE * (sp.bond >= 40 ? 1 : 0.4))) {
        const c = newChild(s); E.queueEvent(s, 'child_born', { cid: c.id });
      }
    }
    // 子どもたち
    const rich = E.personalAssets(s).total;
    for (const c of f.children) {
      if (c.gone) continue;
      const prevAge = Math.floor(c.age);
      c.age += 1 / 12;
      const edu = F.EDU[c.edu] || F.EDU.public;
      let target = 50 + (home.family || 0) / 2 + time - ow * 6 - (c.age > 13 && c.age < 18 ? 6 : 0) - (edu.bondPenalty && !s.monthly.familyTime ? 8 : 0) + (f.spouse ? f.spouse.bond / 10 - 5 : -4);
      c.bond = clamp(c.bond + (target - c.bond) * 0.06, 0, 100);
      if (c.age < 22) {
        for (const k of STATS) c.stats[k] = clamp(c.stats[k] + edu.grow * (0.6 + rnd()) * (1 - c.stats[k] / 110) * (k === 'charm' && c.bond > 60 ? 1.5 : 1), 0, 100);
      } else if (!c.staffId && c.path === 'outside') {
        for (const k of ['business', 'negotiation']) c.stats[k] = clamp(c.stats[k] + 0.06 * (1 - c.stats[k] / 110), 0, 100);
      }
      const age = Math.floor(c.age);
      if (age !== prevAge) {
        if (age === 15) { c.trait = decideTrait(s, c, rich); E.queueEvent(s, 'child_teen', { cid: c.id }); }
        if (age === 18) E.queueEvent(s, 'child_path', { cid: c.id });
        if (age === 22) E.queueEvent(s, 'child_join', { cid: c.id });
      }
      // 道楽：仕送りが多く心が離れていると、道楽者になっていく
      if (c.age >= 18 && c.trait !== 'prodigal' && (c.wealth || 0) > 3e8 && c.bond < 35 && chance(0.01)) { c.trait = 'prodigal'; s._news.push(`${c.mei}の夜遊びが派手になってきたらしい。`); }
    }
  }
  function newChild(s) {
    const f = fam(s); const female = chance(0.5); const pl = s.player;
    const stats = {}; for (const k of STATS) stats[k] = Math.round(clamp(pl.stats[k] / 4 + 4 + rnd() * 14, 3, 40));
    const c = { id: f.nextChildId++, mei: pick(female ? ST.MEI_F : ST.MEI_M), female, age: 0, born: s.turn, stats, bond: 70, edu: 'public', trait: null, path: null, face: Math.floor(rnd() * 1e6), wealth: 0, staffId: null, gone: false };
    f.children.push(c);
    fx.chron(s, `家族に新しい命が加わった。名前は「${c.mei}」`, true);
    return c;
  }
  function decideTrait(s, c, rich) {
    const w = {
      steady: 3,
      ambitious: c.stats.business > 35 ? 3 : 1,
      kind: c.bond > 65 ? 2 : 1,
      artist: c.stats.eye > 35 ? 2.5 : 1,
      prodigal: (rich > 1e9 ? 1.5 : 0.2) + (c.bond < 40 ? 2.5 : 0) + ((c.wealth || 0) > 1e8 ? 2 : 0),
    };
    const tot = Object.values(w).reduce((a, x) => a + x, 0); let v = rnd() * tot;
    for (const [k, x] of Object.entries(w)) { v -= x; if (v <= 0) return k; }
    return 'steady';
  }
  const childName = (s, c) => `${s.player.sei} ${c.mei}`;
  function childById(s, id) { return fam(s).children.find(c => c.id === id); }
  function heirScore(s, c) {
    if (!c) return 0;
    const st = c.staffId ? s.staff.find(p => p.id === c.staffId) : null;
    const ability = (c.stats.business * 1.4 + c.stats.charm + c.stats.negotiation + c.stats.eye * 0.6) / 4;
    return Math.round(ability + c.bond / 5 + (F.CHILD_TRAITS[c.trait] || { heir: 0 }).heir + (st ? Math.min(20, (s.turn - st.hiredTurn) / 6) : 0));
  }
  function childToStaff(s, c) {
    const st = c.stats;
    const skills = { manage: Math.round(st.business), people: Math.round(st.charm), product: Math.round((st.eye + st.business) / 2), promo: Math.round((st.charm + st.negotiation) / 2), ethics: Math.round(clamp(40 + c.bond / 2 - (c.trait === 'prodigal' ? 25 : 0), 5, 95)) };
    const traitMap = { steady: 'steady', ambitious: 'bold', kind: 'kind', artist: 'steady', prodigal: 'sly' };
    const p = { id: s.nextStaffId++, sei: s.player.sei, mei: c.mei, female: c.female, age: c.age, skills, trait: traitMap[c.trait] || 'steady',
      loyalty: clamp(50 + c.bond / 2, 0, 100), ambition: c.trait === 'ambitious' ? 85 : 45, assigned: null, deleg: { wage: false, price: false, promo: false, trouble: false },
      hiredTurn: s.turn, face: c.face, embezzled: 0, child: c.id };
    p.salary = NA.s2.salaryOf(p);
    s.staff.push(p); c.staffId = p.id; c.path = 'company';
    return p;
  }

  // ---------------- コレクション ----------------
  function itemValue(s, it) {
    const C2 = CO.CATS[it.cat];
    if (it.fake && it.revealed) return Math.round(it.base * 0.02);
    let v = it.base * (s.collectIdx[it.cat] || 1) * (it.trend || 1);
    if (it.cat === 'wine') v *= 1 + Math.min(0.8, (s.turn - it.bought) * 0.004);
    if (it.cat === 'horse') { const h = it.horse; v = it.base * (0.4 + h.speed / 100) * (h.age >= 7 ? 0.3 : h.age >= 5 ? 0.7 : 1) * (1 + h.wins * 0.15); }
    return Math.round(v);
  }
  function collectionValue(s) { return (s.collection || []).reduce((a, it) => a + itemValue(s, it), 0); }
  function clubAssets(s) { return (s.clubs || []).reduce((a, m) => { const c = clubDef(m.id); return a + (c ? c.fee * c.asset : 0); }, 0); }

  function genLot(s, cat, grade) {
    const C2 = CO.CATS[cat];
    const base = round(C2.base[grade] * (0.7 + rnd() * 0.6), 10000);
    const fake = chance(C2.fake);
    const eye = s.player.stats.eye;
    const sigma = 0.4 * (1 - eye / 125);
    const est = round(base * (1 + (rnd() - 0.5) * 2 * sigma), 10000);
    const lot = { id: s.nextItemId++, cat, grade, name: C2.gen(R, grade), base, est: Math.max(10000, est), fake, warn: fake && eye >= 50 && chance(0.25 + (eye - 50) / 70) };
    if (cat === 'horse') lot.horse = { speed: Math.round(clamp(38 + grade * 11 + (rnd() - 0.5) * 24, 20, 99)), age: 2, wins: 0, races: 0 };
    return lot;
  }
  function refreshAuction(s) {
    const pa = Math.max(1e6, E.personalAssets(s).total);
    const top = clamp(Math.floor(Math.log10(pa) - 6.3), 0, 4);
    const cats = Object.keys(CO.CATS);
    s.auction = { turn: s.turn, lots: [] };
    for (let i = 0; i < CO.LOTS; i++) {
      const g = clamp(top - Math.floor(rnd() * 2.2) + (chance(0.12) ? 1 : 0), 0, 4);
      s.auction.lots.push(genLot(s, pick(cats), g));
    }
  }
  function monthCollection(s) {
    const ev = s.economy.value;
    for (const k in CO.CATS) {
      const C2 = CO.CATS[k];
      const n = (rnd() + rnd() + rnd() - 1.5) * 1.15;
      s.collectIdx[k] = clamp(s.collectIdx[k] * Math.exp(C2.drift + ev * C2.drift * 1.5 + C2.vol * n) + (1 - s.collectIdx[k]) * 0.003, 0.35, 6);
    }
    // 競走馬
    const race = CO.RACE_MONTHS.includes(s.month);
    for (const it of s.collection) {
      if (it.cat !== 'horse') continue;
      const h = it.horse;
      if (s.month === 1) h.age++;
      if (h.age >= 7 && !h.retired) { h.retired = true; s._news.push(`愛馬${it.name}が引退した。牧場でのんびり余生を送る（いつでも手放せる）。`); }
      if (race && !h.retired && h.age >= 2) {
        const g1 = s.month === 12 && h.speed >= 70;
        const p = clamp((h.speed - (g1 ? 72 : 50)) / 60 + 0.18, 0.03, 0.75);
        h.races++;
        const win = chance(p);
        if (g1) E.queueEvent(s, 'horse_g1', { iid: it.id, win });
        else if (win) { const prize = CO.PRIZE[it.grade]; h.wins++; s.personal.cash += prize; s._news.push(`${it.name}がレースで勝った！ 賞金${fmt(prize)}。`); fx.happy(s, 2); }
        else if (chance(0.4)) s._news.push(`${it.name}は${2 + Math.floor(rnd() * 8)}着だった。`);
        if (chance(0.15)) h.speed = clamp(h.speed + (h.age <= 4 ? 2 : -2), 10, 99);
      }
    }
    // 持っていることの効果
    const byCat = {};
    for (const it of s.collection) byCat[it.cat] = (byCat[it.cat] || 0) + 1;
    for (const [k, n] of Object.entries(byCat)) {
      fx.rep(s, 'elite', CO.CATS[k].elite * Math.min(6, n));
      const cv = s.collection.filter(it => it.cat === k).reduce((a, it) => a + itemValue(s, it), 0);
      if (n >= 5 && cv >= CO.CATS[k].base[2] * 5 && !s.honors.some(h => h.type === 'collector' && h.cat === k)) { fx.honor(s, `名コレクター（${CO.CATS[k].name}）`, 'collector', `${CO.CATS[k].name}のコレクションが評判になり、専門誌に特集された`); s.honors[s.honors.length - 1].cat = k; }
    }
    if (s.turn - s.auction.turn >= CO.REFRESH) refreshAuction(s);
  }

  // ---------------- 財団 ----------------
  function monthFoundation(s) {
    const f = s.foundation; if (!f) return;
    const T = FD.THEMES[f.theme];
    const ret = f.endow * (0.03 + s.economy.value * 0.03 + (rnd() - 0.5) * 0.02) / 12;
    const grant = f.endow * FD.GRANT_RATE / 12;
    f.endow = Math.max(0, f.endow + ret - grant);
    f.granted += grant;
    s.donations.total += grant;
    if (T.local) s.donations.local += grant;
    const pw = Math.max(0, Math.log10(Math.max(1, grant)) - 4.5);
    for (const [k, v] of Object.entries(T.rep)) fx.rep(s, k, v * pw * 0.35);
    if (T.aware) for (const b of s.businesses) b.awareness = clamp(b.awareness + T.aware * pw, 0, 100);
    if (f.theme === 'edu') s.bonus.talent = (s.bonus.talent || 0) + pw * 0.01;
    if (f.theme === 'edu' && chance(0.004 * pw)) s.legacy.people += 1;
    if ((f.theme === 'med' || f.theme === 'science') && s.turn - f.turn >= 36 && chance(0.003 * pw) && !s.honors.some(h => h.type === 'research')) E.queueEvent(s, 'foundation_breakthrough', {});
    if (s.turn - f.turn >= 120 && !s.honors.some(h => h.type === 'foundation10')) fx.honor(s, `${f.name} 設立10周年`, 'foundation10', `${f.name}が設立10周年を迎え、記念式典が開かれた`);
  }

  // ---------------- 社交クラブ ----------------
  const clubDef = id => NA.CLUBS.find(c => c.id === id);
  function monthClubs(s) {
    for (const m of s.clubs) {
      const c = clubDef(m.id); if (!c) continue;
      for (const [k, v] of Object.entries(c.rep)) fx.rep(s, k, v);
      if (c.health) fx.health(s, c.health);
      if (c.eye) fx.stat(s, 'eye', c.eye);
      if (chance(0.04)) { const cid = c.meet.find(id => !s.contacts.some(x => x.cid === id)); if (cid) NA.s2.meet(s, cid); }
      if (c.id === 'kinkai' && s.turn - m.joined >= 60 && !s.honors.some(h => h.type === 'chair') && chance(0.03)) E.queueEvent(s, 'club_chair', {});
    }
  }

  // ---------------- 名誉の自動判定 ----------------
  function monthHonors(s) {
    const has = t => s.honors.some(h => h.type === t);
    if (!has('konju') && s.donations.total >= 1e7) fx.honor(s, '紺綬褒章', 'konju', '公益のための寄付が認められ、紺綬褒章を受けた');
    if (!has('statue') && s.player.age >= 60 && s.rep.common >= 70 && s.donations.local >= 1e9) fx.honor(s, '公園の銅像', 'statue', `灯浦中央公園に、${s.player.sei} ${s.player.mei}の銅像が建った`);
  }

  // ---------------- 毎月 ----------------
  function month(s) {
    ensure(s);
    monthFamily(s); monthCollection(s); monthFoundation(s); monthClubs(s); monthHonors(s);
  }
  function personalCost(s) {
    if (!s.family) return 0;
    const f = s.family; let c = 0;
    const frugal = f.spouse && F.SPOUSE_TRAITS[f.spouse.trait].frugal || 1;
    const g = E.homeGrade(s);
    if (f.spouse) c += 80000 * (1 + (g - 1) * 0.6) * frugal;
    for (const ch of f.children) if (!ch.gone && ch.age < 22) c += (F.CHILD_LIVING * (1 + (g - 1) * 0.4)) * frugal + (F.EDU[ch.edu] || F.EDU.public).cost;
    for (const it of s.collection || []) c += CO.CATS[it.cat].upkeep;
    for (const m of s.clubs || []) { const d = clubDef(m.id); if (d) c += d.monthly; }
    return c;
  }
  function happyMod(s) {
    if (!s.family) return 0;
    const f = s.family; let h = 0;
    if (f.partner) h += 3;
    if (f.spouse) h += (f.spouse.bond - 40) / 6;
    const kids = f.children.filter(c => !c.gone);
    if (kids.length) h += kids.reduce((a, c) => a + (c.bond - 40) / 14, 0) / Math.sqrt(kids.length) + 1.5;
    if (!f.spouse && !kids.length && s.player.age >= 50) h -= 3;
    h += Math.min(6, (s.collection || []).reduce((a, it) => a + CO.CATS[it.cat].happy, 0));
    for (const m of s.clubs || []) h += (clubDef(m.id) || {}).happy || 0;
    return h;
  }
  function recoverMod(s) {
    if (!s.family) return 0;
    let r = 0;
    if (s.family.spouse && F.SPOUSE_TRAITS[s.family.spouse.trait].recover && s.family.spouse.bond > 40) r += 2;
    for (const m of s.clubs || []) r += (clubDef(m.id) || {}).recover || 0;
    return r;
  }
  function workMod(s) { return (s.clubs || []).reduce((a, m) => a + ((clubDef(m.id) || {}).work || 0), 0); }

  function familyScore(s) {
    const f = s.family; if (!f) return 0;
    let p = 0;
    if (f.spouse) p += f.spouse.bond * 0.9;
    const kids = f.children.filter(c => !c.gone);
    p += kids.reduce((a, c) => a + c.bond * 0.5, 0);
    const heir = childById(s, f.heirId);
    if (heir && !heir.gone) p += heirScore(s, heir) * 1.2;
    return Math.round(p);
  }
  function cultureScore(s) {
    const v = collectionValue(s) + (s.giftedArt || 0);
    return Math.round(Math.max(0, Math.log10(Math.max(1, v)) - 6) * 45 + (s.clubs || []).length * 12);
  }

  // 破産：コレクションは差し押さえ、クラブは退会、教育は公立に
  function onBankrupt(s) {
    ensure(s);
    s.collection = []; s.clubs = [];
    for (const c of s.family.children) { c.edu = 'public'; if (c.staffId) c.staffId = null; }
    if (s.family.spouse) s.family.spouse.bond = clamp(s.family.spouse.bond - 15, 0, 100);
  }

  // ---------------- 操作 ----------------
  const actions = {
    seekLove(s) {
      const f = fam(s);
      if (f.spouse || f.partner) return ng('いまは相手がいる');
      if (s.monthly.seek) return ng('今月はもう出会いを探した');
      if (s.personal.cash < F.SEEK_COST) return ng(`個人の現金が足りません（${fmt(F.SEEK_COST)}）`);
      s.personal.cash -= F.SEEK_COST; s.monthly.seek = true;
      if (chance(0.3 + s.player.stats.charm / 220 - Math.max(0, s.player.age - 45) / 80)) { const p = meetPartner(s); return ok(`紹介された${p.name}と、話が弾んだ。付き合うことになった`); }
      return ok('何人かと会ったが、ぴんと来なかった');
    },
    date(s) {
      const f = fam(s); if (!f.partner) return ng('交際相手がいない');
      if (s.monthly.date) return ng('今月はもうデートした');
      const cost = F.DATE_COST * E.homeGrade(s);
      if (s.personal.cash < cost) return ng(`個人の現金が足りません（${fmt(cost)}）`);
      s.personal.cash -= cost; s.monthly.date = true;
      f.partner.affection = clamp(f.partner.affection + 8 + s.player.stats.charm / 10 + rnd() * 6, 0, 100);
      fx.happy(s, 2); fx.stress(s, -3);
      return ok(`${f.partner.name}と過ごした。帰り道が短く感じる`);
    },
    propose(s, wid) {
      const f = fam(s); const p = f.partner; if (!p) return ng('交際相手がいない');
      const W = F.WEDDINGS.find(w => w.id === wid) || F.WEDDINGS[0];
      if (s.personal.cash < W.price) return ng(`個人の現金が足りません（${fmt(W.price)}）`);
      if (p.affection < 65) { p.affection -= 12; fx.happy(s, -4); return ng(`「まだ、そこまでは……」と言われてしまった（親密さ65以上が目安）`); }
      s.personal.cash -= W.price;
      f.spouse = { ...p, bond: clamp(p.affection + W.bond, 0, 100), married: s.turn };
      delete f.spouse.affection;
      f.partner = null;
      if (W.rep) for (const [k, v] of Object.entries(W.rep)) fx.rep(s, k, v);
      if (W.attention) fx.attention(s, W.attention);
      fx.happy(s, 12); fx.stress(s, -8);
      fx.chron(s, `${p.name}と結婚した（${W.name}）`, true);
      return ok(`${p.name}と結婚した。${W.name}は、一生忘れない一日になった`);
    },
    familyTime(s) {
      const f = fam(s); if (!f.spouse && !f.children.some(c => !c.gone)) return ng('家族がいない');
      if (s.monthly.familyTime) return ng('今月はもう家族と過ごした');
      const pts = E.inspectPoints(s) - s.monthly.inspectUsed;
      if (pts < 1) return ng('今月はもう時間がない（視察ポイントを1使う）');
      s.monthly.inspectUsed += 1; s.monthly.familyTime = true;
      fx.stress(s, -4); fx.happy(s, 2);
      return ok('仕事を早めに切り上げて、家族と夕食を囲んだ');
    },
    setWantKids(s, v) { fam(s).wantKids = !!+v; return ok(+v ? '子どもを望むことにした' : '今は子どもは考えないことにした'); },
    setEdu(s, cid, edu) { const c = childById(s, +cid); if (!c || !F.EDU[edu]) return ng('選べません'); c.edu = edu; return ok(`${c.mei}の教育を「${F.EDU[edu].name}」にした`); },
    childJoin(s, cid) {
      const c = childById(s, +cid); if (!c || c.gone) return ng('いません');
      if (c.age < 22) return ng('22歳から会社に入れられる');
      if (c.staffId && s.staff.some(p => p.id === c.staffId)) return ng('もう会社にいる');
      if (c.trait === 'artist' && c.bond < 70) { c.bond -= 6; return ng(`${c.mei}に「自分の道を歩きたい」と断られた`); }
      if (c.bond < 35) { c.bond -= 4; return ng(`${c.mei}に「父さん母さんの会社には入らない」と言われた（親子の絆35以上が目安）`); }
      const p = childToStaff(s, c);
      fx.chron(s, `${childName(s, c)}が会社に入った`);
      return ok(`${childName(s, c)}が部下として入社した（人材の画面で責任者に任命できる）`);
    },
    setHeir(s, cid) {
      const c = childById(s, +cid); if (!c || c.gone) return ng('いません');
      if (c.age < 18) return ng('18歳から指名できる');
      fam(s).heirId = c.id;
      for (const o of fam(s).children) if (o !== c && !o.gone && o.age >= 18) o.bond = clamp(o.bond - 6, 0, 100);
      fx.chron(s, `${childName(s, c)}を後継者に指名した`, true);
      return ok(`${childName(s, c)}を後継者に指名した。ほかの子は少し複雑な顔をしている`);
    },
    giftChild(s, cid, amt) {
      const c = childById(s, +cid); amt = +amt; if (!c || c.gone) return ng('いません');
      if (s.personal.cash < amt) return ng('個人の現金が足りません');
      const tax = Math.max(0, amt - 1100000) * F.GIFT_TAX;
      s.personal.cash -= amt; c.wealth = (c.wealth || 0) + amt - tax; s.giftsTotal += amt - tax;
      c.bond = clamp(c.bond + 2, 0, 100);
      return ok(`${c.mei}に${fmt(amt)}を生前贈与した（贈与税 ${fmt(tax)}）。相続のときの税金が軽くなる`);
    },
    // コレクション
    bid(s, lotId, bidId) {
      const i = s.auction.lots.findIndex(l => l.id === +lotId); if (i < 0) return ng('もう出品されていない');
      const lot = s.auction.lots[i]; const B = CO.BIDS.find(b => b.id === bidId) || CO.BIDS[1];
      const price = round(lot.est * B.mult, 10000);
      if (s.personal.cash < price) return ng(`個人の現金が足りません（${fmt(price)}）`);
      s.auction.lots.splice(i, 1);
      const win = chance(B.win + (s.player.stats.negotiation - 40) / 400);
      if (!win) return ok(`「${lot.name}」は、ほかの入札者に競り負けた`);
      s.personal.cash -= price;
      const it = { id: lot.id, cat: lot.cat, grade: lot.grade, name: lot.name, base: lot.base / (s.collectIdx[lot.cat] || 1), paid: price, bought: s.turn, fake: lot.fake, revealed: false, trend: 0.85 + rnd() * 0.3 };
      if (lot.horse) it.horse = { ...lot.horse };
      s.collection.push(it);
      fx.chron(s, `${CO.HOUSE}で「${lot.name}」を${fmt(price)}で落札した`);
      return ok(`「${lot.name}」を${fmt(price)}で落札した！`);
    },
    sellItem(s, iid) {
      const i = s.collection.findIndex(x => x.id === +iid); if (i < 0) return ng('持っていない');
      const it = s.collection[i];
      if (it.fake && !it.revealed) { it.revealed = true; s.collection.splice(i, 1); const v = Math.round(it.base * 0.02); s.personal.cash += v; fx.rep(s, 'elite', -3); E.queueEvent(s, 'fake_reveal', { name: it.name, paid: it.paid }); return ok(`出品前の鑑定で、「${it.name}」は偽物と判明した……（${fmt(v)}で引き取られた）`); }
      const v = Math.round(itemValue(s, it) * (0.85 + rnd() * 0.35) * (1 - CO.FEE));
      s.collection.splice(i, 1); s.personal.cash += v;
      const gain = v - it.paid;
      fx.chron(s, `「${it.name}」を${fmt(v)}で売った`);
      return ok(`「${it.name}」が${fmt(v)}で落札された（手数料込み・${gain >= 0 ? '+' : ''}${fmt(gain)}）`);
    },
    appraise(s, iid) {
      const it = s.collection.find(x => x.id === +iid); if (!it) return ng('持っていない');
      const cost = Math.max(100000, round(it.paid * 0.01, 10000));
      if (s.personal.cash < cost) return ng(`個人の現金が足りません（${fmt(cost)}）`);
      if (it.appraised) return ng('もう鑑定してある');
      s.personal.cash -= cost; it.appraised = true;
      if (it.fake) { it.revealed = true; fx.happy(s, -5); return ok(`鑑定の結果……「${it.name}」は精巧な偽物だった。価値はほとんどない`); }
      return ok(`鑑定の結果、「${it.name}」は本物と証明された。安心して飾れる`);
    },
    drinkWine(s, iid) {
      const i = s.collection.findIndex(x => x.id === +iid); const it = s.collection[i];
      if (!it || it.cat !== 'wine') return ng('ワインではない');
      s.collection.splice(i, 1);
      fx.happy(s, 3 + it.grade * 2); fx.stress(s, -4); fx.rep(s, 'elite', 1 + it.grade * 0.8);
      return ok(`「${it.name}」を開けた。客人たちが息をのむ香りだった`);
    },
    donateItem(s, iid) {
      const i = s.collection.findIndex(x => x.id === +iid); const it = s.collection[i];
      if (!it) return ng('持っていない');
      if (it.cat === 'horse' || it.cat === 'wine') return ng('美術館には寄贈できない');
      s.collection.splice(i, 1);
      const v = it.fake ? Math.round(it.base * 0.02) : itemValue(s, it);
      if (it.fake) { fx.rep(s, 'elite', -6); E.queueEvent(s, 'fake_reveal', { name: it.name, paid: it.paid, donated: true }); return ok('寄贈の受け入れ調査で、偽物と判明してしまった……'); }
      s.donations.total += v; s.donations.byType.museum = (s.donations.byType.museum || 0) + v; s.giftedArt = (s.giftedArt || 0) + v;
      fx.rep(s, 'elite', Math.max(1, Math.log10(v) - 5) * 2.5);
      if (v >= 1e8 && !s.honors.some(h => h.type === 'museum')) fx.honor(s, `${s.player.sei}コレクション`, 'museum', `灯浦市立美術館に「${it.name}」を寄贈し、「${s.player.sei}コレクション」の展示室ができた`);
      return ok(`「${it.name}」を灯浦市立美術館に寄贈した（評価額 ${fmt(v)}）`);
    },
    // 財団
    foundFoundation(s, theme, amt) {
      amt = +amt; if (s.foundation) return ng('もう財団がある');
      if (!FD.THEMES[theme]) return ng('テーマを選んでください');
      if (amt < FD.MIN) return ng(`最初の基金は${fmt(FD.MIN)}から`);
      if (s.personal.cash < amt) return ng('個人の現金が足りません');
      s.personal.cash -= amt;
      const name = `${s.player.sei}記念財団`;
      const fl = E.freeLots(s, 'downtown');
      s.foundation = { name, theme, endow: amt, granted: 0, turn: s.turn, added: amt, lot: fl.length ? fl[Math.floor(rnd() * fl.length)] : null };
      s.donations.total += amt * 0.2;
      fx.rep(s, 'elite', 4); fx.rep(s, 'common', 3);
      fx.chron(s, `「${name}」を設立した（${FD.THEMES[theme].name}）`, true);
      return ok(`「${name}」を設立した。基金の運用益から、毎年助成を続けていく`);
    },
    addEndowment(s, amt) {
      amt = +amt; const f = s.foundation; if (!f) return ng('財団がない');
      if (s.personal.cash < amt) return ng('個人の現金が足りません');
      s.personal.cash -= amt; f.endow += amt; f.added += amt; s.donations.total += amt * 0.2;
      return ok(`財団の基金に${fmt(amt)}を加えた（基金は相続税の対象にならない）`);
    },
    // 社交クラブ
    joinClub(s, id) {
      const c = clubDef(id); if (!c) return ng('ない');
      if (s.clubs.some(m => m.id === id)) return ng('もう入っている');
      if (!c.req(s)) return ng(`条件：${c.reqText}`);
      if (s.personal.cash < c.fee) return ng(`入会金が足りません（${fmt(c.fee)}）`);
      s.personal.cash -= c.fee;
      s.clubs.push({ id, joined: s.turn });
      fx.chron(s, `${c.name}に入会した`);
      return ok(`${c.name}に入会した`);
    },
    leaveClub(s, id) {
      const i = s.clubs.findIndex(m => m.id === id); if (i < 0) return ng('入っていない');
      const c = clubDef(id); s.clubs.splice(i, 1);
      const back = c.fee * c.asset; s.personal.cash += back;
      return ok(`${c.name}を退会した${back ? `（会員権 ${fmt(back)} が戻った）` : ''}`);
    },
  };
  for (const k of Object.keys(actions)) E.actions[k] = actions[k];

  return {
    ensure, month, personalCost, happyMod, recoverMod, workMod, familyScore, cultureScore, heirScore, childById, childName, childToStaff,
    meetPartner, newChild, onBankrupt, itemValue, collectionValue, clubAssets, clubDef, refreshAuction, actions,
  };
})();
