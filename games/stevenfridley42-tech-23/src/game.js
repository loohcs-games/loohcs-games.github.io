import * as THREE from 'three';
import * as B from './banzuke.js';
import * as C from './career.js';
import { Wrestler } from './wrestler.js';
import { TOP } from './arena.js';
import { Fight } from './fight.js';

const MAWASHI = [0x3a1452, 0x123a63, 0x7a1414, 0x0f4a32, 0x8a6a1c, 0x1d1d3a];
const $ui = document.getElementById('ui');
const $modal = document.getElementById('modal');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ── キー入力 ──
export const keys = { held: new Set(), down: new Set() };
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') return;
  if (!keys.held.has(e.code)) keys.down.add(e.code);
  keys.held.add(e.code);
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
});
addEventListener('keyup', e => keys.held.delete(e.code));
addEventListener('blur', () => keys.held.clear());

export class Game {
  constructor({ scene, director }) {
    this.scene = scene; this.dir = director;
    this.rigs = []; this.player = null; this.playerKey = '';
    this.popQueue = []; this.afterPop = null;
    this.fight = null;
    this.lastAction = 'shiko';
    this.showTitle();
  }

  update(dt) {
    if (this.fight) this.fight.update(dt);
    for (const r of this.rigs) r.update(dt);
    if (this.player && this.player.group.visible && !this.rigs.includes(this.player)) this.player.update(dt);
    keys.down.clear();
  }

  // ── 3D ──
  clearRigs() {
    for (const r of this.rigs) if (r !== this.player) r.dispose();
    this.rigs = this.player ? [this.player] : [];
  }
  makeRig(st, seki, color, seed) {
    const w = new Wrestler(st, { sekitori: seki, mawashi: color, seed });
    this.scene.add(w.group);
    this.rigs.push(w);
    return w;
  }
  playerRig() {
    const s = C.S, seki = B.isSekitori(s.slot);
    const key = `${seki}_${Math.round(s.stats.weight / 6)}_${Math.round(s.stats.muscle / 10)}`;
    if (!this.player || key !== this.playerKey) {
      if (this.player) { this.rigs = this.rigs.filter(r => r !== this.player); this.player.dispose(); }
      this.player = new Wrestler(s.stats, { sekitori: seki, mawashi: MAWASHI[s.seed % MAWASHI.length], seed: s.seed });
      this.scene.add(this.player.group);
      this.playerKey = key;
    }
    if (!this.rigs.includes(this.player)) this.rigs.push(this.player);
    const p = this.player;
    p.group.visible = true; p.gripping = false; p.armL = p.armR = 0; p.sweat = 0.1; p.fallT = 0; p.body.quaternion.identity();
    return p;
  }
  stage(r, x, z, yaw, pose) {
    r.group.position.set(x, TOP, z);
    r.group.rotation.set(0, yaw, 0);
    r.pose = pose; r.lean = 0; r.crouch = 0;
  }

  // ── UI ──
  screen(html) { $ui.innerHTML = html; return $ui; }
  bind(root, map) {
    root.querySelectorAll('[data-a]').forEach(el => {
      const f = map[el.dataset.a];
      if (f) el.addEventListener('click', () => f(el.dataset.v));
    });
  }
  header(l, r = '') { return `<div class="header"><div class="l">${l}</div><div class="r">${r}</div></div>`; }
  statusRight() { const s = C.S; return `${C.ageYears()}歳　所持金 ${B.money(s.money)}`; }

  popups(list, then) {
    this.popQueue.push(...list.filter(Boolean));
    this.afterPop = then;
    this.nextPop();
  }
  nextPop() {
    if (!this.popQueue.length) { $modal.innerHTML = ''; const a = this.afterPop; this.afterPop = null; a && a(); return; }
    const m = this.popQueue.shift();
    this.dialog(m.title, m.body, [['OK', () => this.nextPop(), 'red']]);
  }
  dialog(title, body, ops) {
    $modal.innerHTML = `<div class="back"><div class="dialog panel"><div class="t">${esc(title)}</div><div class="b">${esc(body)}</div><div class="ops">${ops.map((o, i) => `<button class="btn ${o[2] || ''}" data-i="${i}">${o[0]}</button>`).join('')}</div></div></div>`;
    $modal.querySelectorAll('[data-i]').forEach(b => b.addEventListener('click', () => ops[+b.dataset.i][1]()));
  }

