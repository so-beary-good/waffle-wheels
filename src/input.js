// Keyboard input. WASD and arrow keys, Space handbrake, R reset.

export function createInput(target = window) {
  const keys = new Set();
  let resetRequested = false;

  target.addEventListener('keydown', (e) => {
    keys.add(e.code);
    if (e.code === 'KeyR') resetRequested = true;
    if (
      ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(
        e.code
      )
    ) {
      e.preventDefault();
    }
  });
  target.addEventListener('keyup', (e) => keys.delete(e.code));

  const down = (...codes) => codes.some((c) => keys.has(c));

  return {
    read() {
      return {
        throttle: down('KeyW', 'ArrowUp') ? 1 : 0,
        brake: down('KeyS', 'ArrowDown') ? 1 : 0,
        steer: (down('KeyA', 'ArrowLeft') ? 1 : 0) - (down('KeyD', 'ArrowRight') ? 1 : 0),
        handbrake: down('Space'),
      };
    },
    consumeReset() {
      const r = resetRequested;
      resetRequested = false;
      return r;
    },
  };
}
