// RAPSTAR — 2台で対戦 / CPUと対戦 のラップバトル
// 2台のパソコンを PeerJS でつなぎ、交代でラップする。
//   流れ: 4カウント → 先攻8小節 → 4カウント → 後攻8小節 … を2往復
//   時計: 部屋を作った人（ホスト）の時計を基準にし、入った人（ゲスト）は ping でずれを測る。
//         どちらのパソコンも同じ「予定表」を見て、自分の番のときだけビートを鳴らす。
//   試験用: URL に ?bars=2 をつけると1ターンが2小節になる（ホスト側の値が使われる）。
'use strict';
(() => {

// ===================== 設定 =====================
const BPM = 90;
const BEAT_MS = 60000 / BPM;
const STEP_MS = BEAT_MS / 4;          // 16分音符
const BAR_MS = BEAT_MS * 4;
const PROTO = 1;                      // 送受信の中身を変えたら 1 上げる
const ID_PREFIX = 'rapstar-v1-';
const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // まぎらわしい I L O 0 1 は使わない
const QS = new URLSearchParams(location.search);
const RAP_BARS = Math.max(1, Math.min(8, parseInt(QS.get('bars') || '8', 10) || 8));
const LOST_MS = 4000;                 // これだけ何も届かなければ「切れた」とみなす
const NAMES = ['MC ネオン', 'MC ビート', 'MC ライム', 'MC フロウ', 'MC ノイズ', 'MC エコー'];

const $ = (id) => document.getElementById(id);
const clientId = Math.random().toString(36).slice(2, 10);

// ===================== 状態 =====================
const S = {
  mode: null,            // 'same' | 'remote'
  role: null,            // 'host' | 'guest'
  code: null,
  name: '',
  peer: null,
  conn: null,
  call: null,
  connected: false,
  everConnected: false,
  lastRecv: 0,
  lastPing: 0,
  offset: 0,             // ホストの時計 - 自分の時計 (ms)
  rtt: 0,
  samples: [],
  synced: false,
  other: { name: '' },
  ready: { host: false, guest: false },
  phase: 'title',        // title / room / lobby / battle / result
  schedule: null,
  nextStep: null,
  endHitDone: false,
  modeChangedNote: '',
  connectTimer: 0,
  peerRetryTimer: 0,
};

const localNow = () => performance.now();
const hostNow = () => localNow() + S.offset;
const me = () => S.role;
const other = () => (S.role === 'host' ? 'guest' : 'host');

// ===================== 画面 =====================
function show(screen) {
  document.body.className = document.body.className
    .split(' ').filter((c) => c && !c.startsWith('screen-') && !['turn-me', 'turn-them', 'count-me', 'count-them', 'pre'].includes(c))
    .concat('screen-' + screen).join(' ');
  window.scrollTo(0, 0);
}

function setMode(mode, fromHost) {
  if (fromHost && S.mode && S.mode !== mode) {
    S.modeChangedNote = '相手が「' + modeName(mode) + '」で部屋を作っていたので、' + modeName(mode) + 'モードになりました。';
  }
  S.mode = mode;
  document.body.classList.toggle('mode-remote', mode === 'remote');
  document.body.classList.toggle('mode-same', mode === 'same');
  document.body.classList.toggle('mode-cpu', mode === 'cpu');
  if (mode === 'cpu') return;
  const badge = (mode === 'remote' ? '🌏 ' : '🏠 ') + modeName(mode) + 'モード';
  $('roomModeBadge').textContent = badge;
  $('lobbyModeBadge').textContent = badge;
}
const modeName = (m) => (m === 'remote' ? '離れた場所' : '同じ場所');

// ===================== 音（Web Audio） =====================
let ctx = null;
const A = { micOpen: false };

function ensureAudio() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
    A.beatBus = ctx.createGain();
    A.beatBus.gain.value = 0.9;
    A.comp = ctx.createDynamicsCompressor();
    A.comp.threshold.value = -12;
    A.comp.ratio.value = 4;
    A.comp.attack.value = 0.003;
    A.comp.release.value = 0.15;
    A.beatBus.connect(A.comp);
    A.comp.connect(ctx.destination);
    // 「離れた場所」用: ビート + マイク を混ぜて相手に送る出口
    A.sendDest = ctx.createMediaStreamDestination();
    A.comp.connect(A.sendDest);
    A.micGain = ctx.createGain();
    A.micGain.gain.value = 0;                      // 自分の番だけ開く
    A.micGain.connect(A.sendDest);
    // 雑音（スネア・ハイハット用）
    const len = ctx.sampleRate * 2;
    A.noise = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = A.noise.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === 'suspended') ctx.resume();
}

function noiseSrc(t, dur) {
  const s = ctx.createBufferSource();
  s.buffer = A.noise;
  s.start(t, Math.random() * 0.3, dur);
  return s;
}
function env(g, t, peak, attack, decay) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
}
function kick(t, v = 1) {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = 'sine';
  o.frequency.setValueAtTime(140, t);
  o.frequency.exponentialRampToValueAtTime(46, t + 0.11);
  env(g, t, v, 0.004, 0.42);
  o.connect(g).connect(A.beatBus);
  o.start(t);
  o.stop(t + 0.5);
  const n = noiseSrc(t, 0.03);
  const f = ctx.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.value = 2500;
  const ng = ctx.createGain();
  env(ng, t, 0.25 * v, 0.001, 0.018);
  n.connect(f).connect(ng).connect(A.beatBus);
}
function snare(t, v = 1) {
  const n = noiseSrc(t, 0.3);
  const f = ctx.createBiquadFilter();
  f.type = 'highpass';
  f.frequency.value = 1200;
  const g = ctx.createGain();
  env(g, t, 0.5 * v, 0.002, 0.2);
  n.connect(f).connect(g).connect(A.beatBus);
  const o = ctx.createOscillator();
  o.type = 'triangle';
  o.frequency.setValueAtTime(230, t);
  o.frequency.exponentialRampToValueAtTime(160, t + 0.08);
  const og = ctx.createGain();
  env(og, t, 0.45 * v, 0.002, 0.12);
  o.connect(og).connect(A.beatBus);
  o.start(t);
  o.stop(t + 0.2);
}
function hat(t, v = 1, open = false) {
  const d = open ? 0.3 : 0.045;
  const n = noiseSrc(t, d + 0.05);
  const f = ctx.createBiquadFilter();
  f.type = 'highpass';
  f.frequency.value = 7500;
  const g = ctx.createGain();
  env(g, t, 0.2 * v, 0.001, d);
  n.connect(f).connect(g).connect(A.beatBus);
}
function crash(t, v = 1) {
  const n = noiseSrc(t, 1.6);
  const f = ctx.createBiquadFilter();
  f.type = 'highpass';
  f.frequency.value = 5000;
  const g = ctx.createGain();
  env(g, t, 0.22 * v, 0.002, 1.4);
  n.connect(f).connect(g).connect(A.beatBus);
}
function bass(t, freq, dur, v = 1) {
  const o1 = ctx.createOscillator();
  const o2 = ctx.createOscillator();
  o1.type = 'sawtooth';
  o2.type = 'sine';
  o1.frequency.value = freq;
  o2.frequency.value = freq;
  const f = ctx.createBiquadFilter();
  f.type = 'lowpass';
  f.Q.value = 5;
  f.frequency.setValueAtTime(900, t);
  f.frequency.exponentialRampToValueAtTime(200, t + 0.25);
  const g1 = ctx.createGain();
  g1.gain.value = 0.3;
  const g2 = ctx.createGain();
  g2.gain.value = 0.8;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.55 * v, t + 0.01);
  g.gain.setTargetAtTime(0.38 * v, t + 0.01, 0.15);
  g.gain.setTargetAtTime(0.0001, t + dur, 0.03);
  o1.connect(g1).connect(f);
  o2.connect(g2).connect(f);
  f.connect(g).connect(A.beatBus);
  o1.start(t);
  o2.start(t);
  o1.stop(t + dur + 0.25);
  o2.stop(t + dur + 0.25);
}
function click(t, hi) {
  const o = ctx.createOscillator();
  o.type = 'square';
  o.frequency.value = hi ? 1760 : 1175;
  const f = ctx.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.value = 3500;
  const g = ctx.createGain();
  env(g, t, 0.22, 0.001, 0.09);
  o.connect(f).connect(g).connect(A.beatBus);
  o.start(t);
  o.stop(t + 0.15);
}

