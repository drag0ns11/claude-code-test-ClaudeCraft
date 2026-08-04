import { CHUNK_SIZE, CHUNK_HEIGHT } from '../world/chunk.js';
import { BLOCKS, getTile } from './blocks.js';

// corners: [x, y, z, u, v]，按逆时针（从外侧看）排列，索引 (0,1,2)(2,1,3)
const FACES = [
  { dir: [-1, 0, 0], shade: 0.7, face: 'side', corners: [[0, 1, 0, 0, 1], [0, 0, 0, 0, 0], [0, 1, 1, 1, 1], [0, 0, 1, 1, 0]] },
  { dir: [1, 0, 0], shade: 0.7, face: 'side', corners: [[1, 1, 1, 0, 1], [1, 0, 1, 0, 0], [1, 1, 0, 1, 1], [1, 0, 0, 1, 0]] },
  { dir: [0, -1, 0], shade: 0.5, face: 'bottom', corners: [[1, 0, 1, 1, 0], [0, 0, 1, 0, 0], [1, 0, 0, 1, 1], [0, 0, 0, 0, 1]] },
  { dir: [0, 1, 0], shade: 1.0, face: 'top', corners: [[0, 1, 1, 1, 1], [1, 1, 1, 0, 1], [0, 1, 0, 1, 0], [1, 1, 0, 0, 0]] },
  { dir: [0, 0, -1], shade: 0.8, face: 'side', corners: [[1, 0, 0, 0, 0], [0, 0, 0, 1, 0], [1, 1, 0, 0, 1], [0, 1, 0, 1, 1]] },
  { dir: [0, 0, 1], shade: 0.8, face: 'side', corners: [[0, 0, 1, 0, 0], [1, 0, 1, 1, 0], [0, 1, 1, 0, 1], [1, 1, 1, 1, 1]] },
];

function newBuffers() {
  return { positions: [], normals: [], uvs: [], colors: [], indices: [] };
}

export function buildChunkGeometry(world, cx, cz) {
  const opaque = newBuffers();
  const glass = newBuffers();
  const x0 = cx * CHUNK_SIZE;
  const z0 = cz * CHUNK_SIZE;

  for (let y = 0; y < CHUNK_HEIGHT; y++) {
    for (let lz = 0; lz < CHUNK_SIZE; lz++) {
      for (let lx = 0; lx < CHUNK_SIZE; lx++) {
        const id = world.getBlock(x0 + lx, y, z0 + lz);
        if (id === 0) continue;
        const selfGlass = BLOCKS[id].transparent;
        const out = selfGlass ? glass : opaque;

        for (const f of FACES) {
          const nx = x0 + lx + f.dir[0];
          const ny = y + f.dir[1];
          const nz = z0 + lz + f.dir[2];
          const nid = world.getBlock(nx, ny, nz);
          if (nid !== 0 && BLOCKS[nid].transparent === selfGlass) continue; // 同透明性（不透明-不透明 或 玻璃-玻璃）→ 剔除
          const tile = getTile(id, f.face);
          const col = tile % 4;
          const row = (tile / 4) | 0;
          const base = out.positions.length / 3;
          for (const [px, py, pz, u, v] of f.corners) {
            out.positions.push(x0 + lx + px, y + py, z0 + lz + pz);
            out.normals.push(f.dir[0], f.dir[1], f.dir[2]);
            out.uvs.push((col + u) / 4, (row + 1 - v) / 4);
            out.colors.push(f.shade, f.shade, f.shade);
          }
          out.indices.push(base, base + 1, base + 2, base + 2, base + 1, base + 3);
        }
      }
    }
  }
  return { opaque, glass };
}
