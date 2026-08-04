export function generateChunk(chunk) {
  for (let lz = 0; lz < 16; lz++)
    for (let lx = 0; lx < 16; lx++)
      for (let y = 0; y < 3; y++) chunk.set(lx, y, lz, 3);
}
