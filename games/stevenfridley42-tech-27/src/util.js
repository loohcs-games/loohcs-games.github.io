// 共通の小道具
globalThis.G = globalThis.G || {};
(() => {
  G.rng = seed => { let s = (seed >>> 0) || 1; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  G.rand = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
  G.pick = (a, r = Math.random) => a[Math.floor(r() * a.length)];
  G.shuffle = (a, r = Math.random) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  G.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  G.hash = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.codePointAt(0), 16777619); return h >>> 0; };
  G.esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  G.wait = ms => new Promise(r => setTimeout(r, G.fast ? 0 : ms));
})();
