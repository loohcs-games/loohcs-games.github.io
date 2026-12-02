/* 灯環ふ頭 — 第1版の配置をそのまま保存。 */
(function(root){
  'use strict';
  const K=root.KJ || require('../data.js');
  K.mapLayouts=K.mapLayouts || {};
  K.mapLayouts.harbor=function(){
  const boxes = [], ramps = [];
  const areas = [
    { id: 'south', name: '南出発広場', x: 0, z: 27, w: 48, d: 10, color: 0xb9a77c },
    { id: 'west', name: '西荷さばき', x: -17, z: 13, w: 14, d: 18, color: 0xb99870 },
    { id: 'west-bend', name: '西の曲がり角', x: -17, z: 1, w: 14, d: 6, color: 0xb99870 },
    { id: 'a-entry', name: 'A 搬入口', x: -17, z: -5, w: 14, d: 6, color: 0xd6a367 },
    { id: 'a', name: 'A 荷役室', x: -17, z: -16, w: 14, d: 16, color: 0xd6a367, indoor: true },
    { id: 'mid-south', name: '中央検査口', x: 0, z: 15, w: 20, d: 14, color: 0x8ea6b2 },
    { id: 'mid', name: '中央通り', x: 0, z: 0, w: 20, d: 16, color: 0x8ea6b2 },
    { id: 'mid-north', name: '中央管理室', x: 0, z: -16, w: 20, d: 16, color: 0x8ea6b2, indoor: true },
    { id: 'east', name: '東配管路', x: 17, z: 13, w: 14, d: 18, color: 0x6faeac },
    { id: 'east-bend', name: '東資材置き場', x: 17, z: 1, w: 14, d: 6, color: 0x6faeac },
    { id: 'b-entry', name: 'B 南ゲート', x: 17, z: -5, w: 14, d: 6, color: 0x7dc5bd },
    { id: 'b', name: 'B 揚重庭', x: 17, z: -16, w: 14, d: 16, color: 0x7dc5bd },
    { id: 'north', name: '北連絡路', x: 0, z: -28, w: 48, d: 8, color: 0x839aac }
  ];
  function areaAt(p) { return areas.find(a => Math.abs(p.x - a.x) <= a.w / 2 && Math.abs(p.z - a.z) <= a.d / 2) || areas[p.z < 0 ? 12 : 0]; }
  function box(x, z, w, d, h, kind, y, extra) {
    const a = areaAt({ x, z });
    const b = Object.assign({ id: boxes.length, x, z, w, d, h, y: y || 0, kind: kind || 'wall', thin: kind === 'wood' || kind === 'panel', area: a.id, color: a.color, solid: true }, extra);
    boxes.push(b); return b;
  }
  // 外周。既存レーダーと互換の48×64m。
  box(-24.5, 0, 1, 65, 6); box(24.5, 0, 1, 65, 6); box(0, -32.5, 50, 1, 6); box(0, 32.5, 50, 1, 6);
  // レーン境界。南広場、中央横道、北連絡路で相互に行き来できる。
  for (const x of [-9, 9]) {
    box(x, 15, 1.2, 14, 4.5); box(x, -1, 1.2, 10, 4.5);
    box(x, -18, 1.2, 12, 4.5);
  }
  // 西は二つの曲がり角と荷役室。南・中央・北の三つの入口。
  box(-20, 10, 8, 2, 3.2, 'container');
  box(-12.5, 1, 5.8, 2, 3.5, 'wall');
  box(-19, -4, 10, 1.2, 3.2, 'container');
  box(-21, -8, 6, 1.2, 4.5); box(-11, -8, 4, 1.2, 4.5);
  box(-21, -24, 6, 1.2, 4.5); box(-11, -24, 4, 1.2, 4.5);
  box(-16.5, -16.5, 3.4, 2.8, 1.35, 'wood', 0, { tier: 'high' });
  box(-22, -18, 2.1, 3.4, 2.6, 'container');
  // 窓：腰壁とまぐさの間を弾と視線が通る。
  box(-12, -18, .35, 4, .95, 'panel'); box(-12, -18, .35, 4, 1.8, 'wall', 2.2);
  box(-12, -20, .5, .5, 3.8); box(-12, -16, .5, .5, 3.8);
  box(-17, -16, 14, 16, .25, 'roof', 4.5, { radar: false });
  // 東は屋外。南ゲートと中央連絡口、北の広い出入り口。
  box(13.5, -3, 9, 1.2, 3.2, 'container');
  box(12, 11, 5, 3, 3.1, 'container'); box(21, 2, 6, 2, 2.8, 'container');
  box(11.5, -7, 4, 1.4, 3.1, 'container'); box(22, -7, 4, 1.4, 3.1, 'container');
  box(17, -18, 3, 3.4, 1.45, 'container');
  box(21.5, -13, 2, 2, 1.25, 'wood', 0, { tier: 'high' }); box(11.8, -20, 2.4, 2.4, 1.1, 'wood', 0, { tier: 'high' });
  // 中央検査口のずれた壁が出発地点同士の射線を切る。
  box(-3, 17, 6, 1.2, 2.8); box(4, 9, 6, 1.2, 2.8);
  box(-3, -2, 4, 3, 2.4, 'container');
  box(0, -10, 3.6, 2, 3.2, 'container');
  box(4, -15, 4, 6, 2.8, 'container');
  box(-3.5, -21, 3, .4, 1.35, 'panel');
  // しゃがみ遮蔽、薄い板、隙間のあるフェンス。
  box(-19, 18, 3, .3, 1.4, 'panel'); box(18, 18, 2.6, 2, 1.05, 'wood', 0, { tier: 'high' });
  box(-20, -3, 2.5, .25, 1.35, 'panel'); box(3.5, 1, 2, .25, 1.35, 'panel');
  for (let z = -23; z <= -19; z += .6) box(22.8, z, .1, .1, 2, 'fence');
  // 三段の階段と小さな観測台。
  for (let i = 0; i < 3; i++) box(-22.5, -10 - i, 2, 1, .28 * (i + 1), 'step');
  box(-22.5, -14, 2, 3, .84, 'platform');
  // スロープは実形状の高さ場。既存描画も一致するよう10cmの細かい段で表現。
  const ramp = { id: 'b-ramp', x: 21.5, z: -22, w: 3, d: 4.8, h: 1.2, axis: 'z', direction: -1, y: 0 };
  ramps.push(ramp);
  for (let i = 0; i < 12; i++) box(ramp.x, -19.8 - i * .4, 3, .4, (i + 1) * .1, 'step', 0, { rampId: ramp.id });
  box(21.5, -25.5, 3, 2.4, 1.2, 'platform');
  // 装飾もデータとして渡す。通行を塞ぐものには必ず実際の衝突を持たせる。
  for (const [x, z] of [[-22, 21], [22, 12], [6.8, -22], [-6.8, 27]]) box(x, z, .8, .8, 1.15, 'drum');
  for (const [x, z] of [[-23, 25], [23, 25], [23, -28], [-23, -28]]) box(x, z, .18, .18, 5.7, 'lamp');
  const decorations = [
    { kind: 'crane', x: 29, z: -20, y: 0, area: 'b' },
    { kind: 'sign', x: -9.7, z: -9, y: 3, text: '荷役室 A', area: 'a' },
    { kind: 'sign', x: 9.7, z: -9, y: 3, text: '揚重庭 B', area: 'b' }
  ];
  const sites = [
    { id: 'A', name: 'A 荷役室', x: -17, z: -14, r: 3.6, indoor: true, area: 'a', color: 0xd6a367 },
    { id: 'B', name: 'B 揚重庭', x: 16, z: -14, r: 3.7, indoor: false, area: 'b', color: 0x7dc5bd }
  ];
  const spawns = { attack: { x: 0, z: 28 }, defend: { x: 0, z: -28 } };
  const entrances = [
    { id: 'a-south', site: 'A', x: -16, z: -8, name: 'A 搬入口', tag: '入口' },
    { id: 'a-mid', site: 'A', x: -9, z: -9.5, name: 'A 連絡扉', tag: '入口' },
    { id: 'a-north', site: 'A', x: -16, z: -24, name: 'A 北扉', tag: '入口' },
    { id: 'b-south', site: 'B', x: 16, z: -7, name: 'B 南ゲート', tag: '入口' },
    { id: 'b-mid', site: 'B', x: 9, z: -9.5, name: 'B 連絡口', tag: '入口' },
    { id: 'b-north', site: 'B', x: 16, z: -24, name: 'B 北通路', tag: '入口' }
  ];
  const tactical = [
    [-20,-12,'A','隠れ'],[-14,-14,'A','見張り'],[-20,-21,'A','見張り'],[-14,-22,'A','隠れ'],[-12,-11,'A','見張り'],
    [14,-16,'B','隠れ'],[19,-20,'B','隠れ'],[20,-11,'B','見張り'],[12,-15,'B','見張り'],[16,-24,'B','見張り'],
    [-5,-12,'mid','見張り'],[1,-20,'mid','隠れ'],[-5,5,'mid','入口'],[5,-8,'mid','入口'],
    [-16,5,'A','集合'],[17,6,'B','集合'],[-17,-11,'A','設置'],[16,-15,'B','設置']
  ].map((p,i) => ({ id: 't' + i, x:p[0], z:p[1], site:p[2], tag:p[3] }));

  return {name:'灯環ふ頭',bounds:{minX:-24,maxX:24,minZ:-32,maxZ:32},boxes,ramps,areas,decorations,entrances,tactical,sites,spawns};
  };
})(globalThis);
