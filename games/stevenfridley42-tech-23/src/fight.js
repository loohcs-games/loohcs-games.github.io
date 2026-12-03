// リアルタイム取組: 仕切り → 立ち合い → 取組 → 勝負あり
import * as THREE from 'three';
import { BoutSim, BoutAI, Fighter, R } from './bout.js';
import { TOP } from './arena.js';
import { STYLE } from './career.js';
import { sfx, gyoji } from './audio.js';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const clamp01 = v => Math.max(0, Math.min(1, v));

// 土俵際で光る円弧 (追い詰められた側の足元)
function edgeArc(color) {
  const g = new THREE.Group();
  const m = new THREE.Mesh(
    new THREE.RingGeometry(R - 0.32, R + 0.02, 40, 1, -0.5, 1.0),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 }));
  m.rotation.x = -Math.PI / 2;
  g.add(m); g.position.y = TOP + 0.012; g.userData.mat = m.material;
  return g;
}

// 砂ぼこり (足元から舞う)
class Dust {
  constructor(scene) {
    this.n = 120; this.i = 0;
    this.p = new Float32Array(this.n * 3).fill(-100);
    this.v = new Float32Array(this.n * 3); this.life = new Float32Array(this.n);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.p, 3));
    this.pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xb89c76, size: 0.035, transparent: true, opacity: 0.8, depthWrite: false }));
    this.pts.frustumCulled = false;
    scene.add(this.pts);
  }
  emit(x, z, count, power = 1) {
    for (let k = 0; k < count; k++) {
      const i = this.i = (this.i + 1) % this.n, j = i * 3, a = Math.random() * Math.PI * 2, s = (0.3 + Math.random() * 0.7) * power;
      this.p[j] = x + (Math.random() - 0.5) * 0.3; this.p[j + 1] = TOP + 0.03; this.p[j + 2] = z + (Math.random() - 0.5) * 0.3;
      this.v[j] = Math.cos(a) * s; this.v[j + 1] = (0.6 + Math.random()) * power; this.v[j + 2] = Math.sin(a) * s;
      this.life[i] = 0.5 + Math.random() * 0.5;
    }
  }
  update(dt) {
    for (let i = 0; i < this.n; i++) {
      if (this.life[i] <= 0) continue;
      const j = i * 3;
      this.life[i] -= dt;
      this.v[j + 1] -= 3.5 * dt;
      for (let c = 0; c < 3; c++) this.p[j + c] += this.v[j + c] * dt;
      if (this.p[j + 1] < TOP || this.life[i] <= 0) { this.life[i] = 0; this.p[j + 1] = -100; }
    }
    this.pts.geometry.attributes.position.needsUpdate = true;
  }
  dispose() { this.pts.parent && this.pts.parent.remove(this.pts); this.pts.geometry.dispose(); this.pts.material.dispose(); }
}

