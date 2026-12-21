import test from 'node:test';
import assert from 'node:assert/strict';
import { CAR, createCar, stepCar, boost, malus } from '../src/physics.js';

const idle = { throttle: 0, brake: 0, steer: 0, handbrake: false };
const dt = 1 / 60;
const road = { onRoad: true };

function run(car, input, seconds, env = road) {
  const steps = Math.round(seconds / dt);
  for (let i = 0; i < steps; i++) stepCar(car, input, dt, env);
  return car;
}

test('throttle accelerates the car forward', () => {
  const car = run(createCar(0, 0, 0), { ...idle, throttle: 1 }, 1);
  assert.ok(car.speed > 5);
  assert.ok(car.z > 0, 'moves along +Z when heading is 0');
});

test('speed is capped at maxSpeed', () => {
  const car = run(createCar(0, 0, 0), { ...idle, throttle: 1 }, 30);
  assert.ok(car.speed <= CAR.maxSpeed);
});

test('brake stops the car, then reverses', () => {
  const car = run(createCar(0, 0, 0), { ...idle, throttle: 1 }, 3);
  run(car, { ...idle, brake: 1 }, 1);
  assert.ok(car.speed < 1, 'nearly stopped');
  run(car, { ...idle, brake: 1 }, 2);
  assert.ok(car.speed < 0, 'reversing');
  assert.ok(car.speed >= -CAR.maxReverse);
});

test('steering has no effect when stopped', () => {
  const car = createCar(0, 0, 0);
  run(car, { ...idle, steer: 1 }, 1);
  assert.equal(car.heading, 0);
});

test('steering turns the car while moving', () => {
  const car = run(createCar(0, 0, 0), { ...idle, throttle: 1 }, 2);
  const before = car.heading;
  run(car, { ...idle, throttle: 1, steer: 1 }, 0.5);
  assert.ok(car.heading > before, 'left steer increases heading');
});

test('steering ramps in instead of snapping', () => {
  const car = createCar(0, 0, 0);
  car.speed = 20;
  stepCar(car, { ...idle, steer: 1 }, dt, road);
  assert.ok(car.steer > 0 && car.steer < 0.2, `steer eased to ${car.steer}`);
});

test('steering self-centers when keys are released', () => {
  const car = createCar(0, 0, 0);
  car.speed = 20;
  car.steer = 1;
  stepCar(car, idle, dt, road);
  assert.ok(car.steer < 1 && car.steer > 0, `steer returned to ${car.steer}`);
  run(car, idle, 1);
  assert.ok(Math.abs(car.steer) < 0.01, 'fully centered');
});

test('high speed reduces steering', () => {
  const slow = createCar(0, 0, 0);
  slow.speed = 10;
  slow.steer = 1;
  const fast = createCar(0, 0, 0);
  fast.speed = 50;
  fast.steer = 1;
  stepCar(slow, { ...idle, steer: 1 }, 0.1, road);
  stepCar(fast, { ...idle, steer: 1 }, 0.1, road);
  assert.ok(slow.heading > fast.heading, 'slow car turns more per step');
});

test('handbrake slows the car down', () => {
  const car = run(createCar(0, 0, 0), { ...idle, throttle: 1 }, 3);
  const before = car.speed;
  run(car, { ...idle, handbrake: true }, 1);
  assert.ok(car.speed < before);
});

test('off-road limits top speed', () => {
  const car = run(createCar(0, 0, 0), { ...idle, throttle: 1 }, 30, {
    onRoad: false,
  });
  assert.ok(car.speed <= CAR.offroadMaxSpeed);
});

test('coasting slows the car down', () => {
  const car = run(createCar(0, 0, 0), { ...idle, throttle: 1 }, 3);
  const before = car.speed;
  run(car, idle, 2);
  assert.ok(car.speed < before);
});

test('ramp launches the car and gravity lands it', () => {
  const car = createCar(0, 0, 0);
  car.speed = 20;
  const throttle = { ...idle, throttle: 1 };
  stepCar(car, throttle, dt, { onRoad: true, ramp: { y: 1, slope: 0.3 } });
  assert.equal(car.onRamp, true);
  assert.equal(car.y, 1, 'follows ramp surface');

  stepCar(car, throttle, dt, road);
  assert.equal(car.onGround, false, 'launched off ramp end');
  assert.ok(car.vy > 0, 'moving upward');

  run(car, idle, 5);
  assert.equal(car.onGround, true, 'landed');
  assert.equal(car.y, 0);
});

test('boost increases acceleration', () => {
  const normal = run(createCar(0, 0, 0), { ...idle, throttle: 1 }, 1);
  const boostedCar = createCar(0, 0, 0);
  boost(boostedCar);
  run(boostedCar, { ...idle, throttle: 1 }, 1);
  assert.ok(boostedCar.speed > normal.speed);
});

test('malus lowers top speed while active', () => {
  const car = createCar(0, 0, 0);
  malus(car);
  run(car, { ...idle, throttle: 1 }, 4); // within the 5s malus window
  assert.ok(car.speed <= CAR.maxSpeed * CAR.malusSpeed + 0.001);
});
