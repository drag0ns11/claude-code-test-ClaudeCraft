import { raycast } from './raycast.js';

export function lookDir(yaw, pitch) {
  const cp = Math.cos(pitch);
  return {
    x: -Math.sin(yaw) * cp,
    y: Math.sin(pitch),
    z: -Math.cos(yaw) * cp,
  };
}

export class Builder {
  constructor(world, player) {
    this.world = world;
    this.player = player;
  }

  target() {
    const eye = this.player.eyePos();
    const dir = lookDir(this.player.yaw, this.player.pitch);
    return raycast(this.world, eye, dir, 6);
  }

  dig() {
    const hit = this.target();
    if (!hit) return false;
    this.world.setBlock(hit.x, hit.y, hit.z, 0);
    return true;
  }

  place(id) {
    const hit = this.target();
    if (!hit) return false;
    const x = hit.x + hit.nx, y = hit.y + hit.ny, z = hit.z + hit.nz;
    if (y < 0 || y >= 64) return false;
    if (this.player.intersectsBlock(x, y, z)) return false;
    this.world.setBlock(x, y, z, id);
    return true;
  }
}
