import * as THREE from 'three';
import { setupSky } from './render/sky.js';
import { World } from './world/world.js';
import { ChunkMeshes } from './render/chunkMeshes.js';
import { Player } from './player/player.js';
import { setupControls } from './player/controls.js';
import { Builder } from './interaction/builder.js';
import { Hotbar } from './ui/hotbar.js';
import { Hud } from './ui/hud.js';
import { createAtlas } from './render/textures.js';
import { saveWorld, loadWorld, clearSave } from './world/storage.js';

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('game') });
} catch (e) {
  document.getElementById('error').style.display = 'flex';
  throw e;
}
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

const scene = new THREE.Scene();
setupSky(scene);

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 300);
const save = loadWorld();
const world = new World(save ? save.seed : (Math.random() * 1e9) | 0);
if (save) world.overrides = save.overrides;
const chunkMeshes = new ChunkMeshes(scene, world);

// 自动保存（防抖）
let saveTimer = null;
function scheduleSave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => saveWorld(world), 1000);
}
// 包一层 setBlock 以触发保存：直接轮询 dirty 太绕，monkey-patch 最简单
const origSet = world.setBlock.bind(world);
world.setBlock = (...args) => { origSet(...args); scheduleSave(); };
window.addEventListener('beforeunload', () => saveWorld(world));

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

const player = new Player(world);
player.pos.y = 40; // 出生高度，重力自然落地
const canvas = document.getElementById('game');
const builder = new Builder(world, player);
// 注意：chunkMeshes 内部也建了一份图集；这里仅为图标重建一份独立的，开销可忽略
const atlas = createAtlas();
const hotbar = new Hotbar(atlas.canvas);
const hud = new Hud();
// Task 11：重置按钮清理存档后重开新世界
hud.onReset(() => { clearSave(); location.reload(); });
const highlight = new THREE.LineSegments(
  new THREE.EdgesGeometry(new THREE.BoxGeometry(1.002, 1.002, 1.002)),
  new THREE.LineBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.6 })
);
highlight.visible = false;
scene.add(highlight);
const { input } = setupControls(canvas, player, (button) => {
  if (button === 0) builder.dig();
  else builder.place(hotbar.getSelected());
});

const clock = new THREE.Clock();
let fpsFrames = 0;
let fpsTime = 0;
renderer.setAnimationLoop(() => {
  const rawDt = clock.getDelta();
  const dt = Math.min(rawDt, 0.05);
  player.update(dt, input);
  const eye = player.eyePos();
  camera.position.set(eye.x, eye.y, eye.z);
  camera.rotation.order = 'YXZ';
  camera.rotation.set(player.pitch, player.yaw, 0);
  chunkMeshes.ensureAround(player.pos.x, player.pos.z, 6);
  chunkMeshes.processQueue(6);
  chunkMeshes.rebuildDirty();
  const hit = builder.target();
  if (hit) {
    highlight.visible = true;
    highlight.position.set(hit.x + 0.5, hit.y + 0.5, hit.z + 0.5);
  } else {
    highlight.visible = false;
  }
  fpsFrames++;
  fpsTime += rawDt;
  if (fpsTime >= 0.5) {
    hud.setFps(Math.round(fpsFrames / fpsTime));
    fpsFrames = 0;
    fpsTime = 0;
  }
  renderer.render(scene, camera);
});
