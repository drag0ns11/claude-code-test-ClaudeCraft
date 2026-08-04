import * as THREE from 'three';
import { setupSky } from './render/sky.js';
import { World } from './world/world.js';
import { ChunkMeshes } from './render/chunkMeshes.js';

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

let t = 0;
renderer.setAnimationLoop(() => {
  t += 0.0016;
  const cx = Math.cos(t) * 60;
  const cz = Math.sin(t) * 60;
  camera.position.set(cx, 55, cz);
  camera.lookAt(0, 24, 0);
  chunkMeshes.ensureAround(camera.position.x, camera.position.z, 6);
  chunkMeshes.processQueue(6);
  chunkMeshes.rebuildDirty();
  renderer.render(scene, camera);
});