export class Fight {
  constructor({ ui, director, rigA, rigB, keys, a, b, onDone, onHenka }) {
    Object.assign(this, { ui, dir: director, rA: rigA, rB: rigB, keys, onDone, onHenka });
    this.A = new Fighter(a.name, a.st, a.style, a.pm);
    this.B = new Fighter(b.name, b.st, b.style, b.pm);
    this.sim = new BoutSim(this.A, this.B);
    this.ai = new BoutAI(this.sim, this.B);
    this.sim.onCall = s => this.call(s);
    this.sim.onImpact = (k, kind, target) => this.impact(k, kind, target);
    this.rA.opponent = this.rB; this.rB.opponent = this.rA;
    for (const r of [this.rA, this.rB]) { r.fallT = 0; r.body.quaternion.identity(); r.sweat = 0.25; r.pose = 'shikiri'; r.gripping = false; }
    this.phase = 'shikiri'; this.t = 0; this.matta = 0;
    this.toggleA = false; this.toggleB = false; this.prevCdA = 0; this.prevCdB = 0;
    this.hitstop = 0; this.recoilA = 0; this.recoilB = 0; this.push = 0; this.heat = 0; this.nokotta = 0;
    this.place(1);
    this.dir.a = this.rA.group; this.dir.b = this.rB.group; this.dir.mode = 'close';

    const scene = this.rA.group.parent;
    this.arcA = edgeArc(0xff3a24); this.arcB = edgeArc(0xffc23a);
    scene.add(this.arcA, this.arcB);
    this.dust = new Dust(scene);

    const tick = Array.from({ length: 20 }, (_, i) => { const a = i / 20 * Math.PI * 2; return `<circle cx="${(Math.cos(a) * R).toFixed(2)}" cy="${(Math.sin(a) * R).toFixed(2)}" r="0.09"/>`; }).join('');
    this.ui.innerHTML = `<div class="fhud">
      <div class="side a panel"><div class="nm">${esc(a.name)}</div>
        <div class="meter" id="mStA"><span>スタミナ</span><div class="bar"><i id="stA" style="background:#5fae78"></i></div></div>
        <div class="meter" id="mBaA"><span>体勢</span><div class="bar"><i id="baA" style="background:#d9b56a"></i></div></div></div>
      <div class="side b panel"><div class="nm">${esc(b.name)}</div>
        <div class="meter" id="mStB"><span>スタミナ</span><div class="bar"><i id="stB" style="background:#5fae78"></i></div></div>
        <div class="meter" id="mBaB"><span>体勢</span><div class="bar"><i id="baB" style="background:#d9b56a"></i></div></div></div>
      <div class="call" id="call"></div>
      <div class="ring target" id="rt" style="display:none"></div><div class="ring move" id="rm" style="display:none"></div>
      <div class="flash" id="flash"></div>
      <div class="map panel" id="map"><svg viewBox="-2.75 -2.75 5.5 5.5">
        <circle class="dohyo" r="${R}"/><g class="tw">${tick}</g>
        <path id="mapEdge" class="edge" d=""/>
        <line class="sk" x1="-0.45" y1="-0.4" x2="-0.45" y2="0.4"/><line class="sk" x1="0.45" y1="-0.4" x2="0.45" y2="0.4"/>
        <line id="mapIn" class="in" x1="0" y1="0" x2="0" y2="0"/>
        <circle id="mapB" class="pb" r="0.42"/><circle id="mapA" class="pa" r="0.42"/>
      </svg><div class="lg"><b class="pa">●</b> あなた　<b class="pb">●</b> 相手</div></div>
      <div class="push" id="push" style="visibility:hidden"><div class="lbl" id="pushL">互角</div><div class="pbar"><span></span><i id="pushI"></i></div></div>
      <div class="tip" id="tip"></div>
      <div class="keys2" id="keys2" style="visibility:hidden">
        <div class="k" id="kJ"><kbd>J</kbd><b>突っ張り</b><small></small><i class="cd"></i></div>
        <div class="k" id="kK"><kbd>K</kbd><b>まわしを取る</b><small></small><i class="cd"></i></div>
        <div class="k" id="kL"><kbd>L</kbd><b>はたき</b><small></small><i class="cd"></i></div>
        <div class="k" id="kS"><kbd>Space</kbd><b>踏ん張る</b><small>長押し</small><i class="cd"></i></div>
      </div>
      <div id="res"></div>
      <div class="guide" id="guide">見合って…</div>
      <div class="mute" id="mute"></div></div>`;
    this.$ = id => this.ui.querySelector('#' + id);
    this.showMute();
    this.call('時間です。見合って…');
    gyoji('見合って、見合って');
    sfx.crowd(0.3);
  }

  call(s) { const c = this.$ && this.$('call'); if (c) c.textContent = s; }
  guide(h) { this.$('guide').innerHTML = h; }
  showMute() { this.$('mute').innerHTML = `<kbd>M</kbd> 音 ${sfx.muted ? 'オフ' : 'オン'}`; }

