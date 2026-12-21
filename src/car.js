// Car mesh: a corgi-themed monster truck. Lifted orange-and-white body,
// oversized wheels, corgi ears on the roof, a tail, and a corgi face on the hood.
import * as THREE from 'three';

const WHEEL_RADIUS = 0.7;
const FUR = 0xe8842a;
const WHITE = 0xf5f0e6;
const DARK = 0x1a1a1a;

function makeWheel() {
  const group = new THREE.Group();
  const tireGeo = new THREE.CylinderGeometry(WHEEL_RADIUS, WHEEL_RADIUS, 0.5, 18);
  tireGeo.rotateZ(Math.PI / 2); // axle along X, so rotation.x spins the wheel
  const tire = new THREE.Mesh(
    tireGeo,
    new THREE.MeshLambertMaterial({ color: DARK })
  );
  const hubGeo = new THREE.CylinderGeometry(0.3, 0.3, 0.52, 12);
  hubGeo.rotateZ(Math.PI / 2);
  const hub = new THREE.Mesh(
    hubGeo,
    new THREE.MeshLambertMaterial({ color: 0xbbbbbb })
  );
  group.add(tire, hub);
  return group;
}

function box(w, h, d, color, x, y, z) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshLambertMaterial({ color })
  );
  mesh.position.set(x, y, z);
  return mesh;
}

export function createCar() {
  const group = new THREE.Group();

  const chassis = box(2.2, 0.4, 4.4, DARK, 0, 0.9, 0);
  const body = box(2.2, 0.7, 4.2, FUR, 0, 1.35, 0);
  body.castShadow = true;
  const stripe = box(0.8, 0.72, 1.6, WHITE, 0, 1.36, 1.1);
  const cabin = box(1.9, 0.7, 1.8, WHITE, 0, 2.0, -0.3);
  group.add(chassis, body, stripe, cabin);

  // Corgi ears on the roof.
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(
      new THREE.ConeGeometry(0.25, 0.6, 4),
      new THREE.MeshLambertMaterial({ color: FUR })
    );
    ear.position.set(side * 0.55, 2.65, 0.3);
    group.add(ear);
  }

  // Corgi face on the hood: white muzzle, black nose and eyes.
  group.add(box(0.9, 0.35, 0.5, WHITE, 0, 1.45, 2.15));
  const nose = new THREE.Mesh(
    new THREE.SphereGeometry(0.12, 8, 6),
    new THREE.MeshLambertMaterial({ color: DARK })
  );
  nose.position.set(0, 1.55, 2.42);
  group.add(nose);
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(
      new THREE.SphereGeometry(0.07, 8, 6),
      new THREE.MeshLambertMaterial({ color: DARK })
    );
    eye.position.set(side * 0.3, 1.75, 2.12);
    group.add(eye);
  }

  // Tail at the back.
  const tail = new THREE.Mesh(
    new THREE.ConeGeometry(0.18, 0.8, 6),
    new THREE.MeshLambertMaterial({ color: FUR })
  );
  tail.position.set(0, 1.8, -2.3);
  tail.rotation.x = -0.9;
  group.add(tail);

  const wheels = [];
  const frontPivots = [];
  for (const [x, z, front] of [
    [1.2, 1.5, true],
    [-1.2, 1.5, true],
    [1.2, -1.5, false],
    [-1.2, -1.5, false],
  ]) {
    const wheel = makeWheel();
    if (front) {
      const pivot = new THREE.Group();
      pivot.position.set(x, WHEEL_RADIUS, z);
      pivot.add(wheel);
      group.add(pivot);
      frontPivots.push(pivot);
    } else {
      wheel.position.set(x, WHEEL_RADIUS, z);
      group.add(wheel);
    }
    wheels.push(wheel);
  }

  let spin = 0;

  return {
    group,
    update(state, steer, dt) {
      group.position.set(state.x, state.y, state.z);
      group.rotation.y = state.heading;
      // Nose up while rising, down while falling.
      group.rotation.x = state.onGround ? 0 : -state.vy * 0.03;
      spin += (state.speed * dt) / WHEEL_RADIUS;
      for (const w of wheels) w.rotation.x = spin;
      for (const p of frontPivots) p.rotation.y = steer * 0.45;
    },
  };
}