// ビートの型（1小節 = 16コマ）
const KICK = [[0, 7, 10], [0, 10, 13]];
const SNARE = [4, 12];
const PROG = [0, 0, -4, -2];                       // A A F G（Aマイナー）
const BASS = [
  [[0, 6, 0], [7, 2, 12], [10, 5, 0]],
  [[0, 8, 0], [10, 3, 7], [13, 3, 0]],
];
const noteHz = (semi) => 55 * Math.pow(2, semi / 12);

function playStep(seg, barInSeg, step, t) {
  if (seg.kind === 'count') {
    if (step % 4 === 0) click(t, step === 0);
    if (step % 2 === 0) hat(t, 0.35);
    return;
  }
  const ab = barInSeg % 2;
  const root = PROG[barInSeg % 4];
  const fill = barInSeg === seg.bars - 1 && seg.bars > 1;
  if (barInSeg === 0 && step === 0) crash(t, 0.9);

  if (fill) {
    if (step === 0 || step === 7) kick(t);
    if (step === 4) snare(t);
    if (step >= 8) snare(t, 0.25 + (step - 8) * 0.1);
    if (step < 8 && step % 2 === 0) hat(t, step % 4 === 2 ? 0.9 : 0.6);
    if (step === 0) bass(t, noteHz(root), STEP_MS * 6 / 1000);
    return;
  }
  if (KICK[ab].includes(step)) kick(t);
  if (SNARE.includes(step)) snare(t);
  if (ab === 1 && step === 15) snare(t, 0.22);
  if (step % 2 === 0) {
    if (ab === 1 && step === 14) hat(t, 0.8, true);
    else hat(t, step % 4 === 2 ? 0.9 : 0.6);
  } else if (step === 7 || step === 15) {
    hat(t, 0.3);
  }
  for (const [s, len, semi] of BASS[ab]) {
    if (s === step) bass(t, noteHz(root + semi), (STEP_MS * len) / 1000 - 0.02);
  }
}
function playEnding(t) {
  kick(t, 1);
  crash(t, 1.2);
  bass(t, noteHz(0), 1.4);
}

// ホストの時刻 → この AudioContext の時刻（スピーカーから出る時刻で合わせる）
function hostToAudio(h) {
  const local = h - S.offset;
  if (ctx.getOutputTimestamp) {
    const ts = ctx.getOutputTimestamp();
    if (ts.performanceTime > 0) return ts.contextTime + (local - ts.performanceTime) / 1000;
  }
  return ctx.currentTime + (local - localNow()) / 1000;
}

// ===================== 予定表 =====================
function buildSchedule(sch) {
  const second = sch.first === 'host' ? 'guest' : 'host';
  const order = [sch.first, second, sch.first, second];
  const segs = [];
  let bar = 0;
  order.forEach((p, i) => {
    const round = Math.floor(i / 2) + 1;
    segs.push({ kind: 'count', player: p, startBar: bar, bars: 1, round, turn: i });
    bar += 1;
    segs.push({ kind: 'rap', player: p, startBar: bar, bars: sch.rapBars, round, turn: i });
    bar += sch.rapBars;
  });
  return { startAt: sch.startAt, first: sch.first, rapBars: sch.rapBars, segs, totalBars: bar, order };
}
function segAtBar(bar) {
  const segs = S.schedule.segs;
  for (let i = segs.length - 1; i >= 0; i--) if (bar >= segs[i].startBar) return segs[i];
  return segs[0];
}
function segAtHost(h) {
  const bar = Math.floor((h - S.schedule.startAt) / BAR_MS);
  if (bar < 0 || bar >= S.schedule.totalBars) return null;
  return segAtBar(bar);
}

// 自分の番のコマだけ、少し先まで予約して鳴らす
function scheduleAudio() {
  const sch = S.schedule;
  if (!sch || !ctx) return;
  const h = hostNow();
  const ahead = document.hidden ? 1500 : 250;      // 裏のタブはタイマーが遅れるので多めに予約
  const until = h + ahead;
  const totalSteps = sch.totalBars * 16;
  if (S.nextStep === null) S.nextStep = Math.max(0, Math.ceil((h - sch.startAt) / STEP_MS));
  while (S.nextStep < totalSteps) {
    const st = S.nextStep;
    const tHost = sch.startAt + st * STEP_MS;
    if (tHost > until) break;
    S.nextStep++;
    if (tHost < h - 40) continue;                    // 間に合わなかったコマは飛ばす
    const bar = Math.floor(st / 16);
    const step = st % 16;
    const seg = segAtBar(bar);
    if (seg.player !== me() && S.mode !== 'cpu') continue;     // CPU戦は両方の番をこのパソコンで鳴らす
    const swing = step % 2 === 1 ? STEP_MS * 0.14 : 0;
    playStep(seg, bar - seg.startBar, step, hostToAudio(tHost + swing));
  }
  const endT = sch.startAt + totalSteps * STEP_MS;
  if (!S.endHitDone && endT <= until) {
    S.endHitDone = true;
    if ((sch.order[3] === me() || S.mode === 'cpu') && endT >= h - 40) playEnding(hostToAudio(endT));
  }
}

// ===================== 通信（PeerJS） =====================
function randomCode() {
  let c = '';
  for (let i = 0; i < 4; i++) c += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  return c;
}