  // 衝撃: ヒットストップ・画面の揺れ・効果音・のけぞり
  impact(k, kind, target) {
    const onPlayer = target === this.A;
    switch (kind) {
      case 'clash':
        sfx.clash(1); sfx.cheer(0.8); this.hitstop = 0.13; this.dir.kick = 1;
        this.flash(0.35);
        this.recoilA = this.recoilB = 0.6;
        { const m = this.mid(); this.dust.emit(m.x, m.z, 26, 1.1); }
        break;
      case 'slap':
        sfx.slap(0.6 + k * 1.2);
        if (k >= 0.1) { this.hitstop = Math.max(this.hitstop, 0.035 + k * 0.08); this.dir.kick = Math.max(this.dir.kick, k * 0.8); }
        this[onPlayer ? 'recoilA' : 'recoilB'] = Math.min(1.2, 0.5 + k * 1.5);
        if (onPlayer) this.flash(0.12, '#ff3020');
        break;
      case 'grab': sfx.grab(); sfx.cheer(0.25); break;
      case 'gripMiss': if (target === this.A) this.tipNote('まわしに手が届かない… もう一度 K'); break;
      case 'throw':
        sfx.clash(0.7); sfx.cheer(1); this.hitstop = 0.1; this.dir.kick = 0.8; this.flash(0.25);
        break;
      case 'fall': case 'out': {
        const f = target, big = kind === 'fall';
        sfx.thud(big ? 1 : 0.6); sfx.cheer(1.5);
        this.hitstop = big ? 0.18 : 0.1; this.dir.kick = big ? 1.2 : 0.6; this.flash(big ? 0.3 : 0.15);
        this.dust.emit(f.pos.x, f.pos.y, big ? 40 : 22, big ? 1.3 : 0.9);
        break;
      }
    }
    this.dir.shake = Math.max(this.dir.shake, k);
  }

  flash(a, color = '#fff') {
    const el = this.$('flash'); if (!el) return;
    el.style.background = color; el.style.transition = 'none'; el.style.opacity = a;
    requestAnimationFrame(() => { el.style.transition = 'opacity .25s'; el.style.opacity = 0; });
  }

  tipNote(s) { this.note = s; this.noteT = 1.4; }
  mid() { return { x: (this.A.pos.x + this.B.pos.x) / 2, z: (this.A.pos.y + this.B.pos.y) / 2 }; }

  place(k = 0.35) {
    for (const [f, r] of [[this.A, this.rA], [this.B, this.rB]]) {
      r.group.position.set(f.pos.x, TOP, f.pos.y);
      if (f.fallen) continue;
      const o = this.sim.other(f);
      const yaw = Math.atan2(o.pos.x - f.pos.x, o.pos.y - f.pos.y);
      let d = yaw - r.group.rotation.y;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      r.group.rotation.y += d * k;
    }
  }

  key(...codes) { return codes.some(c => this.keys.held.has(c)); }
  pressed(...codes) { return codes.some(c => this.keys.down.has(c)); }

  update(dt) {
    this.t += dt;
    if (this.pressed('KeyM')) { sfx.toggleMute(); this.showMute(); }
    if (this.phase === 'shikiri') {
      this.place();
      if (this.t > 2.4) this.startTachiai();
    } else if (this.phase === 'tachiai') this.updateTachiai(dt);
    else if (this.phase === 'fight') this.updateFight(dt);
    else this.updateResult(dt);
    if (this.done) return;
    this.dust.update(dt);
    this.updateHud(dt);
  }

  startTachiai() {
    this.phase = 'tachiai'; this.tt = 0; this.target = 1.6 + Math.random() * 1.4;
    this.$('rt').style.display = this.$('rm').style.display = 'block';
    this.guide('白い輪が金の輪に重なった瞬間に <kbd>Space</kbd> で立つ　／　<kbd>Shift</kbd>+<kbd>Space</kbd> で変化（奇襲・評判が下がる）');
    this.call('手をついて…');
    gyoji('手をついて');
    sfx.crowd(0.15);
    this.aiHenka = Math.random() < (this.B.style === STYLE.Gikou ? 0.07 : 0.02);
  }

