// Ramps on the gentlest sections of track. Driving up one launches the car.
// Each ramp: { start, end (sample indices), height, length, slope }.
import * as THREE from 'three';

const RAMP_HEIGHT = 1.4;
const RAMP_SAMPLES = 7;

function wedgeGeometry(width, length, height) {
  const w = width / 2;
  const positions = [
    -w, 0, 0,
    w, 0, 0,
    w, 0, length,
    -w, 0, length,
    -w, height, length,
    w, height, length,
  ];
  const indices = [
    0, 1, 5, 0, 5, 4, // sloped surface
    3, 4, 5, 3, 5, 2, // vertical back
    0, 4, 3, // left side
    1, 2, 5, // right side
    0, 3, 2, 0, 2, 1, // bottom
  ];
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function headingAt(track, i) {
  const n = track.samples.length;
  const a = track.samples[(i - 1 + n) % n];
  const b = track.samples[(i + 1) % n];
  return Math.atan2(b.x - a.x, b.z - a.z);
}

function windowScore(track, start) {
  let score = 0;
  let prev = headingAt(track, start);
  for (let i = 1; i < RAMP_SAMPLES; i++) {
    const h = headingAt(track, (start + i) % track.samples.length);
    const d = Math.atan2(Math.sin(h - prev), Math.cos(h - prev));
    score += Math.abs(d);
    prev = h;
  }
  return score;
}

function bestWindow(track, from, to) {
  let best = from;
  let bestScore = Infinity;
  for (let i = from; i < to; i++) {
    const score = windowScore(track, i);
    if (score < bestScore) {
      bestScore = score;
      best = i;
    }
  }
  return best;
}

export function buildRamps(track) {
  const group = new THREE.Group();
  const n = track.samples.length;
  const starts = [
    bestWindow(track, 10, Math.floor(n * 0.45)),
    bestWindow(track, Math.floor(n * 0.55), n - 10),
  ];
  const ramps = [];
  const mat = new THREE.MeshLambertMaterial({
    color: 0xf0a000,
    side: THREE.DoubleSide,
  });

  for (const start of starts) {
    const end = (start + RAMP_SAMPLES) % n;
    const p = track.samples[start];
    const length = RAMP_SAMPLES * track.spacing;
    const mesh = new THREE.Mesh(
      wedgeGeometry(track.halfWidth * 1.6, length, RAMP_HEIGHT),
      mat
    );
    mesh.position.set(p.x, 0.02, p.z);
    mesh.rotation.y = headingAt(track, start);
    group.add(mesh);
    ramps.push({
      start,
      end,
      height: RAMP_HEIGHT,
      length,
      slope: RAMP_HEIGHT / length,
    });
  }

  return { group, ramps };
}
