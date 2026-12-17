// ============================================================
// 暮らしの画面の絵（住まい・乗り物・別荘を SVG で描く）
// ============================================================
NA.scenes = (function () {
  const W = 800, H = 380;

  const SKY = {
    oneroom: ['#5b5f7a', '#d9a48f'], '2ldk': ['#6fa8dc', '#cfe6f7'], house: ['#58a6e6', '#e9f5ff'],
    kominka: ['#e07a4f', '#f6d39a'], tower: ['#0b1430', '#27406e'], mansion: ['#f0a75a', '#fde7bf'],
  };

  function defs(id, top, bot) {
    return `<defs><linearGradient id="sky${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bot}"/></linearGradient>
      <linearGradient id="gold${id}" x1="0" x2="1"><stop offset="0" stop-color="#e9c46a"/><stop offset="1" stop-color="#b8893a"/></linearGradient></defs>`;
  }

  function windows(x, y, cols, rows, w, h, gx, gy, lit, color) {
    let o = '';
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const on = lit ? ((r * 7 + c * 13) % 5 < 3) : false;
      o += `<rect x="${x + c * (w + gx)}" y="${y + r * (h + gy)}" width="${w}" height="${h}" rx="1" fill="${on ? '#ffd98a' : color}"/>`;
    }
    return o;
  }

  function cloud(x, y, s) { return `<g fill="#fff" opacity=".85" transform="translate(${x},${y}) scale(${s})"><ellipse cx="0" cy="0" rx="40" ry="16"/><ellipse cx="28" cy="-10" rx="28" ry="18"/><ellipse cx="-26" cy="-6" rx="22" ry="14"/></g>`; }
  function tree(x, y, s, c = '#3f7d4e') { return `<g transform="translate(${x},${y}) scale(${s})"><rect x="-4" y="0" width="8" height="34" fill="#6b4a2f"/><circle cx="0" cy="-8" r="26" fill="${c}"/><circle cx="-16" cy="4" r="18" fill="${c}"/><circle cx="16" cy="4" r="18" fill="${c}"/></g>`; }

  const HOME = {
    oneroom() {
      return `${cloud(620, 70, .8)}
      <rect x="0" y="300" width="${W}" height="80" fill="#4a4a52"/>
      <rect x="0" y="292" width="${W}" height="10" fill="#6e6a66"/>
      <g transform="translate(250,120)">
        <rect x="0" y="0" width="300" height="172" fill="#b9a78f"/>
        <rect x="-10" y="-14" width="320" height="18" fill="#6e5b47"/>
        <rect x="-6" y="80" width="312" height="8" fill="#7b6955"/>
        ${windows(22, 22, 4, 1, 46, 40, 24, 0, false, '#3e4652')}
        ${windows(22, 108, 4, 1, 46, 40, 24, 0, false, '#3e4652')}
        <rect x="162" y="22" width="46" height="40" fill="#ffd98a"/>
        <line x1="150" y1="16" x2="222" y2="16" stroke="#555" stroke-width="2"/>
        <rect x="160" y="16" width="10" height="16" fill="#e76f51"/><rect x="176" y="16" width="12" height="20" fill="#f4f1de"/><rect x="194" y="16" width="9" height="14" fill="#2a9d8f"/>
        <path d="M300 88 l40 0 l0 84" stroke="#555" stroke-width="3" fill="none"/>
        ${[0, 1, 2, 3, 4, 5, 6].map(i => `<line x1="${300 + i * 6}" y1="${92 + i * 12}" x2="${340}" y2="${92 + i * 12}" stroke="#555" stroke-width="2"/>`).join('')}
      </g>
      <rect x="120" y="230" width="6" height="70" fill="#555"/><circle cx="123" cy="226" r="8" fill="#ffe7a8"/>`;
    },
    '2ldk'() {
      return `${cloud(140, 80, 1)}${cloud(640, 60, .7)}
      <rect x="0" y="300" width="${W}" height="80" fill="#8a9a6b"/>
      <rect x="0" y="292" width="${W}" height="12" fill="#c9c3b6"/>
      <rect x="60" y="180" width="120" height="112" fill="#c7ced6"/>${windows(72, 192, 3, 4, 26, 16, 10, 10, false, '#7d93ab')}
      <g transform="translate(260,70)">
        <rect x="0" y="0" width="290" height="222" fill="#efe8dc"/>
        <rect x="0" y="0" width="290" height="10" fill="#c9bba4"/>
        ${[0, 1, 2, 3, 4].map(r => `<rect x="10" y="${26 + r * 40}" width="270" height="6" fill="#d8ccb8"/>`).join('')}
        ${windows(22, 34, 5, 5, 38, 22, 15, 18, false, '#86a7c8')}
        <rect x="128" y="114" width="38" height="22" fill="#ffd98a"/>
        <rect x="120" y="186" width="50" height="36" fill="#6b5a48"/>
      </g>
      ${tree(620, 250, 1.1)}${tree(700, 262, .8, '#4f8f5f')}`;
    },
    house() {
      return `${cloud(160, 70, 1)}${cloud(560, 90, .8)}<circle cx="700" cy="70" r="30" fill="#fff3b0"/>
      <rect x="0" y="290" width="${W}" height="90" fill="#7cb66a"/>
      <g transform="translate(250,120)">
        <rect x="0" y="70" width="280" height="110" fill="#f6efe2"/>
        <polygon points="-20,74 140,-10 300,74" fill="#b5523b"/>
        <rect x="200" y="0" width="26" height="40" fill="#8c3f2e"/>
        <rect x="30" y="100" width="60" height="44" fill="#9ccbe8" stroke="#fff" stroke-width="4"/>
        <rect x="190" y="100" width="60" height="44" fill="#ffd98a" stroke="#fff" stroke-width="4"/>
        <rect x="118" y="112" width="44" height="68" fill="#7a5537"/><circle cx="154" cy="148" r="3" fill="#e9c46a"/>
      </g>
      ${[...Array(14)].map((_, i) => `<rect x="${40 + i * 52}" y="300" width="8" height="34" fill="#fff"/>`).join('')}<rect x="30" y="308" width="720" height="5" fill="#fff"/><rect x="30" y="322" width="720" height="5" fill="#fff"/>
      ${tree(120, 230, 1.2)}${tree(660, 235, 1.1, '#4f8f5f')}
      <g transform="translate(580,280)"><rect x="0" y="0" width="40" height="28" fill="#c08552"/><polygon points="-4,2 20,-14 44,2" fill="#8c5a33"/><rect x="13" y="10" width="14" height="18" fill="#3b2a1d"/></g>`;
    },
    kominka() {
      return `<circle cx="640" cy="110" r="44" fill="#fff0c9" opacity=".9"/>
      <path d="M0 230 Q200 150 400 210 T800 190 L800 300 L0 300Z" fill="#a86b4c" opacity=".55"/>
      <rect x="0" y="290" width="${W}" height="90" fill="#8f7b5a"/>
      <g transform="translate(170,110)">
        <polygon points="-40,96 230,-6 500,96" fill="#5a4636"/>
        <polygon points="-40,96 230,-6 500,96 470,110 -10,110" fill="#4a3a2d"/>
        <rect x="10" y="110" width="440" height="80" fill="#e9dcc3"/>
        ${[0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => `<rect x="${10 + i * 55}" y="110" width="6" height="80" fill="#6b4a2f"/>`).join('')}
        <rect x="0" y="182" width="460" height="10" fill="#6b4a2f"/>
        ${[0, 1, 2, 3].map(i => `<rect x="${70 + i * 82}" y="124" width="60" height="50" fill="#fff4dc" stroke="#6b4a2f" stroke-width="2"/><line x1="${100 + i * 82}" y1="124" x2="${100 + i * 82}" y2="174" stroke="#6b4a2f"/>`).join('')}
      </g>
      ${tree(90, 236, 1.1, '#6b8f3e')}<circle cx="78" cy="226" r="5" fill="#f08c2e"/><circle cx="100" cy="214" r="5" fill="#f08c2e"/><circle cx="104" cy="238" r="5" fill="#f08c2e"/>
      <g transform="translate(680,262)"><rect x="-3" y="0" width="6" height="40" fill="#777"/><rect x="-12" y="-14" width="24" height="18" fill="#bbb"/><polygon points="-16,-14 0,-26 16,-14" fill="#888"/></g>`;
    },
    tower() {
      let stars = ''; for (let i = 0; i < 40; i++) stars += `<circle cx="${(i * 97) % W}" cy="${(i * 53) % 160}" r="${i % 3 ? 1 : 1.6}" fill="#fff" opacity=".7"/>`;
      let city = ''; for (let i = 0; i < 16; i++) { const h = 60 + (i * 37) % 120, x = i * 52 - 10; city += `<rect x="${x}" y="${300 - h}" width="46" height="${h}" fill="#1a2747"/>${windows(x + 5, 306 - h, 4, Math.floor(h / 18), 6, 8, 5, 10, true, '#26365c')}`; }
      return `${stars}<circle cx="120" cy="80" r="26" fill="#fdf3c7"/><circle cx="130" cy="74" r="24" fill="#0f1a3a" opacity=".25"/>
      ${city}
      <g transform="translate(360,20)">
        <rect x="0" y="0" width="110" height="300" fill="#24345e"/>
        <rect x="-8" y="-4" width="126" height="10" fill="#3b4f82"/>
        ${windows(10, 16, 5, 26, 12, 6, 7, 4.6, true, '#2d3f6c')}
        <rect x="6" y="46" width="98" height="12" fill="url(#goldX)"/>
        <rect x="52" y="-26" width="4" height="22" fill="#9aa"/><circle cx="54" cy="-28" r="3" fill="#f55"/>
      </g>
      <rect x="0" y="300" width="${W}" height="80" fill="#0d1428"/>
      <path d="M0 330 L800 330" stroke="#ffd98a" stroke-width="2" stroke-dasharray="12 10" opacity=".5"/>`;
    },
    mansion() {
      return `${cloud(160, 70, .9)}<circle cx="660" cy="90" r="38" fill="#fff4cf"/>
      <rect x="0" y="286" width="${W}" height="94" fill="#6e9b5a"/>
      <path d="M260 380 L360 286 L440 286 L540 380Z" fill="#d8cbb0"/>
      <g transform="translate(180,96)">
        <rect x="0" y="60" width="440" height="130" fill="#f3ead8"/>
        <polygon points="120,62 220,8 320,62" fill="#e7dcc5"/><polygon points="132,58 220,18 308,58" fill="#f3ead8"/>
        <rect x="-10" y="54" width="460" height="10" fill="#d4c39f"/>
        ${[0, 1, 2, 3, 4, 5].map(i => `<rect x="${136 + i * 34}" y="70" width="10" height="120" fill="#fffaf0"/>`).join('')}
        ${windows(16, 82, 3, 2, 26, 36, 12, 18, true, '#a9c4d9')}${windows(338, 82, 3, 2, 26, 36, 12, 18, true, '#a9c4d9')}
        <rect x="200" y="130" width="40" height="60" fill="#5b3a24"/><circle cx="220" cy="40" r="10" fill="url(#goldX)"/>
      </g>
      <g transform="translate(400,326)"><ellipse cx="0" cy="12" rx="60" ry="12" fill="#9fc4d8"/><rect x="-6" y="-26" width="12" height="36" fill="#e7dcc5"/><path d="M0 -26 Q-30 -40 -40 6 M0 -26 Q30 -40 40 6" stroke="#cde6f2" stroke-width="3" fill="none"/></g>
      ${[0, 1].map(k => `<g transform="translate(${k ? 600 : 140},250)"><rect x="0" y="0" width="16" height="60" fill="#3a3a3a"/>${[0, 1, 2, 3, 4, 5].map(i => `<rect x="${(k ? -i - 1 : i + 1) * 16}" y="20" width="3" height="40" fill="#3a3a3a"/>`).join('')}<rect x="${k ? -100 : 0}" y="20" width="116" height="4" fill="#3a3a3a"/><circle cx="8" cy="-4" r="8" fill="url(#goldX)"/></g>`).join('')}
      ${tree(60, 230, 1.2)}${tree(740, 232, 1.2)}`;
    },
  };

  const VEH = {
    bicycle: () => `<g transform="translate(640,318)" stroke="#2b2b2b" stroke-width="3" fill="none"><circle cx="0" cy="20" r="16"/><circle cx="56" cy="20" r="16"/><path d="M0 20 L20 -4 L44 -4 L56 20 M20 -4 L28 20 L0 20 M44 -4 L40 -14 M14 -10 L26 -10"/></g>`,
    usedcar: () => `<g transform="translate(600,300)"><rect x="0" y="10" width="110" height="30" rx="8" fill="#e9e1c6"/><path d="M14 10 Q22 -14 56 -14 Q86 -14 92 10Z" fill="#e9e1c6"/><path d="M24 8 Q30 -8 54 -8 L54 8Z M60 8 L60 -8 Q80 -8 84 8Z" fill="#9fc4d8"/><circle cx="26" cy="42" r="11" fill="#333"/><circle cx="86" cy="42" r="11" fill="#333"/><rect x="4" y="22" width="10" height="5" fill="#f4a261"/></g>`,
    luxury: () => `<g transform="translate(560,300)"><path d="M0 34 L0 20 Q4 8 30 6 L50 -10 Q80 -16 112 -8 L136 8 Q160 10 162 22 L162 34Z" fill="#20232a"/><path d="M56 -6 Q80 -12 106 -6 L124 8 L54 8Z" fill="#7d93ab"/><circle cx="34" cy="38" r="13" fill="#111"/><circle cx="34" cy="38" r="6" fill="#bbb"/><circle cx="132" cy="38" r="13" fill="#111"/><circle cx="132" cy="38" r="6" fill="#bbb"/><rect x="150" y="18" width="10" height="5" fill="#ffe7a8"/></g>`,
    chauffeur: () => `${VEH.luxury()}<g transform="translate(742,286)"><circle cx="0" cy="0" r="9" fill="#e8c2a0"/><rect x="-10" y="-12" width="20" height="6" fill="#111"/><rect x="-11" y="9" width="22" height="40" rx="4" fill="#111"/><rect x="-3" y="9" width="6" height="14" fill="#fff"/></g>`,
    heli: () => `${VEH.chauffeur()}<g transform="translate(420,64)"><ellipse cx="0" cy="0" rx="40" ry="20" fill="#c0392b"/><path d="M30 -4 L100 -10 L104 0 L34 8Z" fill="#c0392b"/><path d="M-18 -10 Q0 -18 20 -10 L20 2 L-18 2Z" fill="#9fc4d8"/><line x1="-70" y1="-28" x2="70" y2="-28" stroke="#333" stroke-width="3"/><rect x="-2" y="-28" width="4" height="10" fill="#333"/><path d="M-30 22 L30 22 M-20 20 L-24 28 M20 20 L24 28" stroke="#333" stroke-width="3"/></g>`,
    jet: () => `${VEH.chauffeur()}<g transform="translate(330,56) rotate(-6)"><path d="M0 0 Q20 -12 150 -10 Q176 -8 180 0 Q176 8 150 10 Q20 12 0 0Z" fill="#f5f5f5"/><path d="M70 0 L40 40 L60 40 L110 4Z" fill="#dfe3e8"/><path d="M150 -8 L174 -36 L182 -36 L170 -4Z" fill="#c9a24c"/>${[0, 1, 2, 3, 4, 5].map(i => `<circle cx="${40 + i * 16}" cy="-3" r="2.5" fill="#5b7088"/>`).join('')}</g>`,
  };

  function main(s) {
    const P = s.personal; const id = P.homeId;
    const sky = SKY[id] || SKY.house;
    let body = HOME[id] ? HOME[id]() : HOME.house();
    body = body.replace(/goldX/g, 'gold' + id);
    return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="住まいの絵">${defs(id, sky[0], sky[1])}<rect width="${W}" height="${H}" fill="url(#sky${id})"/>${body}${(VEH[P.vehicleId] || VEH.bicycle)()}</svg>`;
  }

  const VILLA = {
    villa_mountain: `<rect width="300" height="160" fill="#bcd9ea"/><polygon points="0,120 70,40 140,110 200,50 300,120 300,160 0,160" fill="#6c8a73"/><polygon points="60,52 70,40 80,52" fill="#fff"/><polygon points="190,62 200,50 210,62" fill="#fff"/><rect x="0" y="130" width="300" height="30" fill="#557a5c"/><g transform="translate(120,96)"><rect x="0" y="16" width="60" height="34" fill="#8a5a3b"/><polygon points="-6,18 30,-6 66,18" fill="#5b3a24"/><rect x="24" y="30" width="12" height="20" fill="#ffd98a"/></g>${[30, 250, 270].map(x => `<polygon points="${x},150 ${x - 10},150 ${x - 5},110" fill="#2f5a3a"/><polygon points="${x + 6},150 ${x - 16},150 ${x - 5},100" fill="#3a6b47" opacity=".9"/>`).join('')}`,
    villa_sea: `<rect width="300" height="160" fill="#f7c59f"/><circle cx="150" cy="96" r="30" fill="#fff0c9"/><rect y="100" width="300" height="60" fill="#3d7ea6"/><path d="M0 112 Q20 108 40 112 T80 112 T120 112 T160 112 T200 112 T240 112 T280 112 T320 112" stroke="#9ed0e8" stroke-width="2" fill="none"/><path d="M0 160 L0 120 Q60 112 120 126 L150 160Z" fill="#e9d6a8"/><g transform="translate(28,84)"><rect x="0" y="10" width="62" height="30" fill="#fff"/><rect x="-4" y="6" width="70" height="6" fill="#3d7ea6"/><rect x="10" y="18" width="16" height="14" fill="#9fc4d8"/></g>`,
    villa_abroad: `<rect width="300" height="160" fill="#a7d3f0"/><path d="M0 120 Q80 70 160 100 T300 90 L300 160 L0 160Z" fill="#c9b37a"/>${[40, 70, 100, 210, 240, 270].map((x, i) => `<circle cx="${x}" cy="${118 - (i % 3) * 4}" r="8" fill="#7f8f4e"/>`).join('')}<g transform="translate(130,70)"><rect x="0" y="10" width="70" height="36" fill="#f3e6cc"/><polygon points="-4,12 35,-6 74,12" fill="#c8553d"/><rect x="10" y="22" width="12" height="12" fill="#5b7088"/><rect x="48" y="22" width="12" height="12" fill="#5b7088"/></g><rect x="100" y="128" width="90" height="16" rx="4" fill="#5ab4d6"/>`,
    island: `<rect width="300" height="160" fill="#7fd1e6"/><rect y="96" width="300" height="64" fill="#2a9db5"/><ellipse cx="150" cy="112" rx="110" ry="24" fill="#f1dca7"/><ellipse cx="150" cy="104" rx="70" ry="16" fill="#5aa469"/><g transform="translate(96,60)"><rect x="-2" y="0" width="5" height="44" fill="#8a5a3b" transform="rotate(8)"/><path d="M0 0 Q-24 -8 -34 6 M0 0 Q24 -10 34 4 M0 0 Q-10 -20 -24 -18 M0 0 Q12 -22 26 -16" stroke="#3f8f4e" stroke-width="6" fill="none"/></g><g transform="translate(206,66)"><rect x="0" y="0" width="10" height="38" fill="#fff"/><rect x="-2" y="-8" width="14" height="8" fill="#e63946"/><circle cx="5" cy="-12" r="4" fill="#ffd98a"/></g><rect x="236" y="110" width="44" height="4" fill="#8a5a3b"/>`,
  };
  function villa(id) { return `<svg viewBox="0 0 300 160" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="別荘の絵">${VILLA[id] || ''}</svg>`; }

  // タイトルの町並み
  function skyline() {
    let o = ''; for (let i = 0; i < 22; i++) { const h = 30 + (i * 41) % 90, x = i * 38; o += `<rect x="${x}" y="${140 - h}" width="34" height="${h}" fill="#26375a"/>${windows(x + 4, 146 - h, 3, Math.floor(h / 14), 6, 6, 4, 8, true, '#30436b')}`; }
    return `<svg class="title-skyline" viewBox="0 0 840 150" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${o}<rect y="140" width="840" height="10" fill="#1a2742"/><g transform="translate(400,92)"><rect x="0" y="20" width="40" height="28" fill="#c8553d"/><rect x="-4" y="14" width="48" height="8" fill="#e9c46a"/><rect x="6" y="30" width="28" height="10" fill="#ffd98a"/><circle cx="4" cy="50" r="5" fill="#333"/><circle cx="36" cy="50" r="5" fill="#333"/></g></svg>`;
  }

  return { main, villa, skyline };
})();
