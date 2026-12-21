// Pedestrians walk loops alongside the track. Their paths are offset outside
// the barriers, so they can never step onto the road.
import * as THREE from 'three';

const SHIRTS = [0xd32f2f, 0x1976d2, 0x388e3c, 0xfbc02d, 0x7b1fa2];

export function buildPedestrians(track, count = 12) {
  const group = new THREE.Group();
  const n = track.samples.length;
  const peds = [];

  for (let i = 0; i < count; i++) {
    const side = i % 2 === 0 ? 1 : -1;
    const ped = {
      offset: side * (track.halfWidth + 4 + Math.random() * 4),
      f: Math.random() * n,
      dir: Math.random() < 0.5 ? 1 : -1,
      speed: 1 + Math.random() * 0.8,
      hop: 0,
    };
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.25, 0.3, 1.0, 8),
      new THREE.MeshLambertMaterial({ color: SHIRTS[i % SHIRTS.length] })
    );
    body.position.y = 0.9;
    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 10, 8),
      new THREE.MeshLambertMaterial({ color: 0xe0ac69 })
    );
    head.position.y = 1.55;
    const mesh = new THREE.Group();
    mesh.add(body, head);
    group.add(mesh);
    peds.push({ ...ped, mesh });
  }

  function update(dt) {
    for (const p of peds) {
      p.f = (p.f + (p.dir * p.speed * dt) / track.spacing + n) % n;
      const fr = track.frameAt(p.f);
      p.mesh.position.set(fr.x + fr.nx * p.offset, 0, fr.z + fr.nz * p.offset);
      p.mesh.rotation.y = Math.atan2(fr.tx * p.dir, fr.tz * p.dir);
      if (p.hop > 0) {
        p.hop = Math.max(0, p.hop - dt);
        p.mesh.position.y = Math.sin((1 - p.hop / 0.5) * Math.PI) * 0.8;
      }
    }
  }
  update(0);

  // Living colliders: solid, and the pedestrian hops when bumped.
  function getColliders() {
    return peds.map((p) => ({
      x: p.mesh.position.x,
      z: p.mesh.position.z,
      r: 0.5,
      height: 1.8,
      onHit: () => {
        p.hop = 0.5;
      },
    }));
  }

  return { group, update, getColliders };
}