  updateTachiai(dt) {
    this.tt += dt;
    let s = 1 + Math.max(0, this.target - this.tt) * 1.3;
    if (this.tt > this.target) s = Math.max(0.05, 1 - (this.tt - this.target) * 1.6);
    const rm = this.$('rm');
    rm.style.transform = `scale(${s})`;
    rm.classList.toggle('good', Math.abs(this.tt - this.target) < 0.12);
    const press = this.pressed('Space');
    if (press && this.tt < this.target - 0.3) {
      this.matta++;
      this.call(this.matta >= 2 ? '待った！ 二度目の待ったは不利になるぞ' : '待った！ 呼吸が合っていない');
      gyoji('待った');
      this.dir.shake = 0.5; this.tt = 0; this.target = 1.6 + Math.random() * 1.4;
      return;
    }
    if (press || this.tt > this.target + 0.6) {
      let q = press ? Math.max(0, Math.min(1, 1 - Math.abs(this.tt - this.target) / 0.3)) : 0.05;
      if (this.matta >= 2) q = Math.max(0, q - 0.2);
      const henka = press && this.key('ShiftLeft', 'ShiftRight');
      if (henka) this.onHenka && this.onHenka();
      const oq = Math.max(0, Math.min(1, 0.35 + this.B.st.tachiai / 100 * 0.5 + (Math.random() - 0.5) * 0.4));
      this.$('rt').style.display = this.$('rm').style.display = 'none';
      const prefix = !henka && !this.aiHenka ? (q > 0.85 ? '完璧な立ち合い！ ' : q < 0.5 ? '立ち遅れた！ ' : '') : '';
      gyoji('はっけよい');
      this.sim.tachiai(q, henka, oq, this.aiHenka);
      if (prefix) this.call(prefix + this.$('call').textContent);
      this.phase = 'fight'; this.t = 0;
      this.dir.mode = 'broadcast';
      this.rA.pose = this.rB.pose = 'fight';
      this.$('push').style.visibility = this.$('keys2').style.visibility = 'visible';
      this.guide('<kbd>WASD</kbd>/<kbd>矢印</kbd> 移動 — 相手の方向へ入れると押す　<kbd>Space</kbd>長押し 踏ん張る');
    }
  }

