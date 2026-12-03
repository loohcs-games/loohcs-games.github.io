import { THREE, G, Batch, save } from './core.js';
import { sheet, toast } from './ui.js';
import { sfx } from './audio.js';

// Weapons, issued gear, and the inventory screen.
export const WEAPONS = {
  revolver: { name: '.38 サービスリボルバー', short: 'リボルバー', desc: 'FBI捜査官の標準拳銃。装弾6発。一発ずつ確実に狙う。', mag: 6, reserve: 36, rate: .36, dmg: 62, spread: .010, auto: false, reload: 1.6 },
  shotgun: { name: '12番 ポンプ式散弾銃', short: '散弾銃', desc: '近距離で非常に強力。装弾5発。遠くの敵には弱い。', mag: 5, reserve: 20, rate: .85, dmg: 125, spread: .03, auto: false, reload: 2.1 },
  smg: { name: 'HRT 短機関銃', short: '短機関銃', desc: '人質救出部隊の装備。押し続けると連射。装弾30発。', mag: 30, reserve: 90, rate: .09, dmg: 34, spread: .016, auto: true, reload: 1.6 },
};
export const ITEMS = {
  badge: { name: 'FBIバッジ', desc: '身分証。聞き込みや立ち入りで提示する。', icon: '★' },
  cuffs: { name: '手錠', desc: '投降した犯人や倒れた犯人に E で使う。', icon: '∞' },
  kit: { name: '鑑識キット', desc: '指紋の粉、ルーペ、カメラ、石膏の入った道具箱。', icon: '✚' },
  pick: { name: 'ピッキング工具', desc: '令状がある場所の鍵を開ける。', icon: '⚷' },
  uv: { name: 'ブラックライト', desc: '肉眼で見えない文字や痕跡を照らす。', icon: '◐' },
  flash: { name: '閃光弾', desc: '突入作戦で敵の動きを数秒止める。', icon: '✸' },
};

function draw(b, k) {
  const dark = '#2b2d31', steel = '#44474d', wood = '#6d4526';
  if (k === 'revolver') {
    b.base(.2, -.27, -.5, .07, .1, .3, dark);
    b.geo(new THREE.CylinderGeometry(.062, .062, .15, 8), steel, .2, -.222, -.5, 1, 1, 1, Math.PI / 2);
    b.base(.2, -.215, -.74, .038, .045, .26, steel); b.base(.2, -.262, -.72, .03, .03, .2, dark);
    b.base(.2, -.17, -.84, .012, .035, .025, '#17181a'); b.base(.2, -.175, -.4, .04, .025, .03, '#17181a');
    b.base(.2, -.44, -.33, .07, .2, .1, wood); b.base(.2, -.34, -.45, .012, .06, .07, '#17181a');
  } else if (k === 'shotgun') {
    b.base(.2, -.27, -.5, .08, .12, .55, dark); b.geo(new THREE.CylinderGeometry(.035, .035, 1.05, 8), steel, .2, -.2, -.95, 1, 1, 1, Math.PI / 2);
    b.geo(new THREE.CylinderGeometry(.028, .028, .82, 7), dark, .2, -.26, -.98, 1, 1, 1, Math.PI / 2);
    b.base(.2, -.3, -.95, .09, .09, .3, wood); b.base(.2, -.33, -.12, .075, .13, .42, wood); b.base(.2, -.17, -1.42, .012, .03, .025, '#17181a');
    b.base(.2, -.42, -.34, .06, .15, .09, wood);
  } else {
    b.base(.2, -.28, -.55, .08, .13, .58, dark); b.base(.2, -.235, -.98, .035, .04, .34, steel); b.base(.2, -.15, -.5, .03, .02, .4, steel);
    b.base(.2, -.17, -1.0, .012, .03, .025, '#17181a'); b.base(.2, -.17, -.34, .05, .04, .03, '#17181a');
    b.base(.2, -.5, -.68, .055, .24, .11, '#1d1e21', 0); b.base(.2, -.43, -.36, .065, .15, .09, '#1f2022'); b.base(.2, -.29, -.1, .05, .06, .3, '#1f2022');
  }
}

