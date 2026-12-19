/**
 * Continuous 3D heightfield terrain, winding river channel, surface normals,
 * slope/height coloring, and rooftop runway elevation helper.
 */

import { WORLD } from '../constants.js';
import { clamp, smoothstep, normalize3 } from '../math3d.js';

export const WATER_LEVEL = 2.5;
export const BRIDGE_Z_POSITIONS = [-140, 155, 445, 745, 1020];

/**
 * X coordinate of the river centerline for a given north-south Z coordinate.
 */
export function getRiverCenterX(z) {
  return 235 + 125 * Math.sin(z * 0.0023 + 0.35) + 42 * Math.cos(z * 0.0051);
}

/**
 * Half-width of the river channel in meters.
 */
export function getRiverHalfWidth(z) {
  return 54 + 10 * Math.sin(z * 0.0041 + 1.2);
}

/**
 * Signed distance from river center (< halfWidth means over water).
 */
export function getRiverDistance(x, z) {
  return Math.abs(x - getRiverCenterX(z));
}

/**
 * Continuous 3D terrain elevation in meters at world (x, z).
 */
export function getTerrainHeight(x, z) {
  // Base rolling hillside undulations
  let h =
    17 +
    6.5 * Math.sin(x * 0.0034 + 0.4) * Math.cos(z * 0.0031 - 0.2) +
    3.5 * Math.sin((x + z) * 0.0055);

  // Bathhouse Hill (NW summit around -560, 600)
  const dxBath = x + 560;
  const dzBath = z - 600;
  const bathDistSq = dxBath * dxBath + dzBath * dzBath;
  h += 66 * Math.exp(-bathDistSq / (410 * 410));

  // Secondary pine ridge north of Bathhouse Hill
  const dxRidge = x + 360;
  const dzRidge = z - 940;
  h += 38 * Math.exp(-(dxRidge * dxRidge + dzRidge * dzRidge) / (360 * 360));

  // Lantern Quarter elevated terrace (NE around 480, 840)
  const dxLantern = x - 480;
  const dzLantern = z - 840;
  h += 34 * Math.exp(-(dxLantern * dxLantern + dzLantern * dzLantern) / (390 * 390));

  // Eastern foothills behind River Market
  if (x > 520) {
    const t = smoothstep(520, 1180, x);
    h += t * (48 + 14 * Math.sin(z * 0.005));
  }

  // Distant framing mountain rim around the city basin
  const radial = Math.hypot(x, z - 280);
  if (radial > 1020) {
    const rimT = smoothstep(1020, 1620, radial);
    const peaks = 0.72 + 0.28 * Math.sin(Math.atan2(z - 280, x) * 7 + 0.8);
    h += rimT * rimT * 145 * peaks;
  }

  // Carve the winding river valley smoothly
  const riverDist = getRiverDistance(x, z);
  const halfW = getRiverHalfWidth(z);
  const bankFactor = smoothstep(halfW - 6, halfW + 78, riverDist);
  h = h * bankFactor + (riverDist < halfW ? 0.5 : 3.2 * (1 - bankFactor));

  // Flatten a clean foundation plateau under the Bento Kitchen Rooftop Runway Strip
  const rw = WORLD.runway;
  const rx = Math.abs(x - rw.x);
  const rz = Math.abs(z - rw.z);
  const plateauDist = Math.max(rx - (rw.width * 0.5 + 16), rz - (rw.length * 0.5 + 22));
  if (plateauDist < 55) {
    const blend = 1 - smoothstep(0, 55, Math.max(0, plateauDist));
    // Foundation terrace sits slightly below runway roof deck (roof deck is 28m)
    h = h * (1 - blend) + 18 * blend;
  }

  return Math.max(0, h);
}

/**
 * Checks whether (x, z) lies on the Bento Kitchen rooftop runway deck.
 */
export function isOverRunway(x, z, margin = 0) {
  const rw = WORLD.runway;
  return (
    Math.abs(x - rw.x) <= rw.width * 0.5 + margin &&
    Math.abs(z - rw.z) <= rw.length * 0.5 + margin
  );
}

/**
 * Returns the effective ground/runway surface height at (x, z).
 */
export function getSurfaceHeight(x, z) {
  if (isOverRunway(x, z, 2)) {
    return WORLD.runway.elevation;
  }
  return Math.max(WATER_LEVEL, getTerrainHeight(x, z));
}

/**
 * Finite-difference terrain surface normal for directional morning sun shading.
 */
export function getTerrainNormal(x, z) {
  const eps = 10;
  const hL = getTerrainHeight(x - eps, z);
  const hR = getTerrainHeight(x + eps, z);
  const hD = getTerrainHeight(x, z - eps);
  const hU = getTerrainHeight(x, z + eps);
  return normalize3({
    x: hL - hR,
    y: 2 * eps,
    z: hD - hU,
  });
}

/**
 * Returns base [r, g, b] terrain color based on water, height, and slope.
 */
export function getTerrainColorRgb(x, z, h, normalY) {
  const riverDist = getRiverDistance(x, z);
  const halfW = getRiverHalfWidth(z);

  // River water surface
  if (riverDist < halfW) {
    const edgeT = smoothstep(halfW - 14, halfW, riverDist);
    return [
      Math.round(43 + edgeT * 32),
      Math.round(98 + edgeT * 36),
      Math.round(122 + edgeT * 24),
    ];
  }

  // Stone river embankment
  if (riverDist < halfW + 18) {
    return [122, 114, 108];
  }

  // Steep terraced rock / retaining walls
  if (normalY < 0.87) {
    return [108, 102, 106];
  }

  // High mountain mist/cedar slopes
  if (h > 68) {
    const t = clamp((h - 68) / 70, 0, 1);
    return [
      Math.round(88 + t * 38),
      Math.round(112 + t * 20),
      Math.round(84 + t * 26),
    ];
  }

  // Bathhouse Hill mossy terrace vs lower Old Town slate/warm courtyard ground
  if (h > 36) {
    return [96, 118, 86];
  }

  // Urban cobblestone / warm morning terrace ground
  const tileNoise = ((Math.floor(x / 36) + Math.floor(z / 36)) & 1) ? 8 : -6;
  return [
    94 + tileNoise,
    98 + tileNoise,
    102 + tileNoise,
  ];
}
