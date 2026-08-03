import * as THREE from 'three';

export const SKY_COLOR = 0x87ceeb;
export const FOG_NEAR = 40;
export const FOG_FAR = 90;

export function setupSky(scene) {
  scene.background = new THREE.Color(SKY_COLOR);
  scene.fog = new THREE.Fog(SKY_COLOR, FOG_NEAR, FOG_FAR);
}
