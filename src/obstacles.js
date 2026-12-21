// Track obstacles: trash cans, stone pillars and broken parachutes.
// Each level activates more of them. Cans get knocked away, pillars are
// solid, and parachutes drag the car down.
import * as THREE from 'three';

const TYPES = ['trash', 'pillar', 'parachute'];

function trashMesh() {
  const group = new THREE.Group();
  const can = new THREE.Mesh(
    new THREE.CylinderGeometry(0.4, 0.35, 1.0, 10),
    new THREE.MeshLambertMaterial({ color: 0x4a7a4a })
  );
  can.position.y = 0.5;
  const lid = new THREE.Mesh(
    new THREE.CylinderGeometry(0.43, 0.43, 0.1, 10),
    new THREE.MeshLambertMaterial({ color: 0x355535 })
  );
  lid.position.y = 1.05;
  group.add(can, lid);
  return group;
}

function pillarMesh() {
  const group = new THREE.Group();
  const pillar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.5, 0.6, 2.6, 8),
    new THREE.MeshLambertMaterial({ color: 0x999088 })
  );
  pillar.position.y = 1.3;
  group.add(pillar);
  return group;
}

function parachuteMesh() {
  const group = new THREE.Group();
  const canopy = new THREE.Mesh(
    new THREE.SphereGeometry(1.6, 12, 8),
    new THREE.MeshLambertMaterial({ color: 0xe0559a })
  );
  canopy.scale.set(1, 0.25, 1);
  canopy.position.y = 0.25;
  group.add(canopy);
  const lineMat = new THREE.MeshLambertMaterial({ color: 0xdddddd });
  for (let i = 0; i < 4; i++) {
    const line = new THREE.Mesh(
      new THREE.CylinderGeometry(0.02, 0.02, 1.4, 4),
      lineMat
    );
    line.position.set(Math.cos(i * 1.7) * 0.8, 0.15, Math.sin(i * 1.7) * 0.8);
    line.rotation.z = Math.PI / 2.4;
    group.add(line);
  }
  return group;
}

export function buildObstacles(track) {
  const group = new THREE.Group();
  const n = track.samples.length;
  const obstacles = [];
  const count = 15;

  for (let i = 0; i < count; i++) {
    const index = Math.floor((i / count) * n + 7) % n;
    const p = track.samples[index];
    const next = track.samples[(index + 1) % n];
    const heading = Math.atan2(next.x - p.x, next.z - p.z);
    const side = i % 2 === 0 ? 1 : -1;
    const offset = side * track.halfWidth * 0.5;
    const x = p.x + Math.cos(heading) * offset;
    const z = p.z - Math.sin(heading) * offset;
    const type = TYPES[i % TYPES.length];
    const mesh =
      type === 'trash'
        ? trashMesh()
        : type === 'pillar'
          ? pillarMesh()
          : parachuteMesh();
    mesh.position.set(x, 0, z);
    group.add(mesh);
    obstacles.push({
      type,
      x,
      z,
      mesh,
      homeX: x,
      homeZ: z,
      radius: type === 'parachute' ? 1.8 : 0.7,
      active: false,
      knocked: false,
    });
  }

  function setLevel(level) {
    const activeCount = Math.min(3 + (level - 1) * 2, obstacles.length);
    obstacles.forEach((o, i) => {
      o.active = i < activeCount;
      o.mesh.visible = o.active;
    });
  }
  setLevel(1);

  // Modifies car speed/position on contact.
  function check(car, dt) {
    for (const o of obstacles) {
      if (!o.active) continue;
      const dx = car.x - o.x;
      const dz = car.z - o.z;
      const dist = Math.hypot(dx, dz);

      if (o.type === 'parachute') {
        if (dist < o.radius + 1.2 && car.onGround) {
          const drop = Math.min(Math.abs(car.speed), 12 * dt);
          car.speed -= Math.sign(car.speed) * drop;
        }
        continue;
      }
      if (dist > o.radius + 1.1) continue;

      if (o.type === 'trash') {
        if (!o.knocked) {
          o.knocked = true;
          car.speed *= 0.6;
          o.mesh.rotation.z = Math.PI / 2;
          o.mesh.position.x = o.x + (dx / (dist || 1)) * 1.5;
          o.mesh.position.z = o.z + (dz / (dist || 1)) * 1.5;
        }
      } else {
        // Pillar: solid, bounce the car back out.
        const push = o.radius + 1.1 - dist;
        if (push > 0 && dist > 0.001) {
          car.x += (dx / dist) * push;
          car.z += (dz / dist) * push;
        }
        car.speed = -car.speed * 0.25;
      }
    }
  }

  function reset() {
    for (const o of obstacles) {
      o.knocked = false;
      o.mesh.rotation.z = 0;
      o.mesh.position.set(o.homeX, 0, o.homeZ);
    }
  }

  return { group, setLevel, check, reset };
}
