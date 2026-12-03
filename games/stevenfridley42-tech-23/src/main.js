import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildArena, TOP } from './arena.js';
import { Game } from './game.js';
import { sfx } from './audio.js';

const canvas = document.getElementById('view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
renderer.setSize(innerWidth, innerHeight, false);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x070504);
scene.fog = new THREE.FogExp2(0x0b0806, 0.04);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.22;

const camera = new THREE.PerspectiveCamera(28, innerWidth / innerHeight, 0.1, 150);
camera.position.set(0, 3, -10);

// ── カメラ演出 (テレビ中継風) ──
export class Director {
  constructor(cam) { this.cam = cam; this.mode = 'orbit'; this.a = null; this.b = null; this.shake = 0; this.t = 0; this.pos = cam.position.clone(); this.look = new THREE.Vector3(0, 1.4, 0); this.fov = 28; this.kick = 0; }
  update(dt) {
    this.t += dt;
    const mid = new THREE.Vector3(0, TOP + 1, 0);
    if (this.a && this.b) mid.copy(this.a.position).add(this.b.position).multiplyScalar(0.5).add(new THREE.Vector3(0, 1, 0));
    else if (this.a) mid.copy(this.a.position).add(new THREE.Vector3(0, 1, 0));
    let tp, tl, fov;
    switch (this.mode) {
      case 'orbit': {
        const ang = this.t * 0.1 + 0.4;
        tp = mid.clone().add(new THREE.Vector3(Math.sin(ang) * 6.2, 0.9, Math.cos(ang) * 6.2));
        tl = mid.clone().add(new THREE.Vector3(0, -0.15, 0)); fov = 30; break;
      }
      case 'close':
        tp = mid.clone().add(new THREE.Vector3(-1.0, 0.0, 3.9)); tl = mid.clone().add(new THREE.Vector3(0, -0.4, 0)); fov = 30; break;
      case 'portrait':
        tp = mid.clone().add(new THREE.Vector3(0.4, 0.25, -3.2)); tl = mid.clone().add(new THREE.Vector3(0, 0.05, 0)); fov = 30; break;
      default:
        tp = new THREE.Vector3(mid.x * 0.6, 2.6, 8.6 + mid.z * 0.3); tl = new THREE.Vector3(mid.x, mid.y - 0.35, mid.z); fov = 28;
    }
    const k = 1 - Math.exp(-3.2 * dt);
    this.pos.lerp(tp, k); this.look.lerp(tl, Math.min(1, k * 1.5));
    this.fov += (fov - this.fov) * k;
    const sh = this.shake > 0 ? new THREE.Vector3((Math.random() - 0.5), (Math.random() - 0.5), (Math.random() - 0.5)).multiplyScalar(this.shake * 0.05) : new THREE.Vector3();
    this.shake = Math.max(0, this.shake - dt * 2.5);
    this.cam.position.copy(this.pos).add(sh);
    this.cam.lookAt(this.look.clone().add(sh.multiplyScalar(0.5)));
    this.kick = Math.max(0, this.kick - dt * 4);
    this.cam.fov = this.fov - this.kick * 2.2; this.cam.updateProjectionMatrix();
  }
  snap() { this.update(10); }
}

// ── ポストエフェクト ──
const target = new THREE.WebGLRenderTarget(innerWidth, innerHeight, { type: THREE.HalfFloatType, samples: 4 });
const composer = new EffectComposer(renderer, target);
composer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
composer.addPass(new RenderPass(scene, camera));
const gtao = new GTAOPass(scene, camera, innerWidth, innerHeight);
gtao.updateGtaoMaterial({ radius: 0.35, distanceExponent: 1.5, thickness: 1.2, scale: 1.1, samples: 12 });
gtao.blendIntensity = 0.85;
composer.addPass(gtao);
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.22, 0.55, 0.92);
composer.addPass(bloom);
const grade = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, time: { value: 0 }, vig: { value: 0.42 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform float time; uniform float vig; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
    void main(){
      vec4 c = texture2D(tDiffuse, vUv);
      // 暖色寄りのグレーディング
      c.rgb *= vec3(1.04, 1.0, 0.94);
      float l = dot(c.rgb, vec3(0.299,0.587,0.114));
      c.rgb = mix(vec3(l), c.rgb, 0.96);
      vec2 d = vUv - 0.5; d.x *= 1.25;
      c.rgb *= 1.0 - vig * smoothstep(0.25, 0.85, length(d));
      c.rgb += (h(vUv * 1000.0 + time) - 0.5) * 0.018;
      gl_FragColor = c;
    }`,
});
composer.addPass(grade);
composer.addPass(new OutputPass());

function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  composer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
}
addEventListener('resize', resize);

buildArena(scene);
const director = new Director(camera);
const game = new Game({ scene, director, renderer });
window.__sumo = { game, scene, camera, director, renderer, gtao, bloom, render: () => { game.update(0.016); composer.render(0.016); } };

const clock = new THREE.Clock();
function loop() {
  const dt = Math.min(clock.getDelta(), 0.05);
  game.update(dt);
  director.update(dt);
  sfx.update(dt);
  grade.uniforms.time.value = (grade.uniforms.time.value + dt) % 100;
  composer.render(dt);
  requestAnimationFrame(loop);
}
director.snap();
requestAnimationFrame(loop);
setTimeout(() => document.getElementById('loading').classList.add('done'), 300);
