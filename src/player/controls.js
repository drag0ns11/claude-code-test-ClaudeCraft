export const SENSITIVITY = 0.0022;
// Windows + Chrome/Edge 的 pointer lock 在快速移动鼠标时偶发交付
// 异常大的 movementX/Y 尖峰（浏览器已知 bug），表现为视角瞬移。
// 单帧合法鼠标增量不可能超过该阈值（60fps 下相当于 12000px/s 的甩枪），
// 超过即视为浏览器垃圾数据，整包丢弃。
export const MAX_MOUSE_DELTA = 200;

export function applyLook(player, movementX, movementY, onSpike) {
  if (Math.abs(movementX) > MAX_MOUSE_DELTA || Math.abs(movementY) > MAX_MOUSE_DELTA) {
    onSpike?.(movementX, movementY);
    return;
  }
  player.yaw -= movementX * SENSITIVITY;
  player.pitch -= movementY * SENSITIVITY;
  player.pitch = Math.max(-Math.PI / 2 + 0.01, Math.min(Math.PI / 2 - 0.01, player.pitch));
}

export function setupControls(canvas, player, onAction) {
  const input = { forward: false, back: false, left: false, right: false, jump: false, down: false };
  let locked = false;
  let lastSpace = 0;

  canvas.addEventListener('click', () => {
    if (!locked) canvas.requestPointerLock();
  });
  document.addEventListener('pointerlockchange', () => {
    locked = document.pointerLockElement === canvas;
    document.getElementById('hint')?.classList.toggle('hidden', locked);
  });
  document.addEventListener('pointerlockerror', () => {
    const hint = document.getElementById('hint');
    if (hint) hint.textContent = '鼠标锁定失败，请再点击一次';
  });

  document.addEventListener('mousemove', (e) => {
    if (!locked) return;
    applyLook(player, e.movementX, e.movementY, (mx, my) => {
      console.warn(`[voxel] 忽略异常鼠标事件 movementX=${mx} movementY=${my}`);
    });
  });

  document.addEventListener('mousedown', (e) => {
    if (locked && (e.button === 0 || e.button === 2)) onAction(e.button);
  });
  document.addEventListener('contextmenu', (e) => e.preventDefault());

  const keyMap = { KeyW: 'forward', KeyS: 'back', KeyA: 'left', KeyD: 'right', Space: 'jump', ShiftLeft: 'down' };
  document.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    const k = keyMap[e.code];
    if (k) input[k] = true;
    if (e.code === 'Space') {
      const now = performance.now();
      if (now - lastSpace < 300) player.fly = !player.fly;
      lastSpace = now;
      e.preventDefault();
    }
  });
  document.addEventListener('keyup', (e) => {
    const k = keyMap[e.code];
    if (k) input[k] = false;
  });

  return { input, isLocked: () => locked };
}
