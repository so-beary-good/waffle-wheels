// Simple buildings with window textures, placed clear of the track.
import * as THREE from 'three';

function facadeTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = '#334455';
  for (let y = 8; y < 120; y += 24) {
    for (let x = 8; x < 120; x += 24) {
      ctx.fillRect(x, y, 12, 14);
    }
  }
  return new THREE.CanvasTexture(canvas);
}

export function buildBuildings(track) {
  const group = new THREE.Group();
  const colliders = [];
  const tex = facadeTexture();
  const colors = [0xc9b8a3, 0xa3b8c9, 0xc9a3a3, 0xb8c9a3];
  const roofMat = new THREE.MeshLambertMaterial({ color: 0x555555 });
  let placed = 0;

  for (let attempt = 0; attempt < 400 && placed < 14; attempt++) {
    const x = -220 + Math.random() * 480;
    const z = -160 + Math.random() * 420;
    if (track.nearest(x, z).dist < track.halfWidth + 20) continue;
    let clear = true;
    for (const b of group.children) {
      if (Math.hypot(b.position.x - x, b.position.z - z) < 30) {
        clear = false;
        break;
      }
    }
    if (!clear) continue;

    const w = 10 + Math.random() * 10;
    const d = 10 + Math.random() * 10;
    const h = 8 + Math.random() * 22;
    const building = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      new THREE.MeshLambertMaterial({
        color: colors[placed % colors.length],
        map: tex,
      })
    );
    building.position.set(x, h / 2, z);
    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(w + 1, 0.6, d + 1),
      roofMat
    );
    roof.position.set(x, h + 0.3, z);
    group.add(building, roof);
    colliders.push({ x, z, r: Math.max(w, d) / 2 + 0.3, height: h });
    placed++;
  }
  return { group, colliders };
}