function makePeer(id) {
  return new Promise((resolve, reject) => {
    let p;
    try {
      p = id ? new Peer(id, { debug: 1 }) : new Peer({ debug: 1 });
    } catch (e) {
      reject(e);
      return;
    }
    let settled = false;
    const timer = setTimeout(() => {
      if (!settled) { settled = true; try { p.destroy(); } catch (e) {} reject({ type: 'timeout' }); }
    }, 12000);
    p.on('open', () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(p);
    });
    p.on('error', (err) => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        try { p.destroy(); } catch (e) {}
        reject(err);
      } else if (p === S.peer) {
        onPeerError(err);
      }
    });
  });
}

function setupPeer(p) {
  p.on('connection', (c) => {
    if (S.role !== 'host') { c.close(); return; }
    const theirId = c.metadata && c.metadata.clientId;
    if (S.connected && S.conn && S.conn.open && S.otherClientId && theirId !== S.otherClientId) {
      // もう2人そろっている
      c.on('open', () => { c.send({ t: 'full' }); setTimeout(() => c.close(), 500); });
      return;
    }
    S.otherClientId = theirId;
    attachConn(c);
  });
  p.on('call', (call) => onIncomingCall(call));
  p.on('disconnected', () => {
    // シグナリングサーバーとのつながりが切れた（相手との直接のつながりは生きていることもある）
    if (p !== S.peer || p.destroyed) return;
    clearTimeout(S.peerRetryTimer);
    S.peerRetryTimer = setTimeout(() => {
      if (p === S.peer && p.disconnected && !p.destroyed) {
        try { p.reconnect(); } catch (e) {}
      }
    }, 1500);
  });
}

function onPeerError(err) {
  const type = err && err.type;
  console.warn('peer error', type, err);
  if (type === 'peer-unavailable') {
    clearTimeout(S.connectTimer);
    if (S.phase === 'room') {
      setRoomMsg('その合言葉の部屋が見つかりません。合言葉を確かめてね。');
      $('joinBtn').disabled = false;
    } else {
      setLostMsg('相手の部屋が見つかりません。相手がページを閉じたかもしれません。<br>相手に部屋を作り直してもらい、新しい合言葉で入ってください。');
      $('reconnectBtn').disabled = false;
    }
  } else if (type === 'network' || type === 'server-error' || type === 'socket-error' || type === 'socket-closed') {
    if (S.phase === 'room') setRoomMsg('サーバーにつながりません。インターネットを確かめてね。');
  }
}

function attachConn(c) {
  c.on('open', () => {
    clearTimeout(S.connectTimer);
    if (S.conn && S.conn !== c) { try { S.conn.close(); } catch (e) {} }
    S.conn = c;
    onConnOpen();
  });
  c.on('data', (d) => { if (c === S.conn) onData(d); });
  c.on('close', () => { if (c === S.conn) onConnLost('close'); });
  c.on('error', (e) => { console.warn('conn error', e); if (c === S.conn) onConnLost('error'); });
}

function send(msg) {
  if (S.conn && S.conn.open) {
    try { S.conn.send(msg); } catch (e) { console.warn(e); }
  }
}

function onConnOpen() {
  S.connected = true;
  S.everConnected = true;
  S.lastRecv = localNow();
  hideLost();
  setRoomMsg('');
  send({ t: 'hello', v: PROTO, name: S.name, mode: S.mode });
  if (S.role === 'guest') {
    S.syncBurst = 10;
  }
  if (S.phase === 'room') goLobby();
}

function onConnLost(why) {
  if (!S.connected) return;
  S.connected = false;
  console.warn('connection lost:', why);
  if (S.conn) { try { S.conn.close(); } catch (e) {} }
  closeCall();
  if (S.phase === 'title' || S.phase === 'room') return;
  if (S.phase === 'lobby') { S.ready.host = false; S.ready.guest = false; renderLobby(); }
  showLost(why);
}

function onData(d) {
  S.lastRecv = localNow();
  if (!d || typeof d !== 'object') return;
  switch (d.t) {
    case 'hello':
      if (d.v !== PROTO) {
        showLost('version');
        return;
      }
      S.other.name = d.name || '？';
      if (S.role === 'guest' && d.mode) setMode(d.mode, true);
      if (S.role === 'host') {
        sendState();
        onBothHello();
      }
      renderLobby();
      break;
    case 'ping':
      send({ t: 'pong', t0: d.t0, th: localNow() });
      if (d.rtt) S.rtt = d.rtt;
      break;
    case 'pong':
      onPong(d);
      break;
    case 'state':
      if (S.role === 'guest') applyState(d);
      break;
    case 'ready':
      if (S.role === 'host') {
        S.ready.guest = !!d.ready;
        sendState();
        renderLobby();
        maybeStart();
      }
      break;
    case 'bye':
      onConnLost('bye');
      break;
    case 'full':
      S.connected = false;
      try { S.conn.close(); } catch (e) {}
      if (S.phase === 'lobby') { show('room'); S.phase = 'room'; }
      setRoomMsg('この部屋にはもう2人そろっています。');
      $('joinBtn').disabled = false;
      break;
  }
}

// ===================== 離れた場所: 音を送り合う =====================
// 送る音声は Opus のステレオ・高めのビットレートにする（音楽向け）
function musicSdp(sdp) {
  const m = sdp.match(/a=rtpmap:(\d+) opus\/48000/i);
  if (!m) return sdp;
  const pt = m[1];
  return sdp.replace(new RegExp('a=fmtp:' + pt + ' ([^\\r\\n]*)'), (line, params) => {
    if (/stereo=1/.test(params)) return line;
    return 'a=fmtp:' + pt + ' ' + params + ';stereo=1;sprop-stereo=1;maxaveragebitrate=128000';
  });
}

// ホストが、あいさつを受け取ったら相手を「呼ぶ」。音声はお互いの番に関係なくつなぎっぱなし
function onBothHello() {
  if (S.mode === 'remote') startCall();
}
function startCall() {
  if (!S.peer || !S.conn) return;
  ensureAudio();
  closeCall();
  const call = S.peer.call(S.conn.peer, A.sendDest.stream, { sdpTransform: musicSdp });
  watchCall(call);
}
function onIncomingCall(call) {
  ensureAudio();
  closeCall();
  call.answer(A.sendDest.stream, { sdpTransform: musicSdp });
  watchCall(call);
}
function watchCall(call) {
  S.call = call;
  call.on('stream', (stream) => { if (S.call === call) onRemoteStream(stream); });
  call.on('close', () => { if (S.call === call) S.call = null; });
  call.on('error', (e) => console.warn('call error', e));
}
function closeCall() {
  const c = S.call;
  S.call = null;
  if (c) { try { c.close(); } catch (e) {} }
  const au = $('remoteAudio');
  au.srcObject = null;
  if (A.remoteSrc) { try { A.remoteSrc.disconnect(); } catch (e) {} A.remoteSrc = null; }
}
function onRemoteStream(stream) {
  const au = $('remoteAudio');
  au.srcObject = stream;
  au.play().catch((e) => console.warn('play', e));
  // メーター用（音そのものは audio 要素から出す）
  if (A.remoteSrc) { try { A.remoteSrc.disconnect(); } catch (e) {} }
  A.remoteSrc = ctx.createMediaStreamSource(stream);
  A.remoteAnalyser = A.remoteAnalyser || ctx.createAnalyser();
  A.remoteAnalyser.fftSize = 512;
  A.remoteSrc.connect(A.remoteAnalyser);
}

