export const PLAYER = { w: 0.6, h: 1.8, eye: 1.62 };
const EPS = 0.001;

// 对 AABB 覆盖到的每个实心方块调用 cb(x, y, z)
function eachSolid(world, bx, by, bz, sx, sy, sz, cb) {
  const x0 = Math.floor(bx), x1 = Math.floor(bx + sx - EPS);
  const y0 = Math.floor(by), y1 = Math.floor(by + sy - EPS);
  const z0 = Math.floor(bz), z1 = Math.floor(bz + sz - EPS);
  for (let x = x0; x <= x1; x++)
    for (let y = y0; y <= y1; y++)
      for (let z = z0; z <= z1; z++)
        if (world.getBlock(x, y, z) !== 0) cb(x, y, z);
}

// 沿单轴移动 AABB（box 为最小角），若撞上实心方块则钳制到方块表面并返回 true。
// 注意：钳制必须取所有重叠实心方块中最贴近运动方向的那个面，
// 不能简单 floor()+1 —— 高速下一帧可能穿透超过 1 格。
export function moveAxis(world, box, size, axis, amount) {
  box[axis] += amount;
  let found = false;
  let bound = amount > 0 ? Infinity : -Infinity;
  eachSolid(world, box.x, box.y, box.z, size.x, size.y, size.z, (x, y, z) => {
    found = true;
    const v = { x, y, z }[axis];
    if (amount > 0) bound = Math.min(bound, v);   // 最近的方块底面/左面/背面
    else bound = Math.max(bound, v + 1);          // 最高的方块顶面/右面/前面
  });
  if (!found) return false;
  box[axis] = amount > 0 ? bound - size[axis] - EPS : bound;
  return true;
}
