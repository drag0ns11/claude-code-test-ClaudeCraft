import { describe, it, expect } from 'vitest';
import { World } from '../src/world/world.js';
import { buildChunkGeometry } from '../src/render/mesher.js';

// 全空世界（绕过地形）：直接操作 chunk 数据
function emptyWorld() {
  const w = new World(1);
  const c = w.getChunk(0, 0);
  c.data.fill(0);
  return w;
}

function faceCount(buffers) {
  return buffers.indices.length / 6;
}

describe('mesher', () => {
  it('empty chunk produces no faces', () => {
    const w = emptyWorld();
    const g = buildChunkGeometry(w, 0, 0);
    expect(faceCount(g.opaque)).toBe(0);
    expect(faceCount(g.glass)).toBe(0);
  });

  it('single isolated block produces 6 faces with shading colors', () => {
    const w = emptyWorld();
    w.getChunk(0, 0).set(8, 30, 8, 3); // 石头，远离边界避免相邻 chunk 地形干扰
    const g = buildChunkGeometry(w, 0, 0);
    expect(faceCount(g.opaque)).toBe(6);
    expect(g.opaque.positions.length).toBe(6 * 4 * 3);
    const shades = new Set();
    for (let f = 0; f < 6; f++) shades.add(g.opaque.colors[f * 12]);
    expect(shades).toEqual(new Set([1.0, 0.5, 0.7, 0.8]));
  });

  it('buried block produces no faces', () => {
    const w = emptyWorld();
    const c = w.getChunk(0, 0);
    for (let x = 7; x <= 9; x++)
      for (let y = 29; y <= 31; y++)
        for (let z = 7; z <= 9; z++) c.set(x, y, z, 3);
    const g = buildChunkGeometry(w, 0, 0);
    // 3×3×3 只有外壳面：每方向 9 面 × 6 方向
    expect(faceCount(g.opaque)).toBe(54);
  });

  it('glass adjacent to glass culls shared face, opaque next to glass keeps it', () => {
    const w = emptyWorld();
    const c = w.getChunk(0, 0);
    c.set(4, 30, 4, 9);
    c.set(5, 30, 4, 9);  // 玻璃-玻璃：共享面剔除 → 6+6-2=10
    c.set(4, 30, 5, 3);  // 石头贴玻璃：两者都保留面 → +6
    const g = buildChunkGeometry(w, 0, 0);
    expect(faceCount(g.glass)).toBe(10);
    expect(faceCount(g.opaque)).toBe(6);
  });
});