  updateFight(dt) {
    const A = this.A, sim = this.sim;
    const x = (this.key('KeyD', 'ArrowRight') ? 1 : 0) - (this.key('KeyA', 'ArrowLeft') ? 1 : 0);
    const z = (this.key('KeyW', 'ArrowUp') ? 1 : 0) - (this.key('KeyS', 'ArrowDown') ? 1 : 0);
    // カメラの向きを基準に、画面の右・奥をワールドの方向へ
    const cam = this.dir.cam;
    const e = cam.matrixWorld.elements;
    let rx = e[0], rz = e[2], fx = -e[8], fz = -e[10];
    const rl = Math.hypot(rx, rz) || 1, fl = Math.hypot(fx, fz) || 1;
    rx /= rl; rz /= rl; fx /= fl; fz /= fl;
    let ix = x * rx + z * fx, iz = x * rz + z * fz;
    const l = Math.hypot(ix, iz); if (l > 1) { ix /= l; iz /= l; }
    this.input = { x: ix, z: iz };
    const d = sim.dir(A), side = { x: -d.y, y: d.x };
    A.drive = ix * d.x + iz * d.y;
    A.lateral = ix * side.x + iz * side.y;
    A.brace = this.key('Space');
    // ヒットストップ中も入力は受け付けておく
    if (this.pressed('KeyJ')) this.buffer = 'J';
    if (this.pressed('KeyK')) this.buffer = 'K';
    if (this.pressed('KeyL')) this.buffer = 'L';
    if (this.hitstop > 0) { this.hitstop -= dt; return; }
    if (this.buffer) {
      const b = this.buffer; this.buffer = null;
      if (b === 'J') sim.tsuppari(A);
      else if (b === 'K') { if (!sim.inContact && !sim.gripped) this.tipNote('まわしは体が触れていないと取れない — 前へ出る'); sim.grip(A); }
      else if (sim.gripped) sim.throw(A); else sim.hataki(A);
    }

    this.ai.update(dt);
    sim.step(dt);
    this.animate(A, this.rA, 'A', dt);
    this.animate(this.B, this.rB, 'B', dt);
    this.place();
    this.rA.sweat = this.rB.sweat = Math.min(1, 0.3 + sim.time * 0.05);

    // 押し合いの優勢 (二人の重心がどちらへ動いているか)
    const vcx = (A.vel.x * A.M + this.B.vel.x * this.B.M) / (A.M + this.B.M), vcz = (A.vel.y * A.M + this.B.vel.y * this.B.M) / (A.M + this.B.M);
    const target = sim.inContact || sim.gripped ? Math.max(-1, Math.min(1, (vcx * d.x + vcz * d.y) / 0.9)) : 0;
    this.push += (target - this.push) * Math.min(1, dt * 5);

    // 足元の砂・すり足の音
    const rel = Math.hypot(vcx, vcz);
    sfx.shuffle(rel + (sim.inContact ? 0.4 : 0) * (Math.abs(A.drive) + Math.abs(this.B.drive)) * 0.5);
    for (const f of [A, this.B]) {
      const sp = Math.hypot(f.vel.x, f.vel.y);
      if ((f.brace && sp > 0.4) || sp > 1.4) if (Math.random() < dt * 14) this.dust.emit(f.pos.x, f.pos.y, 2, 0.5);
    }

    // 観客の熱気と行司の「のこった」
    const edge = Math.max(Math.hypot(A.pos.x, A.pos.y), Math.hypot(this.B.pos.x, this.B.pos.y)) / R;
    sfx.crowd(0.28 + clamp01((edge - 0.6) / 0.4) * 0.7 + Math.abs(this.push) * 0.15);
    this.nokotta -= dt;
    if (this.nokotta <= 0 && sim.time > 0.8) {
      const moving = rel > 0.25 || edge > 0.8;
      gyoji(moving ? 'のこった、のこった' : 'はっけよい', { interrupt: false, rate: edge > 0.85 ? 1.25 : 1.05 });
      this.nokotta = edge > 0.85 ? 1.4 : 2.3;
    }

    if (sim.over) this.endBout();
  }

  animate(f, r, k, dt) {
    this['recoil' + k] = Math.max(0, this['recoil' + k] - dt * 3.5);
    r.lean = 16 + f.lean * 22 + (this.sim.gripped ? 10 : 0) - this['recoil' + k] * 20;
    r.crouch = 0.55 + f.lean * 0.25 + (f.brace ? 0.2 : 0);
    r.gripping = this.sim.gripped;
    const prev = this['prevCd' + k];
    if (f.armTimer > 0 && prev <= 0.001 && f.cd > 0) this['toggle' + k] = !this['toggle' + k];
    this['prevCd' + k] = f.cd;
    const ext = f.armTimer > 0 ? Math.sin((f.armTimer / 0.25) * Math.PI) : 0;
    r.armL = this['toggle' + k] ? ext : 0;
    r.armR = this['toggle' + k] ? 0 : ext;
  }

