export const CHUNK_SIZE = 16;
export const CHUNK_HEIGHT = 64;

export class Chunk {
  constructor(cx, cz) {
    this.cx = cx;
    this.cz = cz;
    this.data = new Uint8Array(CHUNK_SIZE * CHUNK_HEIGHT * CHUNK_SIZE);
  }

  static index(lx, y, lz) {
    return y * CHUNK_SIZE * CHUNK_SIZE + lz * CHUNK_SIZE + lx;
  }

  inRange(lx, y, lz) {
    return lx >= 0 && lx < CHUNK_SIZE && lz >= 0 && lz < CHUNK_SIZE && y >= 0 && y < CHUNK_HEIGHT;
  }

  get(lx, y, lz) {
    if (!this.inRange(lx, y, lz)) return 0;
    return this.data[Chunk.index(lx, y, lz)];
  }

  set(lx, y, lz, id) {
    if (!this.inRange(lx, y, lz)) return;
    this.data[Chunk.index(lx, y, lz)] = id;
  }
}
