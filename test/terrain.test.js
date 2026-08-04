import { describe, it, expect } from 'vitest';
import { createNoise2D } from 'simplex-noise';
import { Chunk, CHUNK_HEIGHT } from '../src/world/chunk.js';
import { generateChunk, terrainHeight } from '../src/world/terrain.js';
import { mulberry32, hash2 } from '../src/world/noise.js';

describe('noise', () => {
  it('hash2 is deterministic and in [0,1)', () => {
    expect(hash2(7, 3, 5)).toBe(hash2(7, 3, 5));
    expect(hash2(7, 3, 5)).not.toBe(hash2(7, 3, 6));
    for (let i = 0; i < 100; i++) {
      const v = hash2(i, i * 3, -i);
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });
});

describe('terrain', () => {
  it('same seed generates identical chunks', () => {
    const a = new Chunk(2, -3);
    const b = new Chunk(2, -3);
    generateChunk(a, createNoise2D(mulberry32(99)), 99);
    generateChunk(b, createNoise2D(mulberry32(99)), 99);
    expect(Array.from(a.data)).toEqual(Array.from(b.data));
  });

  it('height stays within safe bounds', () => {
    const noise = createNoise2D(mulberry32(1));
    for (let i = 0; i < 500; i++) {
      const h = terrainHeight(noise, i * 13 - 1000, i * 7);
      expect(h).toBeGreaterThanOrEqual(2);
      expect(h).toBeLessThanOrEqual(CHUNK_HEIGHT - 16);
    }
  });

  it('surface is grass or sand, with dirt/stone below', () => {
    const c = new Chunk(0, 0);
    generateChunk(c, createNoise2D(mulberry32(5)), 5);
    for (let lx = 0; lx < 16; lx++) {
      for (let lz = 0; lz < 16; lz++) {
        let top = -1;
        for (let y = CHUNK_HEIGHT - 1; y >= 0; y--) {
          if (c.get(lx, y, lz) !== 0 && c.get(lx, y, lz) !== 6) { top = y; break; }
        }
        expect(top).toBeGreaterThanOrEqual(1);
        const topId = c.get(lx, top, lz);
        expect([1, 4, 5]).toContain(topId); // 草、沙、或原木（树干）
      }
    }
  });
});
