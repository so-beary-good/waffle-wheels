import test from 'node:test';
import assert from 'node:assert/strict';
import { createTracker, updateTracker, gateResult } from '../src/laps.js';

const N = 400;

function drive(tracker, from, to) {
  let event = null;
  const steps = 40;
  for (let i = 1; i <= steps; i++) {
    const idx = Math.round(from + ((to - from) * i) / steps);
    event = updateTracker(tracker, (idx - (to - from) / steps + N) % N, ((idx % N) + N) % N) || event;
  }
  return event;
}

test('full lap with checkpoints counts a lap', () => {
  const tracker = createTracker(N);
  drive(tracker, 0, 100);
  drive(tracker, 100, 200);
  drive(tracker, 200, 300);
  assert.equal(tracker.lap, 0, 'no lap before crossing start');
  drive(tracker, 300, 400);
  assert.equal(tracker.lap, 1);
  assert.equal(tracker.nextCp, 0, 'ready for next lap');
});

test('crossing start without checkpoints does not count', () => {
  const tracker = createTracker(N);
  drive(tracker, 350, 400);
  assert.equal(tracker.lap, 0);
});

test('cutting across the infield does not count a lap', () => {
  const tracker = createTracker(N);
  updateTracker(tracker, 50, 350); // nearest sample jumps, checkpoints missed
  drive(tracker, 350, 400);
  assert.equal(tracker.lap, 0);
});

test('gate result picks green on the left, red on the right', () => {
  assert.equal(gateResult(4, 8), 'green');
  assert.equal(gateResult(-4, 8), 'red');
});

test('gate result is silent on the center divide and outside the arches', () => {
  assert.equal(gateResult(0.3, 8), null);
  assert.equal(gateResult(-0.3, 8), null);
  assert.equal(gateResult(9, 8), null);
  assert.equal(gateResult(-9, 8), null);
});
