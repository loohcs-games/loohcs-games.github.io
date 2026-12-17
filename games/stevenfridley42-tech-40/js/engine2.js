// ============================================================
// 段階2の計算：人材・人脈・シナジー・新しい業界の仕組み
//   engine.js から NA.s2.xxx として呼ばれる。画面には依存しない。
// ============================================================
NA.s2 = (function () {
  const E = NA.engine, C = NA.CONFIG, fx = NA.fx, ST = NA.STAFF;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rnd = () => Math.random();
  const chance = p => Math.random() < p;
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const round = (n, u) => Math.round(n / u) * u;
  const ok = msg => ({ ok: true, msg }), ng = msg => ({ ok: false, msg });
  const SK = Object.keys(ST.SKILLS);

  // ---------------- 古いセーブへの補い ----------------
  function ensure(s) {
    s.staff = s.staff || []; s.market = s.market || []; s.contacts = s.contacts || [];
    s.nextStaffId = s.nextStaffId || 1; s.marketTurn = s.marketTurn == null ? -99 : s.marketTurn;
    s._autoHandled = s._autoHandled || [];
    if (!s.contacts.length) meet(s, 'friend', true);
    for (const b of s.businesses) {
      if (b.model === 'project') { b.titles = b.titles || []; for (const st of b.sites) if (!st.proj) st.proj = newProj(b); }
      if (b.model === 'talent') b.roster = b.roster || [];
      if (b.model === 'team') { b.seasons = b.seasons || []; }
    }
    if (s.marketTurn < s.turn - ST.MARKET_REFRESH) refreshMarket(s);
    return s;
  }

  // ---------------- シナジー ----------------
  function baseMods() { return { cust: 1, cogs: 0, labor: 1, price: 1, ad: 1, decay: 1, decayAware: 1, cap: 1, fame: 1, hit: 0 }; }
  let _mc = { key: '', m: null };
  function synergyMods(s) {
    const have = new Set(s.businesses.map(b => b.industry));
    const key = [...have].sort().join(',');
    if (_mc.key === key && _mc.m) return _mc.m;
    const m = {}; for (const id in NA.INDUSTRIES) m[id] = baseMods(); m._scandal = 1;
    for (const sy of NA.SYNERGIES) if (sy.need.every(n => have.has(n))) sy.apply(m);
    _mc = { key, m }; return m;
  }
  function activeSynergies(s) { const have = new Set(s.businesses.map(b => b.industry)); return NA.SYNERGIES.map(sy => ({ ...sy, on: sy.need.every(n => have.has(n)), missing: sy.need.filter(n => !have.has(n)) })); }

  // ---------------- 人材 ----------------
  function salaryOf(p) { const avg = SK.reduce((a, k) => a + p.skills[k], 0) / SK.length; return round(180000 + avg * avg * 55, 10000); }
  function genPerson(s, level, opt = {}) {
    const female = chance(0.45);
    const lv = level == null ? 38 + rnd() * 22 + Math.max(0, s.rep.industry) / 6 + Math.min(10, s.businesses.length * 2) : level;
    const skills = {}; for (const k of SK) skills[k] = Math.round(clamp(lv + (rnd() - 0.5) * 40, 8, 98));
    const traits = Object.keys(ST.TRAITS);
    const trait = opt.trait || pick(traits);
    if (trait === 'sly') skills.ethics = Math.round(clamp(skills.ethics - 25, 5, 90));
    if (trait === 'kind') skills.people = Math.round(clamp(skills.people + 12, 5, 99));
    if (trait === 'bold') skills.promo = Math.round(clamp(skills.promo + 10, 5, 99));
    if (opt.ethics) skills.ethics = opt.ethics;
    const p = {
      id: s.nextStaffId++, sei: pick(ST.SEI), mei: pick(female ? ST.MEI_F : ST.MEI_M), female,
      age: opt.age || 24 + Math.floor(rnd() * 30), skills, trait,
      loyalty: 55 + Math.round(rnd() * 20), ambition: Math.round(15 + rnd() * 80),
      assigned: null, deleg: { wage: false, price: false, promo: false, trouble: false },
      hiredTurn: null, face: Math.floor(rnd() * 1e6), embezzled: 0,
    };
    p.salary = salaryOf(p);
    return p;
  }
  function refreshMarket(s) {
    s.market = []; for (let i = 0; i < ST.MARKET_SIZE; i++) s.market.push(genPerson(s));
    s.marketTurn = s.turn;
  }
  function addCandidate(s, level, opt) { const p = genPerson(s, level, opt); s.market.unshift(p); if (s.market.length > ST.MARKET_SIZE + 3) s.market.pop(); return p; }
  const personById = (s, id) => s.staff.find(p => p.id === id);
  const managerOf = (s, b) => s.staff.find(p => p.assigned === b.id);
  const fullName = p => `${p.sei} ${p.mei}`;

  function delegCount(p) { return p ? Object.values(p.deleg).filter(Boolean).length : 0; }
  function bizWorkFactor(s, b) {
    const m = managerOf(s, b); if (!m) return 1;
    return Math.max(0.15, 1 - ST.WORK_ASSIGN - ST.WORK_PER_DELEG * delegCount(m));
  }

  // 月のはじめ：任された仕事を性格どおりに片づける
  function applyDelegation(s) {
    for (const p of s.staff) {
      const b = s.businesses.find(x => x.id === p.assigned); if (!b) { p.assigned = null; continue; }
      const prof = b.last ? b.last.profit : 0;
      if (p.deleg.wage && b.model !== 'team') b.wage = { steady: 'mid', bold: prof < 0 ? 'low' : 'mid', kind: 'high', sly: 'low' }[p.trait];
      if (p.deleg.price && b.model !== 'rent') b.price = { steady: 'mid', bold: b.quality >= 62 ? 'high' : 'mid', kind: b.quality < 45 ? 'mid' : 'low', sly: 'high' }[p.trait];
      if (p.deleg.promo && b.model !== 'team') {
        const target = { steady: 40, bold: 70, kind: 45, sly: 55 }[p.trait];
        if (b.awareness < target) {
          const tier = p.trait === 'bold' ? 1 : 0; const T = C.AD_SPEND[tier];
          const cost = round(T.perSite * Math.pow(b.sites.length, 0.8) * E.costScale(b) * b.share, 10000);
          if (s.company.cash > cost * 4) {
            s.company.cash -= cost; s._spend += cost;
            const gain = T.gain * (0.6 + p.skills.promo / 125) * synergyMods(s)[b.industry].ad;
            b.awareness = clamp(b.awareness + gain * (1 - b.awareness / 130), 0, 100);
            s._news.push(`${fullName(p)}が「${b.name}」の広告を出した（${E.fmt(cost)}）。`);
          }
        }
      }
    }
  }
  // 責任者が品質を保つ（視察していない月）
  function managerQuality(s, b, qDecay) {
    const m = managerOf(s, b); if (!m) return null;
    const skill = (m.skills.manage * 0.6 + m.skills.product * 0.4) / 100;
    return C.INSPECT_QUALITY * 0.9 * skill * (1 - b.quality / 100) - qDecay * (1 - skill * 0.55);
  }
  function managerMorale(s, b) { const m = managerOf(s, b); return m ? (m.skills.people - 50) / 5 : 0; }

  // 月末：部下の給料・忠誠・成長・不正
  function monthStaff(s) {
    let pay = 0;
    for (const p of s.staff) {
      pay += p.salary;
      p.age += 1 / 12;
      const b = s.businesses.find(x => x.id === p.assigned);
      // 忠誠：給料が相場より高いか、あなたの人望、任されているか
      const fair = salaryOf(p);
      const target = 55 + (p.salary / fair - 1) * 80 + (s.player.stats.charm - 40) / 3 + (b ? 6 : -6) - p.ambition / 12 + s.rep.industry / 15;
      p.loyalty = clamp(p.loyalty + (target - p.loyalty) * 0.06, 0, 100);
      // 成長
      if (b) { for (const k of ['manage', 'product', 'people', 'promo']) if (chance(0.12)) p.skills[k] = clamp(p.skills[k] + 1, 0, 99); }
      // 不正：ずる賢くて倫理が低いと、帳簿をごまかす
      if (b && p.skills.ethics < 45 && chance((45 - p.skills.ethics) / 900 * (p.trait === 'sly' ? 2 : 1))) {
        const amt = round(Math.max(300000, (b.last ? Math.abs(b.last.rev) : 0) * (0.02 + rnd() * 0.04)), 10000);
        s.company.cash -= amt; p.embezzled += amt;
      }
    }
    if (s.turn - s.marketTurn >= ST.MARKET_REFRESH) refreshMarket(s);
    return pay;
  }
  function staffPay(s) { return s.staff.reduce((a, p) => a + p.salary, 0); }

  // トラブル対応を任された事業の小さな出来事は、責任者が片づける
  function managerHandle(s, ev, ctx) {
    if (ev.major || !ctx || !ctx.biz) return null;
    const m = managerOf(s, ctx.biz); if (!m || !m.deleg.trouble) return null;
    // 性格で選ぶ：堅実＝無難、強気＝最初の選択肢、お人好し＝お金をかける、ずる賢い＝最後の選択肢
    const avail = ev.choices.map((c, i) => i).filter(i => !ev.choices[i].req || (() => { try { return ev.choices[i].req(s, ctx); } catch (e) { return false; } })());
    if (!avail.length) return null;
    let i = avail[0];
    if (m.trait === 'steady' && ev.autoPick != null && avail.includes(ev.autoPick)) i = ev.autoPick;
    if (m.trait === 'kind') i = avail.find(k => /費用|万円|渡す|払う/.test(ev.choices[k].hint || ev.choices[k].label)) ?? i;
    if (m.trait === 'sly') i = avail[avail.length - 1];
    const ch = ev.choices[i];
    const text = ch.effect(s, ctx, fx);
    const out = { title: `${ev.title}（${fullName(m)}が対処）`, cat: ev.cat, choice: ch.label, text };
    s._autoHandled.push(out);
    return out;
  }

  // ---------------- 人脈 ----------------
  const contactDef = id => NA.CONTACTS.find(c => c.id === id);
  function meet(s, cid, quiet) {
    if (s.contacts.some(c => c.cid === cid)) return null;
    const d = contactDef(cid); if (!d) return null;
    const card = { cid, favor: 45 + Math.round(rnd() * 15), met: s.turn, uses: 0, cd: {}, gifted: -99 };
    s.contacts.push(card);
    if (!quiet) { s._news.push(`新しい縁：${d.title}の${d.name}と知り合った（人脈カードに加わった）。`); fx.chron(s, `${d.title}・${d.name}と知り合った`); }
    return card;
  }
  function meetFrom(s, kind, key) {
    const src = NA.CONTACT_SOURCES[kind]; if (!src) return null;
    const list = Array.isArray(src[key]) ? src[key] : src[key] ? [src[key]] : [];
    const cand = list.filter(id => !s.contacts.some(c => c.cid === id));
    if (!cand.length) return null;
    return meet(s, pick(cand));
  }
  function askCost(card, ask) { return Math.round(ask.cost * (1 + card.uses * NA.NETWORK.OVERUSE)); }
  function monthNetwork(s) {
    for (const c of s.contacts) {
      c.favor = clamp(c.favor + (50 - c.favor) * NA.NETWORK.FAVOR_DRIFT, 0, 100);
      c.uses = Math.max(0, c.uses - 0.04);
    }
  }

  // ---------------- 新しい業界の仕組み ----------------
  const TITLE_A = ['星屑の', '灯台の', '深海', '鋼鉄の', '月影', '迷宮', '風の', '竜と', '時計仕掛けの', '約束の', '夜明けの', '狐火'];
  const TITLE_B = ['クロニクル', 'ファンタジア', 'タクティクス', '島', 'レギオン', 'ドリフト', 'アーク', '物語', 'サーガ', 'ラビリンス'];
  function newProj(b) { const I = NA.INDUSTRIES[b.industry]; return { prog: 0, dur: I.devMonths + Math.floor(rnd() * 4) - 1, name: pick(TITLE_A) + pick(TITLE_B) }; }
  const TNAME_SEI = ['朝比奈', '橘', '如月', '一ノ瀬', '真白', '天音', '桜井', '神楽', '七瀬', '水無月', '鷹宮', '月島'];
  const TNAME_MEI = ['ひかり', '蓮', 'ゆずは', '奏', 'みこと', '湊', 'あかり', '玲', 'つばさ', 'りん', '陽向', 'すず'];
  const TTYPE = ['歌手', '俳優', 'アイドル', 'お笑い芸人', 'モデル', '声優'];
  function newTalent(s, opt = {}) {
    const eye = s.player.stats.eye;
    const star = chance(0.05 + eye / 1500);
    return { name: `${pick(TNAME_SEI)} ${pick(TNAME_MEI)}`, type: pick(TTYPE), age: opt.age || 16 + Math.floor(rnd() * 8), fame: opt.fame || 3 + Math.round(rnd() * 9), pot: Math.round(star ? 88 + rnd() * 12 : clamp(28 + rnd() * 50 + eye / 6, 10, 95)), joined: s.turn };
  }
  const SPORTS_RIVALS = ['灯浦湾マリナーズ', '北嶺フォックス', '雲雀ヶ丘スパローズ', '赤城レッドブルズ', '港南シーホークス'];

  // 1か月の損益（状態は変えない）
  function compute(s, b, ctx) {
    const I = NA.INDUSTRIES[b.industry]; const mods = synergyMods(s)[b.industry];
    const eco = s.economy.value; const p = b.price; const wageMult = C.WAGE_MULT[b.wage] * (s.bonus.wageInflation || 1);
    const rentCut = (s.bonus.rentCutUntil || 0) > s.turn ? 0.85 : 1;
    const r = { rev: 0, cogs: 0, labor: 0, rent: 0, other: 0, customers: 0 };
    if (b.model === 'project') {
      for (const st of b.sites) {
        const L = C.LOCATIONS[st.loc];
        r.labor += I.devs * I.wage * wageMult * mods.labor;
        r.rent += I.rentBase * L.rent * (st.lm || 1) * rentCut;
        r.other += I.other;
      }
      for (const t of b.titles || []) { const age = s.turn - t.turn; r.rev += t.base * Math.pow(I.tailDecay, age) * mods.price * (1 + eco * 0.12); }
      r.customers = Math.round(r.rev / 2800);
      r.cogs = r.rev * I.cogs[p];
    } else if (b.model === 'talent') {
      for (const t of b.roster || []) r.rev += t.fame * t.fame * I.feePerFame * (1 + b.awareness / 250) * (1 + eco * 0.15) * mods.price * I.unitPrice[p];
      r.customers = (b.roster || []).length;
      r.labor = ((b.roster || []).length * I.talentSalary + b.sites.length * I.staffPerSite * I.wage) * wageMult * mods.labor;
      for (const st of b.sites) r.rent += I.rentBase * C.LOCATIONS[st.loc].rent * (st.lm || 1) * rentCut;
      r.other = b.sites.length * I.other;
      r.cogs = r.rev * I.cogs[p];
    } else if (b.model === 'team') {
      const m = s.month; const inSeason = m >= 4 && m <= 10;
      const fans = I.baseFans * (inSeason ? 1 : 0.18) * (0.4 + b.quality / 100) * (1 + s.rep.common / 200) * (0.55 + b.awareness / 200) * (1 + eco * 0.15) * C.PRICE_ATTRACT[p] * ((b.boostUntil || 0) > s.turn ? 1.25 : 1);
      r.customers = fans;
      r.rev = fans * I.unitPrice[p] * mods.price + I.broadcast * mods.price;
      r.labor = I.payroll[b.wage] * mods.labor;
      r.other = I.other;
      r.cogs = r.rev * I.cogs[p];
    }
    r.profit = r.rev - r.cogs - r.labor - r.rent - r.other;
    return r;
  }

  // 月末に進める（開発・人気・シーズン）
  function advance(s, b) {
    const I = NA.INDUSTRIES[b.industry]; const mods = synergyMods(s)[b.industry];
    if (b.model === 'project') {
      b.titles = (b.titles || []).filter(t => t.base * Math.pow(I.tailDecay, s.turn - t.turn) > 200000);
      for (const st of b.sites) {
        if (!st.proj) st.proj = newProj(b);
        st.proj.prog += 0.8 + b.morale / 250;
        if (st.proj.prog >= st.proj.dur) {
          const priceAdj = b.price === 'low' ? 5 : b.price === 'high' ? -7 : 0;
          const score = b.quality * 0.5 + b.awareness * 0.22 + s.player.stats.business * 0.15 + (mods.hit || 0) + (b.bigBet ? 14 : 0) + priceAdj + (rnd() - 0.5) * 48;
          const tier = score >= 84 ? 'mega' : score >= 66 ? 'hit' : score >= 42 ? 'ok' : 'flop';
          const base = I.tiers[tier] * I.unitPrice[b.price] * (0.85 + rnd() * 0.3);
          b.titles.push({ name: st.proj.name, tier, base, turn: s.turn + 1 });
          const label = { mega: '社会現象の大ヒット', hit: 'ヒット', ok: 'そこそこの売れ行き', flop: '大コケ' }[tier];
          s._news.push(`新作ゲーム『${st.proj.name}』を発売。${label}だった。`);
          if (tier === 'mega') { b.awareness = clamp(b.awareness + 18, 0, 100); fx.attention(s, 6); fx.chron(s, `ゲーム『${st.proj.name}』が社会現象になった`, true); fx.rep(s, 'common', 3); }
          if (tier === 'hit') b.awareness = clamp(b.awareness + 8, 0, 100);
          if (tier === 'flop') b.morale = clamp(b.morale - 6, 0, 100);
          st.proj = newProj(b);
        }
      }
      b.bigBet = false;
      if (b.titles.length > 30) b.titles = b.titles.slice(-30);
    } else if (b.model === 'talent') {
      const cap = b.sites.length * I.rosterPerSite;
      for (const t of b.roster) {
        t.age += 1 / 12;
        const potNow = t.pot * (t.age > 34 ? Math.max(0.3, 1 - (t.age - 34) * 0.04) : 1);
        const target = potNow * (0.35 + b.quality / 220) * (t.pot >= 85 ? 1.15 : 1) * (0.85 + b.awareness / 600);
        t.fame = clamp(t.fame + (target - t.fame) * 0.035 * mods.fame + (rnd() - 0.48) * 2.2, 0, 100);
      }
      if (b.roster.length > cap) b.roster.sort((a, c) => c.fame - a.fame).length = cap;
      // 売れっ子の移籍
      const star = b.roster.find(t => t.fame > 60 && b.morale < 45);
      if (star && chance(0.04)) { b.roster = b.roster.filter(t => t !== star); s._news.push(`看板の${star.type}・${star.name}が、大手事務所に移籍してしまった。`); fx.rep(s, 'industry', -2); }
    } else if (b.model === 'team') {
      b.quality = clamp(b.quality + { low: -0.6, mid: 0.15, high: 0.7 }[b.wage], 0, 100);
      fx.rep(s, 'common', 0.25); s.attention = clamp(s.attention + 0.05, 0, 100);
      if (s.month === 10) {
        const strengths = SPORTS_RIVALS.map(n => ({ n, v: 42 + rnd() * 36 }));
        const mine = { n: b.name, v: b.quality * 0.85 + rnd() * 22, me: true };
        const table = [...strengths, mine].sort((a, c) => c.v - a.v);
        const rank = table.indexOf(mine) + 1;
        b.seasons.push({ year: s.year, rank });
        E.queueEvent(s, 'season_end', { bizId: b.id, rank, champ: table[0].n });
      }
    }
  }

  function addedSite(s, b, site) {
    if (b.model === 'project') { b.titles = b.titles || []; site.proj = newProj(b); }
  }
  function started(s, b, method) {
    if (b.model === 'talent') { b.roster = []; const n = method === 'acquire' ? 4 : 2; for (let i = 0; i < n; i++) b.roster.push(newTalent(s, method === 'acquire' ? { fame: 20 + Math.round(rnd() * 25), age: 22 } : {})); }
    if (b.model === 'project') { b.titles = []; if (method === 'acquire') b.titles.push({ name: '鋼鉄のレギオン2', tier: 'hit', base: NA.INDUSTRIES.it.tiers.hit * 0.6, turn: s.turn - 2 }); }
    if (b.model === 'team') { b.seasons = []; b.quality = method === 'acquire' ? 55 : 45; }
  }
  function bizValueSpecial(s, b, avg) {
    const I = NA.INDUSTRIES[b.industry];
    if (b.model === 'team') return I.openCost * (0.7 + b.quality / 200) * s.economy.land + Math.max(0, avg) * 24;
    if (b.model === 'project') return b.sites.length * I.openCost * 0.5 + Math.max(0, avg) * 30;
    if (b.model === 'talent') return b.sites.length * I.openCost * 0.4 + (b.roster || []).reduce((a, t) => a + t.fame * t.fame * I.feePerFame * 10, 0) + Math.max(0, avg) * 24;
    return null;
  }

  function closeRival(s) {
    const mine = new Set(s.businesses.map(b => b.industry));
    const cand = s.city.rivals.filter(r => mine.has(NA.CITY.RIVALS.find(c => c.id === r.chain).industry));
    const r = cand.length ? pick(cand) : null;
    if (r) { s.city.rivals = s.city.rivals.filter(x => x !== r); s.city.ver++; }
  }

  // ---------------- 操作 ----------------
  const actions = {
    hire(s, id) {
      const p = s.market.find(x => x.id === id); if (!p) return ng('その人はもういません');
      const fee = p.salary * ST.HIRE_FEE_MONTHS;
      if (s.company.cash < fee) return ng(`紹介料が足りません（${E.fmt(fee)}必要）`);
      s.company.cash -= fee; s._spend += fee;
      s.market = s.market.filter(x => x !== p); p.hiredTurn = s.turn; s.staff.push(p);
      return ok(`${fullName(p)}を採用した（紹介料${E.fmt(fee)}・月給${E.fmt(p.salary)}）`);
    },
    fire(s, id) {
      const p = personById(s, id); if (!p) return ng('');
      const sev = p.salary * ST.SEVERANCE_MONTHS;
      s.company.cash -= sev; s.staff = s.staff.filter(x => x !== p);
      for (const q of s.staff) q.loyalty = clamp(q.loyalty - 3, 0, 100);
      let msg = `${fullName(p)}に辞めてもらった（退職金${E.fmt(sev)}）`;
      if (p.embezzled > 0) { msg += `。後日、帳簿から${E.fmt(p.embezzled)}の使い込みが見つかった`; }
      return ok(msg);
    },
    assign(s, id, bizId) {
      const p = personById(s, id); if (!p) return ng('');
      if (bizId === 0 || bizId == null || bizId === '') { p.assigned = null; return ok(`${fullName(p)}を責任者から外した`); }
      const b = s.businesses.find(x => x.id === +bizId); if (!b) return ng('');
      const prev = managerOf(s, b); if (prev && prev !== p) prev.assigned = null;
      p.assigned = b.id; p.loyalty = clamp(p.loyalty + 5, 0, 100);
      return ok(`${fullName(p)}を「${b.name}」の責任者にした${prev && prev !== p ? `（${fullName(prev)}は外れた）` : ''}`);
    },
    deleg(s, id, key) {
      const p = personById(s, id); if (!p || !(key in p.deleg)) return ng('');
      p.deleg[key] = !p.deleg[key];
      return ok(`${ST.DELEG[key].short}を${p.deleg[key] ? '任せた' : '自分でやることにした'}`);
    },
    raise(s, id, dir) {
      const p = personById(s, id); if (!p) return ng('');
      const step = Math.max(10000, round(p.salary * 0.1, 10000));
      p.salary = Math.max(150000, p.salary + (dir > 0 ? step : -step));
      if (dir < 0) p.loyalty = clamp(p.loyalty - 8, 0, 100);
      return ok(`${fullName(p)}の月給を${E.fmt(p.salary)}にした`);
    },
    refreshMarket(s) {
      const cost = 500000; if (s.company.cash < cost) return ng('費用が足りません');
      s.company.cash -= cost; refreshMarket(s); return ok(`求人広告を出し直した（${E.fmt(cost)}）。新しい顔ぶれが並んだ`);
    },
    ask(s, cid, askId) {
      const card = s.contacts.find(c => c.cid === cid); const d = contactDef(cid); if (!card || !d) return ng('');
      const a = d.asks.find(x => x.id === askId);
      if ((card.cd[askId] || 0) > s.turn) return ng(`この頼みはあと${card.cd[askId] - s.turn}か月できない`);
      if (a.req && !a.req(s)) return ng(`条件を満たしていません（${a.reqText || ''}）`);
      const cost = askCost(card, a);
      if (card.favor < cost) { card.favor = clamp(card.favor - 4, 0, 100); return ng(`${d.name}に断られた。「今はちょっと……」（好感度が足りない：${cost}必要）`); }
      card.favor -= cost; card.uses += 1; card.cd[askId] = s.turn + a.cooldown;
      s._repDelta = {};
      const text = a.effect(s, fx, card);
      return ok(`${d.name}：${text}`);
    },
    gift(s, cid, tier) {
      const card = s.contacts.find(c => c.cid === cid); if (!card) return ng('');
      if (card.gifted === s.turn) return ng('贈り物は1人に月1回まで');
      const [price, gain, name] = NA.NETWORK.GIFT[tier];
      if (s.personal.cash < price) return ng(`個人の現金が足りません（${E.fmt(price)}必要）`);
      s.personal.cash -= price; card.gifted = s.turn;
      const d = contactDef(cid); const g = gain * (0.8 + s.player.stats.charm / 250);
      card.favor = clamp(card.favor + g, 0, 100);
      return ok(`${d.name}に${name}を贈った。好感度+${Math.round(g)}`);
    },
    audition(s, bizId) { // 芸能：特別な行動から呼ぶ
      const b = s.businesses.find(x => x.id === bizId); const I = NA.INDUSTRIES[b.industry];
      if (b.roster.length >= b.sites.length * I.rosterPerSite) return null;
      const t = newTalent(s); b.roster.push(t); return t;
    },
  };

  for (const k of ['hire', 'fire', 'assign', 'deleg', 'raise', 'refreshMarket', 'ask', 'gift']) E.actions[k] = actions[k];

  return {
    ensure, synergyMods, activeSynergies, salaryOf, genPerson, refreshMarket, addCandidate, managerOf, fullName, delegCount, bizWorkFactor,
    applyDelegation, managerQuality, managerMorale, monthStaff, staffPay, managerHandle,
    contactDef, meet, meetFrom, askCost, monthNetwork,
    compute, advance, addedSite, started, bizValueSpecial, closeRival, newTalent, actions,
  };
})();
