import test from 'node:test';
import assert from 'node:assert/strict';
import { CAR_RADIUS, resolveCollisions, wallCorrection } from '../src/collisions.js';

function carAt(x, z, speed = 10) {
  return { x, z, y: 0, speed };
}

test('car is pushed out of a collider and bounces', () => {
  const car = carAt(0.5, 0);
  let hit = false;
  resolveCollisions(car, [
    { x: 0, z: 0, r: 1, height: 5, onHit: () => { hit = true; } },
  ]);
  const dist = Math.hypot(car.x, car.z);
  assert.ok(dist >= 1 + CAR_RADIUS - 0.001, 'pushed clear');
  assert.ok(car.speed < 0, 'bounced back');
  assert.equal(hit, true);
});

test('car flies over low objects when airborne', () => {
  const car = carAt(0.5, 0);
  car.y = 3;
  resolveCollisions(car, [{ x: 0, z: 0, r: 1, height: 1.8 }]);
  assert.equal(car.x, 0.5);
  assert.equal(car.speed, 10);
});

test('no collision when far away', () => {
  const car = carAt(10, 0);
  resolveCollisions(car, [{ x: 0, z: 0, r: 1, height: 5 }]);
  assert.equal(car.x, 10);
  assert.equal(car.speed, 10);
});

test('wall correction only acts beyond the limit', () => {
  assert.equal(wallCorrection(5, 10), 0);
  assert.equal(wallCorrection(12, 10), 2);
  assert.equal(wallCorrection(-12, 10), -2);
});
