import { CHUNK_SIZE, CHUNK_HEIGHT } from './chunk.js';
import { hash2 } from './noise.js';

const BASE = 24;
const AMP = 10;
const SEA_LEVEL = 20; // 低于等于此高度的地表为沙子

export function terrainHeight(noise2D, x, z) {
  const n = noise2D(x / 48, z / 48) + 0.5 * noise2D(x / 16, z / 16);
  const h = Math.round(BASE + n * AMP);
  return Math.max(2, Math.min(CHUNK_HEIGHT - 16, h));
}

export function generateChunk(chunk, noise2D, seed) {
  const x0 = chunk.cx * CHUNK_SIZE;
  const z0 = chunk.cz * CHUNK_SIZE;
  for (let lz = 0; lz < CHUNK_SIZE; lz++) {
    for (let lx = 0; lx < CHUNK_SIZE; lx++) {
      const wx = x0 + lx;
      const wz = z0 + lz;
      const h = terrainHeight(noise2D, wx, wz);
      const sandy = h <= SEA_LEVEL;
      for (let y = 0; y <= h; y++) {
        let id;
        if (y === h) id = sandy ? 4 : 1;
        else if (y >= h - 3) id = sandy ? 4 : 2;
        else id = 3;
        chunk.set(lx, y, lz, id);
      }
    }
  }
  // 树：只在 chunk 内部（2..13）生成，避免跨 chunk 写入
  for (let lz = 2; lz <= 13; lz++) {
    for (let lx = 2; lx <= 13; lx++) {
      const wx = x0 + lx;
      const wz = z0 + lz;
      const h = terrainHeight(noise2D, wx, wz);
      if (h <= SEA_LEVEL) continue;
      if (hash2(seed, wx, wz) > 0.02) continue;
      const trunk = 4 + ((hash2(seed + 1, wx, wz) * 2) | 0);
      for (let i = 1; i <= trunk; i++) chunk.set(lx, h + i, lz, 5);
      for (let dy = trunk - 2; dy <= trunk + 1; dy++) {
        const r = dy >= trunk ? 1 : 2;
        for (let dx = -r; dx <= r; dx++) {
          for (let dz = -r; dz <= r; dz++) {
            if (dx === 0 && dz === 0 && dy <= trunk) continue;
            if (chunk.get(lx + dx, h + dy, lz + dz) === 0) {
              chunk.set(lx + dx, h + dy, lz + dz, 6);
            }
          }
        }
      }
    }
  }
}
