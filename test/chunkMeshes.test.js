import { describe, it, expect, vi } from 'vitest';
import { ChunkMeshes } from '../src/render/chunkMeshes.js';
import { World } from '../src/world/world.js';

// 不创建真实 THREE.Scene —— 传入最小桩
function fakeScene() {
  return { added: [], removed: [], add(o) { this.added.push(o); }, remove(o) { this.removed.push(o); } };
}

describe('ChunkMeshes', () => {
  it('ensureAround enqueues missing chunks once', () => {
    const w = new World(1);
    const cm = new ChunkMeshes(fakeScene(), w);
    cm.ensureAround(0, 0, 2);
    const n = cm.queue.length;
    expect(n).toBeGreaterThan(0);
    cm.ensureAround(0, 0, 2);
    expect(cm.queue.length).toBe(n); // 不重复入队
  });

  it('processQueue builds meshes within budget and drains queue', () => {
    const w = new World(1);
    const cm = new ChunkMeshes(fakeScene(), w);
    cm.ensureAround(0, 0, 1);
    cm.processQueue(1000);
    expect(cm.queue.length).toBe(0);
    expect(cm.meshes.size).toBeGreaterThan(0);
  });

  it('rebuildDirty rebuilds modified chunk and clears dirty set', () => {
    const w = new World(1);
    const cm = new ChunkMeshes(fakeScene(), w);
    cm.ensureAround(0, 0, 1);
    cm.processQueue(1000);
    w.setBlock(3, 40, 3, 8); // 在地形之上放一个砖块
    expect(w.dirty.size).toBeGreaterThan(0);
    cm.rebuildDirty();
    expect(w.dirty.size).toBe(0);
  });

  it('freshly built chunks are not left pending in dirty', () => {
    const w = new World(1);
    const cm = new ChunkMeshes(fakeScene(), w);
    cm.ensureAround(0, 0, 1);
    cm.processQueue(1000);
    for (const k of cm.meshes.keys()) expect(w.dirty.has(k)).toBe(false);
  });
});
