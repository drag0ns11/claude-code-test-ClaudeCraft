import * as THREE from 'three';
import { setupSky } from './render/sky.js';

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

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 200);
camera.position.set(8, 40, 30);
camera.lookAt(8, 24, 8);

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

renderer.setAnimationLoop(() => renderer.render(scene, camera));