// マイク: エコー除去・ノイズ除去・自動音量は切る
async function requestMic() {
  ensureAudio();
  if (A.micStream) return true;
  setMicStatus('許可を待っています…', '');
  try {
    const st = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
      video: false,
    });
    A.micStream = st;
    A.micSrc = ctx.createMediaStreamSource(st);
    A.micSrc.connect(A.micGain);
    A.micAnalyser = ctx.createAnalyser();
    A.micAnalyser.fftSize = 512;
    A.micSrc.connect(A.micAnalyser);
    setMicStatus('マイクOK', 'ok');
    return true;
  } catch (e) {
    console.warn('mic', e);
    setMicStatus('マイクが使えません（ブラウザのアドレス欄の左のマークから許可してね）。ビートだけ送ります。', 'ng');
    return false;
  }
}
function setMicStatus(text, cls) {
  document.querySelectorAll('.mic-status').forEach((el) => {
    el.textContent = text;
    el.className = el.className.replace(/\b(ok|ng)\b/g, '').trim() + (cls ? ' ' + cls : '');
  });
  document.querySelectorAll('#micBtn, .mic-btn2').forEach((b) => { b.hidden = cls === 'ok'; });
}

// 自分の番（直前の4カウントを含む）だけマイクを開く
function isMyTurnNow() {
  if (S.phase !== 'battle' || !S.schedule) return false;
  const seg = segAtHost(hostNow());
  return !!seg && seg.player === me();
}
function tickBattleExtra() {
  if (S.mode === 'cpu') { cpuTick(); return; }
  if (!ctx || !A.micGain) return;
  const open = S.mode === 'remote' && isMyTurnNow();
  if (open !== A.micOpen) {
    A.micOpen = open;
    A.micGain.gain.setTargetAtTime(open ? 1 : 0, ctx.currentTime, 0.02);
  }
}

// 音の大きさメーター
const meterBuf = new Uint8Array(512);
function level(an) {
  if (!an) return 0;
  an.getByteTimeDomainData(meterBuf);
  let peak = 0;
  for (let i = 0; i < meterBuf.length; i++) peak = Math.max(peak, Math.abs(meterBuf[i] - 128));
  return Math.min(1, peak / 100);
}
function meterLoop() {
  requestAnimationFrame(meterLoop);
  if (S.mode !== 'remote' || !ctx) return;
  const mic = level(A.micAnalyser);
  const rem = level(A.remoteAnalyser);
  for (const id of ['micMeterRoom', 'micMeterLobby', 'micMeterBattle']) $(id).style.width = mic * 100 + '%';
  for (const id of ['remoteMeterLobby', 'remoteMeterBattle']) $(id).style.width = rem * 100 + '%';
}
requestAnimationFrame(meterLoop);

// ===================== 照明（ビートに合わせて光る） =====================
const rootStyle = document.documentElement.style;
function lightLoop() {
  requestAnimationFrame(lightLoop);
  let f;
  const sch = S.schedule;
  const rel = S.phase === 'battle' && sch ? displayHostNow() - sch.startAt : -1;
  if (rel >= 0 && rel < sch.totalBars * BAR_MS) {
    const pos = rel / BEAT_MS;
    const frac = pos % 1;
    const head = Math.floor(pos) % 4 === 0;            // 小節の頭は強く光る
    f = Math.exp(-frac * 5) * (head ? 1 : 0.7);
  } else {
    f = 0.22 + 0.12 * Math.sin(localNow() / 900);       // バトル以外はゆっくり揺れる
  }
  rootStyle.setProperty('--flash', f.toFixed(3));
}
requestAnimationFrame(lightLoop);

function onPong(d) {
  const t1 = localNow();
  const rtt = t1 - d.t0;
  const off = d.th - (d.t0 + t1) / 2;
  S.samples.push({ rtt, off });
  if (S.samples.length > 12) S.samples.shift();
  const best = S.samples.reduce((a, b) => (b.rtt < a.rtt ? b : a));
  S.offset = best.off;
  S.rtt = best.rtt;
  if (!S.synced && S.samples.length >= 5) {
    S.synced = true;
    renderLobby();
  }
}

function sendState() {
  if (S.role !== 'host') return;
  const sch = S.schedule;
  send({
    t: 'state',
    phase: S.phase,
    mode: S.mode,
    name: S.name,
    ready: S.ready,
    schedule: sch ? { startAt: sch.startAt, first: sch.first, rapBars: sch.rapBars } : null,
  });
}

function applyState(d) {
  if (d.name) S.other.name = d.name;
  if (d.mode) setMode(d.mode, true);
  S.ready = { host: !!d.ready.host, guest: !!d.ready.guest };
  if (d.phase === 'battle' && d.schedule) {
    if (!S.schedule || S.schedule.startAt !== d.schedule.startAt) beginBattle(d.schedule);
  } else if (d.phase === 'lobby' && S.phase === 'room') {
    goLobby();
  }
  renderLobby();
}

// ===================== 部屋を作る・入る =====================
function setRoomMsg(t) { $('roomMsg').textContent = t; }

async function createRoom() {
  ensureAudio();
  setRoomMsg('部屋を作っています…');
  $('createBtn').disabled = true;
  $('joinBtn').disabled = true;
  for (let i = 0; i < 6; i++) {
    const code = randomCode();
    try {
      const p = await makePeer(ID_PREFIX + code);
      S.peer = p;
      S.code = code;
      S.role = 'host';
      S.offset = 0;
      S.synced = true;
      setupPeer(p);
      setRoomMsg('');
      $('codeBig').textContent = code;
      $('roomChoose').hidden = true;
      $('roomWaiting').hidden = false;
      return;
    } catch (e) {
      if (e && e.type === 'unavailable-id') continue;
      console.warn(e);
      setRoomMsg('部屋を作れませんでした（' + ((e && e.type) || 'エラー') + '）。インターネットを確かめて、もう一度押してね。');
      break;
    }
  }
  $('createBtn').disabled = false;
  $('joinBtn').disabled = false;
}

async function joinRoom() {
  ensureAudio();
  const code = $('codeInput').value.trim().toUpperCase();
  if (!/^[A-Z0-9]{4}$/.test(code)) {
    setRoomMsg('合言葉は4文字です。');
    return;
  }
  setRoomMsg('つないでいます…');
  $('joinBtn').disabled = true;
  $('createBtn').disabled = true;
  try {
    if (!S.peer || S.peer.destroyed) {
      S.peer = await makePeer(null);
      setupPeer(S.peer);
    }
    S.role = 'guest';
    S.code = code;
    S.samples = [];
    S.synced = false;
    connectToHost();
  } catch (e) {
    console.warn(e);
    setRoomMsg('サーバーにつながりません。インターネットを確かめてね。');
    $('joinBtn').disabled = false;
    $('createBtn').disabled = false;
  }
}

