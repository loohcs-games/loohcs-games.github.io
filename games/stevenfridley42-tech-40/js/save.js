// ============================================================
// セーブ・ロード（localStorage、手動3スロット＋オート）
// ============================================================
NA.save = (function () {
  const KEY = 'nariagari_v1_';
  const SLOTS = ['1', '2', '3'];

  function store() { try { const t = '__t'; localStorage.setItem(t, t); localStorage.removeItem(t); return localStorage; } catch (e) { return null; } }

  function clean(s) { const o = { ...s }; delete o._repDelta; delete o._news; delete o._spend; return o; }

  function meta(s) {
    return { name: `${s.player.sei} ${s.player.mei}`, year: s.year, month: s.month, age: Math.floor(s.player.age), value: NA.engine.companyValue(s), ended: s.ended, savedAt: Date.now() };
  }

  function write(slot, s) {
    const st = store(); if (!st) return false;
    try { st.setItem(KEY + slot, JSON.stringify({ meta: meta(s), data: clean(s) })); return true; } catch (e) { return false; }
  }

  function read(slot) {
    const st = store(); if (!st) return null;
    try { const raw = st.getItem(KEY + slot); if (!raw) return null; return JSON.parse(raw); } catch (e) { return null; }
  }

  function load(slot) { const r = read(slot); return r ? revive(r.data) : null; }

  function revive(d) {
    if (!d || !d.player || !d.businesses) throw new Error('セーブデータの形式が違います');
    d._repDelta = {}; d._news = []; d._spend = 0;
    NA.engine.ensureCity(d);
    d.monthly = d.monthly || { inspectUsed: 0, inspected: [], learned: false, party: false, vacation: false, opened: 0, actedBiz: {} };
    return d;
  }

  function list() { return ['auto', ...SLOTS].map(k => ({ slot: k, info: read(k) && read(k).meta })); }

  function remove(slot) { const st = store(); if (st) st.removeItem(KEY + slot); }

  function exportText(s) { return JSON.stringify({ game: 'nariagari', v: 1, data: clean(s) }); }
  function importText(t) { const o = JSON.parse(t); return revive(o.data || o); }

  return { write, read, load, list, remove, exportText, importText, available: () => !!store(), SLOTS };
})();
