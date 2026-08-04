import * as THREE from 'three';
import { buildChunkGeometry } from './mesher.js';
import { createAtlas } from './textures.js';

function toGeometry(b) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(b.positions, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(b.normals, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(b.uvs, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(b.colors, 3));
  g.setIndex(b.indices);
  return g;
}

export class ChunkMeshes {
  constructor(scene, world) {
    this.scene = scene;
    this.world = world;
    this.meshes = new Map();   // key -> { opaque: Mesh, glass: Mesh }
    this.queue = [];           // 待构建的 "cx,cz"
    this.queued = new Set();
    const { texture } = createAtlas();
    this.opaqueMat = new THREE.MeshBasicMaterial({ map: texture, vertexColors: true });
    this.glassMat = new THREE.MeshBasicMaterial({
      map: texture, vertexColors: true, transparent: true, depthWrite: false,
    });
  }

  ensureAround(px, pz, radius = 6) {
    const ccx = Math.floor(px / 16);
    const ccz = Math.floor(pz / 16);
    for (let dz = -radius; dz <= radius; dz++) {
      for (let dx = -radius; dx <= radius; dx++) {
        if (dx * dx + dz * dz > radius * radius) continue;
        const k = this.world.key(ccx + dx, ccz + dz);
        if (!this.meshes.has(k) && !this.queued.has(k)) {
          this.queue.push(k);
          this.queued.add(k);
        }
      }
    }
  }

  buildChunk(k) {
    const [cx, cz] = k.split(',').map(Number);
    this.world.getChunk(cx, cz); // 确保数据已生成
    const { opaque, glass } = buildChunkGeometry(this.world, cx, cz);
    this.disposeMesh(k);
    const entry = { opaque: null, glass: null };
    if (opaque.indices.length) {
      entry.opaque = new THREE.Mesh(toGeometry(opaque), this.opaqueMat);
      this.scene.add(entry.opaque);
    }
    if (glass.indices.length) {
      entry.glass = new THREE.Mesh(toGeometry(glass), this.glassMat);
      this.scene.add(entry.glass);
    }
    this.meshes.set(k, entry);
    this.world.dirty.delete(k); // 刚建好的 chunk 不应再出现在 dirty 里
  }

  disposeMesh(k) {
    const old = this.meshes.get(k);
    if (old) {
      for (const m of [old.opaque, old.glass]) {
        if (m) { this.scene.remove(m); m.geometry.dispose(); }
      }
    }
  }

  processQueue(budgetMs = 6) {
    const start = performance.now();
    while (this.queue.length && performance.now() - start < budgetMs) {
      const k = this.queue.shift();
      this.queued.delete(k);
      this.buildChunk(k);
    }
  }

  rebuildDirty() {
    for (const k of this.world.dirty) {
      if (this.meshes.has(k)) this.buildChunk(k);
    }
    this.world.dirty.clear();
  }
}
