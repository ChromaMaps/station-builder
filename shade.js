// The soft shadow a box throws on the wall behind it. It is a blurred picture fixed to the box, so it stays with the box when the box turns.
import * as THREE from 'three';
export function softShadow(rects, { blur = .5, dx = .22, dy = -.34, z = -.03, strength = .34 } = {}) {
  const pad = blur * 2.2, x0 = Math.min(...rects.map(q => q[0] - q[2] / 2)) - pad, x1 = Math.max(...rects.map(q => q[0] + q[2] / 2)) + pad, y0 = Math.min(...rects.map(q => q[1] - q[3] / 2)) - pad, y1 = Math.max(...rects.map(q => q[1] + q[3] / 2)) + pad;
  const w = x1 - x0, h = y1 - y0, k = 512 / Math.max(w, h), cv = document.createElement('canvas'); cv.width = Math.ceil(w * k); cv.height = Math.ceil(h * k); const c = cv.getContext('2d'), far = cv.width * 2;
  c.shadowColor = '#000'; c.shadowBlur = blur * k * 2; c.shadowOffsetX = far; for (const [x, y, a, b] of rects) c.fillRect((x - a / 2 - x0) * k - far, (y1 - y - b / 2) * k, a * k, b * k); // only the blurred copy lands on the picture
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), color: 0x2a1c00, transparent: true, opacity: strength, depthWrite: false, toneMapped: false }));
  m.position.set((x0 + x1) / 2 + dx, (y0 + y1) / 2 + dy, z); m.renderOrder = -1; m.userData.noEdge = true; return m;
}
