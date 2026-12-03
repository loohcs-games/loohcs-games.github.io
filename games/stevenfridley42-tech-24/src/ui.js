import { G, unlock, relock, rankName } from './core.js';
import { sfx } from './audio.js';

export const $ = id => document.getElementById(id);
const overlay = $('overlay');
let sayHook = null;
export const setSayHook = f => { sayHook = f; };

export const cine = on => document.body.classList.toggle('cine', on);
export const hud = on => { $('hud').hidden = !on; };
export const fpsHud = on => { $('fps').hidden = !on; };
export function lockUI() { G.ui++; unlock(); }
export function freeUI() {
  G.ui = Math.max(0, G.ui - 1);
  // Hand the mouse straight back after a dialog, without an extra click
  if (!G.ui) setTimeout(() => relock(), 140);
}
export const keycaps = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/\[([^\]]+)\]/g, '<kbd>$1</kbd>');
// For trusted, hand-written tutorial copy that contains markup
export const richKeys = t => String(t).replace(/\[([^\]]+)\]/g, '<kbd>$1</kbd>');
export function banner(title, text) {
  const b = $('banner');
  b.innerHTML = `<small>${title}</small><b>${text}</b>`;
  b.classList.remove('show'); void b.offsetWidth; b.classList.add('show');
  sfx.good();
}
export function stamp(text = '完了') {
  const s = $('stamp');
  s.textContent = text;
  s.classList.remove('show'); void s.offsetWidth; s.classList.add('show');
}

export function fade(on) {
  $('fade').style.opacity = on ? 1 : 0;
  return new Promise(r => setTimeout(r, 470));
}
export function objective(title, text) { $('objT').textContent = title; $('objD').textContent = text; }
export function refreshStat() { $('rank').textContent = rankName(); $('xp').textContent = G.xp + ' XP'; const c = $('cash'); if (c) c.textContent = '$' + (G.cash || 0).toLocaleString('en-US'); }
export function toast(text, kind = '', ms = 4600) {
  const d = document.createElement('div'); d.className = 'toast ' + kind; d.textContent = text;
  $('toasts').append(d); setTimeout(() => d.remove(), ms);
  while ($('toasts').children.length > 4) $('toasts').firstChild.remove();
  if (kind === 'radio') sfx.radio();
  return d;
}
export function award(xp, why) {
  const before = rankName();
  G.xp += xp; refreshStat();
  toast(`+${xp} XP  ${why}`, 'good');
  if (rankName() !== before) { sfx.good(); toast(`昇進: ${rankName()}`, 'good', 7000); }
}
export function addEvidence(name) {
  if (G.evidence.includes(name)) return;
  G.evidence.push(name); sfx.good(); toast(`証拠を記録: ${name}`, 'good');
}

export function say(who, text, opts) {
  return new Promise(res => {
    lockUI();
    if (sayHook) sayHook(who, text, opts);
    const box = $('dlg'), line = $('line');
    box.hidden = false; $('who').textContent = who || ''; $('who').hidden = !who;
    $('next').hidden = true; $('next').textContent = 'Space / クリックで次へ ▼'; line.textContent = '';
    let i = 0, done = false;
    const timer = setInterval(() => {
      i += 2; line.textContent = text.slice(0, i);
      if (i >= text.length) finish();
    }, 26);
    function finish() { done = true; clearInterval(timer); line.textContent = text; $('next').hidden = false; }
    function adv(e) {
      if (e.type === 'keydown' && !['Space', 'Enter', 'KeyE'].includes(e.code)) return;
      if (e.type === 'keydown' && e.repeat) return;
      if (!done) return finish();
      box.removeEventListener('click', adv); removeEventListener('keydown', adv);
      box.hidden = true; freeUI(); sfx.tick(); res();
    }
    box.addEventListener('click', adv); addEventListener('keydown', adv);
  });
}

export function choose(options, who, prompt, keep = false) {
  return new Promise(res => {
    lockUI();
    if (prompt) { $('dlg').hidden = false; $('who').textContent = who || ''; $('line').textContent = prompt; $('next').hidden = true; }
    const c = $('choices'); c.innerHTML = ''; c.hidden = false;
    // Shown in a fresh random order every time, so the best answer is never always on top
    const order = options.map((_, i) => i); if (!keep) order.sort(() => Math.random() - .5);
    const shown = order.map(i => options[i]);
    shown.forEach((o, i) => {
      const b = document.createElement('button');
      const label = typeof o === 'string' ? o : o.text;
      b.textContent = `${i + 1}. ${label}`;
      if (o.tag) { const e = document.createElement('em'); e.textContent = o.tag; b.prepend(e); }
      b.onclick = () => pick(i);
      c.append(b);
    });
    const key = e => { const n = +e.key; if (n >= 1 && n <= options.length) pick(n - 1); };
    addEventListener('keydown', key);
    function pick(i) {
      removeEventListener('keydown', key);
      c.hidden = true; $('dlg').hidden = true; freeUI(); sfx.tick(); res(order[i]);
    }
  });
}

export function sheet(html, cls = 'card') {
  lockUI();
  const s = document.createElement('div'); s.className = 'sheet';
  s.innerHTML = `<div class="${cls}">${html}</div>`;
  overlay.append(s);
  s.close = () => { s.remove(); freeUI(); };
  return s;
}
export function raw(html, cls) {
  lockUI();
  const d = document.createElement('div'); d.className = cls; d.innerHTML = html;
  overlay.append(d);
  d.close = () => { d.remove(); freeUI(); };
  return d;
}
export function info(title, body, label = '続ける') {
  return new Promise(r => {
    const s = sheet(`<h2>${title}</h2><div class="sub">${body}</div><button class="btn pri">${label}</button>`);
    s.querySelector('button').onclick = () => { sfx.tick(); s.close(); r(); };
  });
}
