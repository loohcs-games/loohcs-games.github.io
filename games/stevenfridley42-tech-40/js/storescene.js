// ============================================================
// 店の中の絵（斜め見下ろしの部屋、SVG）
//   NA.scenes.store(industryId, level 0〜1, seed)
// ============================================================
(function () {
  const O = [160, 46], U = [13, 6.5], V = [-13, 6.5], Z = 1;
  const p = (u, v, z = 0) => [O[0] + u * U[0] + v * V[0], O[1] + u * U[1] + v * V[1] - z * Z];
  const pts = a => a.map(q => q.map(n => n.toFixed(1)).join(',')).join(' ');
  const pg = (a, fill, extra = '') => `<polygon points="${pts(a)}" fill="${fill}" ${extra}/>`;
  function sh(hex, f) {
    const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    if (f >= 0) { r += (255 - r) * f; g += (255 - g) * f; b += (255 - b) * f; } else { r *= 1 + f; g *= 1 + f; b *= 1 + f; }
    return `rgb(${r | 0},${g | 0},${b | 0})`;
  }
  function box(u0, v0, u1, v1, z0, z1, col) {
    return pg([p(u0, v1, z0), p(u1, v1, z0), p(u1, v1, z1), p(u0, v1, z1)], sh(col, -0.1), 'stroke="rgba(0,0,0,.15)" stroke-width=".5"')
      + pg([p(u1, v1, z0), p(u1, v0, z0), p(u1, v0, z1), p(u1, v1, z1)], sh(col, -0.28), 'stroke="rgba(0,0,0,.15)" stroke-width=".5"')
      + pg([p(u0, v0, z1), p(u1, v0, z1), p(u1, v1, z1), p(u0, v1, z1)], sh(col, 0.12), 'stroke="rgba(0,0,0,.12)" stroke-width=".5"');
  }
  function rnd(seed) { let a = seed | 0; return () => { a = (a * 1103515245 + 12345) & 0x7fffffff; return a / 0x7fffffff; }; }
  const SKIN = ['#f3d2b5', '#e8b996', '#d29a72', '#f5dcc4'];
  const CLOTH = ['#3d5a80', '#d1495b', '#2a9d8f', '#e9c46a', '#6c757d', '#8a5a9e', '#f4a261', '#264653'];
  const HAIR = ['#2b2118', '#4a3426', '#6b4a2f', '#1c1c1c', '#8a6a4a'];
  function person(u, v, r, o = {}) {
    const [x, y] = p(u, v, 0); const sit = o.sit ? 6 : 0; const c = o.cloth || CLOTH[(r() * 8) | 0];
    return `<g><ellipse cx="${x}" cy="${y}" rx="5" ry="2" fill="rgba(0,0,0,.18)"/>`
      + (o.sit ? '' : `<rect x="${x - 3}" y="${y - 9}" width="2.6" height="9" fill="#33404d"/><rect x="${x + 0.4}" y="${y - 9}" width="2.6" height="9" fill="#33404d"/>`)
      + `<path d="M${x - 5} ${y - 9 + sit} q0 -11 5 -11 q5 0 5 11 z" fill="${c}"/>`
      + (o.apron ? `<path d="M${x - 3.5} ${y - 16 + sit} h7 v8 h-7z" fill="#fff" opacity=".9"/>` : '')
      + `<circle cx="${x}" cy="${y - 23 + sit}" r="4.6" fill="${SKIN[(r() * 4) | 0]}"/>`
      + (o.hat ? `<path d="M${x - 5} ${y - 25 + sit} h10 v-4 q-5 -4 -10 0z" fill="#fff"/>` : `<path d="M${x - 4.8} ${y - 23 + sit} q0 -6.5 4.8 -6.5 q4.8 0 4.8 6.5 q-2 -3 -4.8 -3 q-2.8 0 -4.8 3z" fill="${HAIR[(r() * 5) | 0]}"/>`)
      + `</g>`;
  }
  function room(wallL, wallR, floor, opt = {}) {
    const H = 62;
    let s = pg([p(0, 0), p(10, 0), p(10, 10), p(0, 10)], floor);
    if (opt.tiles) { for (let k = 1; k < 10; k++) s += `<line x1="${p(k, 0)[0]}" y1="${p(k, 0)[1]}" x2="${p(k, 10)[0]}" y2="${p(k, 10)[1]}" stroke="rgba(0,0,0,.06)"/><line x1="${p(0, k)[0]}" y1="${p(0, k)[1]}" x2="${p(10, k)[0]}" y2="${p(10, k)[1]}" stroke="rgba(0,0,0,.06)"/>`; }
    s += pg([p(0, 0), p(10, 0), p(10, 0, H), p(0, 0, H)], wallR);
    s += pg([p(0, 0), p(0, 10), p(0, 10, H), p(0, 0, H)], wallL);
    s += pg([p(0, 0, H), p(10, 0, H), p(10, 0, H + 3), p(0, 0, H + 3)], sh(wallR.startsWith('#') ? wallR : '#cccccc', -0.3));
    // 窓
    if (opt.window !== false) s += pg([p(6, 0, 18), p(9, 0, 18), p(9, 0, 48), p(6, 0, 48)], '#bfe0ee', 'stroke="#fff" stroke-width="2"');
    return s;
  }
  const items = [];
  function scene(ind, level, seed) {
    const r = rnd(seed || 7); const n = Math.max(1, Math.min(7, Math.round(level * 7)));
    let bg = '', fg = []; // fg: [depth, svg]
    const add = (d, svg) => fg.push([d, svg]);
    if (ind === 'ramen') {
      bg = room('#e9dcc4', '#f1e6d0', '#b58b62', { tiles: false });
      bg += pg([p(1.5, 0, 34), p(5, 0, 34), p(5, 0, 52), p(1.5, 0, 52)], '#c8423a') + `<text x="${p(3.25, 0, 43)[0]}" y="${p(3.25, 0, 40)[1]}" font-size="9" font-weight="800" fill="#fff" text-anchor="middle">ら〜めん</text>`;
      for (let k = 0; k < 5; k++) bg += pg([p(1.7 + k * 0.66, 0, 22), p(2.2 + k * 0.66, 0, 22), p(2.2 + k * 0.66, 0, 34), p(1.7 + k * 0.66, 0, 34)], '#c8423a');
      add(2, box(0.3, 0.4, 9.5, 1.6, 0, 14, '#8a8f96') + `<ellipse cx="${p(3, 1, 16)[0]}" cy="${p(3, 1, 16)[1]}" rx="6" ry="3" fill="#ddd"/><ellipse cx="${p(6, 1, 16)[0]}" cy="${p(6, 1, 16)[1]}" rx="6" ry="3" fill="#ddd"/>`);
      for (let k = 0; k < 3; k++) add(2.5, `<path d="M${p(3, 1, 22)[0] + k * 3} ${p(3, 1, 22)[1]} q-3 -6 0 -12 q3 -6 0 -12" stroke="rgba(255,255,255,.6)" fill="none" stroke-width="1.4"/>`);
      add(3.5, person(2.5, 2.6, r, { hat: true, apron: true, cloth: '#fff' }));
      if (level > 0.4) add(3.5, person(6.5, 2.6, r, { hat: true, apron: true, cloth: '#fff' }));
      add(5, box(0.6, 3.6, 9.6, 4.8, 0, 18, '#6b4a33') + pg([p(0.6, 3.6, 18), p(9.6, 3.6, 18), p(9.6, 4.8, 18), p(0.6, 4.8, 18)], '#d9b48a'));
      for (let k = 0; k < 7; k++) { const u = 1.2 + k * 1.2; add(6 + k * 0.01, box(u - 0.3, 5.6, u + 0.3, 6.2, 0, 10, '#c8423a')); if (k < n) add(6.2 + k * 0.01, person(u, 5.9, r, { sit: true })); }
      for (let k = 0; k < n; k++) add(4.9, `<ellipse cx="${p(1.2 + k * 1.2, 4.2, 19)[0]}" cy="${p(1.2 + k * 1.2, 4.2, 19)[1]}" rx="4.5" ry="2.2" fill="#fff" stroke="#c8423a"/>`);
    } else if (ind === 'furugi') {
      bg = room('#dfe3e6', '#e9ecee', '#c9b38f', { tiles: true });
      bg += pg([p(0, 2, 0), p(0, 4, 0), p(0, 4, 50), p(0, 2, 50)], '#c7dbe6', 'stroke="#8a9aa6"');
      for (let row = 0; row < 3; row++) {
        const v = 2 + row * 2.6;
        add(v + 0.5, `<line x1="${p(2, v, 30)[0]}" y1="${p(2, v, 30)[1]}" x2="${p(8.5, v, 30)[0]}" y2="${p(8.5, v, 30)[1]}" stroke="#555" stroke-width="1.5"/>` + [2, 8.5].map(u => `<line x1="${p(u, v)[0]}" y1="${p(u, v)[1]}" x2="${p(u, v, 30)[0]}" y2="${p(u, v, 30)[1]}" stroke="#555" stroke-width="1.2"/>`).join('')
          + Array.from({ length: 9 }, (_, k) => { const q = p(2.4 + k * 0.7, v, 29); return `<rect x="${q[0] - 3}" y="${q[1]}" width="6" height="16" rx="1.5" fill="${CLOTH[(row * 3 + k) % 8]}" transform="skewY(26.6) translate(0 ${-q[0] * 0.5})" opacity=".95"/>`; }).join(''));
      }
      add(9, box(7.5, 8, 9.6, 9.6, 0, 16, '#8a6d3b'));
      for (let k = 0; k < n; k++) add(1.5 + (k % 3) * 2.6 + 1.3, person(2.8 + (k * 1.9) % 5.5, 3.3 + (k % 3) * 2.6, r));
      add(9.5, person(8.4, 8.6, r, { cloth: '#264653' }));
    } else if (ind === 'juku') {
      bg = room('#e8efe6', '#f3f6f1', '#d8cfbf', { tiles: true, window: false });
      bg += pg([p(2, 0, 20), p(8, 0, 20), p(8, 0, 50), p(2, 0, 50)], '#f9fbfb', 'stroke="#9aa" stroke-width="2"');
      bg += `<text x="${p(5, 0, 38)[0]}" y="${p(5, 0, 36)[1]}" font-size="8" fill="#2a6" text-anchor="middle" transform="skewY(26.6) translate(0 ${-p(5, 0, 36)[0] * 0.5})">x²+2x+1</text>`;
      add(1.6, person(7.5, 1, r, { cloth: '#2b6cb0' }));
      let k = 0;
      for (let row = 0; row < 3; row++) for (let col = 0; col < 3; col++) {
        const u = 1.6 + col * 2.8, v = 3 + row * 2.3;
        add(v + 0.4, box(u - 0.9, v - 0.4, u + 0.9, v + 0.4, 0, 13, '#c9a77a'));
        if (k++ < n + 1) add(v + 1.1, person(u, v + 0.9, r, { sit: true }));
      }
    } else if (ind === 'hotel') {
      bg = room('#efe4cf', '#f6eddc', '#b23a3a', { tiles: false });
      bg += pg([p(1.5, 1.5), p(8.5, 1.5), p(8.5, 8.5), p(1.5, 8.5)], '#c9a227', 'opacity=".35"');
      add(1.8, box(1, 0.6, 7, 1.6, 0, 16, '#5a3e2b') + pg([p(1, 0.6, 16), p(7, 0.6, 16), p(7, 1.6, 16), p(1, 1.6, 16)], '#e9d8a6'));
      add(1.2, person(3, 0.4, r, { cloth: '#23395b' })); add(1.2, person(5.5, 0.4, r, { cloth: '#23395b' }));
      const ch = p(5, 5, 70); bg += `<line x1="${ch[0]}" y1="${ch[1] - 20}" x2="${ch[0]}" y2="${ch[1]}" stroke="#a88"/><ellipse cx="${ch[0]}" cy="${ch[1] + 4}" rx="12" ry="5" fill="#ffe08a"/><circle cx="${ch[0] - 6}" cy="${ch[1] + 7}" r="1.6" fill="#fff"/><circle cx="${ch[0] + 6}" cy="${ch[1] + 7}" r="1.6" fill="#fff"/>`;
      add(8, box(2, 7.5, 6, 8.7, 0, 9, '#3d5a80') + box(2, 8.4, 6, 8.9, 0, 17, '#3d5a80'));
      add(6, box(8.3, 5, 9.2, 5.9, 0, 22, '#6aa84f'));
      for (let k = 0; k < n; k++) add(3 + k, person(2.5 + (k * 2.3) % 6, 3 + (k * 1.4) % 4, r));
    } else { // 不動産：ビルの受付
      bg = room('#e6e8eb', '#f0f2f4', '#cfd3d8', { tiles: true, window: true });
      bg += pg([p(1.5, 0, 0), p(3.5, 0, 0), p(3.5, 0, 40), p(1.5, 0, 40)], '#a9b4bf') + `<line x1="${p(2.5, 0)[0]}" y1="${p(2.5, 0)[1]}" x2="${p(2.5, 0, 40)[0]}" y2="${p(2.5, 0, 40)[1]}" stroke="#7d8892"/>`;
      add(3, box(3, 2.5, 8, 3.6, 0, 14, '#8a6d3b'));
      add(2.4, person(5.5, 2.1, r, { cloth: '#4a5568' }));
      add(8, box(1, 8, 1.9, 8.9, 0, 24, '#6aa84f'));
      for (let k = 0; k < n; k++) add(4 + k, person(2 + (k * 2.1) % 7, 5 + (k * 1.3) % 4, r));
    }
    fg.sort((a, b) => a[0] - b[0]);
    return `<svg viewBox="0 -30 320 225" class="storescene" role="img" aria-label="店の中のようす">${bg}${fg.map(x => x[1]).join('')}</svg>`;
  }
  NA.scenes = NA.scenes || {};
  NA.scenes.store = scene;
  void items;
})();

