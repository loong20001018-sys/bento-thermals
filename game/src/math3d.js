/**
 * 3D vector math, aircraft/camera orientation basis, perspective projection,
 * color shading utilities, and deterministic PRNG.
 */

export function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

export function wrapAngle(rad) {
  let a = rad;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export function headingDegrees(yawRad) {
  const deg = ((yawRad * 180) / Math.PI) % 360;
  return deg < 0 ? deg + 360 : deg;
}

export function cardinalFromHeading(deg) {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return dirs[Math.round(deg / 45) % 8];
}

export function vec3(x = 0, y = 0, z = 0) {
  return { x, y, z };
}

export function add3(a, b) {
  return { x: a.x + b.x, y: a.y + b.y, z: a.z + b.z };
}

export function sub3(a, b) {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}

export function scale3(v, s) {
  return { x: v.x * s, y: v.y * s, z: v.z * s };
}

export function dot3(a, b) {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

export function cross3(a, b) {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  };
}

export function len3(v) {
  return Math.hypot(v.x, v.y, v.z);
}

export function normalize3(v) {
  const l = Math.hypot(v.x, v.y, v.z);
  if (l < 1e-8) return { x: 0, y: 1, z: 0 };
  return { x: v.x / l, y: v.y / l, z: v.z / l };
}

/**
 * Computes orthonormal aircraft/camera basis vectors (right, up, forward)
 * from yaw (0 = +Z North), pitch (+ = nose up), and roll (+ = right wing down).
 */
export function basisFromEuler(yaw, pitch, roll) {
  const sy = Math.sin(yaw);
  const cy = Math.cos(yaw);
  const sp = Math.sin(pitch);
  const cp = Math.cos(pitch);
  const sr = Math.sin(roll);
  const cr = Math.cos(roll);

  const forward = {
    x: sy * cp,
    y: sp,
    z: cy * cp,
  };

  // Unrolled right vector lies horizontal: cross(worldUp, forward) normalized
  const rightFlat = { x: cy, y: 0, z: -sy };
  const upFlat = cross3(forward, rightFlat);

  const right = {
    x: rightFlat.x * cr - upFlat.x * sr,
    y: rightFlat.y * cr - upFlat.y * sr,
    z: rightFlat.z * cr - upFlat.z * sr,
  };

  const up = {
    x: rightFlat.x * sr + upFlat.x * cr,
    y: rightFlat.y * sr + upFlat.y * cr,
    z: rightFlat.z * sr + upFlat.z * cr,
  };

  return { right, up, forward };
}

/**
 * Creates a perspective camera descriptor for Canvas 2D projection.
 */
export function createCamera(pos, yaw, pitch, roll, width, height, fovFactor = 0.78) {
  const basis = basisFromEuler(yaw, pitch, roll);
  return {
    pos,
    right: basis.right,
    up: basis.up,
    forward: basis.forward,
    yaw,
    pitch,
    roll,
    width,
    height,
    cx: width * 0.5,
    cy: height * 0.45,
    focal: Math.min(width, height) * fovFactor * 1.18,
    near: 1.5,
  };
}

/**
 * Projects a world-space point into screen coordinates.
 * Returns null if behind the camera near plane.
 */
export function projectPoint(cam, p) {
  const dx = p.x - cam.pos.x;
  const dy = p.y - cam.pos.y;
  const dz = p.z - cam.pos.z;

  const cz = dx * cam.forward.x + dy * cam.forward.y + dz * cam.forward.z;
  if (cz <= cam.near) return null;

  const cx = dx * cam.right.x + dy * cam.right.y + dz * cam.right.z;
  const cy = dx * cam.up.x + dy * cam.up.y + dz * cam.up.z;

  const inv = cam.focal / cz;
  return {
    x: cam.cx + cx * inv,
    y: cam.cy - cy * inv,
    z: cz,
    scale: inv,
  };
}

/**
 * Projects a point even if close to the camera plane (clamped) for line clipping.
 */
export function projectPointClamped(cam, p) {
  const dx = p.x - cam.pos.x;
  const dy = p.y - cam.pos.y;
  const dz = p.z - cam.pos.z;
  const cz = Math.max(cam.near, dx * cam.forward.x + dy * cam.forward.y + dz * cam.forward.z);
  const cx = dx * cam.right.x + dy * cam.right.y + dz * cam.right.z;
  const cy = dx * cam.up.x + dy * cam.up.y + dz * cam.up.z;
  const inv = cam.focal / cz;
  return {
    x: cam.cx + cx * inv,
    y: cam.cy - cy * inv,
    z: cz,
    scale: inv,
  };
}

/**
 * Blends an [r, g, b] color toward atmospheric golden morning haze based on distance.
 */
export function applyHazeRgb(rgb, hazeRgb, dist, maxDist = 1150, shade = 1.0) {
  const fog = clamp((dist - 140) / maxDist, 0, 0.88);
  const fogCurve = fog * fog * (1.4 - 0.4 * fog);
  const r = Math.round(lerp(clamp(rgb[0] * shade, 0, 255), hazeRgb[0], fogCurve));
  const g = Math.round(lerp(clamp(rgb[1] * shade, 0, 255), hazeRgb[1], fogCurve));
  const b = Math.round(lerp(clamp(rgb[2] * shade, 0, 255), hazeRgb[2], fogCurve));
  return `rgb(${r},${g},${b})`;
}

/**
 * Deterministic Mulberry32 PRNG for reproducible city layout and frozen screenshot scenes.
 */
export function createRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
