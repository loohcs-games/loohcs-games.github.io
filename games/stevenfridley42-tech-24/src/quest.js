import { G, save, wait } from './core.js';
import { $, sheet, fade, keycaps, stamp, banner, richKeys } from './ui.js';
import { sfx } from './audio.js';
import { Tutor } from './tutorial.js';

// Keeps the player oriented: what chapter, what now, why, and what comes next.
let ch = null, idx = 0, since = 0, tipShown = false, hintLevel = 0, sub = null;
const esc = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;');

export const Q = {
  begin(c) { ch = c; idx = 0; render(); },
  step(i) {
    idx = i; since = performance.now(); tipShown = false; hintLevel = 0;
    render();
    sfx.tick();
  },
  done() { sfx.good(); sub = null; },
  // Leads that can be followed in any order, shown as a checklist under the current step
  sub(list) { sub = list; render(); },
  end() { ch = null; $('objList').innerHTML = ''; $('objWhy').textContent = ''; $('objT').textContent = '自由捜査'; $('objD').textContent = '街を巡回し、無線の事件に対応する'; },
  current: () => ch?.steps[idx],
  // H key: first what to do, then exactly how
  hint() {
    const s = ch?.steps[idx];
    if (!s) return Tutor.tip('今は自由行動だ。街を走って、無線が入ったら [T] で応答しよう。');
    const left = sub?.filter(q => !q.done && !q.locked).map(q => q.do) || [];
    const list = sub ? [`まだ調べていないこと: ${left.join(' / ')}。好きな順でいい。黄色いひし形の印が調べられる場所だ。`, ...(s.hint ? [s.hint] : []), ...(s.hint2 ? [s.hint2] : [])] : [s.hint, ...(s.hint2 ? [s.hint2] : []), `今の目的は「${s.do}」。画面の黄色い印に向かえば大丈夫だ。`].filter(Boolean);
    Tutor.tip(list[Math.min(hintLevel, list.length - 1)]);
    hintLevel++;
    since = performance.now();
  },
  // Case notebook (Tab)
  file(people) {
    const met = (G.people || []).map(id => people[id]).filter(Boolean);
    const list = met.map(p => `<div class="person"><b>${p.name}</b><small>${p.role}</small><span>${p.note}</span></div>`).join('') || '<p class="sub">まだ誰にも会っていません。</p>';
    const facts = (G.notes || []).map(n => `<li>${esc(n)}</li>`).join('') || '<li>まだ分かっていることはありません。</li>';
    const evid = (G.evidence || []).map(n => `<span>${esc(n)}</span>`).join('') || '<em>なし</em>';
    const s0 = ch?.steps[idx];
    const s = sheet(`<div class="file2"><small>CASE FILE / HARLOW 1984</small><h2>事件ファイル</h2>
      ${ch ? `<div class="now"><b>${ch.no} ${ch.title}</b><p>いま: ${esc(s0?.do || '')}</p><p>理由: ${esc(s0?.why || '')}</p></div>` : ''}
      <div class="fileCols"><section><h3>分かっていること</h3><ol>${facts}</ol></section>
      <section><h3>登場人物</h3>${list}</section></div>
      <h3>証拠品</h3><div class="evTags">${evid}</div>
      <p class="sub">所持金 $${(G.cash || 0).toLocaleString('en-US')} ・ 集めた新聞 ${(G.collected || []).filter(i => i % 2 === 0).length}/12 ・ 未解決ファイル ${(G.collected || []).filter(i => i % 2).length}/12 ・ 手配犯の逮捕 ${(G.wantedDone || []).length}/8</p>
      <p class="sub">捜査官 ${esc(G.char.name)} / 射撃 ${G.stats.shoot} ・ 分析 ${G.stats.analysis} ・ 尋問 ${G.stats.talk} ・ 技術 ${G.stats.tech} / 街の事件解決 ${G.solved}</p>
      <button class="btn pri" style="width:100%">閉じる</button></div>`);
    s.querySelector('button').onclick = () => s.close();
  },
};
function render() {
  if (!ch) return;
  const s = ch.steps[idx];
  $('objT').textContent = `${ch.no}  ${ch.title}`;
  $('objD').textContent = s.do;
  $('objWhy').textContent = s.why ? `理由: ${s.why}` : '';
  const from = Math.max(0, idx - 1), rows = ch.steps.slice(from, from + 4);
  $('objList').innerHTML = rows.map((q, k) => {
    const n = from + k;
    return `<li class="${n < idx ? 'ok' : n === idx ? 'cur' : ''}">${n < idx ? '✓' : n === idx ? '▶' : '・'} ${esc(q.do)}</li>`;
  }).join('') + (sub ? sub.map(q => `<li class="sub ${q.done ? 'ok' : q.locked ? 'lock' : ''}">${q.done ? '✓' : q.locked ? '🔒' : '◇'} ${esc(q.do)}</li>`).join('') + `<li class="cnt">順番は自由${sub.some(q => q.nav) ? '　<kbd>J</kbd> 捜査ボード' : ''}</li>` : '') + `<li class="cnt">手順 ${idx + 1} / ${ch.steps.length}　<kbd>H</kbd> ヒント　<kbd>Tab</kbd> 事件ファイル</li>`;
}
// A stuck player gets help without asking
setInterval(() => {
  if (!ch || G.ui || G.paused || tipShown || !G.lockable) return;
  // One automatic nudge per step, and only if that advice hasn't been given before
  const s = ch.steps[idx]; G.saidHints = G.saidHints || [];
  if (performance.now() - since > 45000 && $('tutor').hidden && s?.hint && !G.saidHints.includes(s.hint)) { tipShown = true; G.saidHints.push(s.hint); Q.hint(); }
}, 1000);

// Full-screen episode opener: story so far + today's goal
export function chapterCard(c) {
  return new Promise(async done => {
    await fade(true);
    const s = sheet(`<div class="ep"><small>${c.no}</small><h1>${c.title}</h1>
      <div class="epBox"><b>これまでの話</b><p>${c.recap}</p></div>
      <div class="epBox goal"><b>今回やること</b><p>${c.goal}</p></div>
      <button class="btn pri">捜査を始める</button></div>`, 'epCard');
    s.classList.add('epSheet');
    await fade(false); sfx.radio();
    s.querySelector('button').onclick = async () => { sfx.good(); await fade(true); s.close(); done(); };
  });
}
export function chapterEnd(c) {
  return new Promise(done => {
    const f = (c.learned || []).map(x => `<li>${x}</li>`).join('');
    const s = sheet(`<div class="ep end"><small>${c.no} 完了</small><h1>${c.title}</h1>
      <div class="epBox"><b>今回わかったこと</b><ul>${f}</ul></div>
      <div class="epBox goal"><b>残された謎</b><p>${c.mystery}</p></div>
      <button class="btn pri">${c.nextLabel || '次の話へ'}</button></div>`, 'epCard');
    s.classList.add('epSheet'); sfx.good();
    s.querySelector('button').onclick = () => { s.close(); done(); };
  });
}