  // ── タイトル ──
  showTitle() {
    this.clearRigs();
    if (this.player) { this.player.group.visible = false; this.rigs = []; }
    const sa = C.makeStats(72, C.STYLE.Yotsu), sb = C.makeStats(72, C.STYLE.Oshi);
    sa.weight = 178; sa.muscle = 35; sb.weight = 158; sb.muscle = 55;
    const a = this.makeRig(sa, true, MAWASHI[0], 3);
    const b = this.makeRig(sb, true, MAWASHI[2], 8);
    this.stage(a, -0.62, 0, Math.PI / 2, 'shikiri');
    this.stage(b, 0.62, 0, -Math.PI / 2, 'shikiri');
    this.dir.a = null; this.dir.b = null; this.dir.mode = 'orbit';
    const root = this.screen(`<div class="title"><h1>綱への道</h1><div class="sub">― 新弟子から横綱へ ―</div>
      <button class="btn red" data-a="new">新しく入門する</button>
      <button class="btn" data-a="cont" ${C.hasSave() ? '' : 'disabled'}>続きから</button></div>
      <div class="note"><a href="../../" style="color:inherit">← ゲーム一覧にもどる</a>　・　力士・土俵・会場はすべてコードで生成しています</div>`);
    this.bind(root, { new: () => this.showNewGame(), cont: () => { if (C.load()) this.resume(); } });
  }
  resume() {
    const s = C.S;
    if (s.retired) return this.showEnding();
    if (s.basho.active) this.showBashoDay(); else this.showHub();
  }

  // ── 入門 ──
  showNewGame() {
    let style = C.STYLE.Yotsu, heya = B.randomHeya();
    const help = ['突き押しで一気に出る。立合重視。<br>四つに組まれると弱い', 'まわしを取って寄る王道。<br>押しに強く、技巧派に弱い', '投げ・はたきで勝つ。<br>四つに強く、押しに弱い'];
    const draw = (name) => {
      const root = this.screen(`<div class="center"><div class="form panel"><h2>入門</h2>
        <div class="field"><label>四股名</label><input id="nm" maxlength="8" value="${esc(name)}"><button class="btn" data-a="rnd">おまかせ</button></div>
        <div class="field"><label>所属部屋</label><div class="val">${heya}</div><button class="btn" data-a="heya">変える</button></div>
        <div class="field" style="grid-template-columns:1fr"><label>目指す取り口</label></div>
        <div class="styles">${C.STYLE_NAMES.map((n, i) => `<button class="btn ${i === style ? 'sel' : ''}" data-a="st" data-v="${i}">${n}<small>${help[i]}</small></button>`).join('')}</div>
        <div style="text-align:center"><button class="btn red" style="min-width:300px;font-size:24px;padding:14px" data-a="go">入門する</button></div>
      </div></div><button class="btn back-btn" data-a="back">戻る</button>`);
      const nm = () => root.querySelector('#nm').value;
      this.bind(root, {
        rnd: () => draw(B.shikona()), heya: () => { heya = B.randomHeya(); draw(nm()); }, st: v => { style = +v; draw(nm()); },
        back: () => this.showTitle(),
        go: () => {
          const n = nm().trim() || B.shikona();
          C.newGame(n, style, heya);
          this.popups([{ title: '入門', body: `${heya}の門を叩いた。\n今日からお前は「${n}」だ。\n\n目標は角界の頂点・横綱。\n稽古で鍛え、年6回の本場所で勝ち越して番付を上げよう。\n本場所の前には6週間の稽古期間がある。` }], () => this.showHub());
        },
      });
    };
    draw(B.shikona());
  }

