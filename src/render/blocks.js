// tile 序号（图集 4×4，按行优先）：
// 0 草顶 1 草侧 2 泥土 3 石头 4 沙子 5 原木侧 6 原木顶 7 树叶 8 木板 9 砖块 10 玻璃
export const TILE_NAMES = [
  'grass_top', 'grass_side', 'dirt', 'stone', 'sand',
  'log_side', 'log_top', 'leaves', 'planks', 'brick', 'glass',
];

export const BLOCKS = {
  1: { name: '草方块', tiles: { top: 0, bottom: 2, side: 1 }, transparent: false },
  2: { name: '泥土', tiles: { top: 2, bottom: 2, side: 2 }, transparent: false },
  3: { name: '石头', tiles: { top: 3, bottom: 3, side: 3 }, transparent: false },
  4: { name: '沙子', tiles: { top: 4, bottom: 4, side: 4 }, transparent: false },
  5: { name: '原木', tiles: { top: 6, bottom: 6, side: 5 }, transparent: false },
  6: { name: '树叶', tiles: { top: 7, bottom: 7, side: 7 }, transparent: false },
  7: { name: '木板', tiles: { top: 8, bottom: 8, side: 8 }, transparent: false },
  8: { name: '砖块', tiles: { top: 9, bottom: 9, side: 9 }, transparent: false },
  9: { name: '玻璃', tiles: { top: 10, bottom: 10, side: 10 }, transparent: true },
};

export const HOTBAR_IDS = [1, 2, 3, 4, 5, 6, 7, 8, 9];

export function getTile(id, face) {
  return BLOCKS[id].tiles[face];
}
