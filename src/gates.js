// Decision arches side by side at one spot: green covers the left half of
// the road, red the right half. Pick a side by steering through it.
import * as THREE from 'three';

export function buildGates(track) {
  const group = new THREE.Group();
  const colliders = [];
  const n = track.samples.length;
  const index = Math.floor(n * 0.5);
  const p = track.samples[index];
  const next = track.samples[(index + 1) % n];
  const heading = Math.atan2(next.x - p.x, next.z - p.z);
  const span = track.halfWidth + 1;

  const postMat = new THREE.MeshLambertMaterial({ color: 0x555555 });
  for (const offset of [-span, 0, span]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.4, 5, 0.4), postMat);
    post.position.set(
      p.x + Math.cos(heading) * offset,
      2.5,
      p.z - Math.sin(heading) * offset
    );
    group.add(post);
    colliders.push({ x: post.position.x, z: post.position.z, r: 0.4, height: 5 });
  }

  // Positive offset along the track normal is the left side (green).
  const beams = [
    [0x22aa44, 0, span],
    [0xcc2222, -span, 0],
  ];
  for (const [color, from, to] of beams) {
    const mid = (from + to) / 2;
    const beam = new THREE.Mesh(
      new THREE.BoxGeometry(span, 0.6, 0.4),
      new THREE.MeshLambertMaterial({ color })
    );
    beam.position.set(
      p.x + Math.cos(heading) * mid,
      5,
      p.z - Math.sin(heading) * mid
    );
    beam.rotation.y = heading;
    group.add(beam);
  }

  return { group, gates: [{ index }], colliders };
}
