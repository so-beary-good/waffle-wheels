// Circle-based collision for the car vs world objects, plus wall bounds.
// Pure functions, no rendering deps.

export const CAR_RADIUS = 1.3;

// colliders: { x, z, r, height, onHit? }
// The car is pushed out and bounces; objects shorter than the car's height
// are flown over when car.y exceeds their height.
export function resolveCollisions(car, colliders) {
  for (const c of colliders) {
    if (car.y > (c.height ?? 3)) continue;
    const dx = car.x - c.x;
    const dz = car.z - c.z;
    const dist = Math.hypot(dx, dz);
    const min = c.r + CAR_RADIUS;
    if (dist >= min) continue;
    const nx = dist > 0.001 ? dx / dist : 1;
    const nz = dist > 0.001 ? dz / dist : 0;
    const push = min - dist;
    car.x += nx * push;
    car.z += nz * push;
    car.speed = -car.speed * 0.25;
    if (c.onHit) c.onHit();
  }
}

// How far a lateral offset exceeds the wall limit (0 when inside).
export function wallCorrection(offset, maxOffset) {
  if (Math.abs(offset) <= maxOffset) return 0;
  return offset - (Math.sign(offset) || 1) * maxOffset;
}
