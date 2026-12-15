// サーバーなしで「ひとりで遊ぶ」を動かす（公開サイト用）。
// サーバーの試合ルール（server/game.js）をそのままブラウザの中で動かし、WebSocket の代わりに直接やりとりする。
import { Match } from './server/game.js';
import { CONFIG as C, COSTUME_IDS } from './shared/config.js';
import { buildWorld } from './shared/world.js';
import { buildSchool } from './shared/school.js';

export function createLocalServer(deliver) {
  const worlds = {};
  const getWorld = (name) => {
    if (!worlds[name]) worlds[name] = name === 'city' ? buildWorld() : buildSchool(4242, { nav: true });
    return worlds[name];
  };
  // 画面側へ送る（少し遅らせて、本物の通信と同じ順番で届くようにする）
  const conn = { open: true, send(m) { const o = typeof m === 'string' ? JSON.parse(m) : m; setTimeout(() => deliver(o), 0); } };
  const me = { id: 'me', name: 'プレイヤー', costume: 'kid' };
  let room = null;

  function makeRoom() {
    return {
      code: 'SOLO', solo: true, hostId: me.id, devHunter: null, match: null, prefRole: { id: me.id, role: 'any' },
      settings: { fillTo: 6, minutes: 10, hunters: 0, map: 'school' }, ready: true,
      roster() {
        const list = [{ id: me.id, name: me.name, conn, bot: false, costume: me.costume }];
        const target = Math.min(C.maxPlayers, Math.max(1, this.settings.fillTo));
        for (let i = 1; list.length < target; i++) list.push({ id: 'bot' + i, name: 'ボット' + i, bot: true, costume: COSTUME_IDS[(i * 5 + 1) % COSTUME_IDS.length] });
        return list;
      },
      info() {
        const r = this.roster();
        return {
          type: 'room', code: this.code, host: this.hostId, public: false, solo: true, prefRole: this.prefRole.role,
          players: r.map(m => ({ id: m.id, name: m.name, bot: m.bot, costume: m.costume, ready: true, online: true })),
          settings: this.settings, phase: this.match ? this.match.phase : 'lobby',
          hunters: this.settings.hunters || C.huntersFor(r.length), canStart: !this.match && r.length >= C.minPlayers,
        };
      },
      sync() { conn.send(this.info()); },
      start() {
        if (this.match) return;
        // 学校の道順づくりは少し時間がかかるので、画面に「準備中」を出してから作る
        deliver({ type: 'ev', kind: 'self', text: 'マップを準備中…' });
        setTimeout(() => {
          this.match = new Match(this, getWorld(this.settings.map));
          const p = this.match.players.get(me.id);
          conn.send(this.match.startPayload(p));
          this.sync();
        }, 30);
      },
    };
  }

  // 試合を進める
  let last = performance.now();
  setInterval(() => {
    const t = performance.now(), dt = Math.min(0.2, (t - last) / 1000); last = t;
    if (!room || !room.match) return;
    try { room.match.tick(dt); } catch (e) { console.error('tick error', e); }
    if (room.match.phase === 'result' && Date.now() / 1000 > room.match.resultEnd) { room.match = null; conn.send({ type: 'lobby' }); room.sync(); }
  }, 1000 / C.tickHz);

  return {
    room: () => room,   // 動作確認用
    send(msg) {
      switch (msg.type) {
        case 'hello':
          me.name = String(msg.name || 'プレイヤー').replace(/[<>]/g, '').slice(0, 12) || 'プレイヤー';
          if (COSTUME_IDS.includes(msg.costume)) me.costume = msg.costume;
          if (!room) conn.send({ type: 'welcome', id: me.id, token: 'local' });
          break;
        case 'solo':
          room = makeRoom();
          room.settings.fillTo = Math.max(C.minPlayers, Math.min(C.maxPlayers, Math.floor(+msg.fill) || 6));
          room.settings.minutes = C.soloMinutesOptions.includes(+msg.minutes) ? +msg.minutes : 10;
          room.settings.map = msg.map === 'city' ? 'city' : 'school';
          room.prefRole = { id: me.id, role: ['runner', 'hunter'].includes(msg.role) ? msg.role : 'any' };
          room.sync(); room.start();
          break;
        case 'leave': room = null; break;
        case 'ready': break;
        case 'settings': {
          if (!room || room.match) return;
          const s = msg.settings || {};
          if (['city', 'school'].includes(s.map)) room.settings.map = s.map;
          if (C.soloMinutesOptions.includes(+s.minutes) || C.matchMinutesOptions.includes(+s.minutes)) room.settings.minutes = +s.minutes;
          if (['any', 'runner', 'hunter'].includes(s.role)) room.prefRole = { id: me.id, role: s.role };
          if (+s.fillTo >= C.minPlayers && +s.fillTo <= C.maxPlayers) room.settings.fillTo = Math.floor(+s.fillTo);
          if ([0, 1, 2].includes(+s.hunters)) room.settings.hunters = +s.hunters;
          room.sync();
          break;
        }
        case 'start': if (room) room.start(); break;
        case 'costume': if (COSTUME_IDS.includes(msg.c)) { me.costume = msg.c; if (room && !room.match) room.sync(); } break;
        default:
          if (room && room.match) room.match.handle(room.match.players.get(me.id), msg);
      }
    },
  };
}
