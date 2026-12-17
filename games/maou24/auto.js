// 自動操作。確認用（?auto と tools/play.js）
(function (root) {
'use strict';
const C = typeof module !== 'undefined' ? require('./core.js') : root.CORE, F = typeof module !== 'undefined' ? require('./field.js') : root.FIELD;
// 野原：近くて手ごろな魔物へ向かう。つかえたら横へよける
function walk(f, st) {
  st.t = (st.t || 0) - 1 / 60; if (st.side > 0) { st.side -= 1 / 60; return { x: st.sx, z: st.sz }; }
  const low = f.hp < C.stats(f.h).hp * 0.35; let b = null, bs = 1e9;
  const need = C.SEASONS.findIndex(s => !f.h.armors[s]);
  for (const e of f.foes) { if (e.ring === 3 && (low || f.h.lv < 12)) continue; if (low && e.ring > 0) continue; const d = Math.hypot(e.x - f.x, e.z - f.z) + [4, 1, 0, 6][e.ring] - (e.season === f.bloom ? 4 : 0) - (e.season === need ? 9 : 0); if (d < bs) { bs = d; b = e; } }
  for (const o of f.things) if (o.id === 'chest' || o.id === 'star') { const d = Math.hypot(o.x - f.x, o.z - f.z) - 5; if (d < bs) { bs = d; b = o; } }
  if (!b) return { x: -f.x, z: -f.z };
  const dx = b.x - f.x, dz = b.z - f.z, d = Math.hypot(dx, dz) || 1;
  if (st.lx !== undefined && Math.hypot(f.x - st.lx, f.z - st.lz) < 0.02 && d > 1.6) { st.side = 0.5; const k = f.r() < 0.5 ? 1 : -1; st.sx = -dz / d * k + dx / d * 0.2; st.sz = dx / d * k + dz / d * 0.2; }
  st.lx = f.x; st.lz = f.z; return d < 1 ? { x: 0, z: 0 } : { x: dx, z: dz };
}
// 戦闘：受ける数字が一番小さい防具に着がえてから手をえらぶ
function fight(b) {
  let k = b.h.wear, m = b.taking(); for (const a in b.h.armors) { const t = b.taking(a); if (t < m) { m = t; k = a; } } b.h.wear = k;
  if (m >= b.hp && b.potions > 0 && C.stats(b.h).hp > m) return 'potion'; return 'attack';
}
const api = { walk, fight }; if (typeof module !== 'undefined') module.exports = api; root.AUTO = api;
})(typeof window !== 'undefined' ? window : globalThis);