function connectToHost() {
  const c = S.peer.connect(ID_PREFIX + S.code, { reliable: true, metadata: { clientId, v: PROTO } });
  attachConn(c);
  clearTimeout(S.connectTimer);
  S.connectTimer = setTimeout(() => {
    if (c.open) return;
    try { c.close(); } catch (e) {}
    if (S.phase === 'room') {
      setRoomMsg('つながりませんでした。合言葉を確かめて、もう一度押してね。');
      $('joinBtn').disabled = false;
      $('createBtn').disabled = false;
    } else {
      setLostMsg('つながりませんでした。相手のページが開いているか確かめて、もう一度「再接続」を押してね。');
      $('reconnectBtn').disabled = false;
    }
  }, 10000);
}

// ===================== ロビー =====================
function goLobby() {
  S.phase = 'lobby';
  show('lobby');
  renderLobby();
}

function renderLobby() {
  $('lobbyCode').textContent = S.code || '';
  $('meName').textContent = S.name;
  $('themName').textContent = S.connected ? (S.other.name || '…') : '（切断中）';
  const myReady = S.ready[me()];
  const theirReady = S.ready[other()];
  $('meReady').textContent = myReady ? '準備OK' : 'まだ';
  $('meReady').classList.toggle('on', !!myReady);
  $('themReady').textContent = theirReady ? '準備OK' : 'まだ';
  $('themReady').classList.toggle('on', !!theirReady);
  const btn = $('readyBtn');
  btn.classList.toggle('on', !!myReady);
  if (!S.connected) {
    btn.disabled = true;
    btn.textContent = '相手を待っています';
  } else if (!S.synced) {
    btn.disabled = true;
    btn.textContent = '時計を合わせています…';
  } else {
    btn.disabled = false;
    btn.textContent = myReady ? '準備OK！（取り消す）' : '準備OK！';
  }
  const note = $('modeChanged');
  note.hidden = !S.modeChangedNote;
  note.textContent = S.modeChangedNote;
}

function toggleReady() {
  ensureAudio();
  const v = !S.ready[me()];
  S.ready[me()] = v;
  if (S.role === 'host') {
    sendState();
    maybeStart();
  } else {
    send({ t: 'ready', ready: v });
  }
  renderLobby();
}

function maybeStart() {
  if (S.role !== 'host' || S.phase !== 'lobby' || !S.connected) return;
  if (!S.ready.host || !S.ready.guest) return;
  const sch = {
    startAt: hostNow() + 1500,
    first: Math.random() < 0.5 ? 'host' : 'guest',
    rapBars: RAP_BARS,
  };
  beginBattle(sch);
  sendState();
}

// ===================== バトル =====================
function beginBattle(sch) {
  ensureAudio();
  S.schedule = buildSchedule(sch);
  S.phase = 'battle';
  S.nextStep = null;
  S.endHitDone = false;
  S.lastView = '';
  S.modeChangedNote = '';
  $('lyricBox').hidden = true;
  $('heard').hidden = true;
  show('battle');
  // 小節のマス
  const bars = $('bars');
  bars.innerHTML = '';
  for (let i = 0; i < sch.rapBars; i++) {
    const el = document.createElement('i');
    el.textContent = i + 1;
    bars.appendChild(el);
  }
  // 4ターンの並び
  const tl = $('timeline');
  tl.innerHTML = '';
  S.schedule.order.forEach((p, i) => {
    const el = document.createElement('span');
    el.textContent = 'R' + (Math.floor(i / 2) + 1) + ' ' + (i % 2 === 0 ? '先攻' : '後攻') + '：' + (p === me() ? 'あなた' : S.other.name || '相手');
    tl.appendChild(el);
  });
  requestAnimationFrame(renderBattle);
}

function endBattle() {
  S.phase = 'result';
  S.ready = { host: false, guest: false };
  const sch = S.schedule;
  const nameOf = (p) => (p === me() ? S.name + '（あなた）' : S.other.name || '相手');
  $('resFirst').textContent = nameOf(sch.order[0]);
  $('resSecond').textContent = nameOf(sch.order[1]);
  if (S.mode === 'cpu') cpuStop();
  show('result');
  sendState();
}

function setCls(cls) {
  const b = document.body;
  ['turn-me', 'turn-them', 'count-me', 'count-them', 'pre'].forEach((c) => b.classList.toggle(c, c === cls));
}

function renderBattle() {
  if (S.phase !== 'battle') return;
  requestAnimationFrame(renderBattle);
  const sch = S.schedule;
  const h = displayHostNow();
  const rel = h - sch.startAt;
  const total = sch.totalBars * BAR_MS;
  if (rel < 0) {
    setView('pre', 'まもなくスタート', '', '', -1, -1, -1);
    return;
  }
  if (rel >= total) {
    setView('pre', 'しゅうりょう！', '', '', -1, -1, 99);
    return;
  }
  const barAbs = Math.floor(rel / BAR_MS);
  const seg = segAtBar(barAbs);
  const barInSeg = barAbs - seg.startBar;
  const beat = Math.floor((rel % BAR_MS) / BEAT_MS);
  const mine = seg.player === me();
  const pos = seg.turn % 2 === 0 ? '先攻' : '後攻';
  const otherName = S.other.name || '相手';
  $('roundLabel').textContent = 'ラウンド ' + seg.round + ' / 2';
  const barsLeft = seg.kind === 'rap' ? seg.bars - barInSeg : null;
  $('remainLabel').textContent = barsLeft ? 'あと ' + barsLeft + ' 小節' : '';
  const cpu = S.mode === 'cpu';
  if (seg.kind === 'count') {
    setView(mine ? 'count-me' : 'count-them',
      mine ? '次はあなた！' : '次は ' + otherName,
      mine ? '構えて！ ' + pos + '・ラウンド' + seg.round : (cpu ? otherName + ' が返してくるぞ' : '聞く準備をしよう'),
      String(4 - beat), -1, beat, seg.turn);
  } else {
    setView(mine ? 'turn-me' : 'turn-them',
      mine ? 'あなたの番！' : otherName + ' の番',
      mine ? 'ラップしよう！（' + pos + '）' : (cpu ? '' : '聞いて、言い返すことを考えよう'),
      '', barInSeg, beat, seg.turn);
  }
  if (cpu) renderCpu(seg, barInSeg, rel);
}

// 離れた場所では、相手の番の表示を「音が届くまでの時間」だけ遅らせて、聞こえる音と光をそろえる
function displayHostNow() {
  const h = hostNow();
  if (S.mode !== 'remote') return h;
  const seg = segAtHost(h);
  if (seg && seg.player === me()) return h;
  const delayed = h - (S.rtt / 2 + 120);
  const seg2 = segAtHost(delayed);
  if (seg2 && seg2.player === me()) return h;
  return delayed;
}

