// Chase camera: sits behind and above the car, smoothly follows,
// including vertical motion during jumps.
import * as THREE from 'three';

export function createChaseCamera(camera) {
  const desired = new THREE.Vector3();
  const lookAt = new THREE.Vector3();

  return {
    update(state, dt) {
      const fx = Math.sin(state.heading);
      const fz = Math.cos(state.heading);
      desired.set(state.x - fx * 11, 5.5 + state.y * 0.5, state.z - fz * 11);
      camera.position.lerp(desired, 1 - Math.exp(-4 * dt));
      lookAt.set(state.x + fx * 5, 1.5 + state.y, state.z + fz * 5);
      camera.lookAt(lookAt);
    },
  };
}