  // ── 稽古 (ハブ) ──
  showHub() {
    const s = C.S;
    if (s.retired) return this.showEnding();
    if (s.week >= C.WEEKS) return this.showBashoIntro();
    this.clearRigs();
    const p = this.playerRig();
    const pose = this.lastAction === 'teppo' ? 'teppo' : ['rest', 'tanimachi'].includes(this.lastAction) ? 'idle' : 'shiko';
    this.stage(p, 0, 0, 0, pose);
    this.dir.a = p.group; this.dir.b = null; this.dir.mode = 'orbit';

    const st = s.stats;
    const grade = v => v >= 85 ? '#f0903a' : v >= 70 ? '#d9b56a' : v >= 50 ? '#6aa6d6' : '#73a07f';
    const rows = [['押し', st.oshi], ['四つ', st.yotsu], ['技', st.waza], ['足腰', st.ashi], ['スタミナ', st.stamina], ['立合', st.tachiai]]
      .map(([n, v]) => `<div class="row"><span>${n}</span><div class="bar"><i style="width:${v}%;background:${grade(v)}"></i></div><span class="v">${v.toFixed(0)}</span></div>`).join('');
    const inj = C.injActive() ? `<span style="color:#ff7a6a">${s.injury.part}（あと${s.injury.weeks}週）</span>` : 'なし';
    const acts = ['teppo', 'butsukari', 'shiko', 'moushiai', 'rest', 'tanimachi'];
    if (C.heyaUnlocked()) acts.push('shidou');
    const root = this.screen(`
      ${this.header(`${B.rankName(s.slot)}　${esc(s.shikona)}　<span style="font-size:15px;color:var(--dim)">${s.heya}</span>`, `${s.year}年${B.bashoName(s.month)}まで あと${C.WEEKS - s.week}週　${this.statusRight()}`)}
      <div class="stats panel"><h3>能力 <span>${C.STYLE_NAMES[s.style]}</span></h3>${rows}
        <div class="kv" style="margin-top:16px">体重 <b>${st.weight.toFixed(0)}kg</b>　筋肉 <b>${st.muscle.toFixed(0)}</b></div>
        <div class="kv">調子 <b>${C.COND_NAMES[s.condition]}</b></div>
        <div class="row"><span>疲労</span><div class="bar"><i style="width:${s.fatigue}%;background:${s.fatigue > 65 ? '#c0392b' : '#7aa37f'}"></i></div><span class="v">${s.fatigue.toFixed(0)}</span></div>
        <div class="kv">怪我 ${inj}</div>
        <button class="btn" data-a="diet">食事：${C.DIET_NAMES[s.diet]}</button></div>
      <div class="acts panel"><h3>今週の過ごし方 <span style="font-size:13px;color:var(--dim);font-family:var(--gothic)">第${s.week + 1}週</span></h3><div class="list">
        ${acts.map(a => `<button class="btn" data-a="act" data-v="${a}">${C.ACTIONS[a][0]}<small>${C.ACTIONS[a][1]}</small></button>`).join('')}</div></div>
      <div class="bottom">
        <button class="btn" data-a="bz">番付表</button><button class="btn" data-a="rec">戦績</button>
        <button class="btn" data-a="heya" ${C.heyaUnlocked() ? '' : 'disabled'}>部屋<small>${C.heyaUnlocked() ? '運営' : '関取で解放'}</small></button>
        <div class="log panel">${s.log.slice(0, 4).map(l => `<div>${esc(l)}</div>`).join('')}</div>
        ${C.ageYears() >= 30 || s.yokozunaAchieved ? '<button class="btn" data-a="retire">引退</button>' : ''}
        <button class="btn" data-a="title">タイトル</button>
      </div>`);
    this.bind(root, {
      diet: () => { s.diet = (s.diet + 1) % 3; C.save(); this.showHub(); },
      act: a => { this.lastAction = a; this.popups(C.doWeek(a), () => this.showHub()); },
      bz: () => this.showBanzuke(), rec: () => this.showRecord(), heya: () => this.showHeya(), title: () => this.showTitle(),
      retire: () => this.dialog('引退', '本当に引退しますか？', [['引退する', () => { $modal.innerHTML = ''; C.retire('自ら土俵を去る決意をした。'); this.showEnding(); }, 'red'], ['続ける', () => { $modal.innerHTML = ''; }]]),
    });
  }