function setView(cls, label, sub, count, barIdx, beat, turn) {
  const key = [cls, label, sub, count, barIdx, beat, turn].join('|');
  if (key === S.lastView) return;
  S.lastView = key;
  setCls(cls);
  $('turnLabel').textContent = label;
  $('turnSub').textContent = sub;
  const cb = $('countBig');
  if (cb.textContent !== count) {
    cb.textContent = count;
    cb.classList.remove('pop');
    void cb.offsetWidth;
    if (count) cb.classList.add('pop');
  }
  const bars = $('bars').children;
  for (let i = 0; i < bars.length; i++) {
    bars[i].classList.toggle('now', i === barIdx);
    bars[i].classList.toggle('done', barIdx >= 0 && i < barIdx);
  }
  const beats = $('beats').children;
  for (let i = 0; i < beats.length; i++) beats[i].classList.toggle('now', i === beat);
  const tl = $('timeline').children;
  for (let i = 0; i < tl.length; i++) {
    tl[i].classList.toggle('now', i === turn);
    tl[i].classList.toggle('done', i < turn);
  }
}

// ===================== 一人でCPUと対戦 =====================
// 通信はしない。自分 = host、CPU = guest として同じ予定表で進める。
const C = { idx: 0, first: 'me', cpu: null, used: new Set(), verses: {}, spokenBar: -1, duck: false };
const TTS = { ok: false, voices: [], lat: 150, cur: null };   // lat: 頼んでから声が出るまでの時間（話しながら学ぶ）
// 声の長さの目安。Mac の日本語の声で CPU の歌詞144行を実際に読ませて測った（速さ1のとき）:
//   声が出ている時間 ≒ 0.43秒 + 0.107秒 × 拍の数
// 間（「ねえ」「うーん」など）が入る行は長くなるので 1.4 倍の余裕をみる → 144行すべてが1小節に収まる
const TTS_BASE = 0.43;
const TTS_PER_MORA = 0.107;
const TTS_SAFETY = 1.4;

function buildCpuCards() {
  const box = $('cpuCards');
  CPUS.forEach((c, i) => {
    const b = document.createElement('button');
    b.className = 'cpu-card' + (i === C.idx ? ' on' : '');
    b.innerHTML = '<span class="lv l' + c.stars + '">' + c.level + '</span><b>' + c.name + '</b>' +
      '<span class="stars">韻の固さ ' + '★'.repeat(c.stars) + '☆'.repeat(3 - c.stars) + '</span><small>' + c.trait + '</small>';
    b.addEventListener('click', () => {
      C.idx = i;
      [...box.children].forEach((x, j) => x.classList.toggle('on', j === i));
    });
    box.appendChild(b);
  });
}

function goCpuSetup() {
  cpuStop();
  S.phase = 'cpusetup';
  S.schedule = null;
  setMode('cpu');
  renderCpuStatus();
  show('cpu');
}

function renderCpuStatus() {
  const t = $('ttsStatus');
  t.textContent = TTS.ok ? '読み上げで歌います（' + TTS.voices[0].name + '）' : 'このブラウザでは読み上げが使えません。歌詞の表示だけで進めます';
  t.className = TTS.ok ? 'ok-text' : 'ng-text';
  renderListenStatus();
}

function startCpuBattle() {
  ensureAudio();
  readName();
  const cpu = CPUS[C.idx];
  Object.assign(C, { cpu, used: new Set(), verses: {}, spokenBar: -1, duck: false });
  Object.assign(S, { role: 'host', offset: 0, synced: true, other: { name: cpu.name } });
  setMode('cpu');
  // ボタンを押した今のうちに読み上げを一度動かしておく（ブラウザによっては押した直後しか鳴らせない）
  if (TTS.ok) {
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(' ');
      u.volume = 0;
      speechSynthesis.speak(u);
    } catch (e) {}
  }
  listenStart();
  beginBattle({ startAt: hostNow() + 1200, first: C.first === 'me' ? 'host' : 'guest', rapBars: RAP_BARS });
}

function cpuStop() {
  try { if ('speechSynthesis' in window) speechSynthesis.cancel(); } catch (e) {}
  listenStop();
  if (ctx && A.beatBus) A.beatBus.gain.setTargetAtTime(0.9, ctx.currentTime, 0.05);
  C.duck = false;
  document.body.classList.remove('has-lyric');
}

// CPU の番の歌詞を1本えらぶ（同じ試合で同じ歌詞は使わない）
function ensureVerse(seg) {
  if (C.verses[seg.turn]) return C.verses[seg.turn];
  const all = C.cpu.verses.map((lines, i) => ({ lines, i }));
  let pool = all.filter((v) => !C.used.has(v.i));
  if (!pool.length) pool = all;
  const heard = heardFor(seg);
  let pick = null;
  if (heard && heard.vowels.length) {
    let best = 0;
    let cands = [];
    for (const v of pool) {
      const sc = Rhyme.openerScore(heard.vowels, Rhyme.vowels(v.lines[0].split(' ')[0]));
      if (sc > best) { best = sc; cands = [v]; } else if (sc === best && sc > 0) cands.push(v);
    }
    if (cands.length) pick = cands[Math.floor(Math.random() * cands.length)];
  }
  if (!pick) pick = pool[Math.floor(Math.random() * pool.length)];
  C.used.add(pick.i);
  C.verses[seg.turn] = { lines: pick.lines, idx: pick.i, heard, matched: !!(heard && heard.vowels.length) };
  return C.verses[seg.turn];
}

function cpuTick() {
  const sch = S.schedule;
  if (!sch) return;
  const h = hostNow();
  const seg = segAtHost(h);
  const cpuRap = !!seg && seg.kind === 'rap' && seg.player === 'guest';
  // CPU が歌う間はビートを少し下げて声を聞きやすく。番が終わったら声を止める
  if (cpuRap !== C.duck) {
    C.duck = cpuRap;
    if (ctx && A.beatBus) A.beatBus.gain.setTargetAtTime(cpuRap && TTS.ok ? 0.5 : 0.9, ctx.currentTime, 0.05);
    if (!cpuRap && TTS.ok) { try { speechSynthesis.cancel(); } catch (e) {} }
  }
  // CPU の番の少し前に歌詞を決める（相手の最後の言葉を聞き取る時間をとる）
  const soon = segAtHost(h + 500);
  if (soon && soon.kind === 'rap' && soon.player === 'guest') ensureVerse(soon);
  // 小節の頭で1行読み上げる（声が出るまでの遅れの分だけ早めに頼む）
  const bar = Math.floor((h + Math.min(400, TTS.lat) - sch.startAt) / BAR_MS);
  if (bar >= 0 && bar < sch.totalBars && bar !== C.spokenBar) {
    const sg = segAtBar(bar);
    if (sg.kind === 'rap' && sg.player === 'guest') {
      C.spokenBar = bar;
      const line = ensureVerse(sg).lines[bar - sg.startBar];
      if (line) speakLine(line);
    }
  }
}

