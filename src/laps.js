// Lap and checkpoint logic. Pure, no rendering deps.
// The start/finish line is sample 0; checkpoints split the lap into quarters.

export function createTracker(sampleCount) {
  return {
    sampleCount,
    checkpoints: [0.25, 0.5, 0.75].map((f) => Math.floor(f * sampleCount)),
    nextCp: 0,
    lap: 0,
  };
}

// Did forward motion from prev to curr cross target (sample index)?
export function crossedForward(prev, curr, target, n) {
  let c = curr;
  if (c < prev) c += n; // wrapped past the start line going forward
  let t = target;
  while (t < prev) t += n;
  while (t > prev + n) t -= n;
  return prev < t && t <= c;
}

// Which arch did the car pass through? offset is the lateral position from
// the gate center (+ = left/green, - = right/red). Silent near the center
// divide and outside the arches.
export function gateResult(offset, halfWidth, deadzone = 0.8) {
  if (Math.abs(offset) > halfWidth) return null;
  if (offset > deadzone) return 'green';
  if (offset < -deadzone) return 'red';
  return null;
}

// Returns 'checkpoint', 'lap', or null.
export function updateTracker(tracker, prevIndex, currIndex) {
  const n = tracker.sampleCount;
  if (tracker.nextCp < tracker.checkpoints.length) {
    const cp = tracker.checkpoints[tracker.nextCp];
    if (crossedForward(prevIndex, currIndex, cp, n)) {
      tracker.nextCp += 1;
      return 'checkpoint';
    }
    return null;
  }
  if (crossedForward(prevIndex, currIndex, 0, n)) {
    tracker.nextCp = 0;
    tracker.lap += 1;
    return 'lap';
  }
  return null;
}