  // ── 番付表 ──
  showBanzuke() {
    const s = C.S, cur = B.divOf(s.slot);
    const pyr = Array.from({ length: 10 }, (_, d) => `<div class="${d === cur ? 'me' : d <= B.DIV.Juryo ? 'seki' : ''}" style="width:${40 + d * 6.5}%">${B.divName(d)}</div>`).join('');
    const myRow = Math.floor(s.slot / 2), shown = 13;
    const start = Math.max(0, Math.min(myRow - Math.floor(shown / 2), B.TOTAL_SLOTS / 2 - shown));
    let rows = '';
    for (let i = 0; i < shown; i++) {
      const row = start + i;
      const nm = side => { const slot = row * 2 + side; return slot === s.slot ? `<span class="me">${esc(s.shikona)}</span>` : B.nameForSlot(s.seed, slot, C.bashoIndex()); };
      rows += `<div class="r ${row === myRow ? 'mine' : ''}"><div>${nm(0)}</div><div class="rk">${B.rankName(row * 2, false)}</div><div>${nm(1)}</div></div>`;
    }
    const root = this.screen(`${this.header(`番付表　${s.year}年${B.bashoName(s.month)}`, this.statusRight())}
      <div class="banzuke"><div class="pyramid panel">${pyr}<div style="background:none;color:var(--dim);font-size:12px;font-family:var(--gothic);font-weight:400">十両以上が「関取」</div></div>
      <div class="sheet"><div class="hd"><div>東</div><div></div><div>西</div></div>${rows}</div></div>
      <button class="btn back-btn" data-a="back">戻る</button>`);
    this.bind(root, { back: () => this.showHub() });
  }

  showRecord() {
    const s = C.S;
    let w = 0, l = 0, a = 0;
    for (const r of s.history) { w += r.wins; l += r.losses; a += r.absences; }
    const lines = s.history.slice().reverse().slice(0, 30).map(r => `<div class="ln">${r.year}年${B.bashoName(r.month)}　${B.shortRank(r.slot)}　${r.wins}勝${r.losses}敗${r.absences ? r.absences + '休' : ''}${r.yusho ? '　<span class="y">★優勝</span>' : ''}</div>`).join('');
    const root = this.screen(`${this.header(`戦績　${esc(s.shikona)}`, this.statusRight())}
      <div class="record panel"><div class="sum">通算 ${w}勝${l}敗${a ? a + '休' : ''}　優勝 ${s.yushoCount}回　最高位 ${B.shortRank(s.highestSlot)}
      ${s.rival.exists ? `<br>ライバル ${esc(s.rival.name)}（${B.shortRank(s.rival.slot)}）との対戦 ${s.rival.winsVs}勝${s.rival.lossesVs}敗` : ''}</div>
      ${lines || '<div class="ln">まだ本場所を経験していない。</div>'}</div><button class="btn back-btn" data-a="back">戻る</button>`);
    this.bind(root, { back: () => this.showHub() });
  }