function initTTS() {
  if (!('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') { renderCpuStatus(); return; }
  const load = () => {
    const vs = speechSynthesis.getVoices().filter((v) => /^ja/i.test(v.lang));
    vs.sort((a, b) => (b.localService ? 1 : 0) - (a.localService ? 1 : 0));
    TTS.voices = vs;
    TTS.ok = vs.length > 0;
    renderCpuStatus();
  };
  load();
  speechSynthesis.addEventListener('voiceschanged', load);
}

function pickVoice() {
  for (const n of C.cpu.voices || []) {
    const v = TTS.voices.find((x) => x.name.startsWith(n));
    if (v) return v;
  }
  return TTS.voices[C.idx % TTS.voices.length];
}

// 1行を1小節（2.67秒）に収まる速さで読む
function speakLine(line) {
  if (!TTS.ok) return;
  const text = line.replace(/\s+/g, '');
  const m = Rhyme.morae(text);
  const target = (BAR_MS * 0.85) / 1000;
  const rate = Math.max(0.8, Math.min(2.4, ((TTS_BASE + TTS_PER_MORA * m) * TTS_SAFETY) / target));
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'ja-JP';
  u.voice = pickVoice();
  u.rate = rate;
  u.pitch = C.cpu.pitch;
  u.volume = 1;
  const asked = localNow();
  u.onstart = () => {
    const lat = localNow() - asked;
    if (lat >= 0 && lat < 800) TTS.lat = TTS.lat * 0.7 + lat * 0.3;
  };
  // 前の行の終わりの無音が残っていたら止めてから次の行へ
  if (speechSynthesis.speaking || speechSynthesis.pending) speechSynthesis.cancel();
  TTS.cur = u;
  S.lastTts = { line, rate: +rate.toFixed(2) };
  speechSynthesis.speak(u);
}

function renderCpu(seg, barInSeg, rel) {
  const box = $('lyricBox');
  const on = seg.kind === 'rap' && seg.player === 'guest';
  box.hidden = !on;
  document.body.classList.toggle('has-lyric', on);
  if (on) {
    const v = ensureVerse(seg);
    const el = $('lyric');
    const line = v.lines[barInSeg] || '';
    if (el.textContent !== line) {
      el.textContent = line;
      el.classList.remove('pop');
      void el.offsetWidth;
      el.classList.add('pop');
      $('lyricNext').textContent = barInSeg + 1 < seg.bars ? v.lines[barInSeg + 1] || '' : '';
    }
    // 拍が進むと、行の色が左から埋まっていく
    el.style.setProperty('--p', (((rel % BAR_MS) / BAR_MS) * 100).toFixed(1) + '%');
  }
  renderHeard(seg, on);
}

// ===================== 聞き取り（音声認識） =====================
// あなたの番のあいだ聞き取りを続け、CPU の番の少し前に「最後に聞こえた言葉」を使う。
// 使えない・聞き取れないときは、ふつうに歌詞を選んで試合はそのまま進む。
const L = { rec: null, log: [], live: '', dead: false, err: '' };
const getSR = () => window.SpeechRecognition || window.webkitSpeechRecognition || null;

function renderListenStatus() {
  const s = $('srStatus');
  const row = $('listenRow');
  if (!getSR()) {
    s.textContent = 'このブラウザでは使えません（CPUはふつうに歌詞を選びます）';
    s.className = 'ng-text';
    row.hidden = true;
    return;
  }
  row.hidden = false;
  s.textContent = L.dead
    ? '前回はマイクが使えませんでした（' + L.err + '）。許可すればまた使えます'
    : '使えます。バトル開始のときにマイクの許可を聞かれます';
  s.className = L.dead ? 'ng-text' : 'ok-text';
}

function listenStart() {
  Object.assign(L, { log: [], live: '', dead: false, err: '' });
  if (!getSR() || !$('listenChk').checked) return;
  let r;
  try { r = new (getSR())(); } catch (e) { L.dead = true; L.err = 'start'; return; }
  r.lang = 'ja-JP';
  r.continuous = true;
  r.interimResults = true;
  r.maxAlternatives = 1;
  r.onresult = (e) => {
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const text = ((e.results[i][0] && e.results[i][0].transcript) || '').trim();
      if (!text) continue;
      L.log.push({ t: hostNow(), text, final: e.results[i].isFinal });
      L.live = text;
    }
    if (L.log.length > 200) L.log.splice(0, L.log.length - 200);
  };
  r.onerror = (e) => {
    L.err = e.error || 'error';
    if (['not-allowed', 'service-not-allowed', 'audio-capture'].includes(e.error)) L.dead = true;
  };
  // 黙っていると勝手に止まるので、バトル中はつけ直す
  r.onend = () => {
    if (L.rec !== r) return;
    if (L.dead || S.phase !== 'battle' || S.mode !== 'cpu') { L.rec = null; return; }
    setTimeout(() => {
      if (L.rec !== r) return;
      try { r.start(); } catch (e) { L.rec = null; }
    }, 250);
  };
  L.rec = r;
  try { r.start(); } catch (e) { L.dead = true; L.err = 'start'; L.rec = null; }
}

function listenStop() {
  const r = L.rec;
  L.rec = null;
  if (r) { try { r.abort(); } catch (e) {} }
}

// CPU の番の直前の「あなたの番」で、最後に聞き取れた言葉
function heardFor(seg) {
  const mine = S.schedule.segs.find((x) => x.kind === 'rap' && x.player === 'host' && x.turn === seg.turn - 1);
  if (!mine) return null;                                   // CPU が先攻の1本目は返す相手がいない
  const from = S.schedule.startAt + mine.startBar * BAR_MS;
  const hits = L.log.filter((x) => x.t >= from);
  if (!hits.length) return null;
  const text = hits[hits.length - 1].text;
  return { text, vowels: Rhyme.lastWordVowels(text) };
}

const tailOf = (text) => {
  const parts = String(text).trim().split(/\s+/);
  const t = parts[parts.length - 1] || '';
  return t.length > 14 ? '…' + t.slice(-14) : t;
};

function renderHeard(seg, cpuOn) {
  const el = $('heard');
  let msg = '';
  const listening = !!getSR() && $('listenChk').checked;
  if (seg.kind === 'rap' && seg.player === 'host' && listening) {
    msg = L.dead ? '🎤 聞き取りが使えないので、CPUはふつうに返します'
      : '🎤 ' + (L.live ? '聞こえた：' + tailOf(L.live) : '聞いてるよ…');
  } else if (cpuOn) {
    const v = C.verses[seg.turn];
    if (v && v.heard && v.heard.vowels.length) {
      msg = '🎤 「' + tailOf(v.heard.text) + '」（' + v.heard.vowels.map((x) => ({ a: 'あ', i: 'い', u: 'う', e: 'え', o: 'お', n: 'ん' })[x] || x).join('・') + '）に韻で返す！';
    } else if (v && seg.turn > 0 && listening) {
      msg = '🎤 聞き取れなかったので、いつもの歌詞で返す';
    }
  }
  el.hidden = !msg;
  if (el.textContent !== msg) el.textContent = msg;
}

