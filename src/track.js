// Circuit: a closed loop road with curbs, walls, start line, grass and trees.
// Also provides nearest-point projection used for off-road detection and laps.
import * as THREE from 'three';

const SAMPLE_COUNT = 400;
const ROAD_WIDTH = 16;
const CONTROL_POINTS = [
  [0, 0],
  [70, -10],
  [120, 20],
  [130, 80],
  [90, 120],
  [30, 125],
  [-30, 120],
  [-60, 70],
  [-40, 20],
];

function stripGeometry(samples, offset, width, y) {
  // Flat ribbon along the track, centered at `offset` from the centerline.
  const positions = [];
  const indices = [];
  const n = samples.length;
  for (let i = 0; i < n; i++) {
    const p = samples[i];
    const prev = samples[(i - 1 + n) % n];
    const next = samples[(i + 1) % n];
    const tx = next.x - prev.x;
    const tz = next.z - prev.z;
    const len = Math.hypot(tx, tz) || 1;
    const nx = tz / len;
    const nz = -tx / len;
    const cx = p.x + nx * offset;
    const cz = p.z + nz * offset;
    positions.push(cx + nx * width / 2, y, cz + nz * width / 2);
    positions.push(cx - nx * width / 2, y, cz - nz * width / 2);
    const a = i * 2;
    const b = ((i + 1) % n) * 2;
    indices.push(a, a + 1, b, b, a + 1, b + 1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function wallGeometry(samples, offset, height) {
  const positions = [];
  const indices = [];
  const n = samples.length;
  for (let i = 0; i < n; i++) {
    const p = samples[i];
    const prev = samples[(i - 1 + n) % n];
    const next = samples[(i + 1) % n];
    const tx = next.x - prev.x;
    const tz = next.z - prev.z;
    const len = Math.hypot(tx, tz) || 1;
    const nx = tz / len;
    const nz = -tx / len;
    const x = p.x + nx * offset;
    const z = p.z + nz * offset;
    positions.push(x, 0, z, x, height, z);
    const a = i * 2;
    const b = ((i + 1) % n) * 2;
    indices.push(a, a + 1, b, b, a + 1, b + 1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function addTree(group, x, z, scale, trees) {
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.4, 0.5, 2, 6),
    new THREE.MeshLambertMaterial({ color: 0x6b4226 })
  );
  trunk.position.set(x, 1 * scale, z);
  trunk.scale.setScalar(scale);
  const leaves = new THREE.Mesh(
    new THREE.ConeGeometry(1.8, 4, 8),
    new THREE.MeshLambertMaterial({ color: 0x1f5c2e })
  );
  leaves.position.set(x, 4 * scale, z);
  leaves.scale.setScalar(scale);
  group.add(trunk, leaves);
  trees.push({ x, z, r: 0.9 * scale, height: 6 * scale });
}

export function buildTrack() {
  const group = new THREE.Group();
  const halfWidth = ROAD_WIDTH / 2;

  const curve = new THREE.CatmullRomCurve3(
    CONTROL_POINTS.map(([x, z]) => new THREE.Vector3(x, 0, z)),
    true,
    'catmullrom',
    0.5
  );
  const samples = curve.getSpacedPoints(SAMPLE_COUNT).slice(0, SAMPLE_COUNT);

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(1400, 1400),
    new THREE.MeshLambertMaterial({ color: 0x3a7d44 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  group.add(ground);

  const road = new THREE.Mesh(
    stripGeometry(samples, 0, ROAD_WIDTH, 0.02),
    new THREE.MeshLambertMaterial({ color: 0x3c3c3c })
  );
  road.receiveShadow = true;
  group.add(road);

  const curbMat = new THREE.MeshLambertMaterial({ color: 0xcc2222 });
  group.add(new THREE.Mesh(stripGeometry(samples, halfWidth + 0.6, 1.2, 0.04), curbMat));
  group.add(new THREE.Mesh(stripGeometry(samples, -halfWidth - 0.6, 1.2, 0.04), curbMat));

  const wallMat = new THREE.MeshLambertMaterial({ color: 0xdddddd, side: THREE.DoubleSide });
  group.add(new THREE.Mesh(wallGeometry(samples, halfWidth + 2, 1.1), wallMat));
  group.add(new THREE.Mesh(wallGeometry(samples, -halfWidth - 2, 1.1), wallMat));

  // Start/finish line across the road at sample 0.
  const start = samples[0];
  const line = new THREE.Mesh(
    new THREE.PlaneGeometry(ROAD_WIDTH, 2),
    new THREE.MeshLambertMaterial({ color: 0xffffff })
  );
  line.rotation.x = -Math.PI / 2;
  line.rotation.z = Math.atan2(
    samples[1].x - start.x,
    samples[1].z - start.z
  );
  line.position.set(start.x, 0.05, start.z);
  group.add(line);

  function nearest(x, z) {
    let bestIndex = 0;
    let bestDistSq = Infinity;
    for (let i = 0; i < samples.length; i++) {
      const dx = samples[i].x - x;
      const dz = samples[i].z - z;
      const d = dx * dx + dz * dz;
      if (d < bestDistSq) {
        bestDistSq = d;
        bestIndex = i;
      }
    }
    return { index: bestIndex, dist: Math.sqrt(bestDistSq) };
  }

  // Scatter trees away from the road.
  const trees = [];
  for (let i = 0; i < 90; i++) {
    const x = -150 + Math.random() * 340;
    const z = -90 + Math.random() * 280;
    if (nearest(x, z).dist > halfWidth + 8) {
      addTree(group, x, z, 0.8 + Math.random() * 0.7, trees);
    }
  }

  function startPose() {
    const p = samples[2];
    const q = samples[6];
    return { x: p.x, z: p.z, heading: Math.atan2(q.x - p.x, q.z - p.z) };
  }

  let totalLength = 0;
  for (let i = 0; i < samples.length; i++) {
    const a = samples[i];
    const b = samples[(i + 1) % samples.length];
    totalLength += Math.hypot(b.x - a.x, b.z - a.z);
  }
  const spacing = totalLength / samples.length;

  // Interpolated position and tangent/normal at a fractional sample index.
  function frameAt(f) {
    const n = samples.length;
    const i0 = ((Math.floor(f) % n) + n) % n;
    const i1 = (i0 + 1) % n;
    const t = f - Math.floor(f);
    const p = samples[i0];
    const q = samples[i1];
    const prev = samples[(i0 - 1 + n) % n];
    const next = samples[(i1 + 1) % n];
    const tx = next.x - prev.x;
    const tz = next.z - prev.z;
    const len = Math.hypot(tx, tz) || 1;
    return {
      x: p.x + (q.x - p.x) * t,
      z: p.z + (q.z - p.z) * t,
      tx: tx / len,
      tz: tz / len,
      nx: tz / len,
      nz: -tx / len,
    };
  }

  return { group, samples, halfWidth, nearest, startPose, spacing, frameAt, trees };
}