  showHeya() {
    const s = C.S;
    const facs = C.FACILITY_NAMES.map((n, i) => {
      const lv = [s.facKeiko, s.facChanko, s.facClinic][i];
      const btn = lv < 3 ? `<button class="btn" data-a="buy" data-v="${i}" ${s.money >= C.FACILITY_COST[lv] ? '' : 'disabled'}>改修<small>${B.money(C.FACILITY_COST[lv])}</small></button>` : '<div style="text-align:center;color:var(--gold)">最大</div>';
      return `<div class="fac"><div><div class="n">${n}　Lv${lv}/3</div><div class="h">${C.FACILITY_HELP[i]}</div></div>${btn}</div>`;
    }).join('');
    const ks = s.kouhai.map(k => `<div class="kh"><span>${esc(k.name)}</span><span style="font-size:15px">${B.shortRank(k.slot)}</span><div class="bar"><i style="width:${k.power}%;background:var(--gold)"></i></div></div>`).join('');
    const root = this.screen(`${this.header(`${s.heya}　部屋頭 ${esc(s.shikona)}`, `評判 ${s.reputation}　${this.statusRight()}`)}
      <div class="heya"><div class="panel"><h3>設備</h3>${facs}</div>
      <div class="panel"><h3>弟弟子</h3>${ks}<div class="tip">稽古の「後輩指導」で弟弟子を鍛えられる。<br>弟弟子が関取になると部屋の評判と祝い金が入る。<br>評判が高いほどタニマチのご祝儀も増える。</div></div></div>
      <button class="btn back-btn" data-a="back">戻る</button>`);
    this.bind(root, { buy: v => { if (C.buyFacility(+v)) this.showHeya(); }, back: () => this.showHub() });
  }

  // ── 本場所 ──
  showBashoIntro() {
    const s = C.S;
    C.startBasho();
    this.popups([{ title: `${s.year}年 ${B.bashoName(s.month)}`, body: `番付発表。\n${s.shikona}は「${B.rankName(s.slot)}」。\n\n15日間、毎日一番。\n8勝以上の勝ち越しで番付が上がる。` }], () => {
      if (C.injActive()) {
        this.dialog('怪我を抱えている', `${s.injury.part}の怪我が治っていない（あと${s.injury.weeks}週）。\n出場すると力が出ず、悪化するおそれがある。\n全休すると全敗扱いで番付は大きく下がる。`, [
          ['強行出場', () => { $modal.innerHTML = ''; s.basho.playingHurt = true; C.save(); this.showBashoDay(); }, 'red'],
          ['全休する', () => { $modal.innerHTML = ''; C.withdraw(); this.endBasho(); }],
        ]);
      } else this.showBashoDay();
    });
  }

  showBashoDay() {
    const s = C.S, b = s.basho;
    if (b.day >= B.BOUTS) return this.endBasho();
    this.clearRigs();
    const o = C.todayOpponent();
    const me = this.playerRig();
    const opp = this.makeRig(o.stats, B.isSekitori(o.slot), MAWASHI[B.hashStr(o.name) % MAWASHI.length], B.hashStr(o.name) % 1000);
    this.opp = opp;
    this.stage(me, -1.25, 0, Math.PI / 2, 'idle');
    this.stage(opp, 1.25, 0, -Math.PI / 2, 'idle');
    this.dir.a = me.group; this.dir.b = opp.group; this.dir.mode = 'orbit';
    const edge = C.styleEdge(s.style, o.style);
    const pd = C.playerPower() - C.power(o.stats, 2, 0, 0);
    const pw = pd > 10 ? '格下' : pd > 3 ? 'やや格下' : pd > -3 ? '互角' : pd > -10 ? 'やや格上' : '格上';
    const hoshi = b.results.map((r, i) => `<div class="${r.startsWith('○') ? 'w' : 'l'}">${B.dayName(i)}　${esc(r)}</div>`).join('');
    const root = this.screen(`${this.header(`${s.year}年${B.bashoName(s.month)}　${B.dayName(b.day)}`, `${b.wins}勝${b.losses}敗${b.absences ? b.absences + '休' : ''}　${this.statusRight()}`)}
      ${b.results.length ? `<div class="hoshi panel"><h3>星取</h3>${hoshi}</div>` : ''}
      <div class="card panel"><div class="cap ${o.isRival ? 'rival' : ''}">${o.isRival ? '― 因縁の対決 ―' : '本日の取組'}</div>
        <div class="vs"><div><div class="rk">${B.shortRank(s.slot)}</div><div class="nm">${esc(s.shikona)}</div></div><div class="x">対</div><div><div class="rk">${B.shortRank(o.slot)}</div><div class="nm">${esc(o.name)}</div></div></div>
        <div class="info">${C.STYLE_NAMES[o.style]}・${o.stats.weight.toFixed(0)}kg　相性：${edge > 0 ? '有利' : edge < 0 ? '不利' : '互角'}　実力：${pw}</div>
        <div class="ops"><button class="btn red" data-a="fight">取組（操作する）</button><button class="btn" data-a="auto">おまかせ（自動）</button>${C.injActive() ? '<button class="btn" data-a="kyujo">途中休場</button>' : ''}</div></div>`);
    this.bind(root, {
      fight: () => this.startFight(o),
      auto: () => { const r = C.autoResolve(o); C.recordBout(r.win, r.kimarite); this.popups([{ title: r.win ? '○ 勝ち' : '● 負け', body: `${o.name}に${r.win ? '勝った' : '敗れた'}。\n決まり手：${r.kimarite}` }], () => this.showBashoDay()); },
      kyujo: () => { C.withdraw(); this.endBasho(); },
    });
  }