  // 技の可否・ヒント・土俵際・優勢ゲージ・ミニ土俵
  updateHud(dt) {
    const A = this.A, B = this.B, sim = this.sim, $ = this.$;
    const st = (id, v) => { const el = $(id); if (el) el.style.width = (clamp01(v) * 100) + '%'; };
    st('stA', A.stamina); st('baA', A.balance); st('stB', B.stamina); st('baB', B.balance);
    $('mStA').classList.toggle('low', A.stamina < 0.25); $('mBaA').classList.toggle('low', A.balance < 0.35);
    $('mStB').classList.toggle('low', B.stamina < 0.25); $('mBaB').classList.toggle('low', B.balance < 0.35);

    // 土俵際の光
    const fighting = this.phase === 'fight';
    for (const [f, arc, mine] of [[A, this.arcA, true], [B, this.arcB, false]]) {
      const r = Math.hypot(f.pos.x, f.pos.y), e = fighting ? clamp01((r / R - 0.7) / 0.27) : 0;
      arc.rotation.y = Math.atan2(-f.pos.y, f.pos.x);
      const pulse = e > 0.6 ? 0.75 + 0.25 * Math.sin(this.t * (mine ? 18 : 12)) : 1;
      arc.userData.mat.opacity = Math.min(1, e * (mine ? 1.3 : 0.8) * pulse);
    }

    // ミニ土俵 (画面と同じ向き: 右 = +x, 下 = 手前)
    $('mapA').setAttribute('cx', A.pos.x.toFixed(2)); $('mapA').setAttribute('cy', A.pos.y.toFixed(2));
    $('mapB').setAttribute('cx', B.pos.x.toFixed(2)); $('mapB').setAttribute('cy', B.pos.y.toFixed(2));
    const inp = this.input || { x: 0, z: 0 };
    $('mapIn').setAttribute('x1', A.pos.x.toFixed(2)); $('mapIn').setAttribute('y1', A.pos.y.toFixed(2));
    $('mapIn').setAttribute('x2', (A.pos.x + inp.x * 0.9).toFixed(2)); $('mapIn').setAttribute('y2', (A.pos.y + inp.z * 0.9).toFixed(2));
    const rA = Math.hypot(A.pos.x, A.pos.y);
    if (fighting && rA / R > 0.75) {
      const a = Math.atan2(A.pos.y, A.pos.x), a0 = a - 0.5, a1 = a + 0.5;
      $('mapEdge').setAttribute('d', `M${(Math.cos(a0) * R).toFixed(2)} ${(Math.sin(a0) * R).toFixed(2)} A${R} ${R} 0 0 1 ${(Math.cos(a1) * R).toFixed(2)} ${(Math.sin(a1) * R).toFixed(2)}`);
    } else $('mapEdge').setAttribute('d', '');

    if (!fighting) return;

    // 優勢ゲージ
    const p = this.push, pi = $('pushI');
    pi.style.left = (p >= 0 ? 50 : 50 + p * 50) + '%'; pi.style.width = (Math.abs(p) * 50) + '%';
    pi.style.background = p >= 0 ? '#e0b85a' : '#c8473a';
    $('pushL').textContent = Math.abs(p) < 0.15 ? (sim.inContact ? '互角' : '離れている') : p > 0 ? (p > 0.6 ? '押し込んでいる！' : '押している') : (p < -0.6 ? '押し込まれている！' : '押されている');

    // 技タイル
    const cd = A.cd > 0 ? A.cd / (A.cdMax || 1) : 0;
    const tile = (id, label, sub, state) => {
      const el = $(id);
      el.className = 'k ' + state;
      el.querySelector('b').textContent = label; el.querySelector('small').textContent = sub;
      el.querySelector('.cd').style.width = (state === 'off' || state === 'on' ? 0 : cd * 100) + '%';
    };
    if (sim.gripped) tile('kJ', 'おっつけ', '四つを切る', sim.inReach ? 'ok' : 'off');
    else tile('kJ', '突っ張り', sim.inReach ? '押し込む' : '届かない', sim.inReach ? 'ok' : 'off');
    if (sim.gripped) tile('kK', '組んでいる', '前へ寄れ', 'on');
    else tile('kK', 'まわしを取る', sim.inContact ? '組みにいく' : '体を寄せて', sim.inContact ? 'ok' : 'off');
    if (sim.gripped) tile('kL', '投げ', B.balance < 0.6 ? 'チャンス！' : '崩してから', B.balance < 0.6 ? 'hot' : 'ok');
    else tile('kL', 'はたき', B.lean > 0.6 && sim.inReach ? 'チャンス！' : sim.inReach ? '前のめりを狙う' : '届かない', !sim.inReach ? 'off' : B.lean > 0.6 ? 'hot' : 'ok');
    const sEl = $('kS'); sEl.className = 'k ' + (A.brace ? 'on' : 'ok');

    // 状況に応じたヒント
    const edgeA = rA / R, edgeB = Math.hypot(B.pos.x, B.pos.y) / R;
    const back = -(A.vel.x * sim.dir(A).x + A.vel.y * sim.dir(A).y) > 0.1 || p < -0.2;
    let tip, cls = '';
    if (this.noteT > 0) { this.noteT -= dt; tip = this.note; }
    else if (edgeA > 0.8 && back) { tip = '土俵際！ <kbd>Space</kbd>長押しで踏ん張る ／ <kbd>A</kbd><kbd>D</kbd>で横へ回り込む'; cls = 'danger'; }
    else if (A.balance < 0.35) { tip = '体勢が崩れている — <kbd>Space</kbd>で踏ん張って立て直す'; cls = 'danger'; }
    else if (edgeB > 0.8) { tip = 'あと一押し！ 相手の方向へ入れて前に出ろ'; cls = 'good'; }
    else if (sim.gripped && B.balance < 0.6) { tip = '相手の体勢が崩れた — <kbd>L</kbd>で投げ！'; cls = 'good'; }
    else if (!sim.gripped && sim.inReach && B.lean > 0.6) { tip = '相手が前のめり — <kbd>L</kbd>ではたき込み！'; cls = 'good'; }
    else if (A.stamina < 0.25) tip = '息が上がった… 一度押すのをやめると回復する';
    else if (!sim.inReach) tip = '相手の方向へ入れて距離を詰める';
    else if (sim.gripped) tip = '組んだ — 相手の方向へ入れて寄る ／ 崩れたら<kbd>L</kbd>で投げ';
    else tip = '<kbd>J</kbd>連打で突っ張って押し込む ／ 体が触れたら<kbd>K</kbd>でまわしを取る';
    const tEl = $('tip');
    if (tEl.dataset.v !== tip) { tEl.innerHTML = tip; tEl.dataset.v = tip; }
    tEl.className = 'tip ' + cls;
  }

