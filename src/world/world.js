import { Chunk, CHUNK_SIZE, CHUNK_HEIGHT } from './chunk.js';
import { generateChunk } from './terrain.js';
import { createNoise2D } from 'simplex-noise';
import { mulberry32 } from './noise.js';

export class World {
  constructor(seed = 1337) {
    this.seed = seed;
    this.chunks = new Map();      // key "cx,cz" -> Chunk
    this.dirty = new Set();       // 待重建 mesh 的 chunk key
    this.overrides = new Map();   // key -> Map(chunk内index -> id)，用于存档
    this.noise2D = createNoise2D(mulberry32(seed));
  }

  key(cx, cz) {
    return cx + ',' + cz;
  }

  getChunk(cx, cz) {
    const k = this.key(cx, cz);
    let c = this.chunks.get(k);
    if (!c) {
      c = new Chunk(cx, cz);
      generateChunk(c, this.noise2D, this.seed);
      const ov = this.overrides.get(k);
      if (ov) for (const [idx, id] of ov) c.data[idx] = id;
      this.chunks.set(k, c);
      this.dirty.add(k);
    }
    return c;
  }

  getBlock(x, y, z) {
    if (y < 0 || y >= CHUNK_HEIGHT) return 0;
    const cx = Math.floor(x / CHUNK_SIZE);
    const cz = Math.floor(z / CHUNK_SIZE);
    return this.getChunk(cx, cz).get(x - cx * CHUNK_SIZE, y, z - cz * CHUNK_SIZE);
  }

  setBlock(x, y, z, id) {
    if (y < 0 || y >= CHUNK_HEIGHT) return;
    const cx = Math.floor(x / CHUNK_SIZE);
    const cz = Math.floor(z / CHUNK_SIZE);
    const lx = x - cx * CHUNK_SIZE;
    const lz = z - cz * CHUNK_SIZE;
    this.getChunk(cx, cz).set(lx, y, lz, id);

    const k = this.key(cx, cz);
    this.dirty.add(k);
    if (lx === 0) this.dirty.add(this.key(cx - 1, cz));
    if (lx === CHUNK_SIZE - 1) this.dirty.add(this.key(cx + 1, cz));
    if (lz === 0) this.dirty.add(this.key(cx, cz - 1));
    if (lz === CHUNK_SIZE - 1) this.dirty.add(this.key(cx, cz + 1));

    let ov = this.overrides.get(k);
    if (!ov) { ov = new Map(); this.overrides.set(k, ov); }
    ov.set(Chunk.index(lx, y, lz), id);
  }
}