// ============================================================
// 部下の顔（SVG）：NA.scenes.face(seed, female, size)
// ============================================================
(function () {
  const SKIN = ['#f3d2b5', '#e8b996', '#d29a72', '#f5dcc4', '#c68863'];
  const HAIR = ['#2b2118', '#4a3426', '#6b4a2f', '#1c1c1c', '#8a6a4a', '#b0533c', '#7a7a7a'];
  const SUIT = ['#23395b', '#3d3d3d', '#5a3e2b', '#2f5d50', '#6b2c3e', '#4a5568', '#d1495b', '#2a9d8f'];
  NA.scenes.face = function (seed, female, size = 64, age = 35) {
    let a = seed | 0; const r = () => { a = (a * 1103515245 + 12345) & 0x7fffffff; return a / 0x7fffffff; };
    const skin = SKIN[(r() * 5) | 0], hair = HAIR[(r() * 7) | 0], suit = SUIT[(r() * 8) | 0];
    const style = (r() * 4) | 0, smile = r() < 0.5 || age < 13;
    const glasses = r() < 0.3 && age >= 13;
    const kid = age < 13, teen = age >= 13 && age < 18;
    const hairC = age >= 62 ? '#c9c9c9' : age >= 52 ? '#8d8a86' : hair;
    let hairBack = '', hairFront = '';
    if (female) {
      hairBack = [`<path d="M14 40 Q12 16 32 14 Q52 16 50 40 L52 58 L12 58Z" fill="${hairC}"/>`, `<path d="M15 36 Q14 14 32 13 Q50 14 49 36 L50 46 L14 46Z" fill="${hairC}"/>`, `<circle cx="32" cy="12" r="7" fill="${hairC}"/><path d="M16 34 Q16 15 32 15 Q48 15 48 34Z" fill="${hairC}"/>`, `<path d="M14 44 Q10 14 32 13 Q54 14 50 44 Q48 54 44 60 L20 60 Q16 54 14 44Z" fill="${hairC}"/>`][style];
      hairFront = `<path d="M18 28 Q20 16 32 16 Q44 16 46 28 Q40 21 32 22 Q24 21 18 28Z" fill="${hairC}"/>`;
    } else {
      hairFront = [`<path d="M18 27 Q18 14 32 14 Q46 14 46 27 Q44 20 32 20 Q22 20 18 27Z" fill="${hairC}"/>`, `<path d="M17 29 Q16 13 33 13 Q48 14 47 28 L44 22 Q36 18 28 20 Q22 22 19 30Z" fill="${hairC}"/>`, `<path d="M19 25 Q22 16 32 16 Q42 16 45 25 Q38 19 32 19 Q26 19 19 25Z" fill="${hairC}"/>`, `<path d="M18 30 Q16 12 32 12 Q48 12 46 30 Q44 18 32 18 Q20 18 18 30Z" fill="${hairC}"/>`][style];
    }
    return `<svg viewBox="0 0 64 64" width="${size}" height="${size}" class="face" aria-hidden="true">
      <rect width="64" height="64" rx="12" fill="#1f2a38"/>
      ${hairBack}
      ${kid ? `<path d="M10 64 Q12 48 32 47 Q52 48 54 64Z" fill="${suit}"/><path d="M26 47 Q32 51 38 47" stroke="#fff" stroke-width="1.5" fill="none" opacity=".7"/>`
        : teen ? (female ? `<path d="M8 64 Q10 46 32 45 Q54 46 56 64Z" fill="#23395b"/><path d="M20 46 L32 58 L44 46 L40 46 L32 54 L24 46Z" fill="#fff"/><path d="M29 53 L32 58 L35 53 L32 51Z" fill="#c8423a"/>`
          : `<path d="M8 64 Q10 46 32 45 Q54 46 56 64Z" fill="#1c1f26"/><rect x="29" y="45" width="6" height="4" fill="#1c1f26" stroke="#444" stroke-width=".6"/><circle cx="32" cy="53" r="1.2" fill="#d4af37"/><circle cx="32" cy="59" r="1.2" fill="#d4af37"/>`)
        : `<path d="M8 64 Q10 46 32 45 Q54 46 56 64Z" fill="${suit}"/><path d="M27 45 L32 54 L37 45Z" fill="#fff"/>${female ? '' : `<path d="M31 47 L33 47 L34 58 L32 61 L30 58Z" fill="#c8423a"/>`}`}
      <rect x="28" y="38" width="8" height="8" fill="${skin}"/>
      <g ${kid ? 'transform="translate(32 31) scale(1.12) translate(-32 -31)"' : ''}>
      <ellipse cx="32" cy="30" rx="13" ry="15" fill="${skin}"/>
      ${hairFront}
      <circle cx="27" cy="31" r="1.6" fill="#222"/><circle cx="37" cy="31" r="1.6" fill="#222"/>
      ${glasses ? `<g fill="none" stroke="#333" stroke-width="1.2"><circle cx="27" cy="31" r="4"/><circle cx="37" cy="31" r="4"/><path d="M31 31h2"/></g>` : ''}
      <path d="M28 ${smile ? 37 : 38} Q32 ${smile ? 40 : 38.5} 36 ${smile ? 37 : 38}" stroke="#8a4a3a" stroke-width="1.3" fill="none" stroke-linecap="round"/>
      ${kid ? '<circle cx="23" cy="35" r="2.2" fill="#f19c9c" opacity=".5"/><circle cx="41" cy="35" r="2.2" fill="#f19c9c" opacity=".5"/>' : ''}
      ${age >= 55 ? '<path d="M24 26 h5 M35 26 h5" stroke="#000" stroke-opacity=".18" stroke-width=".8"/>' : ''}
      </g>
    </svg>`;
  };
})();