  startFight(o) {
    const s = C.S;
    this.screen('');
    const sev = C.injActive() ? s.injury.severity : 0;
    const pm = (1 + (s.condition - 2) * 0.04 - s.fatigue * 0.002 - sev * 0.08) * (1 + C.styleEdge(s.style, o.style) * 0.01);
    this.fight = new Fight({
      ui: $ui, director: this.dir, rigA: this.player, rigB: this.opp, keys,
      a: { name: s.shikona, st: { ...s.stats }, style: s.style, pm }, b: { name: o.name, st: { ...o.stats }, style: o.style, pm: 1 },
      onHenka: () => { s.reputation = Math.max(0, s.reputation - 3); },
      onDone: (win, kim) => { this.fight = null; C.recordBout(win, kim); this.showBashoDay(); },
    });
  }

  endBasho() {
    const s = C.S, b = s.basho, old = s.slot;
    const w = b.wins, l = b.losses, a = b.absences;
    const msgs = C.finishBasho();
    msgs.unshift({ title: '千秋楽', body: `今場所の成績：${w}勝${l}敗${a ? a + '休' : ''}（${w >= 8 ? '勝ち越し' : '負け越し'}）\n\n${B.rankName(old)}\n　↓\n次の番付：${B.rankName(s.slot)}` });
    this.popups(msgs, () => s.retired ? this.showEnding() : this.showHub());
  }

  showEnding() {
    const s = C.S;
    this.clearRigs();
    const r = this.playerRig();
    this.stage(r, 0, 0, 0, 'bow');
    this.dir.a = r.group; this.dir.b = null; this.dir.mode = 'portrait';
    let w = 0, l = 0, a = 0;
    for (const h of s.history) { w += h.wins; l += h.losses; a += h.absences; }
    const root = this.screen(`<div class="center"><div class="form panel" style="text-align:center">
      <h2 style="letter-spacing:.15em">${s.yokozunaAchieved ? '横綱　' + esc(s.shikona) : esc(s.shikona) + '　引退'}</h2>
      <div style="font-size:19px;line-height:2">最高位　${B.shortRank(s.highestSlot)}<br>通算成績　${w}勝${l}敗${a ? a + '休' : ''}<br>優勝 ${s.yushoCount}回<br>土俵人生 ${s.history.length}場所（${C.ageYears()}歳）</div>
      <p style="color:var(--gold);font-family:var(--mincho);font-size:19px">${s.yokozunaAchieved ? '角界の頂点に立った。その名は永く語り継がれるだろう。' : '綱には届かなかったが、土俵に生きた日々は誇りだ。'}</p>
      <button class="btn red" data-a="t" style="min-width:240px">タイトルへ</button></div></div>`);
    this.bind(root, { t: () => this.showTitle() });
  }
}