  endBout() {
    this.phase = 'result'; this.t = 0;
    const sim = this.sim, win = sim.winner === this.A;
    const lr = win ? this.rB : this.rA;
    if (sim.loser.fallen) { lr.pose = 'fallen'; lr.fallDir = sim.loser.fallDir; }
    else lr.pose = 'idle';
    this.rA.gripping = this.rB.gripping = false;
    this.$('res').innerHTML = `<div class="banner ${win ? 'win' : 'lose'}">${win ? '勝ち' : '負け'}</div><div class="kim">決まり手　${sim.kimarite}</div>`;
    this.$('push').style.visibility = this.$('keys2').style.visibility = 'hidden';
    this.$('tip').innerHTML = ''; this.$('tip').dataset.v = '';
    this.guide('<kbd>Space</kbd> で続ける');
    this.dir.mode = 'close';
    sfx.silenceShuffle(); sfx.crowd(win ? 0.9 : 0.6);
    setTimeout(() => gyoji('勝負あり'), 350);
  }

  updateResult(dt) {
    if (this.hitstop > 0) { this.hitstop -= dt; return; }
    for (const f of [this.A, this.B]) {
      const k = Math.exp(-4 * dt);
      f.vel.x *= k; f.vel.y *= k;
      if (!f.fallen) { f.pos.x += f.vel.x * dt; f.pos.y += f.vel.y * dt; }
    }
    this.place(0.1);
    if (this.t > 1.3) (this.sim.winner === this.A ? this.rA : this.rB).pose = 'bow';
    if (this.t > 2) sfx.crowd(0.3);
    if (this.t > 1.0 && (this.pressed('Space', 'Enter') || this.t > 7)) {
      const win = this.sim.winner === this.A, k = this.sim.kimarite;
      this.done = true;
      this.dispose();
      this.ui.innerHTML = '';
      this.onDone(win, k);
    }
  }

  dispose() {
    for (const a of [this.arcA, this.arcB]) { a.parent && a.parent.remove(a); a.children[0].geometry.dispose(); a.userData.mat.dispose(); }
    this.dust.dispose();
    sfx.crowd(0.18);
  }
}
