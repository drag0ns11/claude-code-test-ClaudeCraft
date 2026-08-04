import { PLAYER, moveAxis } from './physics.js';

const WALK = 4.3;
const FLY = 10.0;
const GRAVITY = 25;
const JUMP_V = 8.5;
const SIZE = { x: PLAYER.w, y: PLAYER.h, z: PLAYER.w };

export class Player {
  constructor(world) {
    this.world = world;
    this.pos = { x: 8, y: 50, z: 8 }; // 脚底中心，出生后会落到地面
    this.vel = { x: 0, y: 0, z: 0 };
    this.yaw = 0;
    this.pitch = 0;
    this.fly = false;
    this.onGround = false;
  }

  box() {
    return { x: this.pos.x - PLAYER.w / 2, y: this.pos.y, z: this.pos.z - PLAYER.w / 2 };
  }

  update(dt, input) {
    const speed = this.fly ? FLY : WALK;
    const sin = Math.sin(this.yaw), cos = Math.cos(this.yaw);
    let mx = 0, mz = 0;
    if (input.forward) mz -= 1;
    if (input.back) mz += 1;
    if (input.left) mx -= 1;
    if (input.right) mx += 1;
    const len = Math.hypot(mx, mz) || 1;
    mx = (mx / len) * speed; mz = (mz / len) * speed;
    // 旋转到世界方向（yaw 绕 Y；相机前方水平分量为 (-sin(yaw), -cos(yaw))）
    this.vel.x = mx * cos + mz * sin;
    this.vel.z = -mx * sin + mz * cos;

    if (this.fly) {
      this.vel.y = (input.jump ? FLY : 0) + (input.down ? -FLY : 0);
    } else {
      this.vel.y -= GRAVITY * dt;
      if (this.vel.y < -40) this.vel.y = -40;
      if (input.jump && this.onGround) this.vel.y = JUMP_V;
    }

    const box = this.box();
    if (moveAxis(this.world, box, SIZE, 'x', this.vel.x * dt)) this.vel.x = 0;
    if (moveAxis(this.world, box, SIZE, 'z', this.vel.z * dt)) this.vel.z = 0;
    const hitY = moveAxis(this.world, box, SIZE, 'y', this.vel.y * dt);
    this.onGround = hitY && this.vel.y < 0;
    if (hitY) this.vel.y = 0;

    this.pos.x = box.x + PLAYER.w / 2;
    this.pos.y = box.y;
    this.pos.z = box.z + PLAYER.w / 2;
  }

  eyePos() {
    return { x: this.pos.x, y: this.pos.y + PLAYER.eye, z: this.pos.z };
  }

  // 玩家 AABB 是否与方块 (x,y,z) 相交（放置方块时防止卡进自己）
  intersectsBlock(x, y, z) {
    const b = this.box();
    return b.x < x + 1 && b.x + PLAYER.w > x &&
           b.y < y + 1 && b.y + PLAYER.h > y &&
           b.z < z + 1 && b.z + PLAYER.w > z;
  }
}
