// ============================================================
// シミュレーション本体（画面には一切触らない）
// 状態 s を受け取って書き換え、結果を返すだけ。
// ============================================================
(function () {
  const C = NA.CONFIG;
  const STAT_KEYS = ['business', 'charm', 'negotiation', 'eye', 'vitality'];
  const STAT_NAMES = { business: '商才', charm: '人望', negotiation: '交渉', eye: '目利き', vitality: '体力' };
  const REP_NAMES = { common: '庶民', elite: '富裕層・文化界', industry: '業界内', politics: '政界' };

  // ---------------- 小道具 ----------------
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rnd = () => Math.random();
  const chance = p => Math.random() < p;
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];
  const round = (n, unit) => Math.round(n / unit) * unit;

  function fmt(n) {
    const neg = n < 0; n = Math.abs(n);
    let t;
    const trim = x => x.includes('.') ? x.replace(/0+$/, '').replace(/\.$/, '') : x;
    if (n >= 1e12) t = trim((n / 1e12).toFixed(n >= 1e13 ? 1 : 2)) + '兆円';
    else if (n >= 1e8) t = trim((n / 1e8).toFixed(n >= 1e10 ? 0 : n >= 1e9 ? 1 : 2)) + '億円';
    else if (n >= 1e4) t = Math.round(n / 1e4).toLocaleString('ja-JP') + '万円';
    else t = Math.round(n).toLocaleString('ja-JP') + '円';
    return (neg ? '-' : '') + t;
  }

  const homeById = id => NA.HOMES.find(h => h.id === id);
  const vehicleById = id => NA.VEHICLES.find(v => v.id === id);
  const interiorById = id => NA.INTERIORS.find(v => v.id === id);
  const ind = b => NA.INDUSTRIES[b.industry];

  // イベントや寄付から使う操作
  const fx = {
    clamp, chance, pick, fmt,
    rep(s, k, d) { const before = s.rep[k]; s.rep[k] = clamp(s.rep[k] + d, -100, 100); s._repDelta[k] = (s._repDelta[k] || 0) + (s.rep[k] - before); },
    attention(s, d) { s.attention = clamp(s.attention + d, 0, 100); },
    ccash(s, d) { s.company.cash += d; if (d < 0) s._spend += -d; },
    pcash(s, d) { s.personal.cash += d; },
    stat(s, k, d) { s.player.stats[k] = clamp(s.player.stats[k] + d, 0, 100); },
    stress(s, d) { s.player.stress = clamp(s.player.stress + d, 0, 100); },
    health(s, d) { s.player.health = clamp(s.player.health + d, 0, 100); },
    happy(s, d) { s.player.happy = clamp(s.player.happy + d, 0, 100); },
    media(s) { return 1 + s.attention / 100; },
    honor(s, name, type, text) { s.honors.push({ name, type, text, turn: s.turn, gen: s.generation || 1 }); fx.chron(s, text, true); },
    chron(s, text, big) { s.chronicle.push({ turn: s.turn, age: Math.floor(s.player.age), text, big: !!big, gen: s.generation || 1 }); },
    news(s, text) { s._news.push(text); },
    randomBiz(s, f) { const l = s.businesses.filter(f); return l.length ? pick(l) : null; },
    big(s, base, ratio) { const h = s.history[s.history.length - 1]; const rev = h ? h.revenue : 0; return Math.max(base, round(rev * ratio, 10000)); },
  };
  NA.fx = fx;

  // ---------------- 街（区画と競合） ----------------
  const CITY = () => NA.CITY;
  function cityOf(s) { return NA.citygen.build(s.city.seed); }
  function occupancy(s) {
    const o = {};
    if (s.personal.homeLot != null) o[s.personal.homeLot] = { kind: 'home' };
    for (const r of s.city.rivals) o[r.lot] = { kind: 'rival', r };
    for (const b of s.businesses) b.sites.forEach((st, i) => { if (st.lot != null) o[st.lot] = { kind: 'own', bizId: b.id, i }; });
    if (s.foundation && s.foundation.lot != null) o[s.foundation.lot] = { kind: 'foundation' };
    return o;
  }
  function freeLots(s, loc, occ, indId) { const c = cityOf(s); occ = occ || occupancy(s); const src = indId === 'agri' ? (c.farmLots || []) : (c.storeLots[loc] || []); return src.filter(l => !occ[l]); }
  function pickLot(s, loc, occ, indId) { const f = freeLots(s, loc, occ, indId); return f.length ? pick(f) : null; }
  function lotOk(s, lot, indId) { const tt = cityOf(s).tiles[lot]; if (!tt || occupancy(s)[lot]) return false; return indId === 'agri' ? (cityOf(s).farmLots || []).includes(lot) : tt.store; }
  function placeSite(s, site, lot, indId) {
    if (indId === 'sports') { site.lot = null; site.lm = 1; return; }
    const c = cityOf(s);
    if (lot == null && site._central) {
      const C0 = { residential: [11, 10], station: [19, 21], downtown: [31, 9], suburb: [11, 28] }[site.loc]; const c = cityOf(s);
      const f = freeLots(s, site.loc, null, indId).sort((a, b) => Math.hypot(c.tiles[a].x - C0[0], c.tiles[a].y - C0[1]) - Math.hypot(c.tiles[b].x - C0[0], c.tiles[b].y - C0[1]));
      lot = f.length ? f[Math.floor(rnd() * Math.min(5, f.length))] : null;
    }
    delete site._central;
    if (lot == null) lot = pickLot(s, site.loc, null, indId);
    site.lot = lot; site.lm = lot != null ? c.tiles[lot].lm : 1;
  }
  const HOME_LOTS = { oneroom: ['residential', ['apartment']], '2ldk': ['station', ['apartment', 'mid']], house: ['suburb', ['house']], kominka: ['suburb', ['house']], tower: ['downtown', ['tower']], mansion: ['residential', ['house']] };
  function assignHome(s) {
    const c = cityOf(s); const occ = occupancy(s); const [d, types] = HOME_LOTS[s.personal.homeId] || HOME_LOTS.oneroom;
    delete occ[s.personal.homeLot];
    let cand = types.flatMap(ty => c.lotsByType[ty] || []).filter(l => c.tiles[l].d === d && !occ[l]);
    if (!cand.length) cand = types.flatMap(ty => c.lotsByType[ty] || []).filter(l => !occ[l]);
    if (s.personal.homeId === 'tower') cand.sort((a, b) => c.tiles[b].b.floors - c.tiles[a].b.floors);
    s.personal.homeLot = cand.length ? (s.personal.homeId === 'tower' ? cand[0] : pick(cand)) : null;
  }
  let _rcCache = { s: null, ver: -1, map: {} };
  function rivalN(s, industry, loc) {
    if (!s.city) return 0;
    if (_rcCache.s !== s || _rcCache.ver !== s.city.ver) {
      const m = {}; for (const r of s.city.rivals) { const ch = rivalChain(r.chain); const k = ch.industry + '|' + r.loc; m[k] = (m[k] || 0) + 1; }
      _rcCache = { s, ver: s.city.ver, map: m };
    }
    return _rcCache.map[industry + '|' + loc] || 0;
  }
  const rivalChain = id => CITY().RIVALS.find(r => r.id === id);
  function addRival(s, chainId, loc, quiet) {
    const lot = pickLot(s, loc); if (lot == null) return null;
    const r = { id: s.city.nextRival++, chain: chainId, lot, loc, opened: s.turn };
    s.city.rivals.push(r); s.city.ver++;
    if (!quiet) {
      const ch = rivalChain(chainId);
      if (s.businesses.some(b => b.industry === ch.industry && b.sites.some(x => x.loc === loc))) s._news.push(`競合の「${ch.name}」が${CITY().DISTRICTS[loc].name}に新しい店を出した。`);
    }
    return r;
  }
  function pickLoc(likes) { const e = Object.entries(likes).filter(([, w]) => w > 0); let v = rnd() * e.reduce((a, x) => a + x[1], 0); for (const [k, w] of e) { v -= w; if (v <= 0) return k; } return e[0][0]; }
  function seedRivals(s) {
    const [a, b] = CITY().RIVAL_START;
    for (const ch of CITY().RIVALS) { const n = a + Math.floor(rnd() * (b - a + 1)); for (let i = 0; i < n; i++) addRival(s, ch.id, pickLoc(ch.likes), true); }
    s.city.seeded = true;
  }
  function simRivals(s) {
    const E = s.economy.value;
    for (const ch of CITY().RIVALS) {
      if (s.city.rivals.length < CITY().RIVAL_MAX && chance((0.03 + E * 0.015) * ((s.bonus.truceUntil || 0) > s.turn ? 0.15 : 1))) addRival(s, ch.id, pickLoc(ch.likes));
    }
    const keep = [];
    for (const r of s.city.rivals) {
      const ch = rivalChain(r.chain);
      const mine = s.businesses.filter(b => b.industry === ch.industry).reduce((a, b) => a + b.sites.filter(x => x.loc === r.loc).length, 0);
      const p = 0.004 + (mine > rivalN(s, ch.industry, r.loc) ? 0.008 : 0) + (E < -0.4 ? 0.004 : 0);
      if (chance(p)) { if (mine) s._news.push(`${CITY().DISTRICTS[r.loc].name}の「${ch.name}」が店を閉めた。お客が流れてきそうだ。`); continue; }
      keep.push(r);
    }
    if (keep.length !== s.city.rivals.length) { s.city.rivals = keep; s.city.ver++; }
  }
  function marketShare(s, industry, loc) {
    const I = NA.INDUSTRIES[industry];
    const own = s.businesses.filter(b => b.industry === industry);
    const list = [];
    const n = own.reduce((a, b) => a + b.sites.filter(x => !loc || x.loc === loc).length, 0);
    list.push({ own: true, name: own[0] ? own[0].name : 'あなたの会社', color: I.color, mark: I.icon, count: n });
    for (const ch of CITY().RIVALS.filter(r => r.industry === industry)) {
      list.push({ own: false, id: ch.id, name: ch.name, color: ch.color, mark: ch.mark, count: s.city.rivals.filter(r => r.chain === ch.id && (!loc || r.loc === loc)).length });
    }
    return list.sort((a, b) => b.count - a.count);
  }
  function siteContribution(s, b, i) {
    const all = computeBizDry(s, b);
    const c = JSON.parse(JSON.stringify(b)); c.sites.splice(i, 1);
    const without = c.sites.length ? computeBizDry(s, c).profit : 0;
    return (all.profit - without) * b.share;
  }
  function ensureCity(s) {
    if (!s.city) s.city = { seed: (Math.random() * 1e9) | 0, rivals: [], nextRival: 1, ver: 0 };
    if (s.city.ver == null) s.city.ver = 0;
    s._news = s._news || [];
    for (const b of s.businesses) for (const st of b.sites) if (st.lot === undefined) placeSite(s, st, null, b.industry);
    if (s.personal.homeLot === undefined) assignHome(s);
    if (!s.city.seeded) seedRivals(s);
    if (NA.s2) NA.s2.ensure(s);
    if (NA.s3) NA.s3.ensure(s);
    return s;
  }

  // ---------------- 新しいゲーム ----------------
  function newGame(o) {
    const stats = { business: 30, charm: 30, negotiation: 30, eye: 30, vitality: 40 };
    stats[o.talent] += 25;
    const s = {
      version: C.VERSION,
      turn: 0, year: C.START_YEAR, month: C.START_MONTH,
      player: { sei: o.sei, mei: o.mei, age: C.START_AGE, stats, health: 100, happy: 55, stress: 15, talent: o.talent },
      rep: { common: 0, elite: 0, industry: 0, politics: 0 },
      attention: 0,
      personal: { cash: C.START_PERSONAL_CASH, homeId: 'oneroom', villas: [], interiors: [], vehicleId: 'bicycle', salary: C.START_SALARY, homeValue: 0, villaValues: {} },
      company: { cash: C.START_COMPANY_CASH },
      businesses: [], nextBizId: 1,
      loans: [],
      economy: { value: 0.2, trend: 0.5, nextSwitch: 40 + Math.floor(rnd() * 30), land: 1 },
      donations: { total: 0, byType: {}, log: [], local: 0, results: [] },
      honors: [], chronicle: [], history: [],
      scholars: [], angel: [],
      bonus: { wageInflation: 1 }, flags: {},
      legacy: { people: 0, happySum: 0, happyN: 0 },
      monthly: freshMonthly(),
      eventCooldowns: {},
      pending: [],
      lastReport: null,
      bankruptcies: [],
      friendLoanTurn: -999,
      warning: null, crisis: false,
      ended: false, ending: null,
      _repDelta: {}, _news: [], _spend: 0,
      city: { seed: (Math.random() * 1e9) | 0, rivals: [], nextRival: 1, ver: 0 },
    };
    assignHome(s);
    startBusiness(s, o.starter, o.location, true, { lot: o.lot });
    seedRivals(s);
    if (NA.s2) NA.s2.ensure(s);
    if (NA.s3) NA.s3.ensure(s);
    fx.chron(s, `${o.sei} ${o.mei}、22歳。手元の100万円で「${s.businesses[0].name}」を始めた`, true);
    return s;
  }

  function freshMonthly() { return { inspectUsed: 0, inspected: [], learned: false, party: false, vacation: false, opened: 0, actedBiz: {} }; }

  function startBusiness(s, indId, loc, first, opts = {}) {
    const I = NA.INDUSTRIES[indId];
    const b = {
      id: s.nextBizId++, industry: indId, model: I.model, name: I.bizName(s.player.sei),
      sites: [], quality: first ? 50 : 42, price: 'mid', awareness: first ? 20 : 10, wage: 'mid', morale: 60,
      share: opts.share || 1, specialReadyAt: 0, cogsMod: 0, cogsModUntil: 0, rivalPressure: 0, boostUntil: 0,
      valueMod: 1, startedTurn: s.turn, last: null, stageIdx: 0, profitHist: [],
    };
    s.businesses.push(b);
    addSite(b, loc, s, opts.lot);
    if (first && b.model !== 'rent' && b.model !== 'rooms') b.sites[0].small = true;
    return b;
  }

  function addSite(b, loc, s, lot) {
    const site = { loc, opened: s.turn, students: b.model === 'stock' ? (ind(b).startStudents || 6) : 0, _central: !b.sites.length };
    placeSite(s, site, lot, b.industry);
    if (NA.s2) NA.s2.addedSite(s, b, site);
    if (b.model === 'rent') site.value = NA.INDUSTRIES.realestate.buildingCost[loc] * s.economy.land;
    if (b.model === 'rooms') site.value = NA.INDUSTRIES.hotel.hotelCost[loc] * s.economy.land;
    b.sites.push(site);
  }

  // ---------------- 費用の計算 ----------------
  function negoFactor(s) { return 1.08 - s.player.stats.negotiation / 400; }

  function siteOpenCost(s, b, loc, lot) {
    const I = ind(b); const L = C.LOCATIONS[loc];
    let cost;
    const lmc = lot != null && s.city ? Math.sqrt(cityOf(s).tiles[lot].lm) : 1;
    if (I.single) cost = I.openCost * s.economy.land;
    else if (b.model === 'rent') cost = I.buildingCost[loc] * s.economy.land * (1.04 - s.player.stats.negotiation / 1000);
    else if (b.model === 'rooms') cost = I.hotelCost[loc] * s.economy.land * (1.04 - s.player.stats.negotiation / 1000);
    else {
      cost = I.openCost * L.open * negoFactor(s);
      if ((s.bonus.localOpenUntil || 0) > s.turn && (loc === 'residential' || loc === 'station')) cost *= 1 - (s.bonus.localOpenRate || 0);
    }
    if ((s.bonus.permitUntil || 0) > s.turn) cost *= 1 - (s.bonus.permitRate || 0.05);
    if (s.bonus.nextSiteDiscount) cost *= 1 - s.bonus.nextSiteDiscount;
    if (s.rep.politics < -30) cost *= 1.2;
    return round(cost * lmc * b.share, 10000);
  }

  function entryCost(s, indId, method, loc) {
    const fake = { industry: indId, model: NA.INDUSTRIES[indId].model, share: 1 };
    const one = siteOpenCost(s, fake, loc);
    if (method === 'scratch') return one;
    if (method === 'acquire') return round(one * 3 * 1.45 * (1 - s.economy.value * 0.1), 10000);
    if (method === 'joint') return round(one * 0.5, 10000);
    return one;
  }

  function entryCheck(s, indId) {
    const I = NA.INDUSTRIES[indId];
    if (s.businesses.some(b => b.industry === indId)) return { ok: false, why: 'すでに参入済み' };
    const e = I.entry; const lacks = [];
    if (s.company.cash < e.cash) lacks.push(`会社の現金があと${fmt(e.cash - s.company.cash)}`);
    for (const k in e.rep) if (s.rep[k] < e.rep[k]) lacks.push(`${REP_NAMES[k]}の評判が${e.rep[k]}以上必要（今${Math.round(s.rep[k])}）`);
    return { ok: lacks.length === 0, why: lacks.join('／') };
  }

  // 自社ビルに入る店の割り当て
  function assignSelfTenants(s) {
    const re = s.businesses.find(b => b.industry === 'realestate');
    const slots = {};
    if (re) for (const st of re.sites) slots[st.loc] = (slots[st.loc] || 0) + NA.INDUSTRIES.realestate.selfTenantSlots;
    for (const b of s.businesses) {
      if (b.model !== 'flow' && b.model !== 'stock') continue;
      for (const st of b.sites) {
        if ((slots[st.loc] || 0) > 0) { st.own = true; slots[st.loc]--; } else st.own = false;
      }
    }
  }

  function season(b, m) {
    if (b.industry === 'ramen') return [1.12, 1.1, 1.0, 0.98, 0.95, 0.92, 0.9, 0.92, 0.98, 1.02, 1.06, 1.12][m - 1];
    if (b.industry === 'furugi') return [0.9, 0.85, 1.1, 1.08, 1.0, 0.92, 0.95, 0.95, 1.05, 1.12, 1.08, 1.05][m - 1];
    if (b.industry === 'hotel') return [0.08, -0.12, 0.02, 0.05, 0.06, -0.08, 0.04, 0.2, 0.0, 0.04, 0.03, 0.06][m - 1];
    return 1;
  }

  // 1事業の1か月の損益
  function computeBiz(s, b) {
    if (NA.s2 && (b.model === 'project' || b.model === 'talent' || b.model === 'team')) return NA.s2.compute(s, b);
    const I = ind(b); const p = b.price; const st = s.player.stats;
    const mods = NA.s2 ? NA.s2.synergyMods(s)[b.industry] : { cust: 1, cogs: 0, labor: 1, price: 1, cap: 1 };
    const rentCut = (s.bonus.rentCutUntil || 0) > s.turn ? 0.85 : 1;
    const eco = s.economy.value;
    const bizSkill = 0.92 + st.business / 600;
    const econMult = 1 + eco * C.ECON_EFFECT[p];
    const repMult = p === 'high' ? 1 + s.rep.elite / 220 + s.rep.common / 800 : 1 + s.rep.common / 250;
    const qual = 0.6 + b.quality / 100 * 0.6;
    const aware = 0.55 + b.awareness / 100 * 0.5;
    const morale = 0.85 + b.morale / 100 * 0.3;
    let priceAttr = C.PRICE_ATTRACT[p];
    if (p === 'high') priceAttr *= 0.5 + b.quality / 100;
    const rival = b.rivalPressure > 0 ? 0.84 : 1;
    const boost = b.boostUntil > s.turn ? 1.3 : 1;
    const open = 1 - (b.closedThisMonth ? 1 - b.closedThisMonth : 0);
    const totalSites = s.businesses.reduce((a, x) => a + x.sites.length, 0);
    const saturation = 1 / (1 + totalSites * C.CITY_SATURATION);
    const wageMult = C.WAGE_MULT[b.wage] * (s.bonus.wageInflation || 1);
    let cogsRate = I.cogs[p] + (b.cogsModUntil > s.turn ? b.cogsMod : 0) - s.rep.industry / 100 * 0.03;
    if (I.cogsByEye) cogsRate -= I.cogsByEye * (st.eye / 100) - I.cogsByEye * 0.3;
    cogsRate += mods.cogs;
    cogsRate = clamp(cogsRate, 0.05, 0.85);

    const r = { rev: 0, cogs: 0, labor: 0, rent: 0, other: 0, customers: 0 };
    const locCount = {};
    for (const site of b.sites) {
      const L = C.LOCATIONS[site.loc];
      locCount[site.loc] = (locCount[site.loc] || 0) + 1;
      const decay = 1 / (1 + (locCount[site.loc] - 1) * C.SAME_LOCATION_DECAY);
      const FS = site.small ? C.FIRST_SITE : { labor: 1, rent: 1, traffic: 1 };
      const lm = site.lm || 1;
      const comp = site.small ? 1 : 1 / (1 + rivalN(s, b.industry, site.loc) * NA.CITY.COMPETITION); // 屋台は客層がちがうので競合の影響を受けない
      let traffic = Math.pow(L.traffic, I.trafficPower || 1) * FS.traffic * lm * comp;
      if (site.loc === 'station' && (s.bonus.stationBoostUntil || 0) > s.turn) traffic *= 1.2;
      let rev = 0, cust = 0, labor = 0, rent = 0, other = 0;

      if (b.model === 'flow') {
        cust = I.baseCustomers * traffic * qual * aware * morale * priceAttr * repMult * econMult * season(b, s.month) * bizSkill * decay * saturation * rival * boost * mods.cust;
        rev = cust * I.unitPrice[p] * mods.price;
        labor = (I.staffPerSite * 0.6 * Math.sqrt(L.traffic) * FS.labor + cust / I.custPerStaff) * I.wage * wageMult * mods.labor;
        rent = I.rentBase * L.rent * negoFactor(s) * (site.own ? 1 - NA.INDUSTRIES.realestate.selfTenantDiscount : 1) * FS.rent * lm * rentCut;
        other = I.other * Math.sqrt(L.traffic);
      } else if (b.model === 'stock') {
        const target = I.baseStudents * traffic * qual * aware * morale * priceAttr * repMult * (1 + eco * 0.03) * bizSkill * decay * saturation * rival * boost * mods.cust;
        const cap = (I.capBase || 90) * Math.sqrt(L.traffic) * mods.cap;
        if (I.schoolYear && s.month === 3) site.students *= 0.78;      // 受験生の卒業
        const speed = I.schoolYear && s.month === 4 ? 0.5 : 0.12;       // 春の入塾
        site.students += (target - site.students) * (target > site.students ? speed : 0.08);
        site.students = clamp(site.students, 0, cap);
        cust = site.students;
        rev = site.students * I.unitPrice[p] * bizSkill * mods.price;
        labor = (I.staffPerSite + site.students / (I.studentsPerStaff || 32)) * I.wage * wageMult * FS.labor * mods.labor;
        rent = I.rentBase * L.rent * negoFactor(s) * (site.own ? 1 - NA.INDUSTRIES.realestate.selfTenantDiscount : 1) * FS.rent * lm * rentCut;
        other = I.other * Math.sqrt(L.traffic);
      } else if (b.model === 'rent') {
        site.value = I.buildingCost[site.loc] * s.economy.land * b.valueMod;
        const occ = clamp(0.62 + b.quality / 350 + b.awareness / 600 + eco * 0.08 + (p === 'high' ? -0.09 : p === 'low' ? 0.06 : 0), 0.3, 0.99);
        cust = occ;
        rev = site.value * I.grossYield[site.loc] * I.unitPrice[p] * occ * open * (0.9 + 0.1 * lm);
        labor = I.staffPerSite * I.wage * wageMult * mods.labor;
        other = I.other + site.value * 0.0004; // 固定資産税など
      } else if (b.model === 'rooms') {
        site.value = I.hotelCost[site.loc] * s.economy.land * b.valueMod;
        const rooms = I.rooms[site.loc];
        let occ = 0.3 + b.quality / 250 + b.awareness / 400 + s.rep.elite / (p === 'high' ? 280 : 650) + eco * (p === 'high' ? 0.2 : 0.1) + season(b, s.month) + s.rep.common / 900;
        occ *= (p === 'low' ? 1.08 : p === 'high' ? 0.86 : 1) * rival * comp * (0.85 + 0.15 * lm) * mods.cust / (1 + Math.max(0, b.sites.length - 3) * 0.035);
        occ = clamp(occ, 0.12, 0.97);
        cust = rooms * occ * 30;
        rev = cust * I.unitPrice[p] * bizSkill * boost * mods.price;
        labor = rooms * I.staffPerRoom * I.wage * wageMult * mods.labor;
        other = I.other * rooms / 40 + site.value * 0.0004;
      }
      rev *= open;
      r.rev += rev; r.customers += cust;
      r.cogs += rev * cogsRate; r.labor += labor; r.rent += rent; r.other += other;
    }
    r.profit = r.rev - r.cogs - r.labor - r.rent - r.other;
    return r;
  }

  // この立地に1拠点増やしたら、月の利益がどれだけ変わるかの見込み
  function estimateNewSite(s, b, loc, lot) {
    const before = computeBizDry(s, b);
    const clone = JSON.parse(JSON.stringify(b));
    const site = { loc, opened: s.turn, students: b.model === 'stock' ? 30 : 0, lm: lot != null ? cityOf(s).tiles[lot].lm : 1 };
    if (b.model === 'rent') site.value = ind(b).buildingCost[loc] * s.economy.land;
    if (b.model === 'rooms') site.value = ind(b).hotelCost[loc] * s.economy.land;
    clone.sites.push(site);
    const after = computeBizDry(s, clone);
    return (after.profit - before.profit) * b.share;
  }
  function computeBizDry(s, b) {
    const c = JSON.parse(JSON.stringify(b));
    if (c.model === 'stock') for (const st of c.sites) st.students = Math.max(st.students, 30);
    const m = s.month; s.month = 5; const r = computeBiz(s, c); s.month = m; return r;
  }

  function stageOf(b) {
    const st = ind(b).stages; let label = st[0][1], idx = 0;
    st.forEach(([n, l], i) => { if (b.sites.length >= n) { label = l; idx = i; } });
    return { label, idx };
  }

  function bizValue(s, b) {
    const ph = b.profitHist.slice(-12);
    const avg = ph.length ? ph.reduce((a, x) => a + x, 0) / ph.length : 0;
    const sp = NA.s2 ? NA.s2.bizValueSpecial(s, b, avg) : null;
    if (sp != null) return sp * b.share;
    let v = Math.max(0, avg) * 36;
    if (b.model === 'rent' || b.model === 'rooms') v = b.sites.reduce((a, x) => a + (x.value || 0), 0) + Math.max(0, avg) * 12;
    else v += b.sites.length * ind(b).openCost * 0.3;
    return v * b.share;
  }

  function companyValue(s) {
    const debts = s.loans.reduce((a, l) => a + l.amount, 0);
    return s.businesses.reduce((a, b) => a + bizValue(s, b), 0) + s.company.cash - debts;
  }

  function personalAssets(s) {
    const P = s.personal;
    const home = P.homeValue || 0;
    const villas = Object.values(P.villaValues || {}).reduce((a, x) => a + x, 0);
    const veh = (vehicleById(P.vehicleId).price || 0) * 0.5;
    const col = NA.s3 && s.collection ? NA.s3.collectionValue(s) + NA.s3.clubAssets(s) : 0;
    return { cash: P.cash, realty: home + villas, vehicle: veh, collection: col, total: P.cash + home + villas + veh + col };
  }

  function homeGrade(s) {
    let g = homeById(s.personal.homeId).grade;
    for (const v of s.personal.villas) g = Math.max(g, homeById(v).grade);
    return g;
  }

  function monthlyPersonalCost(s) {
    const P = s.personal; const h = homeById(P.homeId);
    let c = h.rent + h.upkeep;
    for (const v of P.villas) c += homeById(v).upkeep;
    for (const i of P.interiors) c += interiorById(i).upkeep;
    c += vehicleById(P.vehicleId).upkeep;
    c += C.LIVING_BASE * (1 + (homeGrade(s) - 1) * C.LIVING_PER_HOME_GRADE);
    if (NA.s3) c += NA.s3.personalCost(s);
    return c;
  }

  function incomeTax(sal) {
    let tax = 0, prev = 0;
    for (const br of C.INCOME_TAX_BRACKETS) { const part = Math.min(sal, br.upTo) - prev; if (part > 0) tax += part * br.rate; prev = br.upTo; if (sal <= br.upTo) break; }
    return tax;
  }

  function inspectCost(b) { return 1 + Math.floor(b.sites.length / 8); }
  function inspectPoints(s) { return (s.monthly.vacation || s.flags.restThisMonth) ? 0 : vehicleById(s.personal.vehicleId).inspect; }

  function workload(s) {
    let w = 0;
    for (const b of s.businesses) w += (0.8 + Math.log2(1 + b.sites.length) * 0.25) * (NA.s2 ? NA.s2.bizWorkFactor(s, b) : 1);
    w += (s.staff || []).length * (NA.STAFF ? NA.STAFF.WORK_PER_STAFF : 0);
    for (const i of s.personal.interiors) w += interiorById(i).workload || 0;
    if (NA.s3) w += NA.s3.workMod(s);
    return Math.max(0, w);
  }

  // ---------------- 月の締め ----------------
  function endMonth(s) {
    s._repDelta = {}; s._news = [];
    const prevRep = { ...s.rep };
    const report = { turn: s.turn, year: s.year, month: s.month, biz: [], news: [], eventResults: [] };

    // 景気
    const E = s.economy;
    if (s.turn >= E.nextSwitch) {
      E.trend = (E.trend > 0 ? -1 : 1) * (0.5 + rnd() * 0.5);
      E.nextSwitch = s.turn + C.ECON_CYCLE_MIN + Math.floor(rnd() * (C.ECON_CYCLE_MAX - C.ECON_CYCLE_MIN));
      queueEvent(s, 'econ_news', {});
    }
    E.value = clamp(E.value + (E.trend - E.value) * 0.07 + (rnd() - 0.5) * 0.06, -1, 1);
    E.land *= 1 + 0.0018 + E.value * 0.0045;

    simRivals(s);
    assignSelfTenants(s);
    if (NA.s2) NA.s2.applyDelegation(s);

    // 事業
    let opProfit = 0, revenue = 0;
    const byBiz = {};
    for (const b of s.businesses) {
      const r = computeBiz(s, b);
      const share = b.share;
      const prev = b.last ? b.last.profit : null;
      b.last = r; b.profitHist.push(r.profit); if (b.profitHist.length > 36) b.profitHist.shift();
      if (NA.s2 && (b.model === 'project' || b.model === 'talent' || b.model === 'team')) NA.s2.advance(s, b);
      opProfit += r.profit * share; revenue += r.rev * share;
      byBiz[b.id] = { name: b.name, rev: r.rev * share, cogs: r.cogs * share, labor: r.labor * share, rent: r.rent * share, other: r.other * share, profit: r.profit * share };
      report.biz.push({ id: b.id, name: b.name, industry: b.industry, rev: r.rev * share, profit: r.profit * share, prev: prev == null ? null : prev * share, sites: b.sites.length });

      // 品質・知名度・士気の変化
      const inspected = s.monthly.inspected.includes(b.id);
      const I = ind(b);
      const mods = NA.s2 ? NA.s2.synergyMods(s)[b.industry] : { decay: 1, decayAware: 1 };
      const qDecay = I.qualityDecay * (0.4 + b.quality / 100) * (1 + Math.log2(Math.max(1, b.sites.length)) * 0.25) * mods.decay;
      const mq = !inspected && NA.s2 ? NA.s2.managerQuality(s, b, qDecay) : null;
      if (inspected) { b.quality += C.INSPECT_QUALITY * (1 - b.quality / 100) - qDecay * 0.5; b.morale += C.INSPECT_MORALE; }
      else if (mq != null) b.quality += mq;
      else b.quality -= qDecay;
      const wageKey = b.model === 'team' ? 'mid' : b.wage;
      const moraleTarget = C.WAGE_MORALE[wageKey] + (s.player.stats.charm - 30) / 4 + (s.bonus.talent || 0) * 0.5 + s.rep.industry / 20 + (NA.s2 ? NA.s2.managerMorale(s, b) : 0);
      b.morale += (moraleTarget - b.morale) * 0.12;
      if (b.morale < 35) b.quality -= 0.6;
      const wom = (b.quality - 50) / 60 + Math.min(2, b.sites.length * 0.1);
      b.awareness += wom * 0.6 - C.AWARE_DECAY * (b.awareness / 50) * (mods.decayAware || 1);
      b.quality = clamp(b.quality, 0, 100); b.morale = clamp(b.morale, 0, 100); b.awareness = clamp(b.awareness, 0, 100);
      if (b.rivalPressure > 0) b.rivalPressure--;
      b.closedThisMonth = 0;

      const stg = stageOf(b);
      if (stg.idx > b.stageIdx) { b.stageIdx = stg.idx; fx.chron(s, `「${b.name}」が${stg.label}になった（${b.sites.length}${I.siteWord}）`); s._news.push(`「${b.name}」は${b.sites.length}${I.siteWord}を数え、${stg.label}と呼ばれるようになった。`); }
    }

    // 借入
    let interest = 0, principal = 0;
    for (const l of s.loans) {
      interest += l.amount * l.rate;
      if (l.kind === 'bank' || l.kind === 'friend') { const pay = l.amount / Math.max(1, l.left); principal += pay; l.amount -= pay; }
      l.left--;
      if (l.kind === 'short' && l.left <= 0) {
        if (s.company.cash > l.amount) { principal += l.amount; l.amount = 0; s._news.push('短期借入の返済期日。一括で返した。'); }
        else { l.left = 3; l.amount *= 1.05; s._news.push('短期借入を返しきれず、延滞金つきで3か月延長された。'); fx.rep(s, 'industry', -2); }
      }
    }
    s.loans = s.loans.filter(l => l.amount > 1);

    const staffPay = NA.s2 ? NA.s2.monthStaff(s) : 0;
    if (NA.s2) NA.s2.monthNetwork(s);
    const preTax = opProfit - interest - staffPay;
    const tax = Math.max(0, preTax) * C.CORP_TAX;
    s.company.cash += preTax - tax - principal;

    // 役員報酬と暮らし
    const P = s.personal;
    const sal = Math.min(P.salary, Math.max(0, s.company.cash));
    s.company.cash -= sal;
    const net = sal - incomeTax(sal);
    const pcost = monthlyPersonalCost(s);
    P.cash += net - pcost;
    if (P.cash < 0) {
      const need = -P.cash; s.company.cash -= need; P.cash = 0; fx.happy(s, -2);
      s._news.push(`個人の財布が空になり、会社から${fmt(need)}を立て替えた。暮らしを見直したほうがいい。`);
    }

    // 主人公
    updatePlayer(s, preTax);
    if (NA.s3) NA.s3.month(s);
    if (NA.s4) NA.s4.month(s);

    // 寄付・出資・人材の遅れてくる効果
    for (const sc of s.scholars) {
      if (!sc.arrived && s.turn - sc.turn >= 72 && chance(0.025 * sc.power)) { sc.arrived = true; queueEvent(s, 'scholar_return', {}); }
    }
    for (const a of s.angel) {
      if (!a.done && s.turn >= a.resolveAt) {
        a.done = true; const ok = chance(0.28 + s.player.stats.eye / 300);
        queueEvent(s, 'angel_result', { who: a.who, success: ok, amount: ok ? 10000000 * (3 + Math.floor(rnd() * 18)) : 0 });
      }
    }
    // 災害のあとの世間の目
    if (s.disaster && s.disaster.active && s.turn - s.disaster.turn >= 3) {
      s.disaster.active = false;
      if (!s.disaster.donated && s.attention >= 40) { fx.rep(s, 'common', -6 * fx.media(s)); s._news.push('「あれだけ稼いで、災害には知らん顔か」とネットで叩かれた。'); }
    }
    // 名誉の自動判定
    const worth = companyValue(s) + personalAssets(s).total;
    if (worth >= 1e10 && !s.honors.some(h => h.type === 'rich')) fx.honor(s, '長者番付入り', 'rich', `資産100億円を超え、長者番付に名前が載った`);
    if (worth >= 1e11 && !s.honors.some(h => h.type === 'rich2')) fx.honor(s, '長者番付・上位', 'rich2', `資産1000億円。長者番付の上位常連になった`);

    // 評判と世間の目
    for (const k in s.rep) fx.rep(s, k, -s.rep[k] * C.REP_DRIFT * 0.25);
    const h = homeById(P.homeId);
    if (h.culture) fx.rep(s, 'elite', 0.35);
    if (h.entrepreneur) fx.rep(s, 'industry', 0.35);
    for (const v of P.villas) if (homeById(v).elite) fx.rep(s, 'elite', 0.2);
    for (const i of P.interiors) if (interiorById(i).elite) fx.rep(s, 'elite', interiorById(i).elite);
    if (vehicleById(P.vehicleId).elite) fx.rep(s, 'elite', vehicleById(P.vehicleId).elite);
    const attTarget = (h.attention || 0) + P.villas.reduce((a, v) => a + (homeById(v).attention || 0), 0) + (vehicleById(P.vehicleId).attention || 0) + Math.min(25, Math.log10(Math.max(1, worth)) * 2 - 12);
    s.attention = clamp(s.attention + (Math.max(0, attTarget) - s.attention) * 0.05 - C.ATTENTION_DECAY * 0.3, 0, 100);

    // 履歴
    const pa = personalAssets(s);
    s.history.push({
      turn: s.turn, year: s.year, month: s.month,
      revenue, profit: preTax, tax, companyCash: s.company.cash, personal: pa.total,
      companyValue: companyValue(s), byBiz, salary: sal, capex: s._spend, interest,
    });
    s._spend = 0;

    // 警告と資金ショート
    const recent = s.history.slice(-3);
    const flow = recent.reduce((a, x, i, arr) => a + (i > 0 ? x.companyCash - arr[i - 1].companyCash : 0), 0) / Math.max(1, recent.length - 1);
    const fixed = s.businesses.reduce((a, b) => a + (b.last ? b.last.labor + b.last.rent + b.last.other : 0), 0) + P.salary;
    s.warning = null;
    s.crisis = s.company.cash < 0;
    if (s.crisis) { /* 資金ショート */ }
    else if (flow < 0 && s.company.cash + flow * 3 < 0) s.warning = `このままだと約${Math.max(1, Math.floor(s.company.cash / -flow))}か月で会社の現金が尽きます`;
    else if (s.company.cash < fixed * 0.8 && s.businesses.length) s.warning = `会社の現金が、毎月の固定費（${fmt(fixed)}）を下回っています`;

    // イベント
    rollEvents(s);

    // 報告
    report.news = s._news.slice();
    if (s._autoHandled && s._autoHandled.length) { report.eventResults.push(...s._autoHandled); s._autoHandled = []; }
    report.staffPay = staffPay;
    report.repDelta = {};
    for (const k in s.rep) report.repDelta[k] = s.rep[k] - prevRep[k];
    report.companyCash = s.company.cash; report.profit = preTax; report.tax = tax; report.salary = sal; report.personalCost = pcost; report.interest = interest;
    s.lastReport = report;

    // 時間を進める
    s.turn++; s.month++;
    if (s.month > 12) { s.month = 1; s.year++; }
    s.player.age += 1 / 12;
    s.monthly = freshMonthly();
    s.flags.restThisMonth = false;

    checkLifeEnd(s);
    return report;
  }

  function updatePlayer(s, profit) {
    const pl = s.player; const st = pl.stats; const P = s.personal;
    const home = homeById(P.homeId);
    let recover = 2 + home.stressRecover + (vehicleById(P.vehicleId).stressRecover || 0);
    let happyT = 48 + home.happy + (vehicleById(P.vehicleId).happy || 0);
    let healthBonus = 0;
    for (const v of P.villas) { const h = homeById(v); recover += h.stressRecover; happyT += h.happy; healthBonus += h.health || 0; }
    for (const i of P.interiors) { const it = interiorById(i); recover += it.stressRecover || 0; happyT += it.happy || 0; }
    if (NA.s3) { recover += NA.s3.recoverMod(s); happyT += NA.s3.happyMod(s); }
    const hasGym = P.interiors.includes('gym');

    const w = workload(s);
    const cap = C.STRESS_CAPACITY_BASE + st.vitality / 20;
    let dS = (w - cap) * 1.6 - recover * 0.6;
    if (s.warning || s.company.cash < 0) dS += 4;
    fx.stress(s, dS);

    const age = pl.age;
    let dH = -Math.max(0, age - C.HEALTH_AGE_START) * C.HEALTH_AGE_RATE * (1.35 - st.vitality / 100);
    if (pl.stress > 70) dH -= 0.5;
    if (pl.stress < 35) dH += 0.08;
    dH += healthBonus * 0.5 + (hasGym ? 0.06 : 0);
    const healthCap = 100 - Math.max(0, age - 35) * 1.1;
    pl.health = clamp(Math.min(pl.health + dH, Math.max(pl.health, healthCap)), 0, 100);

    // 幸福度：暮らし、仕事の調子、ストレス
    happyT += clamp(profit / Math.max(200000, Math.abs(profit) + 1) * 4, -4, 4);
    happyT -= pl.stress / 4;
    happyT += (s.bonus.glow || 0);
    s.bonus.glow = (s.bonus.glow || 0) * 0.9;
    if (P.homeId === 'oneroom' && age > 35) happyT -= 4;
    pl.happy = clamp(pl.happy + (happyT - pl.happy) * 0.1, 0, 100);
    s.legacy.happySum += pl.happy; s.legacy.happyN++;

    // 能力値の伸び
    const g = 1 + (P.interiors.includes('study') ? 0.5 : 0);
    const grow = (k, d) => fx.stat(s, k, d * g * (1 - st[k] / 115));
    grow('business', 0.03 * Math.min(5, s.businesses.length));
    grow('charm', 0.015 + (s.businesses.reduce((a, b) => a + b.morale, 0) / Math.max(1, s.businesses.length) > 65 ? 0.03 : 0));
    grow('negotiation', 0.01 + s.monthly.opened * 0.12);
    if (s.businesses.some(b => b.industry === 'furugi')) grow('eye', 0.05);
    if (hasGym) grow('vitality', 0.06);
    if (age > 45) fx.stat(s, 'vitality', -0.025);
  }

  function checkLifeEnd(s) {
    const pl = s.player;
    let p = 0;
    if (pl.health < 25) p += (25 - pl.health) / 600;
    if (pl.age >= 70) p += (pl.age - 70) / 1400;
    if (pl.health <= 0 || chance(p) || pl.age >= C.MAX_AGE) {
      s.ended = true; s.endReason = pl.health <= 0 || p > 0 ? 'death' : 'death';
      fx.chron(s, `${Math.floor(pl.age)}歳、静かに息を引き取った`, true);
      s.ending = computeLegacy(s);
    }
  }

  // ---------------- イベント ----------------
  function queueEvent(s, id, ctx) {
    const ev = NA.EVENTS.find(e => e.id === id);
    if (!ev) return;
    s.pending.push({ id, ctx: ctx || {}, title: ev.title, cat: ev.cat, major: !!ev.major, text: ev.text(s, ctx || {}) });
  }

  function rollEvents(s) {
    let n = 1;
    if (chance(C.EVENTS_EXTRA_CHANCE[0])) n++;
    if (chance(C.EVENTS_EXTRA_CHANCE[1])) n++;
    const used = new Set(s.pending.map(p => p.id));
    for (let i = 0; i < n; i++) {
      const cands = NA.EVENTS.filter(e => {
        if (used.has(e.id)) return false;
        const w = typeof e.weight === 'function' ? e.weight(s) : e.weight;
        if (!w) return false;
        if ((s.eventCooldowns[e.id] || -1) > s.turn) return false;
        try { return e.cond(s); } catch (err) { return false; }
      });
      if (!cands.length || chance(0.25)) { s._news.push(pick(NA.SMALL_NEWS)); continue; }
      const total = cands.reduce((a, e) => a + (typeof e.weight === 'function' ? e.weight(s) : e.weight), 0);
      let r = rnd() * total, ev = cands[0];
      for (const e of cands) { r -= (typeof e.weight === 'function' ? e.weight(s) : e.weight); if (r <= 0) { ev = e; break; } }
      const ctx = ev.setup(s, fx);
      if (ctx === null || (ctx && 'biz' in ctx && !ctx.biz)) continue;
      used.add(ev.id);
      s.eventCooldowns[ev.id] = s.turn + (ev.cooldown || 6);
      if (ev.id === 'rival' && ctx.biz && ctx.chain) addRival(s, ctx.chain, pick(ctx.biz.sites).loc, true);
      if (NA.s2 && NA.s2.managerHandle(s, ev, ctx)) { if (ev.after) ev.after(s); continue; }
      s.pending.push({ id: ev.id, ctx: serializeCtx(ctx), title: ev.title, cat: ev.cat, major: !!ev.major, text: ev.text(s, ctx) });
      if (ev.after) ev.after(s);
    }
  }

  // セーブできるよう、事業は id で持つ
  function serializeCtx(ctx) { const o = { ...ctx }; if (ctx.biz) { o.bizId = ctx.biz.id; delete o.biz; } return o; }
  function hydrateCtx(s, ctx) { const o = { ...ctx }; if (ctx.bizId != null) o.biz = s.businesses.find(b => b.id === ctx.bizId); return o; }

  function choiceAvailable(s, pend, i) {
    const ev = NA.EVENTS.find(e => e.id === pend.id); const ch = ev.choices[i];
    if (!ch.req) return true;
    try { return ch.req(s, hydrateCtx(s, pend.ctx)); } catch (e) { return false; }
  }

  function resolveEvent(s, i) {
    const pend = s.pending.shift(); if (!pend) return null;
    const ev = NA.EVENTS.find(e => e.id === pend.id);
    const ctx = hydrateCtx(s, pend.ctx);
    if (ctx.bizId != null && !ctx.biz) return { title: pend.title, text: '（対象の事業はもうない）' };
    s._repDelta = {};
    const ch = ev.choices[i];
    const result = ch.effect(s, ctx, fx);
    const out = { title: pend.title, cat: pend.cat, choice: ch.label, text: result, repDelta: { ...s._repDelta } };
    if (s.lastReport) s.lastReport.eventResults.push(out);
    if (s.crisis && s.company.cash >= 0) s.crisis = false;
    return out;
  }

  function autoChoice(s, pend) {
    const ev = NA.EVENTS.find(e => e.id === pend.id);
    if (ev.autoPick != null && choiceAvailable(s, pend, ev.autoPick)) return ev.autoPick;
    for (let i = 0; i < ev.choices.length; i++) if (choiceAvailable(s, pend, i)) return i;
    return 0;
  }

  // ---------------- プレイヤーの行動 ----------------
  const ok = (msg) => ({ ok: true, msg });
  const ng = (msg) => ({ ok: false, msg });
  const biz = (s, id) => s.businesses.find(b => b.id === id);

  function spendCompany(s, cost) { if (s.company.cash < cost) return false; s.company.cash -= cost; s._spend += cost; return true; }
  function spendPersonal(s, cost) { if (s.personal.cash < cost) return false; s.personal.cash -= cost; return true; }

  const actions = {
    openSite(s, id, loc, lot) {
      const b = biz(s, id); const I0 = ind(b);
      if (I0.single) return ng(`${I0.siteWord}はひとつしか持てません`);
      if (I0.onlyLoc) loc = I0.onlyLoc;
      if (lot != null) { if (!lotOk(s, lot, b.industry)) return ng('その物件は空いていません'); loc = cityOf(s).tiles[lot].d; if (I0.onlyLoc && loc !== I0.onlyLoc) return ng('農場は郊外（みどり野）にしか作れません'); }
      else { lot = pickLot(s, loc, null, b.industry); if (lot == null) return ng(`${NA.CITY.DISTRICTS[loc].name}には空き物件がありません`); }
      const cost = siteOpenCost(s, b, loc, lot);
      if (!spendCompany(s, cost)) return ng(`会社の現金が足りません（${fmt(cost)}必要）`);
      addSite(b, loc, s, lot); s.monthly.opened++; s.bonus.nextSiteDiscount = 0;
      if (b.sites.length === 1 || b.model === 'rooms') fx.attention(s, 1);
      return ok(`${C.LOCATIONS[loc].name}（${C.LOCATIONS[loc].area}）に${ind(b).siteWord}を出した（${fmt(cost)}）`);
    },
    closeSite(s, id, idx) {
      const b = biz(s, id);
      if (b.sites.length <= 1) return ng('最後の拠点は閉められません。事業ごと売却してください');
      const site = b.sites[idx];
      let back = 0;
      if (site.value) back = site.value * 0.92 * b.share;
      else back = ind(b).openCost * C.LOCATIONS[site.loc].open * 0.15 * b.share;
      b.sites.splice(idx, 1); s.company.cash += back;
      fx.rep(s, 'common', -0.5);
      return ok(`${C.LOCATIONS[site.loc].name}の${ind(b).siteWord}を閉めた（${fmt(back)}が戻った）`);
    },
    setPrice(s, id, p) { biz(s, id).price = p; return ok('価格帯を変えた'); },
    setWage(s, id, w) { biz(s, id).wage = w; return ok('給与水準を変えた'); },
    bulkWage(s, w) { for (const b of s.businesses) b.wage = w; return ok('全事業の給与水準を変えた'); },
    bulkPrice(s, p) { for (const b of s.businesses) b.price = p; return ok('全事業の価格帯を変えた'); },
    investQuality(s, id, t) {
      const b = biz(s, id); const T = C.QUALITY_INVEST[t]; const cost = round(T.perSite * Math.pow(b.sites.length, 0.8) * costScale(b) * b.share, 10000);
      if (s.monthly.actedBiz[id + 'q']) return ng('品質への投資は月1回まで');
      if (!spendCompany(s, cost)) return ng(`会社の現金が足りません（${fmt(cost)}必要）`);
      b.quality = clamp(b.quality + T.gain * Math.max(0.1, 1 - Math.pow(b.quality / 100, 2)), 0, 100); s.monthly.actedBiz[id + 'q'] = true;
      return ok(`品質に${fmt(cost)}を投じた`);
    },
    advertise(s, id, t) {
      const b = biz(s, id); const T = C.AD_SPEND[t]; const cost = round(T.perSite * Math.pow(b.sites.length, 0.8) * costScale(b) * b.share, 10000);
      if (s.monthly.actedBiz[id + 'a']) return ng('広告は月1回まで');
      if (!spendCompany(s, cost)) return ng(`会社の現金が足りません（${fmt(cost)}必要）`);
      b.awareness = clamp(b.awareness + T.gain * (1 - b.awareness / 130), 0, 100); s.monthly.actedBiz[id + 'a'] = true;
      return ok(`広告に${fmt(cost)}を出した`);
    },
    inspect(s, id) {
      const b = biz(s, id); const c = inspectCost(b);
      if (s.monthly.inspected.includes(id)) return ng('今月はもう視察した');
      if (s.monthly.inspectUsed + c > inspectPoints(s)) return ng('今月の視察ポイントが足りません（乗り物を良くすると増える）');
      s.monthly.inspectUsed += c; s.monthly.inspected.push(id);
      if (b.sites.some(x => x.small)) { s.flags.stallVisits = (s.flags.stallVisits || 0) + (s.player.age >= 60 ? 1 : 0); s.flags.stallLast = s.turn; }
      return ok(`「${b.name}」を視察した。月末に品質と士気が上がる`);
    },
    special(s, id) {
      const b = biz(s, id); const I = ind(b); const SP = I.special;
      if (b.specialReadyAt > s.turn) return ng(`あと${b.specialReadyAt - s.turn}か月は使えない`);
      const cost = round((SP.cost + SP.perSite * b.sites.length) * b.share, 10000);
      if (!spendCompany(s, cost)) return ng(`会社の現金が足りません（${fmt(cost)}必要）`);
      b.specialReadyAt = s.turn + SP.cooldown;
      const st = s.player.stats; let msg;
      if (b.industry === 'ramen') {
        const p = 0.35 + (st.business + st.eye) / 400;
        if (chance(0.1 + st.eye / 600)) { b.quality = clamp(b.quality + 10, 0, 100); b.awareness = clamp(b.awareness + 18, 0, 100); b.boostUntil = s.turn + 3; msg = '大当たり！ 新作「焦がし味噌の灯浦ブラック」に行列ができた。3か月、客が大幅に増える'; fx.chron(s, `新メニューが大ヒットした`); }
        else if (chance(p)) { b.quality = clamp(b.quality + 6, 0, 100); b.awareness = clamp(b.awareness + 6, 0, 100); msg = '新メニューは好評だ。常連が「これはうまい」と唸った'; }
        else { b.quality = clamp(b.quality - 2, 0, 100); msg = '試作は空回りした。「前のほうがよかった」という声も'; }
        fx.stat(s, 'eye', 0.5);
      } else if (b.industry === 'furugi') {
        if (chance(0.3 + st.eye / 120)) { b.quality = clamp(b.quality + 12, 0, 100); b.cogsMod = -0.08; b.cogsModUntil = s.turn + 6; msg = '掘り出し物の山！ 品揃えが一新し、半年間は仕入れ値も安い'; }
        else if (chance(0.45)) { b.quality = clamp(b.quality - 5, 0, 100); fx.rep(s, 'industry', -2); msg = '偽物をつかまされた。棚の一角がまるごと売り物にならない'; }
        else { b.quality = clamp(b.quality + 4, 0, 100); msg = 'そこそこの収穫だった'; }
        fx.stat(s, 'eye', 1);
      } else if (b.industry === 'juku') {
        b.quality = clamp(b.quality + 14 * (1 - b.quality / 140), 0, 100); b.morale = clamp(b.morale + 4, 0, 100); fx.rep(s, 'industry', -3);
        msg = `カリスマ講師・神崎 透真を引き抜いた。生徒の目の色が変わった`;
      } else if (b.industry === 'realestate') {
        b.quality = clamp(b.quality + 10, 0, 100); b.awareness = clamp(b.awareness + 8, 0, 100); b.valueMod *= 1.04;
        msg = 'ガラス張りのエントランスに生まれ変わった。資産価値も見直された';
      } else if (b.industry === 'hotel') {
        fx.rep(s, 'elite', 6); b.awareness = clamp(b.awareness + 10, 0, 100); fx.attention(s, 3);
        msg = '財界人と文化人が集う一夜になった。上流の間で評判が広まる';
      } else if (b.industry === 'agri') {
        if (chance(0.35 + st.eye / 250)) { b.quality = clamp(b.quality + 10, 0, 100); b.cogsMod = -0.05; b.cogsModUntil = s.turn + 12; b.awareness = clamp(b.awareness + 6, 0, 100); msg = '「灯浦あかりトマト」が生まれた。直売所に行列ができ、一年は仕入れも安い'; }
        else { b.quality = clamp(b.quality + 3, 0, 100); msg = '土は少しよくなった。看板商品にはまだ遠い'; }
      } else if (b.industry === 'media') {
        for (const x of b.sites) x.students *= 1.15;
        for (const x of s.businesses) x.awareness = clamp(x.awareness + 4, 0, 100);
        if (chance(0.25)) { queueEvent(s, 'media_scoop', { bizId: b.id }); msg = '特集の取材中に、とんでもないネタを掴んだ記者がいる'; }
        else msg = '特集号は完売した。読者が増え、グループ全体の名前も売れた';
      } else if (b.industry === 'it') {
        b.bigBet = true; b.awareness = clamp(b.awareness + 8, 0, 100);
        msg = '次の新作に社運を賭けた。発売日の電車広告もすでに押さえた';
      } else if (b.industry === 'talent') {
        const t = NA.s2.actions.audition(s, b.id);
        if (!t) { s.company.cash += cost; b.specialReadyAt = s.turn; return ng(`所属タレントがいっぱいです（${ind(b).siteWord}を増やすと枠が広がる）`); }
        msg = `新人の${t.type}・${t.name}（${Math.floor(t.age)}歳）が所属した。${t.pot >= 88 ? '審査員全員が息をのんだ。とんでもない原石かもしれない' : t.pot >= 65 ? '光るものがある' : '素朴だが、伸びしろはある'}`;
      } else if (b.industry === 'sports') {
        b.quality = clamp(b.quality + 15 * (1 - b.quality / 140), 0, 100); b.awareness = clamp(b.awareness + 10, 0, 100); b.boostUntil = s.turn + 6; fx.attention(s, 4); fx.rep(s, 'common', 2);
        msg = 'ライバル球団の主砲を獲得した。入団会見に記者が百人集まった';
      }
      return ok(`${SP.name}（${fmt(cost)}）：${msg}`);
    },
    enterIndustry(s, indId, method, loc, lot) {
      const chk = entryCheck(s, indId); if (!chk.ok) return ng(chk.why);
      const I1 = NA.INDUSTRIES[indId];
      if (I1.onlyLoc) loc = I1.onlyLoc;
      if (lot != null && !I1.single) { if (!lotOk(s, lot, indId)) return ng('その物件は空いていません'); loc = cityOf(s).tiles[lot].d; if (I1.onlyLoc && loc !== I1.onlyLoc) return ng('農場は郊外（みどり野）にしか作れません'); }
      if (I1.single) lot = null;
      if (method === 'joint' && s.rep.industry < 20 && !s.flags.jointPass) return ng('共同経営には業界内の評判+20以上が必要（人脈の「商工会議所の会頭」に紹介を頼む手もある）');
      if (method === 'joint' && s.rep.industry < 20) s.flags.jointPass = false;
      const cost = entryCost(s, indId, method, loc);
      if (!spendCompany(s, cost)) return ng(`会社の現金が足りません（${fmt(cost)}必要）`);
      const b = startBusiness(s, indId, loc, false, { share: method === 'joint' ? 0.5 : 1, lot });
      s.bonus.nextSiteDiscount = 0;
      if (method === 'acquire') {
        if (!I1.single) { addSite(b, loc, s); if (b.model !== 'project' && b.model !== 'talent') addSite(b, I1.onlyLoc || pick(Object.keys(C.LOCATIONS)), s); }
        b.quality = 50; b.awareness = 40; b.morale = 52;
        for (const st of b.sites) st.students = b.model === 'stock' ? (I1.baseStudents * 0.4) : 0;
        b.name = { ramen: '中華そば 丸福', furugi: 'ユーズド・ハーバー', juku: '進学会ステップ', realestate: '灯浦興産', hotel: 'ホテル潮騒', agri: 'みどり野農産', media: '灯浦ウィークリー', it: 'ピクセル灯浦', talent: 'スターライト企画', sports: '灯浦シーガルズ' }[indId] + (I1.single ? '' : `（${s.player.sei}グループ）`);
      }
      if (NA.s2) NA.s2.started(s, b, method);
      if (method === 'joint') { b.awareness = 25; b.quality = 48; fx.rep(s, 'industry', 3); }
      fx.chron(s, `${NA.INDUSTRIES[indId].name}に進出した（${NA.ENTRY_METHODS[method].name}）`, true);
      fx.rep(s, 'industry', 2);
      return ok(`「${b.name}」で${NA.INDUSTRIES[indId].name}に参入した（${fmt(cost)}）`);
    },
    sellBusiness(s, id, fire) {
      const b = biz(s, id);
      if (s.businesses.length <= 1 && !fire) return ng('最後の事業は売れません（破産の画面からは可能）');
      const v = round(bizValue(s, b) * (fire ? 0.7 : 0.9), 10000);
      s.company.cash += v; s.businesses = s.businesses.filter(x => x !== b);
      fx.chron(s, `「${b.name}」を${fmt(v)}で売却した`);
      fx.rep(s, 'industry', fire ? -3 : 0);
      return ok(`「${b.name}」を${fmt(v)}で売った`);
    },
    buyoutPartner(s, id) {
      const b = biz(s, id); if (b.share >= 1) return ng('共同経営ではありません');
      const v = round(bizValue(s, b) * 1.2, 10000);
      if (!spendCompany(s, v)) return ng(`会社の現金が足りません（${fmt(v)}必要）`);
      b.share = 1; return ok(`共同経営者の持ち分を${fmt(v)}で買い取った。これで100%自社だ`);
    },
    // ---- 暮らし ----
    buyHome(s, hid) {
      const h = homeById(hid); const P = s.personal;
      if (h.kind === 'villa') {
        if (P.villas.includes(hid)) return ng('すでに持っています');
        const price = round(h.price * s.economy.land, 10000);
        if (!spendPersonal(s, price)) return ng(`個人の現金が足りません（${fmt(price)}必要）`);
        P.villas.push(hid); P.villaValues[hid] = price * 0.9;
        fx.attention(s, (h.attention || 0) * 0.5);
        fx.chron(s, `${h.name}（${h.place}）を手に入れた`, h.grade >= 7);
        return ok(`${h.name}を買った（${fmt(price)}）`);
      }
      if (P.homeId === hid) return ng('今住んでいます');
      // 今の家を売る
      let back = P.homeValue || 0; const price = round(h.price * s.economy.land, 10000);
      if (P.cash + back < price) return ng(`個人の現金が足りません（今の家の売却分を入れても${fmt(price - back - P.cash)}不足）`);
      P.cash += back - price; P.homeValue = h.price ? price * 0.9 : 0; P.homeId = hid; assignHome(s);
      fx.attention(s, (h.attention || 0) * 0.5);
      fx.chron(s, `${h.name}（${h.place}）に引っ越した`, h.grade >= 4);
      for (const i of [...P.interiors]) if (interiorById(i).minGrade > homeGrade(s)) { P.interiors = P.interiors.filter(x => x !== i); }
      return ok(`${h.name}に引っ越した${back ? `（前の家は${fmt(back)}で売れた）` : ''}`);
    },
    sellVilla(s, hid) {
      const P = s.personal; if (!P.villas.includes(hid)) return ng('持っていません');
      const v = P.villaValues[hid] || 0; P.cash += v; P.villas = P.villas.filter(x => x !== hid); delete P.villaValues[hid];
      return ok(`${homeById(hid).name}を${fmt(v)}で手放した`);
    },
    buyInterior(s, iid) {
      const it = interiorById(iid); const P = s.personal;
      if (P.interiors.includes(iid)) return ng('すでにあります');
      if (homeGrade(s) < it.minGrade) return ng('今の住まいには置けません');
      if (!spendPersonal(s, it.price)) return ng(`個人の現金が足りません（${fmt(it.price)}必要）`);
      P.interiors.push(iid); fx.happy(s, 2);
      return ok(`${it.name}を手に入れた`);
    },
    removeInterior(s, iid) { const P = s.personal; P.interiors = P.interiors.filter(x => x !== iid); return ok(`${interiorById(iid).name}をやめた`); },
    buyVehicle(s, vid) {
      const v = vehicleById(vid); const P = s.personal;
      if (P.vehicleId === vid) return ng('今乗っています');
      const back = (vehicleById(P.vehicleId).price || 0) * 0.5;
      if (P.cash + back < v.price) return ng(`個人の現金が足りません（下取り込みで${fmt(v.price - back - P.cash)}不足）`);
      P.cash += back - v.price; P.vehicleId = vid; fx.attention(s, v.attention * 0.3);
      if (v.price >= 5e8) fx.chron(s, `${v.name}を手に入れた`, true);
      return ok(`${v.name}に乗り換えた${back ? `（下取り${fmt(back)}）` : ''}`);
    },
    learn(s, lid, stat) {
      const L = NA.LEARNING.find(x => x.id === lid);
      if (s.monthly.learned) return ng('学びは月1回まで');
      if (!spendPersonal(s, L.price)) return ng(`個人の現金が足りません（${fmt(L.price)}必要）`);
      const g = L.gain * (s.personal.interiors.includes('study') ? 1.5 : 1);
      fx.stat(s, stat, g); fx.stress(s, L.stress); s.monthly.learned = true;
      if (L.rep) for (const k in L.rep) fx.rep(s, k, L.rep[k]);
      return ok(`${L.name}で${STAT_NAMES[stat]}が${g.toFixed(1)}上がった`);
    },
    party(s, pid) {
      if (!homeById(s.personal.homeId).party) return ng('パーティーは邸宅でしか開けません');
      if (s.monthly.party) return ng('パーティーは月1回まで');
      const p = NA.PARTIES.find(x => x.id === pid);
      if (!spendPersonal(s, p.price)) return ng(`個人の現金が足りません（${fmt(p.price)}必要）`);
      for (const k in p.rep) fx.rep(s, k, p.rep[k]);
      fx.attention(s, 2); fx.happy(s, 3); s.monthly.party = true;
      if (NA.s2 && chance(0.55)) { const key = Object.entries(p.rep).sort((a, b) => b[1] - a[1])[0][0]; const c = NA.s2.meetFrom(s, 'party', key); if (c) { const d = NA.s2.contactDef(c.cid); return ok(`${p.name}。${d.title}の${d.name}と意気投合した（人脈カードに加わった）`); } }
      const lines = ['シャンパンの泡の向こうで、思いがけない縁が生まれた。', '庭で話し込んだ二人の客が、意気投合して帰っていった。', '「また呼んでくださいね」と、何人もが言った。'];
      return ok(`${p.name}。${pick(lines)}`);
    },
    vacation(s, vid) {
      const v = NA.VACATIONS.find(x => x.id === vid);
      if (s.monthly.vacation) return ng('今月はもう休暇を取った');
      if (s.monthly.inspected.length) return ng('今月はもう視察に出ている（休暇は視察しない月に）');
      if (!spendPersonal(s, v.price)) return ng(`個人の現金が足りません（${fmt(v.price)}必要）`);
      fx.stress(s, v.stress); fx.happy(s, v.happy); if (v.attention) fx.attention(s, v.attention); s.monthly.vacation = true;
      return ok(`${v.name}へ。心がほどけていく`);
    },
    setSalary(s, amt) { s.personal.salary = amt; return ok(`役員報酬を月${fmt(amt)}にした`); },
    dividend(s, amt) {
      if (s.company.cash < amt) return ng('会社の現金が足りません');
      s.company.cash -= amt; const net = amt * (1 - C.DIVIDEND_TAX); s.personal.cash += net;
      return ok(`臨時配当で${fmt(net)}を受け取った（税${fmt(amt - net)}）`);
    },
    inject(s, amt) {
      if (!spendPersonal(s, amt)) return ng('個人の現金が足りません');
      s.company.cash += amt; return ok(`個人資産から${fmt(amt)}を会社に入れた`);
    },
    shortLoan(s, amt) {
      const lim = shortLoanLimit(s);
      if (amt > lim) return ng(`借りられるのは${fmt(lim)}までです`);
      s.loans.push({ kind: 'short', amount: amt, rate: C.SHORT_LOAN_RATE * ((s.bonus.shortRateUntil || 0) > s.turn ? 0.5 : 1), months: 6, left: 6 });
      s.company.cash += amt; fx.rep(s, 'industry', -1);
      return ok(`高金利の短期借入で${fmt(amt)}を借りた（月2%、6か月後に一括返済）`);
    },
    bankLoan(s, amt) {
      const lim = bankLoanLimit(s);
      if (s.rep.industry < -20) return ng('業界内の評判が低すぎて、銀行が相手にしてくれない');
      if (amt > lim) return ng(`銀行が貸してくれるのは${fmt(lim)}までです`);
      s.loans.push({ kind: 'bank', amount: amt, rate: C.BANK_LOAN_RATE * ((s.bonus.creditUntil || 0) > s.turn ? 0.75 : 1), months: 60, left: 60 });
      s.company.cash += amt;
      return ok(`灯浦信用金庫から${fmt(amt)}を借りた（月0.6%、5年で返済）`);
    },
    friendLoan(s) {
      if (s.turn - s.friendLoanTurn < C.FRIEND_LOAN_COOLDOWN) return ng(`知人に頼れるのは5年に1度まで（あと${C.FRIEND_LOAN_COOLDOWN - (s.turn - s.friendLoanTurn)}か月）`);
      const amt = Math.max(1000000, round(monthlyFixed(s) * 3, 100000));
      s.friendLoanTurn = s.turn;
      s.loans.push({ kind: 'friend', amount: amt, rate: 0, months: 24, left: 24 });
      s.company.cash += amt; fx.rep(s, 'industry', -3); fx.happy(s, -3);
      return ok(`古い友人に頭を下げ、${fmt(amt)}を無利子で借りた（2年で返す）。「出世払いでいいよ」`);
    },
    repayLoan(s, idx) {
      const l = s.loans[idx]; if (!l) return ng('');
      if (!spendCompany(s, l.amount)) return ng('会社の現金が足りません');
      s.loans.splice(idx, 1); return ok('借入を返済した');
    },
    donate(s, did, amt) {
      const D = NA.DONATIONS.find(x => x.id === did);
      if (D.disasterOnly && !(s.disaster && s.disaster.active)) return ng('いまは災害が起きていません');
      if (!spendPersonal(s, amt)) return ng(`個人の現金が足りません（${fmt(amt)}必要）`);
      const power = Math.log10(amt / 1e5) + 1;
      s.donations.total += amt; s.donations.byType[did] = (s.donations.byType[did] || 0) + amt;
      if (D.local) s.donations.local += amt;
      // 同じ先への連打は効きが落ちる
      const recent = s.donations.log.filter(l => l.id === did && s.turn - l.turn < 12).length;
      const p = power * Math.pow(0.6, recent);
      const res = D.effect(s, amt, p, fx);
      s.donations.log.push({ id: did, amt, turn: s.turn });
      s.donations.results.unshift({ turn: s.turn, year: s.year, month: s.month, name: D.name, amt, text: res });
      if (NA.s2 && amt >= 1e6 && chance(0.4)) NA.s2.meetFrom(s, 'donate', did);
      s.bonus.glow = (s.bonus.glow || 0) + p * 1.5;
      fx.attention(s, p * 0.6);
      if (amt >= 1e8) fx.chron(s, `${D.org}に${fmt(amt)}を寄付した`, amt >= 1e9);
      // 偽善の判定
      const low = s.businesses.some(b => b.wage === 'low');
      const scandal = (s.flags.scandalUntil || 0) > s.turn;
      const risk = ((low ? 0.18 : 0) + (scandal ? 0.3 : 0)) * (0.5 + s.attention / 100);
      if (risk > 0 && chance(risk)) { queueEvent(s, 'hypocrisy', {}); }
      return ok(`${D.org}に${fmt(amt)}を寄付した。${res}`);
    },
    retire(s) {
      if (s.player.age < C.RETIRE_MIN_AGE) return ng(`${C.RETIRE_MIN_AGE}歳から引退できます`);
      s.ended = true; s.endReason = 'retire';
      fx.chron(s, `${Math.floor(s.player.age)}歳で引退し、経営の第一線を退いた`, true);
      s.ending = computeLegacy(s);
      return ok('引退した');
    },
  };

  function costScale(b) { return { rent: 20, rooms: 25, team: 60, project: 8, talent: 4 }[b.model] || (b.industry === 'media' ? 6 : 1); }
  function monthlyFixed(s) { return s.businesses.reduce((a, b) => a + (b.last ? b.last.labor + b.last.rent + b.last.other : 0), 0) + s.personal.salary; }
  function bankLoanLimit(s) {
    const used = s.loans.filter(l => l.kind === 'bank').reduce((a, l) => a + l.amount, 0);
    const base = Math.max(0, companyValue(s) + used) * C.BANK_LOAN_LIMIT * (1 + s.rep.industry / 200) * ((s.bonus.creditUntil || 0) > s.turn ? 1.6 : 1);
    return Math.max(0, round(base - used, 1000000));
  }
  function shortLoanLimit(s) {
    const used = s.loans.filter(l => l.kind === 'short').reduce((a, l) => a + l.amount, 0);
    const base = Math.max(3000000, s.businesses.reduce((a, b) => a + bizValue(s, b), 0) * 0.3) * (1 + s.rep.industry / 200);
    return Math.max(0, round(base - used, 100000));
  }

  // ---------------- 破産 ----------------
  function analyzeBankruptcy(s) {
    const H = s.history; const last = H.slice(-36);
    const lines = [];
    const perBiz = [];
    const ids = new Set(); last.forEach(h => Object.keys(h.byBiz).forEach(k => ids.add(k)));
    for (const id of ids) {
      const series = last.map(h => ({ turn: h.turn, y: h.year, m: h.month, ...(h.byBiz[id] || {}) })).filter(x => x.name);
      if (series.length < 2) continue;
      let peak = series[0]; for (const x of series) if (x.profit > peak.profit) peak = x;
      const end = series[series.length - 1];
      let worsen = series.find(x => x.turn > peak.turn && x.profit < peak.profit * 0.6) || end;
      const d = {
        '売上の減少': (peak.rev - end.rev),
        '原価の増加': end.cogs - peak.cogs,
        '人件費の増加': end.labor - peak.labor,
        '家賃の増加': end.rent - peak.rent,
        'その他経費の増加': end.other - peak.other,
      };
      let cause = '売上の減少', mx = -Infinity; for (const k in d) if (d[k] > mx) { mx = d[k]; cause = k; }
      perBiz.push({ name: end.name, peak, worsen, end, cause, amount: mx, series });
    }
    perBiz.sort((a, b) => a.end.profit - b.end.profit);
    const capex = last.reduce((a, h) => a + (h.capex || 0), 0);
    const salary = last.reduce((a, h) => a + (h.salary || 0), 0);
    const interest = last.reduce((a, h) => a + (h.interest || 0), 0);
    const profit = last.reduce((a, h) => a + h.profit, 0);
    if (perBiz[0] && perBiz[0].end.profit < 0) {
      const w = perBiz[0];
      lines.push(`いちばんの穴は「${w.name}」。${w.worsen.y}年${w.worsen.m}月ごろから悪化し、最後は月${fmt(w.end.profit)}の赤字だった。主な原因は${w.cause}（月${fmt(w.amount)}）。`);
    }
    if (capex > Math.max(0, profit) * 1.2 && capex > 0) lines.push(`直近3年の出店・投資・広告に${fmt(capex)}を使った。稼ぐ力（同期間の利益${fmt(profit)}）を上回る勢いで攻めすぎた。`);
    if (salary > Math.abs(profit) * 0.5 && salary > 0) lines.push(`役員報酬として${fmt(salary)}を会社から引き出していた。暮らしの水準が会社の体力を上回っていたかもしれない。`);
    if (interest > 0) lines.push(`借入の利息に${fmt(interest)}を払っていた。`);
    if (s.economy.value < -0.3) lines.push('不況の波が重なったのも痛かった。');
    if (!lines.length) lines.push('小さなほころびが積み重なった。');
    return { turn: s.turn, year: s.year, month: s.month, age: Math.floor(s.player.age), lines, perBiz: perBiz.map(p => ({ name: p.name, cause: p.cause, peak: `${p.peak.y}年${p.peak.m}月`, worsen: `${p.worsen.y}年${p.worsen.m}月`, endProfit: p.end.profit, series: p.series.map(x => x.profit) })), cashSeries: last.map(h => h.companyCash) };
  }

  function declareBankruptcy(s) {
    const a = analyzeBankruptcy(s);
    s.bankruptcies.push(a);
    fx.chron(s, `${Math.floor(s.player.age)}歳、破産。すべてを失った`, true);
    s.businesses = []; s.loans = []; s.company.cash = 0;
    s.staff = []; for (const c of (s.contacts || [])) c.favor = clamp(c.favor - 15, 0, 100);
    const P = s.personal;
    P.cash = Math.min(Math.max(P.cash, 0), C.BANKRUPT_RESTART_CASH);
    P.homeId = 'oneroom'; assignHome(s); P.homeValue = 0; P.villas = []; P.villaValues = {}; P.vehicleId = 'bicycle'; P.interiors = P.interiors.filter(i => interiorById(i).minGrade <= 1);
    P.salary = C.START_SALARY;
    if (NA.s3) NA.s3.onBankrupt(s);
    fx.rep(s, 'industry', -30); fx.rep(s, 'elite', -15); s.attention = clamp(s.attention + 15, 0, 100);
    fx.happy(s, -20); fx.stress(s, 15);
    s.crisis = false; s.warning = null; s.pending = [];
    s.needRestart = true;
    return a;
  }

  function restart(s, starter, loc) {
    s.company.cash = 500000;
    const b = startBusiness(s, starter, loc, true);
    s.needRestart = false;
    fx.chron(s, `どん底から、もう一度「${b.name}」を始めた`, true);
  }

  // ---------------- レガシーとエンディング ----------------
  function computeLegacy(s) {
    const V = Math.max(0, companyValue(s));
    const pa = personalAssets(s);
    const lg10 = x => Math.log10(Math.max(1, x));
    const avgHappy = s.legacy.happyN ? s.legacy.happySum / s.legacy.happyN : s.player.happy;
    const gen = s.generation || 1;
    const B = s.genBase || { donations: 0, local: 0, V0: 0, turn: 0, bankrupt: 0 };
    const myHonors = s.honors.filter(h => (h.gen || 1) === gen);
    const buildings = myHonors.filter(h => h.type === 'building').length;
    const don = s.donations.total - B.donations, donLocal = s.donations.local - B.local;
    const parts = {
      business: Math.round(Math.max(0, (lg10(V) - 6) * 90 - (B.V0 > 1e6 ? (lg10(B.V0) - 6) * 60 : 0)) + s.businesses.length * 10),
      charity: Math.round(Math.max(0, lg10(don) - 5) * 70 + buildings * 40 + (s.foundation ? Math.min(150, (s.turn - s.foundation.turn) / 12 * 6) : 0)),
      honor: Math.round((() => { const seen = {}; return myHonors.filter(h => h.type !== 'building').reduce((a, h) => { const pts = ((NA.HONOR_DEFS || []).find(d => d.type === h.type) || { pts: 30 }).pts; const n = seen[h.type] = (seen[h.type] || 0) + 1; return a + pts * (n === 1 ? 1 : n <= 4 ? 0.3 : 0); }, 0); })()),
      family: Math.round(avgHappy * 1.4 + (NA.s3 ? NA.s3.familyScore(s) : 0)),
      culture: NA.s3 ? NA.s3.cultureScore(s) : 0,
      people: Math.round(s.legacy.people * 40 + s.scholars.filter(x => x.turn >= B.turn).reduce((a, x) => a + x.count, 0) * 4 + (s.staff || []).reduce((a, p) => a + Math.min(40, (s.turn - (p.hiredTurn || s.turn)) / 6), 0)),
      town: Math.round(Math.max(0, s.rep.common + 20) * 1.5 + Math.max(0, lg10(donLocal) - 5) * 30),
    };
    const total = Object.values(parts).reduce((a, x) => a + x, 0);
    const worth = V + pa.total;
    const inheritTax = Math.max(0, pa.total + V - C.INHERITANCE_FREE) * C.INHERITANCE_RATE;
    const fam = s.family || { children: [] };
    const kids = fam.children.filter(c => !c.gone);
    const heir = NA.s3 && fam.heirId ? NA.s3.childById(s, fam.heirId) : null;
    let id = 'ordinary';
    if (worth >= 1e10 && avgHappy < 45 && parts.charity < 150 && parts.family < 120) id = 'lonely';
    else if (s.bankruptcies.length > B.bankrupt && V >= 1e9) id = 'comeback';
    else {
      const cand = [
        ['philanthropist', parts.charity >= 220 ? parts.charity * 1.3 : 0],
        ['empire', V >= 3e10 ? parts.business : 0],
        ['townhero', s.rep.common >= 50 && donLocal >= 1e7 ? parts.town * 1.4 : 0],
        ['family', fam.spouse && fam.spouse.bond >= 60 && kids.length && kids.every(c => c.bond >= 55) ? parts.family * 1.2 : 0],
        ['collector', parts.culture >= 180 ? parts.culture * 1.1 : 0],
      ].sort((a, b) => b[1] - a[1]);
      if (cand[0][1] > 0) id = cand[0][0];
    }
    if (NA.s4) { const hid = NA.s4.hiddenEnding(s, { total, companyValue: V, avgHappy }); if (hid) id = hid; }
    const heirInfo = heir && !heir.gone ? { name: `${s.player.sei} ${heir.mei}`, score: NA.s3.heirScore(s, heir), trait: heir.trait } : null;
    return { id, total, parts, avgHappy, worth, companyValue: V, personal: pa.total, inheritTax, reason: s.endReason, age: Math.floor(s.player.age), heir: heirInfo, foundation: s.foundation ? s.foundation.endow : 0, gifts: s.giftsTotal || 0, gen, dynasty: (s.dynasty || []).reduce((a, d) => a + d.total, 0) + total };
  }

  NA.ENDINGS = {
    philanthropist: { title: '慈善家', text: '稼いだお金は、いつも誰かのもとへ流れていった。あなたの名前は、看板ではなく、人々の暮らしの中に残った。' },
    empire: { title: '帝国の創業者', text: '屋台ひとつから始まったグループは、灯浦の街並みそのものになった。教科書に載るのは、あなたの会社の名前だ。' },
    townhero: { title: '愛された町の名士', text: '祭りの夜、商店街の誰もがあなたの名前を知っている。「あの人がいたから、この町は元気だった」' },
    lonely: { title: '孤独な大富豪', text: '金庫は満ちていた。けれど、最後の夜に手を握ってくれる人は、そばにいなかった。' },
    comeback: { title: 'どん底からの再起', text: '一度はすべてを失った。それでも立ち上がった背中を、若い経営者たちは今も語り継いでいる。' },
    family: { title: '家族に囲まれて', text: '会社の数字より、食卓の笑い声を大事にした。最期の日、手を握る家族の数が、あなたの成功の証だった。' },
    collector: { title: '名品の守り手', text: 'あなたが集めた品々は、美術館の一室で今日も静かに光っている。百年後の誰かが、その前で足を止めるだろう。' },
    ordinary: { title: 'ささやかな一代', text: '大きな名声はなかった。けれど、店の灯りの下で笑った日々は、たしかにあなたのものだった。' },
  };

  NA.engine = {
    STAT_KEYS, STAT_NAMES, REP_NAMES,
    newGame, endMonth, resolveEvent, autoChoice, choiceAvailable, hydrateCtx, queueEvent, lotOk, freeLotsFor: freeLots,
    actions, computeBiz, estimateNewSite, stageOf, cityOf, occupancy, freeLots, marketShare, siteContribution, ensureCity, rivalN, rivalChain, assignHome, bizValue, companyValue, personalAssets, homeGrade,
    monthlyPersonalCost, siteOpenCost, entryCost, entryCheck, inspectCost, inspectPoints, workload,
    shortLoanLimit, bankLoanLimit, monthlyFixed, costScale, declareBankruptcy, analyzeBankruptcy, restart, computeLegacy,
    homeById, vehicleById, interiorById, incomeTax, fmt,
  };
})();
