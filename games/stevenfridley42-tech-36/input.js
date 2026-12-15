// 入力：キーボード・マウス・タッチをまとめて { mx, mz, lookX, lookY, run, jump, ... } にする
export function createInput(canvas, opts) {
  const keys = new Set();
  const st = { mx: 0, mz: 0, lookDX: 0, lookDY: 0, run: false, jumpHeld: false, touch: false, runToggle: false };
  const pressed = new Set();   // このフレームに押されたキー（1回だけの操作）
  const isTyping = () => ['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement?.tagName);

  addEventListener('keydown', (e) => {
    if (isTyping()) return;
    if (!keys.has(e.code)) pressed.add(e.code);
    keys.add(e.code);
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code)) e.preventDefault();
  });
  addEventListener('keyup', (e) => keys.delete(e.code));
  addEventListener('blur', () => keys.clear());

  // マウス：クリックでポインタロック、ロックしていない時はドラッグで視点
  let drag = false, lx = 0, ly = 0;
  canvas.addEventListener('mousedown', (e) => {
    if (st.touch) return;
    if (opts.canLock() && document.pointerLockElement !== canvas) canvas.requestPointerLock?.();
    drag = true; lx = e.clientX; ly = e.clientY;
  });
  addEventListener('mouseup', () => { drag = false; });
  addEventListener('mousemove', (e) => {
    if (document.pointerLockElement === canvas) { st.lookDX += e.movementX; st.lookDY += e.movementY; }
    else if (drag && !st.touch) { st.lookDX += e.clientX - lx; st.lookDY += e.clientY - ly; lx = e.clientX; ly = e.clientY; }
  });
  // トラックパッドの2本指スクロールでも視点を回せる
  canvas.addEventListener('wheel', (e) => { st.lookDX += e.deltaX * 0.6; st.lookDY += e.deltaY * 0.3; e.preventDefault(); }, { passive: false });

  // タッチ：左スティック＋右半分ドラッグで視点
  const stick = document.getElementById('stick'), knob = stick.querySelector('i');
  let stickId = null, sx = 0, sy = 0, lookId = null, tlx = 0, tly = 0;
  stick.addEventListener('pointerdown', (e) => {
    st.touch = true; stickId = e.pointerId; const r = stick.getBoundingClientRect();
    sx = r.left + r.width / 2; sy = r.top + r.height / 2; try { stick.setPointerCapture(e.pointerId); } catch {} moveStick(e);
  });
  const moveStick = (e) => {
    if (e.pointerId !== stickId) return;
    let dx = (e.clientX - sx) / 55, dy = (e.clientY - sy) / 55;
    const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; }
    st.mx = dx; st.mz = -dy;
    knob.style.transform = `translate(${dx * 40}px, ${dy * 40}px)`;
    // スティックを大きく倒したら自動でダッシュ
    st.stickRun = l > 0.95;
  };
  stick.addEventListener('pointermove', moveStick);
  const endStick = (e) => { if (e.pointerId !== stickId) return; stickId = null; st.mx = st.mz = 0; st.stickRun = false; knob.style.transform = ''; };
  stick.addEventListener('pointerup', endStick); stick.addEventListener('pointercancel', endStick);

  canvas.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'touch') return;
    st.touch = true; lookId = e.pointerId; tlx = e.clientX; tly = e.clientY;
  });
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerId !== lookId) return;
    st.lookDX += (e.clientX - tlx) * 1.6; st.lookDY += (e.clientY - tly) * 1.6; tlx = e.clientX; tly = e.clientY;
  });
  const endLook = (e) => { if (e.pointerId === lookId) lookId = null; };
  canvas.addEventListener('pointerup', endLook); canvas.addEventListener('pointercancel', endLook);

  const hold = (id, on, off) => {
    const el = document.getElementById(id);
    el.addEventListener('pointerdown', (e) => { e.preventDefault(); st.touch = true; on(el); });
    el.addEventListener('pointerup', () => off && off(el));
    el.addEventListener('pointercancel', () => off && off(el));
    el.addEventListener('pointerleave', () => off && off(el));
  };
  hold('t-run', (el) => { st.runToggle = !st.runToggle; el.classList.toggle('on', st.runToggle); });
  hold('t-jump', () => { st.jumpHeld = true; pressed.add('Space'); }, () => { st.jumpHeld = false; });
  hold('t-act', () => pressed.add('KeyE'));
  hold('t-catch', () => pressed.add('KeyF'));

  return {
    st,
    poll() {
      if (stickId === null) {
        // WASD でも矢印キーでも移動できる（カメラは走る向きに自動でついてくる）
        st.mx = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
        st.mz = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0);
      }
      // Q / Z でカメラを左右に回す（マウスを使わない人向け）
      if (keys.has('KeyQ')) st.lookDX -= 7; if (keys.has('KeyZ')) st.lookDX += 7;
      st.run = keys.has('ShiftLeft') || keys.has('ShiftRight') || st.runToggle || !!st.stickRun;
      st.jump = keys.has('Space') || st.jumpHeld;
    },
    take(code) { if (pressed.has(code)) { pressed.delete(code); return true; } return false; },
    endFrame() { pressed.clear(); st.lookDX = 0; st.lookDY = 0; },
    pressed,
  };
}
