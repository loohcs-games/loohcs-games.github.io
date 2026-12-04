// 音：曲の自動生成と合成。時代ごとの様式は G.ERAS[..].genres の style で選ぶ
(() => {
  const MODES = { ion: [0, 2, 4, 5, 7, 9, 11], dor: [0, 2, 3, 5, 7, 9, 10], phr: [0, 1, 3, 5, 7, 8, 10], mix: [0, 2, 4, 5, 7, 9, 10], aeo: [0, 2, 3, 5, 7, 8, 10], hmin: [0, 2, 3, 5, 7, 8, 11] };
  const THEME_MODE = { love: 'ion', nature: 'mix', war: 'dor', friend: 'mix', night: 'aeo', journey: 'dor' };
  // 拍の割り方（合計が1小節）
  const CELLS = {
    court: [[1, 1, 1, 1], [1.5, .5, 1, 1], [2, 1, 1], [1, .5, .5, 1, 1], [1, 1, 2]],
    dance: [[1, .5, 1, .5], [.5, .5, .5, .5, .5, .5], [1, .5, .5, .5, .5], [1.5, 1.5], [.5, .5, .5, 1, .5]],
    sacred: [[2, 2], [1, 1, 2], [3, 1], [2, 1, 1], [1, 1, 1, 1]],
    gallant: [[1, 1, 1, 1], [1, .5, .5, 1, 1], [.5, .5, .5, .5, 1, 1], [2, 1, 1], [1.5, .5, 1, 1]], menuet: [[1, 1, 1], [2, 1], [1, .5, .5, 1], [1.5, .5, 1]], aria: [[2, 1, 1], [1.5, .5, 2], [1, 1, 2], [3, 1]], mass: [[2, 2], [1, 1, 2], [3, 1], [2, 1, 1]], sym: [[1, 1, 1, 1], [2, .5, .5, 1], [.5, .5, 1, .5, .5, 1], [2, 2], [1.5, .5, 1.5, .5]], quartet: [[1, 1, 1, 1], [1.5, .5, 1, 1], [1, .5, .5, 1, 1], [2, 1, 1]], winds: [[2, 1, 1], [1, 1, 2], [1.5, .5, 1, 1]], fantasia: [[3, .5, .5], [.5, .5, .5, .5, 2], [2, 2], [1, .5, .5, 2]], nocturne: [[2, 1, 1], [3, .5, .5], [1.5, .5, 2], [2, .5, .5, 1], [4]], waltz: [[1, 1, 1], [2, 1], [3], [1.5, .5, 1], [.5, .5, 1, 1]], etude: [[.5, .5, .5, .5, .5, .5, .5, .5], [.5, .5, .5, .5, 1, 1], [1, .5, .5, .5, .5, 1], [.5, .5, 1, .5, .5, 1]], charact: [[1.5, .5, 1, 1], [.5, .5, 1, .5, .5, 1], [1, 1, 2], [1.5, .5, 1.5, .5]], funeral: [[1.5, .5, 2], [2, 1.5, .5], [1, 1.5, .5, 1], [4]], impr: [[1.5, .5, 1, 1], [.5, .5, .5, .5, 2], [3, 1], [1, .5, .5, 2], [2, 2]], satie: [[2, 1], [1, 1, 1], [3], [2, 1]], rag: [[.5, 1, .5, .5, 1, .5], [1, .5, .5, 1, 1], [.5, .5, .5, 1, .5, 1], [.5, 1, 1, .5, 1]], barb: [[.5, .5, .5, .5, .5, .5, .5, .5], [1, .5, .5, 1, .5, .5], [.5, 1, .5, 1, 1], [1.5, .5, .5, .5, 1]], jazz: [[.75, .25, 1, .75, .25, 1], [1, .75, .25, 2], [.5, 1, .5, 1, 1], [.75, .25, .75, .25, 2]], aton: [[.5, 1.5, 2], [3, .5, .5], [.5, .5, 1, 2], [2, .5, 1.5]], neo: [[.5, .5, .5, .5, 1, 1], [1, 1, 1, 1], [.5, .5, 1, .5, .5, 1], [1, .5, .5, 2]], chans: [[1, 1, 1], [2, 1], [1.5, .5, 1], [3]],
    mazur: [[.75, .25, 1, 1], [1, 1.5, .5], [.5, .5, 1, 1], [.75, .25, 2]], rhap: [[1.5, .5, .5, .5, 1], [.5, .5, .5, .5, 1, 1], [2, .5, .5, 1], [.25, .25, .5, 1, .25, .25, .5, 1]], poem: [[2, 2], [3, 1], [1.5, .5, 2], [1, 1, 1, 1], [2, 1.5, .5]], gopera: [[1, 1, 1, 1], [1.5, .5, 1, 1], [2, 1, 1], [1, .5, .5, 2]],
    storm: [[.5, .5, .5, .5, 1, 1], [1, 1, .5, .5, 1], [2, .5, .5, .5, .5], [1.5, .5, 1.5, .5]],
    folk: [[1, 1, 1, 1], [1.5, .5, 1.5, .5], [1, .5, .5, 2], [1, 1, .5, .5, 1], [2, 1, 1]],
  };
  G.CELLS = CELLS; G.MODES = MODES;
  Object.assign(MODES, { penta: [0, 2, 4, 7, 9], whole: [0, 2, 4, 6, 8, 10], octa: [0, 1, 3, 4, 6, 7, 9, 10], blue: [0, 2, 3, 5, 6, 7, 10], aton: [0, 1, 3, 4, 6, 8, 9, 11] }); const SCM = { modal: 'dor', penta: 'penta', whole: 'whole', octa: 'octa', blue: 'blue', atonal: 'aton' };
  const deg = (mode, d) => { const m = Array.isArray(mode) ? mode : MODES[mode], L = m.length, o = Math.floor(d / L); return m[((d % L) + L) % L] + 12 * o; };

  const ACC = { ballad: 'court', carol: 'dance', virelai: 'court', lament: 'sacred', salta: 'dance', motet: 'sacred', ensemble: 'court', fanfare: 'court', pastoral: 'folk', chime: 'sacred' };
  const TONAL = new Set(['gallant', 'menuet', 'aria', 'mass', 'sym', 'quartet', 'winds', 'fantasia', 'storm', 'nocturne', 'waltz', 'etude', 'charact', 'funeral', 'mazur', 'rhap', 'poem', 'gopera', 'impr', 'satie', 'rag', 'barb', 'jazz', 'aton', 'neo', 'chans']), PROG = [[0, 3, 4, 0], [0, 5, 1, 4], [0, 4, 5, 3], [0, 3, 0, 4], [0, 5, 3, 4], [0, 2, 5, 4], [5, 3, 0, 4]];
  // 旋律のひとかたまり（4小節）
  G.genPhrase = (seed, st, o = {}) => {
    const r = G.rng(seed), cells = CELLS[st], wander = 1 + (o.orig || 30) / 60, leap = [.04, .1, .22][seed % 3]; let d = o.hi ? 4 : G.pick([0, 2, 4], r); const bars = [], c1 = G.pick(cells, r), c2 = G.pick(cells, r), arc = G.pick(o.hi ? [[5, 6, 4, 2], [4, 5, 7, 3], [6, 4, 5, 2]] : [[2, 4, 3, 1], [1, 3, 5, 2], [4, 2, 1, 0]], r), rep = r() < .4; let first = null;
    for (let b = 0; b < 4; b++) { const cell = b === 2 || b === 0 ? c1 : b === 1 ? c2 : G.pick(cells, r); if (b === 2 && rep && first) { const sft = G.pick([-1, 0, 1], r); bars.push(first.map(([x, l]) => [G.clamp(x + sft, -2, 9), l])); continue; } const bar = []; for (const len of cell) { bar.push([d, len]); const pull = Math.sign(arc[b] - d); let step = G.pick([-2, -1, -1, 1, 1, 2], r); if (r() < leap * wander) step = G.pick([-4, 3, 4, -3], r); d = G.clamp(d + (pull && r() < .55 ? pull : step), -2, 9); } if (b === 0) first = bar; bars.push(bar); }
    return bars;
  };
  // 旋律の持ち味（実際の音の動きから決まる）
  G.phraseTraits = bars => { const n = bars.flat(), ds = n.map(x => x[0]), iv = ds.slice(1).map((d, i) => Math.abs(d - ds[i])), range = Math.max(...ds) - Math.min(...ds), leaps = iv.filter(x => x >= 3).length, smooth = iv.filter(x => x <= 1).length / (iv.length || 1), dense = n.length, long = n.filter(x => x[1] >= 2).length, rep = bars[0].length === bars[2].length && bars[0].every((x, i) => Math.abs((x[0] - bars[2][i][0]) - (bars[0][0][0] - bars[2][0][0])) < .1); const T = [], b = { pop: 0, art: 0, orig: 0, tech: 0, emo: 0 }; if (smooth > .6) { T.push('なめらか'); b.pop += 2; b.emo += 1; } if (leaps >= 2) { T.push('跳ぶ'); b.orig += 3; b.pop -= 1; } if (range >= 8) { T.push('広い音域'); b.emo += 2; b.tech += 1; } if (dense >= 18) { T.push('細やか'); b.tech += 3; } if (long >= 3) { T.push('ゆったり'); b.art += 3; } if (rep) { T.push('耳に残る'); b.pop += 3; b.orig -= 1; } if (!T.length) { T.push('素直'); b.pop += 1; b.emo += 1; b.art += 1; } for (const k in b) if (!b[k]) delete b[k]; return { tags: T, b }; };
  // 曲を作る：音の並び {t,d,m,inst,v} を返す（画面なしでも動く）
  G.genSong = o => {
    const r = G.rng(o.seed), st = ACC[o.gid] || o.style, TN = o.tonal || TONAL.has(st), mode = o.scale === 'dodec' ? G.shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], G.rng(o.seed + 5)) : SCM[o.scale] ? SCM[o.scale] : st === 'aton' && !o.scale ? 'aton' : TN ? (['storm', 'fantasia', 'funeral', 'rhap'].includes(st) || ['war', 'night'].includes(o.theme) ? 'hmin' : 'ion') : THEME_MODE[o.theme] || 'dor', beats = o.meter, spb = 60 / (o.bpm * (o.tempo || 1));
    const tonic = ({ lute: 62, harp: 65, recorder: 74, fiddle: 67, voice: 60, citole: 64, psaltery: 69, hurdy: 62, shawm: 67, bagpipe: 65, horn: 57, pipe: 74, organ: 62, bells: 72, piano: 65, harpsi: 65, clavi: 64, violin: 69, viola: 60, cello: 53, flute: 74, oboe: 70, clarinet: 64, nhorn: 57, trumpet: 65, glass: 72, pharp: 67, rguitar: 62, vhorn: 58, cornet: 67, harmon: 62, ophi: 50, sax: 62, celesta: 72, pianola: 65, accord: 65, ondes: 67, jazzd: 55 }[o.inst] ?? (G.TONIC_X || {})[o.inst] ?? 62) - Math.floor(r() * 4);
    const cells = CELLS[st], q = o.quality || 30;
    const wander = 1 + (o.orig || 30) / 60;
    const phrase = (hi) => { // 4小節の旋律。戻り値 [度, 長さ]
      let d = hi ? 4 : G.pick([0, 2, 4], r); const bars = []; const c1 = G.pick(cells, r), c2 = G.pick(cells, r);
      const arc = hi ? [5, 6, 4, 2] : [2, 4, 3, 1];
      for (let b = 0; b < 4; b++) {
        const cell = b === 2 ? c1 : b === 1 ? c2 : b === 0 ? c1 : G.pick(cells, r), bar = [];
        for (const len of cell) {
          bar.push([d, len]);
          const pull = Math.sign(arc[b] - d) * (r() < .6 ? 1 : 0); let step = G.pick([-2, -1, -1, 1, 1, 2], r);
          if (r() < .08 * wander) step = G.pick([-4, 3, 4], r);
          d = G.clamp(d + (pull && r() < .55 ? pull : step), -2, 9);
        }
        bars.push(bar);
      }
      return bars;
    };
    const cad = (bars, end) => { const bs = bars.map(b => b.map(x => x.slice())); const last = beats - 1; bs[3] = [[end === 0 ? 1 : 2, 1], [end, last]]; return bs; };
    const cs = o.cards || [], A = cs[0] ? G.genPhrase(cs[0], st, { orig: o.orig }) : phrase(false), B = cs[1] ? G.genPhrase(cs[1], st, { hi: 1, orig: o.orig }) : phrase(true), C2 = G.genPhrase((cs[1] || o.seed) + 77, st, { hi: 1, orig: 70 }), D2 = G.genPhrase((cs[0] || o.seed) + 99, st, { orig: 60 }), PH = { a: A, b: B, c: C2, d: D2 };
    const FF = G.compose.FORMS[o.form] || G.compose.FORMS.aabb; let form = o.only ? cad(o.only === 'b' ? B : A, o.only === 'b' ? 0 : 1) : FF.f.flatMap(k => cad(PH[k[0]], +k[1] ? 0 : 1)); if (o.end === 'grand' && !o.only) form = form.concat(cad(A, 0)); const acc = o.only ? 'none' : o.acc2 || st;
    const notes = []; let t = 0; const barT = beats * spb;
    // 調性のある時代：和音にそって旋律をととのえ、伴奏をつける
    const CH = []; const FREE = ['atonal', 'dodec'].includes(o.scale) || st === 'aton'; if (TN) form.forEach((bar, i) => { const pi = i >> 2, pr = PROG[(Math.floor(o.seed / 7) + pi * 3) % PROG.length], last = i % 4 === 3, e0 = bar[bar.length - 1][0]; const c = last ? (((e0 % 7) + 7) % 7 === 0 ? 0 : 4) : pr[i % 4]; CH[i] = c; let x = 0; bar.forEach(n => { if (!FREE && x % 2 === 0 && !(last && x === 0)) { let best = n[0], bd = 9; for (let k = n[0] - 2; k <= n[0] + 2; k++) { const q = (((k - c) % 7) + 7) % 7; if ((q === 0 || q === 2 || q === 4) && Math.abs(k - n[0]) < bd) { bd = Math.abs(k - n[0]); best = k; } } n[0] = best; } x += n[1]; }); });
    const accTonal = (bar, i, t) => { const c = CH[i], N = (m, at, d, inst, v) => notes.push({ t: t + at * spb, d: d * spb, m, inst, v }); let b0 = tonic + (o.scale === 'poly' ? 3 : 0); while (b0 > 57) b0 -= 12; const tri = [0, 2, 4].map(k => b0 + deg(mode, c + k)), bass = b0 - 12 + deg(mode, c), KY = ['piano', 'harpsi', 'clavi'].includes(o.inst) ? o.inst : 'piano', n = beats * 2;
      if (G.ACC_X && G.ACC_X[st]) return G.ACC_X[st]({ bar, i, t, c, N, tri, bass, b0, mode, beats, n, KY, nb: form.length, deg, o, tonic, seed: o.seed });
      if (st === 'gallant') { const al = [0, 2, 1, 2]; for (let k = 0; k < n; k++) N(tri[al[k % 4]], k / 2, .55, KY, .24); N(bass, 0, 1.5, 'cello', .18); }
      else if (st === 'menuet') { N(bass, 0, .9, 'cello', .34); for (let k = 1; k < beats; k++) { N(tri[1], k, .5, 'violin', .17); N(tri[2], k, .5, 'violin', .17); } if (i % 8 === 0) N(tri[0], 0, beats, 'nhorn', .16); }
      else if (st === 'aria') { for (let k = 0; k < n; k++) N([tri[0], tri[1], tri[2], tri[1] + 12][k % 4], k / 2, .7, KY, .22); N(bass, 0, beats, 'cello', .2); tri.forEach(m => N(m, 0, beats, 'strings', .1)); }
      else if (st === 'sym') { tri.forEach(m => N(m, 0, beats, 'strings', .2)); for (let k = 0; k < n; k++) N(bass, k / 2, .4, 'cello', k % 2 ? .18 : .3); if (i % 4 === 0) { tri.forEach(m => N(m + 12, 0, .5, 'trumpet', .16)); N(38, 0, .3, 'drum', .6); N(38, 1, .3, 'drum', .3); } if (i % 4 === 3) { N(43, 0, .3, 'drum', .5); N(38, 2, .3, 'drum', .5); tri.forEach(m => N(m + 12, 2, 1.2, 'nhorn', .2)); } if (i >= form.length / 2) bar.reduce((x, [d, l]) => { N(tonic - 12 + deg(mode, d), x, l, 'violin', .2); return x + l; }, 0); }
      else if (st === 'quartet') { N(bass, 0, beats / 2, 'cello', .3); N(bass, beats / 2, beats / 2, 'cello', .26); for (let k = 0; k < beats; k++) N(tri[1], k + .5, .4, 'viola', .2); bar.reduce((x, [d, l]) => { if (l >= 1) N(tonic + deg(mode, d - 2), x, l, 'violin', .24); return x + l; }, 0); }
      else if (st === 'mass') { tri.forEach(m => N(m, 0, beats, 'voice', .34)); N(tri[0] + 12, 0, beats, 'voice', .22); N(bass, 0, beats, 'organ', .34); if (i % 4 === 3) { N(38, 2, .4, 'drum', .4); N(tri[2] + 12, 2, 1.5, 'trumpet', .16); } }
      else if (st === 'winds') { N(bass + 12, 0, beats, 'nhorn', .24); N(tri[1], 0, beats, 'clarinet', .2); for (let k = 0; k < n; k++) N([tri[0], tri[2]][k % 2], k / 2, .4, 'clarinet', .13); if (i % 4 > 1) bar.reduce((x, [d, l]) => { if (l >= 1) N(tonic + deg(mode, d - 2), x, l, 'oboe', .16); return x + l; }, 0); }
      else if (st === 'fantasia') { const up = [bass, tri[0], tri[1], tri[2], tri[0] + 12, tri[1] + 12, tri[2], tri[1]]; for (let k = 0; k < beats * 2; k++) N(up[k % 8], k / 2, 1.2, o.inst === 'glass' ? 'glass' : KY, .22); if (i % 4 === 0) N(bass, 0, beats, 'cello', .24); }
      else if (st === 'nocturne') { const w = [bass, tri[2], tri[0] + 12, tri[1] + 12, tri[2], tri[1] + 12, tri[0] + 12, tri[2]]; for (let k = 0; k < n; k++) N(w[k % 8], k / 2, k % 4 ? 1.2 : 2.4, KY, k % 8 ? .17 : .28); if (i % 4 === 3) N(tri[1] + deg(mode, 1) - deg(mode, 0), 2, 1.6, KY, .16); }
      else if (st === 'waltz') { N(bass, 0, 1, 'cello', .36); for (let k = 1; k < 3; k++) { N(tri[1], k, .5, 'violin', .2); N(tri[2], k, .5, 'violin', .18); } tri.forEach(m => N(m, 0, beats, 'strings', .09)); if (i % 8 === 0) N(42, 0, .2, 'drum', .4); }
      else if (st === 'etude') { const u = [bass, tri[0], tri[1], tri[2], tri[0] + 12, tri[2], tri[1], tri[0]]; for (let k = 0; k < beats * 4; k++) N(u[k % 8], k / 4, .32, KY, k % 8 ? .16 : .3); }
      else if (st === 'impr') { const par = [0, 2, 4, 6].map(k => b0 + deg(mode, c + k)); par.forEach((m, k) => N(m, k * .12, beats, KY, .16)); N(bass, 0, beats * 1.2, 'cello', .18); for (let k = 0; k < n; k++) N([par[0], par[2], par[3], par[1]][k % 4] + 12, k / 2, 1, 'pharp', .1); if (i % 2) N(par[1] + 12, 1, 2, 'celesta', .12); tri.forEach(m => N(m, 0, beats, 'strings', .08)); }
      else if (st === 'satie') { N(bass, 0, beats, KY, .26); [2, 4, 6].forEach(k => N(b0 + deg(mode, c + k), 1, beats - 1, KY, .18)); }
      else if (st === 'rag') { for (let k = 0; k < beats; k++) { if (k % 2 === 0) N(k ? bass + 7 : bass, k, .5, KY, .36); else tri.forEach(m => N(m, k, .4, KY, .2)); } if (o.inst !== 'piano') N(46, 1, .1, 'drum', .2); }
      else if (st === 'chans') { N(bass, 0, .9, 'cello', .34); for (let k = 1; k < beats; k++) tri.forEach(m => N(m, k, .5, 'accord', .12)); tri.forEach(m => N(m, 0, beats, 'accord', .07)); }
      else if (st === 'barb') { const acc = [0, 3, 4, 7, 2, 5][i % 6]; for (let k = 0; k < n; k++) { const hit = k === acc || k === (acc + 3) % 8; N(bass, k / 2, .3, 'cello', hit ? .5 : .28); N(bass + 1, k / 2, .25, 'strings', hit ? .36 : .18); if (hit) { tri.forEach(m => N(m + 12, k / 2, .3, 'vhorn', .24)); N(36, k / 2, .3, 'drum', .8); } } }
      else if (st === 'jazz') { const wk = [bass, bass + 4, bass + 7, bass + 9]; for (let k = 0; k < beats; k++) { N(wk[k % 4], k, .8, 'cello', .34); N(60, k, .05, 'hat', k % 2 ? .4 : .16); N(60, k + .66, .05, 'hat', .16); } [0, 2, 4, 6].forEach(k => { N(b0 + deg(mode, c + k), 1, .4, KY, .16); N(b0 + deg(mode, c + k), 2.66, .6, KY, .16); }); if (i % 4 === 3) N(45, 3, .2, 'drum', .5); }
      else if (st === 'aton') { const rr = G.rng(o.seed + i * 31), L = Array.isArray(mode) ? mode : MODES.aton; for (let k = 0; k < 4; k++) { const at = rr() * beats, m = b0 + L[Math.floor(rr() * L.length)] + (rr() < .5 ? 12 : 0); N(m, at, .3 + rr() * 2, ['viola', 'clarinet', 'piano', 'celesta'][Math.floor(rr() * 4)], .14 + rr() * .16); } }
      else if (st === 'neo') { const al = [0, 2, 1, 2]; for (let k = 0; k < n; k++) N(tri[al[k % 4]] + (k % 8 === 5 ? 1 : 0), k / 2, .35, 'harpsi', .22); N(bass, 0, .6, 'cello', .26); N(bass + 7, 2, .6, 'cello', .22); if (i % 4 === 3) tri.forEach(m => N(m + 13, 2, .5, 'trumpet', .1)); }
      else if (st === 'charact') { for (let k = 0; k < beats; k++) { N(k % 2 ? tri[2] : bass, k, .5, KY, .28); N(tri[1], k + .5, .35, KY, .16); } }
      else if (st === 'funeral') { for (let k = 0; k < beats; k += 2) { N(bass, k, 1.8, KY, .34); N(bass + 7, k, 1.8, KY, .22); N(36, k, .4, 'drum', .5); } tri.forEach(m => N(m, 0, beats, 'strings', .15)); if (i % 4 === 2) N(tri[0], 1.5, 2, 'nhorn', .2); }
      else if (st === 'mazur') { N(bass, 0, .8, 'cello', .32); N(bass + 7, 0, beats, 'drone', .16); tri.slice(1).forEach(m => N(m, 1, .7, 'violin', .24)); tri.slice(1).forEach(m => N(m, 2, .4, 'violin', .15)); N(44, 1, .15, 'drum', .4); }
      else if (st === 'rhap') { const sl = i < form.length / 2; if (sl) { N(bass, 0, beats, 'cello', .3); tri.forEach((m, k) => N(m, .1 + k * .12, beats, 'strings', .16)); } else { for (let k = 0; k < n; k++) { N(k % 2 ? tri[k % 4 === 1 ? 1 : 2] : bass, k / 2, .35, k % 2 ? KY : 'cello', .28); if (k % 2) N(48, k / 2, .12, 'drum', .3); } } }
      else if (st === 'poem') { const sw = .1 + .12 * Math.sin(i / form.length * Math.PI); tri.forEach(m => { N(m, 0, beats, 'strings', sw + .06); N(m + 12, 0, beats, 'strings', sw * .6); }); N(bass, 0, beats, 'cello', .24); for (let k = 0; k < n; k++) N([tri[0], tri[1], tri[2], tri[1]][k % 4] + 12, k / 2, .9, 'pharp', .12); if (i % 4 === 3) { N(38, 2, .4, 'drum', .5); N(tri[0], 2, 2, 'vhorn', .22); } if (i >= form.length / 2) bar.reduce((x, [d, l]) => { N(tonic - 12 + deg(mode, d), x, l, 'vhorn', .16); return x + l; }, 0); }
      else if (st === 'gopera') { for (let k = 0; k < beats; k++) { N(k % 2 ? tri[2] : bass, k, .5, 'ophi', .24); N(tri[1], k + .5, .3, 'violin', .18); } tri.forEach(m => { N(m, 0, beats, 'voice', .2); N(m, 0, beats, 'strings', .12); }); if (i % 2 === 0) { N(38, 0, .3, 'drum', .6); N(tri[2], 0, .6, 'cornet', .2); } }
      else { for (let k = 0; k < n; k++) N(k % 2 ? bass + 12 : bass, k / 2, .45, KY, .34); if (i % 2 === 0) { tri.forEach(m => N(m, 0, .6, 'piano', .4)); N(36, 0, .4, 'drum', .6); } tri.forEach(m => N(m, 0, beats, 'strings', .14)); if (i % 4 === 2) N(36, beats - 1, .3, 'drum', .5); } };
    form.forEach((bar, i) => {
      let x = t;
      for (const [d, len] of bar) {
        const L = len * spb, m = tonic + deg(mode, d);
        if (q > 45 && len >= 1 && r() < .18) { // 飾り
          notes.push({ t: x, d: L * .16, m: tonic + deg(mode, d + 1), inst: o.inst, v: .55 }); notes.push({ t: x + L * .16, d: L * .84, m, inst: o.inst, v: .8 });
        } else notes.push({ t: x, d: L, m, inst: o.inst, v: .85 });
        if (st === 'sacred' && !o.only) notes.push({ t: x, d: L, m: m - (deg(mode, d) - deg(mode, d - 4)), inst: 'voice', v: .34 });
        x += L;
      }
      if (TN && !o.only) accTonal(bar, i, t); const base = tonic - (tonic > 70 ? 24 : 12), rootD = i % 4 === 3 ? ((i >> 2) % 2 ? 0 : 4) : G.pick([0, 0, 3, 4, -1], r), root = base + deg(mode, rootD);
      if (o.only) { t += barT; return; } if (TN) { if (o.comp && i >= form.length / 4) { let x2 = t; for (const [d, len] of bar) { if (len >= 1) notes.push({ t: x2, d: len * spb, m: tonic - (tonic > 70 ? 12 : 0) + deg(mode, d - 2), inst: o.comp, v: .34 }); x2 += len * spb; } } t += barT; return; } if (o.comp && i >= form.length / 4) { const cr = G.rng(o.seed + i * 13); let x2 = t; for (const [d, len] of bar) { if (len >= 1) notes.push({ t: x2, d: len * spb, m: tonic - (tonic > 70 ? 12 : 0) + deg(mode, d - (cr() < .6 ? 2 : 4)), inst: o.comp, v: .42 }); x2 += len * spb; } }
      if (o.gid === 'motet' || o.gid === 'ensemble') { const q = form[(i + 2) % form.length]; let x2 = t; for (const [d, len] of q) { notes.push({ t: x2, d: len * spb, m: tonic - 12 + deg(mode, d), inst: o.gid === 'motet' ? 'voice' : 'fiddle', v: .36 }); x2 += len * spb; } }
      if ((o.gid === 'carol' || o.gid === 'salta') && i % 2) notes.push({ t: t + spb * 2, d: .2, m: 52, inst: 'drum', v: .4 }, { t: t + spb, d: .2, m: 50, inst: 'drum', v: .25 }); if (o.gid === 'fanfare' && i % 2 === 0) notes.push({ t, d: .2, m: 40, inst: 'drum', v: .55 }, { t: t + spb, d: spb * .9, m: base + 7, inst: 'horn', v: .3 }, { t, d: spb * .9, m: base, inst: 'horn', v: .34 }); if (o.gid === 'pastoral') notes.push({ t, d: barT, m: base, inst: 'drone', v: .26 }, { t, d: barT, m: base + 7, inst: 'drone', v: .18 }); if (o.gid === 'chime' && i % 2 === 0) notes.push({ t, d: barT, m: base + 12, inst: 'bells', v: .34 }, { t: t + barT, d: barT, m: base + 19, inst: 'bells', v: .26 }); if (o.gid === 'ballad' && i % 4 === 0) notes.push({ t, d: barT * 4, m: base, inst: 'drone', v: .24 });
      if (st === 'court') { const arp = [0, 4, 7, 4].map(k => base + deg(mode, rootD + k)); for (let b = 0; b < beats; b++) notes.push({ t: t + b * spb, d: spb * 1.4, m: arp[b % 4], inst: 'lute', v: .36 }); }
      if (st === 'dance') {
        notes.push({ t, d: barT, m: base, inst: 'drone', v: .3 }, { t, d: barT, m: base + 7, inst: 'drone', v: .24 });
        notes.push({ t, d: .2, m: 40, inst: 'drum', v: .6 }, { t: t + spb * 1.5, d: .2, m: 46, inst: 'drum', v: .35 }); if (q > 35) notes.push({ t: t + spb * 2.5, d: .2, m: 50, inst: 'drum', v: .22 });
      }
      if (st === 'sacred' && i % 2 === 0) notes.push({ t, d: barT * 2, m: base, inst: 'voice', v: .26 }, { t, d: barT * 2, m: base + 7, inst: 'voice', v: .18 });
      if (st === 'folk') { notes.push({ t, d: barT, m: base, inst: 'drone', v: .2 }); notes.push({ t, d: spb * 1.5, m: root, inst: 'lute', v: .36 }, { t: t + spb * 2, d: spb * 1.5, m: root + 7, inst: 'lute', v: .3 }); }
      t += barT;
    });
    return { notes, dur: t };
  };
  G.songSpec = s => {
    const e = G.era(), g = e.genres[s.genre];
    return { seed: s.seed, theme: s.theme, style: g.style, meter: g.meter, bpm: g.bpm, tonal: g.tonal, gid: s.genre, inst: e.insts[s.inst].type, quality: (s.r.art + s.r.tech) / 2, orig: s.r.orig, tempo: s.tempo || 1, scale: s.scale, form: s.form, cards: s.cards, end: s.end, comp: s.acc && e.insts[s.acc] ? e.insts[s.acc].type : null };
  };

  // ---- 合成 ----
  let ac, out, rev, musicBus, sfxBus; const ks = {};
  const A = G.audio = { vol: .8, muted: false, cur: null };
  A.init = () => {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext; if (!AC) return;
    ac = new AC(); out = ac.createDynamicsCompressor(); const m = ac.createGain(); m.gain.value = .8; A.master = m; out.connect(m); m.connect(ac.destination);
    musicBus = ac.createGain(); sfxBus = ac.createGain(); sfxBus.gain.value = .5; musicBus.connect(out); sfxBus.connect(out);
    rev = ac.createConvolver(); const n = ac.sampleRate * 1.8, b = ac.createBuffer(2, n, ac.sampleRate);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.8); }
    rev.buffer = b; const rg = ac.createGain(); rg.gain.value = .3; musicBus.connect(rev); rev.connect(rg); rg.connect(out);
  };
  A.setVols = (m, s) => { A.mv = m; A.sv = s; if (musicBus) musicBus.gain.value = m; if (sfxBus) sfxBus.gain.value = .5 * s; };
  A.setMute = m => { A.muted = m; if (A.master) A.master.gain.value = m ? 0 : .8; };
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
  const pluck = (m, kind) => {
    const key = kind + m; if (ks[key]) return ks[key];
    const PK = { harp: [2.2, .35, .9985], psaltery: [2.6, .85, .9988], citole: [1.1, .8, .9935], piano: [2.4, .28, .9975], harpsi: [1.6, .95, .995], clavi: [1.3, .4, .994] }[kind] || [1.5, .6, .996]; const sr = ac.sampleRate, len = PK[0], N = Math.round(sr / hz(m)), b = ac.createBuffer(1, sr * len, sr), d = b.getChannelData(0), buf = new Float32Array(N);
    let lp = 0; const soft = PK[1]; for (let i = 0; i < N; i++) { lp += (Math.random() * 2 - 1 - lp) * soft; buf[i] = lp; }
    let j = 0; const damp = PK[2];
    for (let i = 0; i < d.length; i++) { const k = (j + 1) % N; buf[j] = (buf[j] + buf[k]) * .5 * damp; d[i] = buf[j] * (1 - i / d.length); j = k; }
    let mx = 0; for (let i = 0; i < d.length; i++) mx = Math.max(mx, Math.abs(d[i])); for (let i = 0; i < d.length; i++) d[i] /= mx || 1;
    return ks[key] = b;
  };
  const osc = (type, f, t, d, g, dest, vib) => {
    const o = ac.createOscillator(); o.type = type; o.frequency.value = f; o.connect(dest);
    if (vib) { const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = 5.2; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * vib, t + .3); l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + d + .2); }
    o.start(t); o.stop(t + d + .2);
  };
  const env = (t, d, v, a, rel) => { const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.setValueAtTime(v, Math.max(t + a, t + d - rel)); g.gain.linearRampToValueAtTime(0.0001, t + d + rel); return g; };
  const note = (n, t, bus) => {
    const f = hz(n.m);
    const A2 = { violin: 'fiddle', viola: 'fiddle', cello: 'fiddle', flute: 'recorder', nhorn: 'horn', pharp: 'harp', rguitar: 'lute', vhorn: 'horn', cornet: 'trumpet', harmon: 'organ', ophi: 'clarinet', pianola: 'piano' }[n.inst]; if (A2) n = { ...n, inst: A2 }; if (G.NOTE_X && G.NOTE_X[n.inst]) return G.NOTE_X[n.inst](n, t, bus, f, { ac, osc, env, hz, pluck }); if (n.inst === 'piano') { const g0 = ac.createGain(); g0.gain.setValueAtTime(n.v * .2, t); g0.gain.exponentialRampToValueAtTime(.001, t + Math.max(.5, n.d * 1.3)); g0.connect(bus); const o1 = ac.createOscillator(); o1.type = 'triangle'; o1.frequency.value = f; o1.connect(g0); o1.start(t); o1.stop(t + Math.max(.6, n.d * 1.4)); } if (['lute', 'harp', 'citole', 'psaltery', 'piano', 'harpsi', 'clavi'].includes(n.inst)) { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = pluck(n.m, n.inst); g.gain.value = n.v * .5; s.connect(g); g.connect(bus); s.start(t); }
    else if (n.inst === 'recorder') { const g = env(t, n.d * .92, n.v * .2, .03, .05); g.connect(bus); osc('sine', f, t, n.d, 1, g, .004); const g2 = env(t, n.d * .92, n.v * .06, .03, .05); g2.connect(bus); osc('triangle', f * 2, t, n.d, 1, g2); }
    else if (n.inst === 'fiddle') { const g = env(t, n.d * .95, n.v * .13, .05, .06), l = ac.createBiquadFilter(), p = ac.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = 2400; p.type = 'peaking'; p.frequency.value = 900; p.gain.value = 5; l.connect(p); p.connect(g); g.connect(bus); osc('sawtooth', f, t, n.d, 1, l, .006); }
    else if (n.inst === 'shawm' || n.inst === 'bagpipe') { const sh = n.inst === 'shawm', g = env(t, n.d * (sh ? .9 : .99), n.v * (sh ? .085 : .075), .015, .03), p = ac.createBiquadFilter(), l = ac.createBiquadFilter(); p.type = 'peaking'; p.frequency.value = sh ? 1300 : 1000; p.Q.value = 1.4; p.gain.value = 9; l.type = 'lowpass'; l.frequency.value = sh ? 4200 : 3000; l.connect(p); p.connect(g); g.connect(bus); osc('sawtooth', f, t, n.d, 1, l, sh ? .004 : 0); osc('square', f, t, n.d, 1, l); if (!sh) { const g2 = env(t, n.d, n.v * .035, .03, .03), l2 = ac.createBiquadFilter(); l2.type = 'lowpass'; l2.frequency.value = 800; l2.connect(g2); g2.connect(bus); osc('sawtooth', hz(48 + (n.m % 12 > 6 ? 5 : 0)), t, n.d, 1, l2); } }
    else if (n.inst === 'hurdy') { const g = env(t, n.d * .98, n.v * .1, .03, .04), l = ac.createBiquadFilter(), p = ac.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = 2600; p.type = 'peaking'; p.frequency.value = 600; p.gain.value = 7; l.connect(p); p.connect(g); g.connect(bus); osc('sawtooth', f, t, n.d, 1, l); osc('sawtooth', f * 1.006, t, n.d, 1, l); const g2 = env(t, n.d, n.v * .03, .03, .03); g2.connect(bus); osc('sawtooth', f / 2, t, n.d, 1, g2); }
    else if (n.inst === 'sax') { const g = env(t, n.d * .95, n.v * .12, .04, .06), l = ac.createBiquadFilter(), p = ac.createBiquadFilter(); l.type = 'lowpass'; l.frequency.setValueAtTime(700, t); l.frequency.linearRampToValueAtTime(2200, t + .09); p.type = 'peaking'; p.frequency.value = 620; p.gain.value = 7; l.connect(p); p.connect(g); g.connect(bus); osc('sawtooth', f, t, n.d, 1, l, .007); }
    else if (n.inst === 'celesta') { [[1, .5, 1.5], [4, .16, .6], [8, .05, .25]].forEach(([k, v, d]) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f * k; g.gain.setValueAtTime(n.v * v * .34, t); g.gain.exponentialRampToValueAtTime(.0005, t + d); o.connect(g); g.connect(bus); o.start(t); o.stop(t + d + .05); }); }
    else if (n.inst === 'accord') { const g = env(t, n.d * .96, n.v * .1, .05, .06), l = ac.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = 2400; l.connect(g); g.connect(bus); osc('square', f, t, n.d, 1, l); osc('sawtooth', f * 1.008, t, n.d, 1, l); }
    else if (n.inst === 'ondes') { const g = env(t, n.d, n.v * .17, .09, .14); g.connect(bus); osc('sine', f, t, n.d, 1, g, .014); const g2 = env(t, n.d, n.v * .05, .12, .14); g2.connect(bus); osc('triangle', f * 2, t, n.d, 1, g2, .014); }
    else if (n.inst === 'hat' || n.inst === 'jazzd') { const s = ac.createBufferSource(), L0 = 2400, b = ac.createBuffer(1, L0, ac.sampleRate), d = b.getChannelData(0); for (let j = 0; j < L0; j++) d[j] = (Math.random() * 2 - 1) * Math.pow(1 - j / L0, 3); s.buffer = b; const h = ac.createBiquadFilter(), g = ac.createGain(); h.type = n.inst === 'hat' ? 'highpass' : 'bandpass'; h.frequency.value = n.inst === 'hat' ? 6000 : hz(n.m + 24); g.gain.value = n.v * .34; s.connect(h); h.connect(g); g.connect(bus); s.start(t); if (n.inst === 'jazzd') { const o = ac.createOscillator(), g3 = ac.createGain(); o.frequency.setValueAtTime(f * 1.6, t); o.frequency.exponentialRampToValueAtTime(f * .8, t + .12); g3.gain.setValueAtTime(n.v * .3, t); g3.gain.exponentialRampToValueAtTime(.001, t + .2); o.connect(g3); g3.connect(bus); o.start(t); o.stop(t + .24); } }
    else if (n.inst === 'oboe') { const g = env(t, n.d * .94, n.v * .1, .03, .05), p = ac.createBiquadFilter(); p.type = 'bandpass'; p.frequency.value = 1400; p.Q.value = .8; p.connect(g); g.connect(bus); osc('sawtooth', f, t, n.d, 1, p, .004); }
    else if (n.inst === 'clarinet') { const g = env(t, n.d * .95, n.v * .1, .04, .06), l = ac.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = 1500; l.connect(g); g.connect(bus); osc('square', f, t, n.d, 1, l, .002); }
    else if (n.inst === 'trumpet') { const g = env(t, n.d * .92, n.v * .1, .02, .05), l = ac.createBiquadFilter(); l.type = 'lowpass'; l.frequency.setValueAtTime(900, t); l.frequency.linearRampToValueAtTime(3600, t + .06); l.connect(g); g.connect(bus); osc('sawtooth', f, t, n.d, 1, l, .002); }
    else if (n.inst === 'glass') { const g = env(t, n.d * 1.1, n.v * .15, .18, .3); g.connect(bus); osc('sine', f, t, n.d + .3, 1, g, .006); const g2 = env(t, n.d, n.v * .04, .2, .3); g2.connect(bus); osc('sine', f * 2.003, t, n.d + .3, 1, g2); osc('sine', f * 1.004, t, n.d + .3, 1, g2); }
    else if (n.inst === 'strings') { const g = env(t, n.d, n.v * .1, .1, .14), l = ac.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = 1500; l.connect(g); g.connect(bus); osc('sawtooth', f, t, n.d, 1, l, .004); osc('sawtooth', f * 1.005, t, n.d, 1, l, .003); }
    else if (n.inst === 'organ') { const g = env(t, n.d * .97, n.v * .1, .025, .07); g.connect(bus);[[1, 1], [2, .5], [3, .22], [4, .16]].forEach(([k, v]) => { const q = ac.createGain(); q.gain.value = v; q.connect(g); osc('sine', f * k, t, n.d, 1, q); }); }
    else if (n.inst === 'horn') { const g = env(t, n.d * .95, n.v * .16, .06, .08), l = ac.createBiquadFilter(); l.type = 'lowpass'; l.frequency.setValueAtTime(380, t); l.frequency.linearRampToValueAtTime(1500, t + .12); l.frequency.linearRampToValueAtTime(800, t + n.d); l.connect(g); g.connect(bus); osc('sawtooth', f, t, n.d, 1, l, .002); }
    else if (n.inst === 'bells') { [[1, .5, 2.4], [2.76, .22, 1.1], [5.4, .1, .5], [.5, .16, 1.8]].forEach(([k, v, d]) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f * k; g.gain.setValueAtTime(n.v * v * .3, t); g.gain.exponentialRampToValueAtTime(.0005, t + d); o.connect(g); g.connect(bus); o.start(t); o.stop(t + d + .05); }); }
    else if (n.inst === 'pipe') { const g = env(t, n.d * .85, n.v * .17, .015, .03); g.connect(bus); osc('sine', f, t, n.d, 1, g, .003); osc('triangle', f, t, n.d, 1, g); if (n.d > .25) note({ m: 50, d: .1, v: n.v * .3, inst: 'drum' }, t, bus); }
    else if (n.inst === 'voice') { const g = env(t, n.d, n.v * .16, .12, .15), l = ac.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = 750; l.connect(g); g.connect(bus); osc('sawtooth', f, t, n.d, 1, l, .005); osc('sawtooth', f * 1.004, t, n.d, 1, l, .004); }
    else if (n.inst === 'drone') { const g = env(t, n.d, n.v * .1, .04, .03), l = ac.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = 1100; l.connect(g); g.connect(bus); osc('sawtooth', f, t, n.d, 1, l); }
    else if (n.inst === 'drum') { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(hz(n.m) * 1.8, t); o.frequency.exponentialRampToValueAtTime(hz(n.m), t + .07); g.gain.setValueAtTime(n.v * .4, t); g.gain.exponentialRampToValueAtTime(.001, t + .22); o.connect(g); g.connect(bus); o.start(t); o.stop(t + .25); }
  };
  A.stop = (fade = .6) => { const c = A.cur; if (!c) return; A.cur = null; clearInterval(c.iv); if (ac) { c.g.gain.setTargetAtTime(0, ac.currentTime, fade / 3); setTimeout(() => c.g.disconnect(), fade * 1500 + 200); } };
  A.play = (spec, { loop = false, vol = 1, tag = '', gap = 1.2, delay = .12 } = {}) => {
    A.stop(); const song = G.genSong(spec); if (!ac) { A.pending = [spec, { loop, vol, tag, gap }]; return song; }
    const g = ac.createGain(); g.gain.value = vol; g.connect(musicBus);
    const c = { g, tag, i: 0, base: ac.currentTime + delay, song }; A.cur = c; song.notes.sort((a, b) => a.t - b.t);
    const run = () => {
      const now = ac.currentTime;
      while (true) {
        if (c.i >= song.notes.length) { if (!loop) { clearInterval(c.iv); return; } c.i = 0; c.base += song.dur + gap; }
        const n = song.notes[c.i]; if (c.base + n.t > now + .4) break;
        if (c.base + n.t > now - .1) note(n, Math.max(now, c.base + n.t), g); c.i++;
      }
    };
    c.iv = setInterval(run, 120); run(); return song;
  };
  A.clock = () => ac && ac.state === 'running' ? ac.currentTime - (ac.outputLatency || 0) : performance.now() / 1000;
  A.running = () => !!(ac && ac.state === 'running');
  A.note = (m, inst, d = .35, v = .8) => { if (ac) note({ m, d, v, inst }, ac.currentTime, musicBus); };
  // 場所ごとの背景の曲（中世様式のみ。時代データの bgm 名で選ぶ）
  const BGM = {
    low: ['folk', 'friend', 'lute', 92, 11], plaza: ['dance', 'friend', 'recorder', 112, 23], noble: ['court', 'love', 'harp', 76, 5], castle: ['court', 'war', 'fiddle', 80, 8],
    home: ['court', 'night', 'lute', 66, 31], tavern: ['dance', 'nature', 'fiddle', 126, 44], shop: ['folk', 'nature', 'lute', 84, 52], church: ['sacred', 'night', 'harp', 56, 61], port: ['folk', 'journey', 'fiddle', 108, 61], hill: ['folk', 'nature', 'recorder', 88, 19], guild: ['court', 'friend', 'fiddle', 92, 27], title: ['court', 'journey', 'lute', 74, 77], compose: ['folk', 'nature', 'harp', 96, 90] };
  const U0 = () => G.ui && G.ui.playing && G.S && G.era().bgm;
  A.bgm = name => {
    if (!name) return A.stop(); if (A.cur && A.cur.tag === 'bgm:' + name) return; if (!ac) { A.want = name; return; }
    const [st, th, inst, bpm, seed] = (U0() || BGM)[name] || BGM[name]; A.play({ seed, theme: th, style: st, meter: ['dance', 'menuet', 'waltz', 'mazur', 'chans', 'satie'].includes(st) ? 3 : 4, bpm, inst, quality: 50, orig: 30 }, { loop: true, vol: .42, tag: 'bgm:' + name, gap: 4 });
  };
  A.sfx = name => {
    if (!ac || A.muted) return; const t = ac.currentTime, N = (m, dt, d, v, inst) => note({ m, d, v, inst }, t + dt, sfxBus);
    if (name === 'ok') N(76, 0, .1, .5, 'harp'); if (name === 'move') N(69, 0, .05, .25, 'lute'); if (name === 'cancel') N(57, 0, .1, .4, 'lute');
    if (name === 'coin') { N(88, 0, .1, .5, 'harp'); N(93, .07, .1, .5, 'harp'); }
    if (name === 'hit') N(84, 0, .05, .22, 'harp'); if (name === 'miss') N(38, 0, .08, .35, 'drum'); if (name === 'tick') N(62, 0, .05, .4, 'drum'); if (name === 'pop') N(72 + Math.floor(Math.random() * 5) * 2, 0, .1, .35, 'harp');
    if (name === 'idea') [72, 76, 79, 84].forEach((m, i) => N(m, i * .08, .2, .5, 'harp'));
    if (name === 'rank') [62, 66, 69, 74, 78, 81].forEach((m, i) => N(m, i * .11, .4, .6, 'harp'));
    if (name === 'door') N(40, 0, .2, .6, 'drum'); if (name === 'bell') { N(55, 0, 2, .7, 'harp'); N(67, 0, 2, .4, 'harp'); }
    if (name === 'clap') for (let i = 0; i < 26; i++) { const s = ac.createBufferSource(), b = ac.createBuffer(1, 900, ac.sampleRate), d = b.getChannelData(0); for (let j = 0; j < 900; j++) d[j] = (Math.random() * 2 - 1) * Math.pow(1 - j / 900, 4); s.buffer = b; const g = ac.createGain(); g.gain.value = .12 * Math.random(); s.connect(g); g.connect(sfxBus); s.start(t + Math.random() * 1.6); }
  };
})();