// ===================== 切断の表示 =====================
function setLostMsg(html) { $('lostMsg').innerHTML = html; }

function showLost(why) {
  $('lostOverlay').hidden = false;
  $('reconnectBtn').disabled = false;
  if (why === 'version') {
    setLostMsg('相手とページの版が違います。<br>両方のページを再読み込みしてから、部屋を作り直してください。');
    $('reconnectBtn').hidden = true;
    return;
  }
  $('reconnectBtn').hidden = false;
  const going = S.phase === 'battle' ? '<br>バトルは止まらずに進んでいます。' : '';
  if (S.role === 'guest') {
    setLostMsg('相手とのつながりが切れました。' + going + '<br>「再接続」を押すと、同じ部屋（合言葉 <b>' + S.code + '</b>）につなぎ直します。');
  } else {
    setLostMsg('相手とのつながりが切れました。' + going + '<br>相手の画面で「再接続」を押してもらってください。<br>（合言葉 <b>' + S.code + '</b> のまま待っています）');
  }
}
function hideLost() { $('lostOverlay').hidden = true; }

async function reconnect() {
  $('reconnectBtn').disabled = true;
  setLostMsg('つなぎ直しています…');
  try {
    if (!S.peer || S.peer.destroyed) {
      S.peer = await makePeer(S.role === 'host' ? ID_PREFIX + S.code : null);
      setupPeer(S.peer);
    } else if (S.peer.disconnected) {
      await new Promise((resolve, reject) => {
        const p = S.peer;
        const t = setTimeout(() => reject({ type: 'timeout' }), 8000);
        p.once('open', () => { clearTimeout(t); resolve(); });
        try { p.reconnect(); } catch (e) { clearTimeout(t); reject(e); }
      });
    }
  } catch (e) {
    console.warn(e);
    setLostMsg('サーバーにつながりません（' + ((e && e.type) || 'エラー') + '）。<br>インターネットを確かめて、もう一度押してね。');
    $('reconnectBtn').disabled = false;
    return;
  }
  if (S.role === 'guest') {
    connectToHost();
  } else {
    setLostMsg('サーバーにはつながっています。<br>相手の画面で「再接続」を押してもらってください。（合言葉 <b>' + S.code + '</b>）');
    $('reconnectBtn').disabled = false;
  }
}

// ===================== 最初の画面に戻る =====================
function leaveAll() {
  cpuStop();
  send({ t: 'bye' });
  closeCall();
  const p = S.peer;
  S.connected = false;
  S.conn = null;
  S.peer = null;
  setTimeout(() => { try { p && p.destroy(); } catch (e) {} }, 200);
  clearTimeout(S.connectTimer);
  Object.assign(S, {
    role: null, code: null, everConnected: false, samples: [], synced: false, offset: 0,
    other: { name: '' }, ready: { host: false, guest: false }, schedule: null, phase: 'title', modeChangedNote: '',
    otherClientId: null,
  });
  S.mode = null;
  document.body.classList.remove('mode-cpu', 'mode-remote', 'mode-same');
  hideLost();
  $('roomChoose').hidden = false;
  $('roomWaiting').hidden = true;
  $('createBtn').disabled = false;
  $('joinBtn').disabled = false;
  setRoomMsg('');
  show('title');
}

// ===================== 時を刻む（裏のタブでも止まりにくい Worker タイマー） =====================
function tick() {
  const now = localNow();
  // ゲストは ping でホストの時計とのずれを測り続ける（生きている合図も兼ねる）
  if (S.connected && S.role === 'guest') {
    const gap = S.syncBurst > 0 ? 70 : 1000;
    if (now - S.lastPing >= gap) {
      S.lastPing = now;
      if (S.syncBurst > 0) S.syncBurst--;
      send({ t: 'ping', t0: now, rtt: S.rtt });
    }
  }
  // ホストは、ゲストからの ping が止まっていないか見る / ゲストは pong を見る
  if (S.connected && now - S.lastRecv > LOST_MS) onConnLost('timeout');
  if (S.phase === 'battle') {
    scheduleAudio();
    tickBattleExtra();
    if (hostNow() >= S.schedule.startAt + S.schedule.totalBars * BAR_MS + 800) endBattle();
  }
}
let ticker = null;
try {
  const src = 'let id=null;onmessage=(e)=>{clearInterval(id);if(e.data>0)id=setInterval(()=>postMessage(0),e.data);};';
  ticker = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })));
  ticker.onmessage = tick;
  ticker.postMessage(25);
} catch (e) {
  setInterval(tick, 25);
}

// ===================== ボタン =====================
const nameInput = $('nameInput');
nameInput.value = localStorage.getItem('rapstar-name') || NAMES[Math.floor(Math.random() * NAMES.length)];
function readName() {
  S.name = nameInput.value.trim() || 'MC ななし';
  try { localStorage.setItem('rapstar-name', S.name); } catch (e) {}
}

document.querySelectorAll('.mode-card').forEach((b) => {
  b.addEventListener('click', () => {
    ensureAudio();
    readName();
    setMode(b.dataset.mode, false);
    S.phase = 'room';
    show('room');
    setTimeout(() => $('codeInput').focus(), 50);
  });
});
$('createBtn').addEventListener('click', createRoom);
$('joinBtn').addEventListener('click', joinRoom);
$('codeInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') joinRoom(); });
$('codeInput').addEventListener('input', (e) => {
  e.target.value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
});
$('readyBtn').addEventListener('click', async () => {
  // 離れた場所では、準備OKのときにマイクがまだならお願いする（だめでもビートだけで続ける）
  if (S.mode === 'remote' && !A.micStream && !S.ready[me()]) await requestMic();
  toggleReady();
});
document.querySelectorAll('#micBtn, .mic-btn2').forEach((b) => b.addEventListener('click', requestMic));
setMicStatus('まだ許可されていません', '');
$('againBtn').addEventListener('click', () => {
  if (S.mode === 'cpu') { goCpuSetup(); return; }
  goLobby();
  sendState();
});
$('friendBtn').addEventListener('click', () => {
  ensureAudio();
  readName();
  S.phase = 'friend';
  show('friend');
});
$('soloBtn').addEventListener('click', () => {
  ensureAudio();
  readName();
  goCpuSetup();
});
$('cpuStartBtn').addEventListener('click', startCpuBattle);
document.querySelectorAll('#firstToggle button').forEach((b) => b.addEventListener('click', () => {
  C.first = b.dataset.first;
  document.querySelectorAll('#firstToggle button').forEach((x) => x.classList.toggle('on', x === b));
}));
buildCpuCards();
initTTS();
$('reconnectBtn').addEventListener('click', reconnect);
document.querySelectorAll('.back-btn').forEach((b) => b.addEventListener('click', leaveAll));
window.addEventListener('pagehide', () => send({ t: 'bye' }));

// 調べもの用（ブラウザのコンソールから見られる）
window.rapDebug = { S, A, C, TTS, L, get ctx() { return ctx; } };

})();
