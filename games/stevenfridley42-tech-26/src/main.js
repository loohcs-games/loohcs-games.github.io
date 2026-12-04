// タコ、海に生きる — 起動とメインループ
import { THREE, V3, renderer, scene, camera, U, P, S } from './core.js';
import { dens, updateChunks, updateEnvironment, updateTreasures, worldTreasures, chests, wrecks } from './world.js';
import { resetProgress, updateQuests, discover, gainSP, learn } from './progress.js';
import { updateCreatures, resetCreatures, populate, prey, sharks, eels, groupers, spawnPrey, seenCreatures, spawnShark } from './creatures.js';
import { updateOctopus, resetPlayer, tryGrab, doInk, forceEat, grabState, currentTarget, ARMS, armGroup, _debug } from './octopus.js';
import { updateHUD, setPaused, showBest, hooks, edgeTurn } from './ui.js';

let popTimer = 0, dexTimer = 0;
const _v = new V3(), _f = new V3();
// 図鑑：前方に見えている生き物を登録する
function scanDex() {
  camera.getWorldDirection(_f);
  seenCreatures((id, pos, range) => {
    if (P.dex[id] || !id) return;
    _v.subVectors(pos, camera.position);
    const d = _v.length();
    if (d < range && _v.dot(_f) > d * 0.55) discover(id);
  });
}
function resetGame() {
  resetCreatures();
  resetPlayer(dens[0]);
  for (const w of worldTreasures) w.caught = false;
  for (const c of chests) { c.opened = false; c.caught = false; c.lid.rotation.x = 0; c.gold.visible = false; }
  resetProgress();
  S.tutorial = null;
  document.getElementById('tut').style.display = 'none';
  updateChunks(true);
  populate(true);
  setPaused(false);
}
hooks.reset = resetGame;

function tick(dt) {
  updateChunks();
  edgeTurn(dt);
  updateOctopus(dt);
  updateEnvironment(dt);
  updateCreatures(dt);
  updateTreasures(dt);
  updateQuests(dt);
  dexTimer -= dt;
  if (dexTimer < 0) { dexTimer = 0.4; if (!(S.tutorial && !S.tutorial.done) || P.eaten > 0) scanDex(); }
  popTimer -= dt;
  if (popTimer < 0) { popTimer = 2; populate(false); }
  updateHUD(dt);
}

const clock = new THREE.Clock();
function frame() {
  requestAnimationFrame(frame);
  const dt = Math.min(clock.getDelta(), 0.05);
  U.uTime.value += dt;
  if (S.running && !S.paused) tick(dt);
  else if (!S.running) {
    // タイトル画面：ゆっくり見回す
    P.yaw += dt * 0.06;
    const h = P.hunger, t = P.time;
    updateOctopus(dt);
    P.hunger = h; P.time = t;
    updateEnvironment(dt);
    updateTreasures(dt);
  }
  renderer.render(scene, camera);
}
resetGame();
showBest();
frame();

// テスト用
window.__tako = {
  ARMS, armGroup, P, S, prey, sharks, eels, groupers, dens, spawnPrey, spawnShark, worldTreasures, chests, wrecks, gainSP, learn, _debug, tryGrab, doInk, forceEat, grabState, currentTarget,
  step: (n, dt = 1 / 60) => { for (let i = 0; i < n; i++) { U.uTime.value += dt; tick(dt); } },
  render: () => renderer.render(scene, camera),
  info: () => ({ calls: renderer.info.render.calls, tris: renderer.info.render.triangles, geos: renderer.info.memory.geometries }),
};
