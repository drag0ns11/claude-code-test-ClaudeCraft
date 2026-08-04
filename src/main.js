import * as THREE from 'three';
import { setupSky } from './render/sky.js';
import { World } from './world/world.js';
import { ChunkMeshes } from './render/chunkMeshes.js';
import { Player } from './player/player.js';
import { setupControls } from './player/controls.js';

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
const world = new World(1337);
const chunkMeshes = new ChunkMeshes(scene, world);

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

const player = new Player(world);
player.pos.y = 40; // 出生高度，重力自然落地
const canvas = document.getElementById('game');
const { input } = setupControls(canvas, player, () => {}); // onAction 在 Task 9 接入

const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05);
  player.update(dt, input);
  const eye = player.eyePos();
  camera.position.set(eye.x, eye.y, eye.z);
  camera.rotation.order = 'YXZ';
  camera.rotation.set(player.pitch, player.yaw, 0);
  chunkMeshes.ensureAround(player.pos.x, player.pos.z, 6);
  chunkMeshes.processQueue(6);
  chunkMeshes.rebuildDirty();
  renderer.render(scene, camera);
});