// First-person weapon. Sight line sits at the same point for every gun.
export function viewModel(kind = 'revolver') {
  const b = new Batch();
  draw(b, kind);
  b.geo(new THREE.IcosahedronGeometry(.075, 0), '#b98b67', .2, -.38, -.33, 1, 1, 1.4);
  b.geo(new THREE.CylinderGeometry(.06, .08, .34, 6), '#3a3f47', .28, -.49, -.14, 1, 1, 1, 1.1);
  const m = b.build({ cast: false, receive: false });
  const tip = kind === 'shotgun' ? -1.5 : kind === 'smg' ? -1.2 : -.94;
  const flash = new THREE.Mesh(new THREE.IcosahedronGeometry(.085, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 3.4, 1.2) }));
  flash.position.set(.42, -.34, tip + .1); flash.visible = false;
  m.position.set(.22, -.12, .1);
  const g = new THREE.Group(); g.add(m, flash); g.userData.flash = flash; g.scale.setScalar(.38);
  g.traverse(o => { o.frustumCulled = false; });
  return g;
}
// The gun in the third-person character's right hand
export function handModel(kind = 'revolver') {
  const b = new Batch();
  draw(b, kind);
  const m = b.build({ receive: false });
  m.geometry.translate(-.2, .3, .35);
  m.geometry.rotateX(-Math.PI / 2); m.geometry.rotateY(Math.PI);
  m.scale.setScalar(.78);
  m.position.set(0, -.36, .02);
  return m;
}

export const Inv = {
  init() { G.inv = G.inv || { weapons: [], equip: null, ammo: {}, items: [] }; },
  has: id => !!G.inv?.items.includes(id) || !!G.inv?.weapons.includes(id),
  cur() { return G.inv?.equip ? WEAPONS[G.inv.equip] : null; },
  ammo() { return G.inv?.equip ? G.inv.ammo[G.inv.equip] : null; },
  addWeapon(id) {
    Inv.init();
    if (!G.inv.weapons.includes(id)) { G.inv.weapons.push(id); G.inv.ammo[id] = { mag: WEAPONS[id].mag, res: WEAPONS[id].reserve }; }
    if (!G.inv.equip) G.inv.equip = id;
  },
  addItem(id) { Inv.init(); if (!G.inv.items.includes(id)) G.inv.items.push(id); },
  equip(id) { if (G.inv.weapons.includes(id)) { G.inv.equip = id; sfx.reload(); Inv.onChange?.(); toast(`${WEAPONS[id].name} を装備`); } },
  slot(n) { const id = G.inv?.weapons[n]; if (id) Inv.equip(id); },
  refill() { for (const id of G.inv.weapons) { G.inv.ammo[id].mag = WEAPONS[id].mag; G.inv.ammo[id].res = WEAPONS[id].reserve; } Inv.onChange?.(); },
  // A proper "you received this" moment
  receive(title, list) {
    return new Promise(done => {
      list.forEach(i => (WEAPONS[i] ? Inv.addWeapon(i) : Inv.addItem(i)));
      const card = i => { const w = WEAPONS[i], it = ITEMS[i]; return `<div class="invCard got"><i>${w ? '︻' : it.icon}</i><b>${w ? w.name : it.name}</b><span>${w ? w.desc : it.desc}</span></div>`; };
      const s = sheet(`<div class="invHead"><small>支給品</small><h2>${title}</h2></div><div class="invGrid">${list.map(card).join('')}</div><p class="sub">いつでも <kbd>I</kbd> キーで持ち物を確認できます。</p><button class="btn pri" style="width:100%">受け取る</button>`);
      sfx.good();
      s.querySelector('button').onclick = () => { save(); s.close(); done(); };
    });
  },
  open() {
    Inv.init();
    const wp = G.inv.weapons.map((id, n) => {
      const w = WEAPONS[id], a = G.inv.ammo[id], on = G.inv.equip === id;
      return `<button class="invCard ${on ? 'on' : ''}" data-w="${id}"><em>${n + 1}</em><i>︻</i><b>${w.name}</b><span>${w.desc}</span><u>弾 ${a.mag} / ${a.res}${on ? ' ・装備中' : ''}</u></button>`;
    }).join('') || '<p class="sub">まだ武器を持っていません。</p>';
    const it = G.inv.items.map(id => `<div class="invCard"><i>${ITEMS[id].icon}</i><b>${ITEMS[id].name}</b><span>${ITEMS[id].desc}</span></div>`).join('') || '<p class="sub">まだ道具を持っていません。</p>';
    const s = sheet(`<div class="invHead"><small>INVENTORY</small><h2>持ち物</h2></div>
      <h3 class="invT">武器 <span>クリックか 1〜3 キーで装備。街では R で構えて Space で撃つ。弾は自動で装填</span></h3><div class="invGrid">${wp}</div>
      <h3 class="invT">捜査道具</h3><div class="invGrid">${it}</div>
      <button class="btn pri" id="cl" style="width:100%;margin-top:12px">閉じる (I)</button>`);
    const close = () => { removeEventListener('keydown', key); s.close(); };
    const key = e => { if (e.code === 'KeyI' || e.code === 'Escape') close(); };
    setTimeout(() => addEventListener('keydown', key), 0);
    s.querySelector('#cl').onclick = close;
    s.querySelectorAll('[data-w]').forEach(b => b.onclick = () => { Inv.equip(b.dataset.w); close(); Inv.open(); });
  },
};
