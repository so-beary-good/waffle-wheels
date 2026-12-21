// Waffle Wheels: bootstrap renderer, wire modules together, run the game loop.
import * as THREE from 'three';
import { buildTrack } from './track.js';
import { createCar, stepCar, boost, malus } from './physics.js';
import { createCar as createCarMesh } from './car.js';
import { createChaseCamera } from './camera.js';
import { createInput } from './input.js';
import { createHud } from './hud.js';
import { createTracker, updateTracker, crossedForward, gateResult } from './laps.js';
import { initAudio, playDing, playWomp } from './audio.js';
import { buildBuildings } from './buildings.js';
import { buildPedestrians } from './pedestrians.js';
import { buildBanner } from './banner.js';
import { buildGates } from './gates.js';
import { buildRamps } from './ramps.js';
import { buildObstacles } from './obstacles.js';
import { resolveCollisions, wallCorrection, CAR_RADIUS } from './collisions.js';

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87ceeb);
scene.fog = new THREE.Fog(0x87ceeb, 150, 450);

const camera = new THREE.PerspectiveCamera(
  60,
  window.innerWidth / window.innerHeight,
  0.1,
  1000
);

scene.add(new THREE.HemisphereLight(0xffffff, 0x444444, 0.9));
const sun = new THREE.DirectionalLight(0xffffff, 1.4);
sun.position.set(100, 200, 50);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.camera.left = -170;
sun.shadow.camera.right = 170;
sun.shadow.camera.top = 170;
sun.shadow.camera.bottom = -170;
scene.add(sun);

const track = buildTrack();
scene.add(track.group);
const buildings = buildBuildings(track);
scene.add(buildings.group);
const peds = buildPedestrians(track);
scene.add(peds.group);
const banner = buildBanner(track);
scene.add(banner.group);
const gates = buildGates(track);
scene.add(gates.group);
const ramps = buildRamps(track);
scene.add(ramps.group);
const obstacles = buildObstacles(track);
scene.add(obstacles.group);

const staticColliders = [
  ...track.trees,
  ...buildings.colliders,
  ...banner.colliders,
  ...gates.colliders,
];

const start = track.startPose();
const car = createCar(start.x, start.z, start.heading);
const carMesh = createCarMesh();
scene.add(carMesh.group);

const chaseCamera = createChaseCamera(camera);
const input = createInput();
const hud = createHud();
const tracker = createTracker(track.samples.length);

window.addEventListener('keydown', initAudio);
window.addEventListener('pointerdown', initAudio);

let prevIndex = track.nearest(car.x, car.z).index;
let lapStart = performance.now();
let bestTime = null;

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// Ramp surface under a sample index, or null.
function rampAt(index) {
  const n = track.samples.length;
  for (const r of ramps.ramps) {
    const span = (r.end - r.start + n) % n;
    const rel = (index - r.start + n) % n;
    if (rel <= span) return { y: r.height * (rel / span), slope: r.slope };
  }
  return null;
}

const clock = new THREE.Clock();

renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05);
  const controls = input.read();
  const n = track.samples.length;

  if (input.consumeReset()) {
    Object.assign(car, createCar(start.x, start.z, start.heading));
    tracker.nextCp = 0;
    prevIndex = track.nearest(car.x, car.z).index;
    lapStart = performance.now();
    obstacles.reset();
  }

  const near = track.nearest(car.x, car.z);
  stepCar(car, controls, dt, {
    onRoad: near.dist <= track.halfWidth,
    ramp: car.onGround ? rampAt(near.index) : null,
  });
  obstacles.check(car, dt);

  // Solid collisions with everything; the car bounces off.
  resolveCollisions(car, staticColliders);
  resolveCollisions(car, peds.getColliders());

  // Barriers are solid too, unless the car is airborne over them.
  if (car.y < 1.1) {
    const wallNear = track.nearest(car.x, car.z);
    const fr = track.frameAt(wallNear.index);
    const offset = (car.x - fr.x) * fr.nx + (car.z - fr.z) * fr.nz;
    const correction = wallCorrection(offset, track.halfWidth + 2 - CAR_RADIUS);
    if (correction !== 0) {
      car.x -= fr.nx * correction;
      car.z -= fr.nz * correction;
      car.speed *= -0.25;
    }
  }

  const after = track.nearest(car.x, car.z);

  for (const gate of gates.gates) {
    if (!crossedForward(prevIndex, after.index, gate.index, n)) continue;
    const fr = track.frameAt(gate.index);
    const offset = (car.x - fr.x) * fr.nx + (car.z - fr.z) * fr.nz;
    const result = gateResult(offset, track.halfWidth);
    if (result === 'green') {
      boost(car);
      playDing();
    } else if (result === 'red') {
      malus(car);
      playWomp();
    }
    // Center divide or outside the arches: silent, no effect.
  }

  const event = updateTracker(tracker, prevIndex, after.index);
  if (event === 'lap') {
    const lapTime = (performance.now() - lapStart) / 1000;
    bestTime = bestTime == null ? lapTime : Math.min(bestTime, lapTime);
    lapStart = performance.now();
    playDing();
    obstacles.setLevel(tracker.lap + 1); // next level, more obstacles
  }
  prevIndex = after.index;

  carMesh.update(car, controls.steer, dt);
  peds.update(dt);
  chaseCamera.update(car, dt);
  hud.update({
    speedKmh: Math.abs(car.speed) * 3.6,
    level: tracker.lap + 1,
    lapTime: (performance.now() - lapStart) / 1000,
    bestTime,
    status: car.boostTime > 0 ? 'BOOST' : car.malusTime > 0 ? 'SLOW' : '',
  });

  renderer.render(scene, camera);
});
