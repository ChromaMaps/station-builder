// Turns the corner points of a wire into a smooth line. No 3D here, so tests can read it.
// A wire that steps straight back towards the panel looks like a kink from an angle. So the depth changes slowly along the wire, and only ever closer to the viewer than the plan, never into a part.
const SLOPE = .55, EASE = .12;
export function smooth(path, bend = .13) {
  // Flat corners, and which depth each stretch of the wire must clear
  const flat = [], keep = []; let s = 0; // s is the length so far
  path.forEach((p, i) => { const q = flat.at(-1), d = q ? Math.hypot(p[0] - q[0], p[1] - q[1]) : 0; if (!q || d > 1e-4) { const z0 = q ? path[i - 1][2] : p[2]; if (q) keep.push([s, s + d, z0, p[2]]); s += d; flat.push([p[0], p[1], s]); } else keep.push([s, s, p[2], p[2]]); });
  keep.push([0, 0, path[0][2], path[0][2]], [s, s, path.at(-1)[2], path.at(-1)[2]]); if (flat.length < 2) return path;
  const fall = d => d < EASE ? SLOPE * d * d / (2 * EASE) : SLOPE * (d - EASE / 2);
  const z = t => { let m = -1e9; for (const [a, b, za, zb] of keep) { const c = Math.min(Math.max(t, a), b), v = (b > a ? za + (zb - za) * (c - a) / (b - a) : Math.max(za, zb)) - fall(Math.abs(t - c)); if (v > m) m = v; } return Math.min(m, path[0][2] + 2 * t, path.at(-1)[2] + 2 * (s - t)); }; // and both ends sit in their terminals
  // Corners that lie on a straight line are not corners
  const pts = flat.filter((q, i) => { const a = flat[i - 1], b = flat[i + 1]; if (!a || !b) return true; const ux = q[0] - a[0], uy = q[1] - a[1], vx = b[0] - q[0], vy = b[1] - q[1]; return Math.abs(ux * vy - uy * vx) > 1e-4 * Math.hypot(ux, uy) * Math.hypot(vx, vy) || ux * vx + uy * vy < 0; });
  const out = [], put = (x, y, t) => out.push([x, y, z(t)]), line = (a, b) => { const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .09)); for (let i = out.length ? 1 : 0; i <= n; i++) { const f = i / n; put(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f); } };
  let from = pts[0];
  for (let i = 1; i < pts.length; i++) {
    const p = pts[i]; if (i === pts.length - 1) { line(from, p); break; }
    const a = pts[i - 1], b = pts[i + 1], la = Math.hypot(p[0] - a[0], p[1] - a[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]), k = Math.min(bend, la * .48, lb * .48), to = (q, l) => [p[0] + (q[0] - p[0]) * k / l, p[1] + (q[1] - p[1]) * k / l, p[2] + (q[2] - p[2]) * k / l], u = to(a, la), v = to(b, lb);
    line(from, u); for (let j = 1; j <= 8; j++) { const f = j / 8, g = 1 - f; put(g * g * u[0] + 2 * g * f * p[0] + f * f * v[0], g * g * u[1] + 2 * g * f * p[1] + f * f * v[1], u[2] + (v[2] - u[2]) * f); } from = v;
  }
  return out;
}
