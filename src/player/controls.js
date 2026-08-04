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
    player.yaw -= e.movementX * 0.0022;
    player.pitch -= e.movementY * 0.0022;
    player.pitch = Math.max(-Math.PI / 2 + 0.01, Math.min(Math.PI / 2 - 0.01, player.pitch));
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
