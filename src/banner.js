// Overhead finish banner: red background, yellow "PASS THIS" text.
import * as THREE from 'three';

export function buildBanner(track) {
  const group = new THREE.Group();
  const colliders = [];
  const start = track.samples[0];
  const next = track.samples[1];
  const heading = Math.atan2(next.x - start.x, next.z - start.z);

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#c01818';
  ctx.fillRect(0, 0, 512, 128);
  ctx.fillStyle = '#ffe000';
  ctx.font = 'bold 72px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('PASS THIS', 256, 68);

  const postMat = new THREE.MeshLambertMaterial({ color: 0x555555 });
  const span = track.halfWidth + 1.5;
  for (const side of [-1, 1]) {
    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.15, 0.15, 6, 8),
      postMat
    );
    post.position.set(
      start.x + Math.cos(heading) * span * side,
      3,
      start.z - Math.sin(heading) * span * side
    );
    group.add(post);
    colliders.push({ x: post.position.x, z: post.position.z, r: 0.3, height: 6 });
  }

  const banner = new THREE.Mesh(
    new THREE.PlaneGeometry(span * 2, 1.6),
    new THREE.MeshLambertMaterial({
      map: new THREE.CanvasTexture(canvas),
      side: THREE.DoubleSide,
    })
  );
  banner.position.set(start.x, 5.2, start.z);
  // Face approaching cars so the text reads correctly.
  banner.rotation.y = heading + Math.PI;
  group.add(banner);
  return { group, colliders };
}
